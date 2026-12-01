import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { integrationAccess } from "@/lib/integrations/access";
import { decryptIntegrationSecret } from "@/lib/integrations/secrets.mjs";
import {
  parseTransactionalProviderSlug,
  sendTransactionalProviderEmail,
  TRANSACTIONAL_PROVIDER_META,
} from "@/lib/integrations/smtp-api-email-senders.mjs";
import prisma from "@/lib/prisma";

export async function POST(request, { params }) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;
  const { provider: rawProvider } = await params;
  const provider = parseTransactionalProviderSlug(rawProvider);
  if (!provider) return NextResponse.json({ error: "Unknown email provider." }, { status: 404 });

  const meta = TRANSACTIONAL_PROVIDER_META[provider];
  const session = await auth.api.getSession({ headers: request.headers });
  const recipient = session?.user?.email;
  if (!recipient)
    return NextResponse.json({ error: "Unable to test without a session email." }, { status: 409 });

  const connection = await prisma.workspaceIntegration.findUnique({
    where: { workspaceId_provider: { workspaceId: access.workspace.id, provider } },
  });
  if (!connection)
    return NextResponse.json(
      { error: `Save a ${meta.label} connection before testing it.` },
      { status: 409 },
    );

  let apiToken;
  try {
    apiToken = decryptIntegrationSecret(connection);
  } catch {
    await prisma.workspaceIntegration.updateMany({
      where: { id: connection.id, updatedAt: connection.updatedAt },
      data: { status: "NEEDS_ATTENTION", lastErrorCode: "SECRET_DECRYPTION_FAILED" },
    });
    return NextResponse.json(
      { error: `The ${meta.label} connection needs attention. Save it again and retest.` },
      { status: 503 },
    );
  }

  const now = new Date();
  const messageStream = connection.providerConfig?.messageStream || "outbound";
  try {
    const result = await sendTransactionalProviderEmail(provider, {
      apiToken,
      fromEmail: connection.fromEmail,
      replyTo: connection.fromEmail,
      messageStream,
      to: recipient,
      subject: `Your ${meta.label} sender is ready`,
      html: `<p>This test confirms the ${meta.label} connection configured for your workspace is ready for transactional confirmation messages.</p>`,
      text: `This test confirms the ${meta.label} connection configured for your workspace is ready for transactional confirmation messages.`,
    });
    const updated = await prisma.workspaceIntegration.updateMany({
      where: { id: connection.id, updatedAt: connection.updatedAt },
      data: { status: "CONNECTED", lastTestedAt: now, lastErrorCode: null },
    });
    if (!updated.count)
      return NextResponse.json(
        {
          error: `The ${meta.label} connection changed while it was being tested. Save and test again.`,
        },
        { status: 409 },
      );
    return NextResponse.json(
      {
        data: {
          status: "CONNECTED",
          lastTestedAt: now,
          sentTo: recipient,
          messageId: result.data.id,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const code =
      String(error?.code || error?.name || "CONNECTION_FAILED")
        .replace(/[^A-Za-z0-9_.-]/g, "")
        .slice(0, 80) || "CONNECTION_FAILED";
    const failed = await prisma.workspaceIntegration.updateMany({
      where: { id: connection.id, updatedAt: connection.updatedAt },
      data: { status: "NEEDS_ATTENTION", lastTestedAt: now, lastErrorCode: code },
    });
    if (!failed.count)
      return NextResponse.json(
        {
          error: `The ${meta.label} connection changed while it was being tested. Save and test again.`,
        },
        { status: 409 },
      );
    return NextResponse.json(
      {
        error: `The test email could not be sent. Check your ${meta.label} ${meta.tokenLabel.toLowerCase()}, verified domain, and sender address, then try again.`,
      },
      { status: 502 },
    );
  }
}
