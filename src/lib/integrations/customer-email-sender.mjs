import { createHash, randomUUID } from "node:crypto";

import { Resend } from "resend";

import { isUniqueConstraintError } from "@/lib/db/sqlite-helpers.mjs";
import { resolveEmailSender } from "@/lib/email/sender-resolution.mjs";
import { platformMessageVariables } from "@/lib/emails/message-variables.mjs";

import { getComposio } from "./composio.mjs";

export const CUSTOMER_EMAIL_TOOLKITS = Object.freeze([
  "resend",
  "postmark",
  "sendgrid",
  "brevo",
  "loops_so",
]);

export const CUSTOMER_EMAIL_PROVIDER_META = Object.freeze({
  resend: {
    name: "Resend",
    requiresTransactionalId: false,
    supportsPostmarkStreams: false,
  },
  postmark: {
    name: "Postmark",
    requiresTransactionalId: false,
    supportsPostmarkStreams: true,
  },
  sendgrid: {
    name: "SendGrid",
    requiresTransactionalId: false,
    supportsPostmarkStreams: false,
  },
  brevo: {
    name: "Brevo",
    requiresTransactionalId: false,
    supportsPostmarkStreams: false,
  },
  loops_so: {
    name: "Loops",
    requiresTransactionalId: true,
    supportsPostmarkStreams: false,
  },
});

const IDEMPOTENT_TOOLKITS = new Set(["resend", "loops_so"]);
const IDEMPOTENCY_WINDOW_MS = 24 * 60 * 60 * 1000;

const uncertain = () =>
  Object.assign(new Error("The email delivery outcome needs reconciliation before retrying."), {
    code: "DELIVERY_UNCERTAIN",
    statusCode: 409,
  });

export function customerEmailRequest(provider, message) {
  const { to, subject, html, text, headers = {} } = message;
  const replyTo = provider.replyTo || provider.fromEmail;
  const marketing = Boolean(headers["List-Unsubscribe"]);
  const hasHeaders = Object.keys(headers).length > 0;
  const parameters = [{ in: "header", name: "Content-Type", value: "application/json" }];
  const toolkit = provider.toolkitSlug;
  if (toolkit === "resend")
    return {
      endpoint: "https://api.resend.com/emails",
      parameters: [
        ...parameters,
        { in: "header", name: "Idempotency-Key", value: message.idempotencyKey },
      ],
      body: {
        from: provider.fromEmail,
        to: [to],
        subject,
        ...(html ? { html } : {}),
        ...(text ? { text } : {}),
        reply_to: replyTo,
        ...(hasHeaders ? { headers } : {}),
      },
    };
  if (toolkit === "postmark")
    return {
      endpoint: "https://api.postmarkapp.com/email",
      parameters,
      body: {
        From: provider.fromEmail,
        To: to,
        Subject: subject,
        ...(html ? { HtmlBody: html } : {}),
        ...(text ? { TextBody: text } : {}),
        ReplyTo: replyTo,
        MessageStream: marketing
          ? provider.providerConfig?.broadcastStream || "broadcast"
          : provider.providerConfig?.transactionalStream || "outbound",
        ...(hasHeaders
          ? { Headers: Object.entries(headers).map(([Name, Value]) => ({ Name, Value })) }
          : {}),
      },
    };
  if (toolkit === "sendgrid")
    return {
      endpoint: "https://api.sendgrid.com/v3/mail/send",
      parameters,
      body: {
        personalizations: [{ to: [{ email: to }] }],
        from: { email: provider.fromEmail },
        reply_to: { email: replyTo },
        subject,
        content: [
          ...(text ? [{ type: "text/plain", value: text }] : []),
          ...(html ? [{ type: "text/html", value: html }] : []),
        ],
        ...(hasHeaders ? { headers } : {}),
        tracking_settings: {
          click_tracking: { enable: false, enable_text: false },
          open_tracking: { enable: false },
        },
      },
    };
  if (toolkit === "brevo")
    return {
      endpoint: "https://api.brevo.com/v3/smtp/email",
      parameters,
      body: {
        sender: { email: provider.fromEmail },
        to: [{ email: to }],
        subject,
        ...(html ? { htmlContent: html } : {}),
        ...(text ? { textContent: text } : {}),
        replyTo: { email: replyTo },
        headers: { ...headers, idempotencyKey: message.idempotencyKey },
      },
    };
  if (toolkit === "loops_so") {
    if (marketing) {
      throw Object.assign(
        new Error(
          "Loops transactional templates do not support one-click List-Unsubscribe headers required for marketing broadcasts and automations. Use Resend, Postmark, SendGrid, or Brevo for marketing sends, or sync opted-in contacts into Loops workflows.",
        ),
        { code: "CUSTOMER_PROVIDER_MARKETING_UNSUPPORTED", statusCode: 422 },
      );
    }
    const transactionalId =
      typeof provider.providerConfig?.transactionalId === "string"
        ? provider.providerConfig.transactionalId.trim()
        : "";
    if (!transactionalId) {
      throw Object.assign(
        new Error("Loops transactional template ID is required before sending."),
        { code: "CUSTOMER_PROVIDER_CONFIG_INVALID", statusCode: 409 },
      );
    }
    return {
      endpoint: "https://app.loops.so/api/v1/transactional",
      parameters: [
        ...parameters,
        { in: "header", name: "Idempotency-Key", value: message.idempotencyKey },
        { in: "header", name: "User-Agent", value: "Waitlyze/1.0" },
      ],
      body: {
        transactionalId,
        email: to,
        addToAudience: false,
        dataVariables: platformMessageVariables({ subject, text, html, replyTo }),
      },
    };
  }
  throw Object.assign(new Error("Unsupported customer email provider."), {
    code: "CUSTOMER_PROVIDER_UNSUPPORTED",
  });
}

