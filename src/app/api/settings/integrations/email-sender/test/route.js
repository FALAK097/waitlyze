import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import {
  CUSTOMER_EMAIL_TOOLKITS,
  sendCustomerEmail,
} from "@/lib/integrations/customer-email-sender.mjs";
import prisma from "@/lib/prisma";
import { consumePublicBudget, PublicRateLimitError } from "@/lib/security/public-rate-limit.mjs";

const PROVIDER = "EMAIL_SENDER";
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function sanitizeErrorCode(error) {
  return (
    String(error?.code || error?.name || "CONNECTION_FAILED")
      .replace(/[^A-Za-z0-9_.-]/g, "")
      .slice(0, 80) || "CONNECTION_FAILED"
  );
}

export async function POST(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;

  let body = {};
  try {
    const raw = await request.text();
    if (raw.trim()) body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid test request." }, { status: 400 });
  }

  const recipient =
    typeof body?.to === "string" && body.to.trim() ? body.to.trim() : access.user.email;
  if (
    !recipient ||
    recipient.length > 254 ||
    /[\r\n]/.test(recipient) ||
    !EMAIL_PATTERN.test(recipient)
  ) {
    return NextResponse.json({ error: "Enter a valid test recipient email." }, { status: 400 });
  }

  const selected = await prisma.workspaceIntegration.findUnique({
    where: { workspaceId_provider: { workspaceId: access.workspace.id, provider: PROVIDER } },
  });
  if (!selected) {
    return NextResponse.json(
      { error: "Save an email sender before running a test." },
      { status: 409 },
    );
  }
  if (typeof body?.expectedUpdatedAt === "string" && body.expectedUpdatedAt.trim()) {
    const expected = new Date(body.expectedUpdatedAt);
    if (Number.isNaN(expected.getTime()) || selected.updatedAt.getTime() !== expected.getTime()) {
      return NextResponse.json(
        { error: "The email sender changed before testing. Refresh and test it again." },
        { status: 409 },
      );
    }
  }

  const config =
    selected.providerConfig && typeof selected.providerConfig === "object"
      ? selected.providerConfig
      : {};
  const connectionId = typeof config.connectionId === "string" ? config.connectionId : "";
  const connection = connectionId
    ? await prisma.workspaceComposioConnection.findFirst({
        where: {
          id: connectionId,
          workspaceId: access.workspace.id,
          status: "ACTIVE",
          toolkitSlug: { in: [...CUSTOMER_EMAIL_TOOLKITS] },
        },
      })
    : null;
  if (!connection) {
    await prisma.workspaceIntegration.updateMany({
      where: { id: selected.id, updatedAt: selected.updatedAt },
      data: { status: "NEEDS_ATTENTION", lastErrorCode: "CONNECTION_DISCONNECTED" },
    });
    return NextResponse.json(
      { error: "The connected email account is unavailable. Reconnect it and save again." },
      { status: 409 },
    );
  }

  if (
    connection.toolkitSlug === "loops_so" &&
    (typeof config.transactionalId !== "string" || !config.transactionalId.trim())
  ) {
    return NextResponse.json(
      { error: "Save a valid Loops transactional template ID before testing." },
      { status: 409 },
    );
  }

  try {
    await consumePublicBudget(prisma, {
      kind: "testEmail",
      campaignId: access.workspace.id,
      actorId: access.user.id,
      email: recipient,
    });
  } catch (error) {
    if (error instanceof PublicRateLimitError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    throw error;
  }

  const provider = {
    provider: connection.toolkitSlug.toUpperCase(),
    toolkitSlug: connection.toolkitSlug,
    connectedAccountId: connection.connectedAccountId,
    workspaceId: access.workspace.id,
    fromEmail: selected.fromEmail,
    replyTo: selected.fromEmail,
    providerConfig: config,
  };

  const now = new Date();
  try {
    const result = await sendCustomerEmail(prisma, provider, {
      to: recipient,
      subject: "Your Waitlyze email sender is ready",
      html: "<p>This test confirms Waitlyze can send subscriber emails through your connected email provider.</p>",
      text: "This test confirms Waitlyze can send subscriber emails through your connected email provider.",
      idempotencyKey: `waitlyze-email-sender-test:${selected.id}:${randomUUID()}`,
    });
    if (result?.error || !result?.data?.id) {
      throw result?.error || new Error("Provider did not accept the test email.");
    }
    const connectedAt = new Date();
    const updated = await prisma.workspaceIntegration.updateMany({
      where: { id: selected.id, updatedAt: selected.updatedAt },
      data: {
        status: "CONNECTED",
        lastTestedAt: now,
        lastErrorCode: null,
        updatedAt: connectedAt,
      },
    });
    if (!updated.count) {
      return NextResponse.json(
        { error: "The email sender changed while testing. Save and test it again." },
        { status: 409 },
      );
    }
    return NextResponse.json(
      {
        data: {
          status: "CONNECTED",
          lastTestedAt: now,
          updatedAt: connectedAt.toISOString(),
          sentTo: recipient,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const code = sanitizeErrorCode(error);
    const updated = await prisma.workspaceIntegration.updateMany({
      where: { id: selected.id, updatedAt: selected.updatedAt },
      data: { status: "NEEDS_ATTENTION", lastTestedAt: now, lastErrorCode: code },
    });
    if (!updated.count) {
      return NextResponse.json(
        { error: "The email sender changed while testing. Save and test it again." },
        { status: 409 },
      );
    }
    const message =
      code === "DELIVERY_UNCERTAIN"
        ? "Could not confirm delivery from the email provider. Check your provider logs before retrying."
        : "The test email could not be sent. Verify your connected provider account, sender address, and configuration.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
