import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import {
  CUSTOMER_EMAIL_PROVIDER_META,
  CUSTOMER_EMAIL_TOOLKITS,
} from "@/lib/integrations/customer-email-sender.mjs";
import prisma from "@/lib/prisma";
import { AUDIT_ACTIONS, recordAuditEvent } from "@/lib/workspaces/audit.mjs";

const PROVIDER = "EMAIL_SENDER";
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const LOOPS_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const POSTMARK_STREAM_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;
const noStore = { "Cache-Control": "private, no-store" };

const safeIntegrationSelect = {
  id: true,
  workspaceId: true,
  provider: true,
  status: true,
  fromEmail: true,
  providerConfig: true,
  lastTestedAt: true,
  lastErrorCode: true,
  updatedAt: true,
};

function publicSender(row, connectionById) {
  if (!row) return null;
  const config =
    row.providerConfig && typeof row.providerConfig === "object" ? row.providerConfig : {};
  const connectionId = typeof config.connectionId === "string" ? config.connectionId : "";
  const connection = connectionId ? connectionById.get(connectionId) : null;
  const toolkitSlug =
    connection?.toolkitSlug || (typeof config.toolkitSlug === "string" ? config.toolkitSlug : "");
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    provider: row.provider,
    status: row.status,
    fromEmail: row.fromEmail,
    lastTestedAt: row.lastTestedAt,
    lastErrorCode: row.lastErrorCode,
    updatedAt: row.updatedAt,
    connectionId: connectionId || null,
    toolkitSlug: toolkitSlug || null,
    accountLabel: connection?.accountLabel || null,
    providerName: CUSTOMER_EMAIL_PROVIDER_META[toolkitSlug]?.name || toolkitSlug || "Email sender",
    transactionalId: typeof config.transactionalId === "string" ? config.transactionalId : "",
    transactionalStream:
      typeof config.transactionalStream === "string" ? config.transactionalStream : "",
    broadcastStream: typeof config.broadcastStream === "string" ? config.broadcastStream : "",
  };
}

function publicLegacyResend(row) {
  if (!row) return null;
  return {
    id: row.id,
    provider: row.provider,
    status: row.status,
    fromEmail: row.fromEmail,
    lastTestedAt: row.lastTestedAt,
    lastErrorCode: row.lastErrorCode,
    updatedAt: row.updatedAt,
  };
}