export async function sendCustomerEmail(db, provider, message) {
  // Legacy direct Resend connections keep working while customers adopt Composio.
  if (!provider.connectedAccountId) {
    if (provider.provider !== "RESEND") throw new Error("A customer connection is required.");
    return new Resend(provider.apiKey).emails.send(
      {
        from: provider.fromEmail,
        to: message.to,
        subject: message.subject,
        html: message.html,
        ...(message.text ? { text: message.text } : {}),
        replyTo: provider.replyTo || provider.fromEmail,
        ...(message.headers ? { headers: message.headers } : {}),
      },
      { idempotencyKey: message.idempotencyKey },
    );
  }
  const isIdempotent = IDEMPOTENT_TOOLKITS.has(provider.toolkitSlug);
  const key = createHash("sha256")
    .update(`${provider.workspaceId}:${message.idempotencyKey || randomUUID()}`)
    .digest("hex");
  const eventKey = `customer-email-receipt:${key}`;
  const prior = await db.outboxEvent.findUnique({ where: { eventKey } });
  if (prior?.providerMessageId) return { data: { id: prior.providerMessageId } };
  if (prior) {
    const priorToolkit =
      prior.payload && typeof prior.payload === "object" ? prior.payload.toolkitSlug : null;
    const priorAccountId =
      prior.payload && typeof prior.payload === "object" ? prior.payload.connectedAccountId : null;
    const withinWindow =
      prior.createdAt instanceof Date &&
      Date.now() - prior.createdAt.getTime() < IDEMPOTENCY_WINDOW_MS;
    if (
      !isIdempotent ||
      priorToolkit !== provider.toolkitSlug ||
      priorAccountId !== provider.connectedAccountId ||
      !withinWindow
    ) {
      throw uncertain();
    }
  }
  // Resolve the client and prepare the request before reserving a send receipt
  // so local configuration errors never strand an unresolved receipt row.
  const composio = getComposio();
  const proxyRequest = {
    userId: provider.workspaceId,
    connectedAccountId: provider.connectedAccountId,
    method: "POST",
    ...customerEmailRequest(provider, { ...message, idempotencyKey: key }),
  };
  if (!prior) {
    try {
      // FAILED is deliberately outside dispatch selection; this row is a send
      // receipt, not a queued event. A lost HTTP response must not cause duplicates
      // on providers without native idempotency (Postmark, SendGrid, and Brevo).
      await db.outboxEvent.create({
        data: {
          eventKey,
          type: "CUSTOMER_EMAIL_SEND_RECEIPT",
          status: "FAILED",
          lastErrorCode: "DELIVERY_IN_PROGRESS",
          payload: {
            toolkitSlug: provider.toolkitSlug,
            connectedAccountId: provider.connectedAccountId,
          },
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        if (isIdempotent) {
          throw Object.assign(new Error("Customer email request is already in progress."), {
            code: "concurrent_idempotent_requests",
            statusCode: 409,
          });
        }
        throw uncertain();
      }
      throw error;
    }
  }
  let response;
  try {
    response = await composio.tools.proxyExecute(proxyRequest, {
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    if (isIdempotent) {
      throw Object.assign(new Error("Customer email provider could not be reached."), {
        code: "EMAIL_PROVIDER_UNREACHABLE",
        statusCode: 503,
      });
    }
    throw uncertain();
  }
  const status = Number(response.status);
  const data = response.data;
  const resendConcurrent =
    provider.toolkitSlug === "resend" &&
    status === 409 &&
    (data?.name === "concurrent_idempotent_requests" || /concurrent/i.test(data?.message || ""));
  if (resendConcurrent) {
    throw Object.assign(new Error("Customer email request is already in progress."), {
      code: "concurrent_idempotent_requests",
      statusCode: 409,
    });
  }
  const duplicate =
    provider.toolkitSlug === "loops_so" &&
    status === 409 &&
    /already been processed/i.test(data?.message || "");
  if (!duplicate && (status < 200 || status >= 300 || data?.ErrorCode || data?.success === false)) {
    if (status >= 400 && status < 500) {
      await db.outboxEvent.deleteMany({ where: { eventKey, providerMessageId: null } });
    } else if (status >= 500 && isIdempotent) {
      throw Object.assign(new Error("Customer email provider returned a temporary error."), {
        code: `CUSTOMER_EMAIL_HTTP_${status}`,
        statusCode: status,
      });
    } else {
      throw uncertain();
    }
    throw Object.assign(new Error("Customer email provider rejected the message."), {
      code: `CUSTOMER_EMAIL_HTTP_${status}`,
      statusCode: status,
    });
  }
  const headers = response.headers || {};
  const messageIdHeader = Object.entries(headers).find(
    ([headerName]) => headerName.toLowerCase() === "x-message-id",
  )?.[1];
  const id = duplicate
    ? `loops-deduplicated:${key}`
    : data?.id ||
      data?.emailId ||
      data?.MessageID ||
      data?.messageId ||
      messageIdHeader ||
      (provider.toolkitSlug === "sendgrid" && status === 202 ? `sendgrid-accepted:${key}` : null);
  if (!id) throw uncertain();
  await db.outboxEvent.update({
    where: { eventKey },
    data: {
      providerMessageId: String(id),
      status: "DELIVERED",
      processedAt: new Date(),
      lastErrorCode: null,
    },
  });
  return { data: { id: String(id) } };
}

export function createWorkspaceEmailSender({ db }) {
  const resolvedSenders = new Map();
  return async (message) => {
    const key = JSON.stringify([message.workspaceId ?? null, message.waitListId ?? null]);
    let sender = resolvedSenders.get(key);
    if (!sender) {
      sender = resolveEmailSender(db, {
        workspaceId: message.workspaceId,
        waitListId: message.waitListId,
      }).catch((error) => {
        resolvedSenders.delete(key);
        throw error;
      });
      resolvedSenders.set(key, sender);
    }
    return sendCustomerEmail(db, await sender, message);
  };
}
