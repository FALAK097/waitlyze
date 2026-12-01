import { decryptIntegrationSecret } from "./secrets.mjs";
import { TRANSACTIONAL_API_PROVIDERS } from "./smtp-api-email-senders.mjs";

export const WORKSPACE_TRANSACTIONAL_PROVIDERS = Object.freeze([
  "CLOUDFLARE_EMAIL",
  ...TRANSACTIONAL_API_PROVIDERS,
]);

export async function resolveWorkspaceEmailSender(db, workspaceId, fallback) {
  if (!workspaceId) return fallback;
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

function mapTransactionalConnection(db, connection) {
  if (connection.status !== "CONNECTED") {
    throw Object.assign(new Error("Connected transactional email sender needs attention"), {
      code: "SENDER_NEEDS_ATTENTION",
      statusCode: 503,
    });
  }
  const config =
    connection.providerConfig && typeof connection.providerConfig === "object"
      ? connection.providerConfig
      : {};
  if (connection.provider === "CLOUDFLARE_EMAIL") {
    const accountId = config.accountId;
    if (typeof accountId !== "string" || !accountId) {
      throw Object.assign(new Error("Connected Cloudflare email sender needs attention"), {
        code: "SENDER_NEEDS_ATTENTION",
        statusCode: 503,
      });
    }
  }
  return (async () => {
    try {
      const apiToken = decryptIntegrationSecret(connection);
      return {
        provider: connection.provider,
        apiToken,
        accountId: config.accountId || null,
        messageStream: config.messageStream || "outbound",
        fromEmail: connection.fromEmail,
        replyTo: connection.fromEmail,
        source: `workspace-${connection.provider.toLowerCase().replaceAll("_", "-")}`,
      };
    } catch {
      await db.workspaceIntegration.update({
        where: { id: connection.id },
        data: { status: "NEEDS_ATTENTION", lastErrorCode: "SECRET_DECRYPTION_FAILED" },
      });
      throw Object.assign(new Error("Connected transactional email sender needs attention"), {
        code: "SENDER_NEEDS_ATTENTION",
        statusCode: 503,
      });
    }
  })();
}

/** Cloudflare Email Sending BYOK is used only by transactional sending paths. */
export async function resolveWorkspaceCloudflareEmailSender(db, workspaceId) {
  if (!workspaceId) return null;
  const connection = await db.workspaceIntegration.findUnique({
    where: { workspaceId_provider: { workspaceId, provider: "CLOUDFLARE_EMAIL" } },
  });
  if (!connection || connection.status === "NEEDS_TEST") return null;
  return mapTransactionalConnection(db, connection);
}

/**
 * Resolve any customer-configured transactional email sender on the workspace
 * (Cloudflare Email, Postmark, SendGrid, Brevo). Untested rows stay dormant;
 * broken rows fail closed so delivery issues surface immediately.
 */
export async function resolveWorkspaceTransactionalEmailSender(db, workspaceId) {
  if (!workspaceId) return null;
  if (typeof db.workspaceIntegration.findMany !== "function") {
    return resolveWorkspaceCloudflareEmailSender(db, workspaceId);
  }
  const rows = await db.workspaceIntegration.findMany({
    where: { workspaceId, provider: { in: WORKSPACE_TRANSACTIONAL_PROVIDERS } },
    orderBy: { updatedAt: "desc" },
  });
  const active = rows.find((row) => row.status !== "NEEDS_TEST");
  if (!active) return null;
  return mapTransactionalConnection(db, active);
}