export async function GET(request) {
  const access = await integrationAccess(request);
  if (access.response) return access.response;

  const [senderRow, legacyResendRow, eligibleConnections] = await Promise.all([
    prisma.workspaceIntegration.findUnique({
      where: { workspaceId_provider: { workspaceId: access.workspace.id, provider: PROVIDER } },
      select: safeIntegrationSelect,
    }),
    prisma.workspaceIntegration.findUnique({
      where: { workspaceId_provider: { workspaceId: access.workspace.id, provider: "RESEND" } },
      select: {
        id: true,
        provider: true,
        status: true,
        fromEmail: true,
        lastTestedAt: true,
        lastErrorCode: true,
        updatedAt: true,
      },
    }),
    prisma.workspaceComposioConnection.findMany({
      where: {
        workspaceId: access.workspace.id,
        status: "ACTIVE",
        toolkitSlug: { in: [...CUSTOMER_EMAIL_TOOLKITS] },
      },
      select: {
        id: true,
        toolkitSlug: true,
        accountLabel: true,
        status: true,
        updatedAt: true,
      },
      orderBy: [{ toolkitSlug: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const connectionById = new Map(eligibleConnections.map((item) => [item.id, item]));
  const connections = eligibleConnections.map((item) => ({
    ...item,
    providerName: CUSTOMER_EMAIL_PROVIDER_META[item.toolkitSlug]?.name || item.toolkitSlug,
  }));

  return NextResponse.json(
    {
      data: {
        sender: publicSender(senderRow, connectionById),
        legacyResend: publicLegacyResend(legacyResendRow),
        eligibleConnections: connections,
      },
    },
    { headers: noStore },
  );
}

export async function PUT(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter valid sender details." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Enter valid sender details." }, { status: 400 });
  }

  const connectionId = typeof body.connectionId === "string" ? body.connectionId.trim() : "";
  const fromEmail = typeof body.fromEmail === "string" ? body.fromEmail.trim() : "";
  if (!connectionId) {
    return NextResponse.json({ error: "Choose a connected email provider." }, { status: 400 });
  }
  if (fromEmail.length > 254 || /[\r\n]/.test(fromEmail) || !EMAIL_PATTERN.test(fromEmail)) {
    return NextResponse.json({ error: "Enter a valid sender email address." }, { status: 400 });
  }

  const connection = await prisma.workspaceComposioConnection.findFirst({
    where: {
      id: connectionId,
      workspaceId: access.workspace.id,
      status: "ACTIVE",
      toolkitSlug: { in: [...CUSTOMER_EMAIL_TOOLKITS] },
    },
    select: { id: true, toolkitSlug: true, accountLabel: true, status: true },
  });
  if (!connection) {
    return NextResponse.json(
      { error: "Connect an active email provider in Integrations before selecting it." },
      { status: 400 },
    );
  }

  const providerConfig = {
    connectionId: connection.id,
    toolkitSlug: connection.toolkitSlug,
  };

  if (connection.toolkitSlug === "loops_so") {
    const transactionalId =
      typeof body.transactionalId === "string" ? body.transactionalId.trim() : "";
    if (!LOOPS_ID_PATTERN.test(transactionalId)) {
      return NextResponse.json(
        { error: "Enter a valid Loops transactional template ID." },
        { status: 400 },
      );
    }
    providerConfig.transactionalId = transactionalId;
  }

  if (connection.toolkitSlug === "postmark") {
    const transactionalStream =
      typeof body.transactionalStream === "string" ? body.transactionalStream.trim() : "";
    const broadcastStream =
      typeof body.broadcastStream === "string" ? body.broadcastStream.trim() : "";
    if (transactionalStream) {
      if (!POSTMARK_STREAM_PATTERN.test(transactionalStream)) {
        return NextResponse.json(
          { error: "Enter a valid Postmark transactional stream name." },
          { status: 400 },
        );
      }
      providerConfig.transactionalStream = transactionalStream;
    }
    if (broadcastStream) {
      if (!POSTMARK_STREAM_PATTERN.test(broadcastStream)) {
        return NextResponse.json(
          { error: "Enter a valid Postmark broadcast stream name." },
          { status: 400 },
        );
      }
      providerConfig.broadcastStream = broadcastStream;
    }
  }

  try {
    const row = await prisma.workspaceIntegration.upsert({
      where: { workspaceId_provider: { workspaceId: access.workspace.id, provider: PROVIDER } },
      create: {
        workspaceId: access.workspace.id,
        provider: PROVIDER,
        status: "NEEDS_TEST",
        fromEmail,
        secretCiphertext: "",
        secretIv: "",
        secretTag: "",
        providerConfig,
      },
      update: {
        status: "NEEDS_TEST",
        fromEmail,
        secretCiphertext: "",
        secretIv: "",
        secretTag: "",
        providerConfig,
        lastErrorCode: null,
      },
      select: safeIntegrationSelect,
    });

    const providerName =
      CUSTOMER_EMAIL_PROVIDER_META[connection.toolkitSlug]?.name || connection.toolkitSlug;
    await recordAuditEvent(prisma, {
      workspaceId: access.workspace.id,
      userId: access.user.id,
      action: AUDIT_ACTIONS.EMAIL_SENDER_CONNECTED,
      resourceType: "integration",
      resourceName: `${providerName} · ${fromEmail}`,
    });

    return NextResponse.json(
      { data: publicSender(row, new Map([[connection.id, connection]])) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to save the email sender. Please try again." },
      { status: 500 },
    );
  }
}

export async function DELETE(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;

  await prisma.workspaceIntegration.deleteMany({
    where: { workspaceId: access.workspace.id, provider: PROVIDER },
  });
  await recordAuditEvent(prisma, {
    workspaceId: access.workspace.id,
    userId: access.user.id,
    action: AUDIT_ACTIONS.EMAIL_SENDER_DISCONNECTED,
    resourceType: "integration",
    resourceName: "Email sender",
    detail: "Workspace email sender removed",
  });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
