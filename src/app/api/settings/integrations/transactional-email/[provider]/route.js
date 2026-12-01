import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import { encryptIntegrationSecret } from "@/lib/integrations/secrets.mjs";
import {
  parseTransactionalProviderSlug,
  TRANSACTIONAL_PROVIDER_META,
  validateTransactionalSenderInput,
} from "@/lib/integrations/smtp-api-email-senders.mjs";
import prisma from "@/lib/prisma";
import { AUDIT_ACTIONS, recordAuditEvent } from "@/lib/workspaces/audit.mjs";

const safeSelect = {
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

function publicConnection(connection, provider) {
  if (!connection) return null;
  const config =
    connection.providerConfig && typeof connection.providerConfig === "object"
      ? connection.providerConfig
      : {};
  return {
    id: connection.id,
    workspaceId: connection.workspaceId,
    provider,
    status: connection.status,
    fromEmail: connection.fromEmail,
    messageStream: config.messageStream || null,
    lastTestedAt: connection.lastTestedAt,
    lastErrorCode: connection.lastErrorCode,
    updatedAt: connection.updatedAt,
  };
}

export async function GET(request, { params }) {
  const access = await integrationAccess(request);
  if (access.response) return access.response;
  const { provider: rawProvider } = await params;
  const provider = parseTransactionalProviderSlug(rawProvider);
  if (!provider) return NextResponse.json({ error: "Unknown email provider." }, { status: 404 });

  const connection = await prisma.workspaceIntegration.findUnique({
    where: { workspaceId_provider: { workspaceId: access.workspace.id, provider } },
    select: safeSelect,
  });
  return NextResponse.json(
    { data: publicConnection(connection, provider) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function PUT(request, { params }) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;
  const { provider: rawProvider } = await params;
  const provider = parseTransactionalProviderSlug(rawProvider);
  if (!provider) return NextResponse.json({ error: "Unknown email provider." }, { status: 404 });
  if (!process.env.WEBHOOK_SECRET_ENCRYPTION_KEY)
    return NextResponse.json({ error: "Secret encryption is not configured." }, { status: 503 });

  const meta = TRANSACTIONAL_PROVIDER_META[provider];

  try {
    const body = await request.json();
    if (!body || typeof body !== "object")
      return NextResponse.json({ error: "Enter valid connection details." }, { status: 400 });

    const existing = await prisma.workspaceIntegration.findUnique({
      where: { workspaceId_provider: { workspaceId: access.workspace.id, provider } },
      select: { id: true },
    });

    const validated = validateTransactionalSenderInput(provider, body, {
      requireToken: !existing,
    });
    if (validated.error) return NextResponse.json({ error: validated.error }, { status: 400 });

    const secret = validated.apiToken ? encryptIntegrationSecret(validated.apiToken) : undefined;
    const connection = await prisma.workspaceIntegration.upsert({
      where: { workspaceId_provider: { workspaceId: access.workspace.id, provider } },
      create: {
        workspaceId: access.workspace.id,
        provider,
        fromEmail: validated.fromEmail,
        providerConfig: validated.providerConfig,
        ...secret,
      },
      update: {
        fromEmail: validated.fromEmail,
        providerConfig: validated.providerConfig,
        status: "NEEDS_TEST",
        lastErrorCode: null,
        ...secret,
      },
      select: safeSelect,
    });

    await recordAuditEvent(prisma, {
      workspaceId: access.workspace.id,
      userId: access.user.id,
      action: AUDIT_ACTIONS[`${provider}_CONNECTED`],
      resourceType: "integration",
      resourceName: `${meta.label} · ${validated.fromEmail}`,
    });

    return NextResponse.json(
      { data: publicConnection(connection, provider) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof SyntaxError)
      return NextResponse.json({ error: "Enter valid connection details." }, { status: 400 });
    return NextResponse.json(
      { error: `Unable to save the ${meta.label} connection. Please try again.` },
      { status: 500 },
    );
  }
}

export async function DELETE(request, { params }) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;
  const { provider: rawProvider } = await params;
  const provider = parseTransactionalProviderSlug(rawProvider);
  if (!provider) return NextResponse.json({ error: "Unknown email provider." }, { status: 404 });

  const meta = TRANSACTIONAL_PROVIDER_META[provider];
  await prisma.workspaceIntegration.deleteMany({
    where: { workspaceId: access.workspace.id, provider },
  });
  await recordAuditEvent(prisma, {
    workspaceId: access.workspace.id,
    userId: access.user.id,
    action: AUDIT_ACTIONS[`${provider}_DISCONNECTED`],
    resourceType: "integration",
    resourceName: meta.label,
    detail:
      "Transactional confirmation email falls back to another connected workspace sender or the Waitlyze sender",
  });
  return NextResponse.json({ ok: true });
}
