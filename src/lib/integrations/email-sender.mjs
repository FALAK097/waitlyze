import { CUSTOMER_EMAIL_TOOLKITS } from "./customer-email-sender.mjs";
import { decryptIntegrationSecret } from "./secrets.mjs";

export async function resolveWorkspaceEmailSender(db, workspaceId, fallback) {
  if (!workspaceId) return fallback;
  const selected = await db.workspaceIntegration.findUnique({
    where: { workspaceId_provider: { workspaceId, provider: "EMAIL_SENDER" } },
  });
  // NEEDS_TEST stays dormant until verification succeeds, matching waitlist
  // overrides so an active legacy Resend key keeps sending while migrating.
  if (selected && selected.status !== "NEEDS_TEST") {
    const connection = await db.workspaceComposioConnection.findFirst({
      where: {
        id: selected.providerConfig?.connectionId,
        workspaceId,
        status: "ACTIVE",
      },
    });
    const hasLoopsTemplate =
      connection?.toolkitSlug !== "loops_so" ||
      (typeof selected.providerConfig?.transactionalId === "string" &&
        selected.providerConfig.transactionalId.trim().length > 0);
    if (
      selected.status !== "CONNECTED" ||
      !connection ||
      !CUSTOMER_EMAIL_TOOLKITS.includes(connection.toolkitSlug) ||
      !hasLoopsTemplate
    )
      throw Object.assign(new Error("Connected email sender needs attention"), {
        code: "SENDER_NEEDS_ATTENTION",
        statusCode: 503,
      });
    return {
      provider: connection.toolkitSlug.toUpperCase(),
      toolkitSlug: connection.toolkitSlug,
      connectedAccountId: connection.connectedAccountId,
      workspaceId,
      fromEmail: selected.fromEmail,
      replyTo: selected.fromEmail,
      providerConfig: selected.providerConfig,
    };
  }
  const connection = await db.workspaceIntegration.findUnique({
    where: { workspaceId_provider: { workspaceId, provider: "RESEND" } },
  });
  if (!connection) return fallback;
  // Once a workspace chooses its own sender, a broken connection must not
  // silently switch campaigns back to the platform's From address.
  if (connection.status !== "CONNECTED")
    throw Object.assign(new Error("Connected email sender needs attention"), {
      code: "SENDER_NEEDS_ATTENTION",
      statusCode: 503,
    });
  try {
    return {
      provider: "RESEND",
      apiKey: decryptIntegrationSecret(connection),
      fromEmail: connection.fromEmail,
      replyTo: connection.fromEmail,
    };
  } catch {
    await db.workspaceIntegration.update({
      where: { id: connection.id },
      data: { status: "NEEDS_ATTENTION", lastErrorCode: "SECRET_DECRYPTION_FAILED" },
    });
    throw Object.assign(new Error("Connected email sender needs attention"), {
      code: "SENDER_NEEDS_ATTENTION",
      statusCode: 503,
    });
  }
}
