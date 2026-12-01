export const TRANSACTIONAL_API_PROVIDERS = Object.freeze(["POSTMARK", "SENDGRID", "BREVO"]);

export const EMAIL_PROVIDER_LABELS = Object.freeze({
  RESEND: "Resend",
  CLOUDFLARE_EMAIL: "Cloudflare Email",
  POSTMARK: "Postmark",
  SENDGRID: "SendGrid",
  BREVO: "Brevo",
});

export const TRANSACTIONAL_PROVIDER_META = Object.freeze({
  POSTMARK: {
    provider: "POSTMARK",
    slug: "postmark",
    label: "Postmark",
    logo: "/integrations/postmark.svg",
    description: "Send transactional confirmation email from your Postmark server.",
    tokenLabel: "Server API token",
    tokenPlaceholder: "Paste Postmark Server API token",
    hasMessageStream: true,
  },
  SENDGRID: {
    provider: "SENDGRID",
    slug: "sendgrid",
    label: "SendGrid",
    logo: "/integrations/sendgrid.svg",
    description: "Send transactional confirmation email through Twilio SendGrid.",
    tokenLabel: "API key",
    tokenPlaceholder: "SG.…",
    hasMessageStream: false,
  },
  BREVO: {
    provider: "BREVO",
    slug: "brevo",
    label: "Brevo",
    logo: "/integrations/brevo.svg",
    description: "Send transactional confirmation email through Brevo.",
    tokenLabel: "API v3 key",
    tokenPlaceholder: "xkeysib-…",
    hasMessageStream: false,
  },
});

export function parseTransactionalProviderSlug(raw) {
  const normalized = String(raw || "")
    .trim()
    .toUpperCase()
    .replaceAll("-", "_");
  return TRANSACTIONAL_API_PROVIDERS.includes(normalized) ? normalized : null;
}

export function validateTransactionalSenderInput(
  provider,
  { apiToken = "", fromEmail = "", messageStream = "" } = {},
  { requireToken = true } = {},
) {
  const meta = TRANSACTIONAL_PROVIDER_META[provider];
  if (!meta) return { error: "Unknown transactional email provider." };

  const cleanEmail = typeof fromEmail === "string" ? fromEmail.trim() : "";
  if (
    cleanEmail.length > 254 ||
    /[\r\n]/.test(cleanEmail) ||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(cleanEmail)
  ) {
    return { error: "Enter a valid sender email address." };
  }

  const cleanToken = typeof apiToken === "string" ? apiToken.trim() : "";
  if (!cleanToken && requireToken) {
    return { error: `Enter a ${meta.label} ${meta.tokenLabel.toLowerCase()}.` };
  }
  if (cleanToken) {
    if (cleanToken.length < 20 || cleanToken.length > 512 || /\s/.test(cleanToken)) {
      return { error: `Enter a valid ${meta.label} ${meta.tokenLabel.toLowerCase()}.` };
    }
    if (provider === "SENDGRID" && !/^SG\.[A-Za-z0-9._-]{20,500}$/.test(cleanToken)) {
      return { error: "Enter a valid SendGrid API key starting with SG." };
    }
  }

  let cleanStream = null;
  if (provider === "POSTMARK") {
    const rawStream = typeof messageStream === "string" ? messageStream.trim().toLowerCase() : "";
    cleanStream = rawStream || "outbound";
    if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(cleanStream)) {
      return { error: "Enter a valid Postmark message stream ID (for example, outbound)." };
    }
  }

  return {
    fromEmail: cleanEmail,
    apiToken: cleanToken || null,
    providerConfig: provider === "POSTMARK" ? { messageStream: cleanStream } : null,
  };
}

export async function sendTransactionalProviderEmail(
  provider,
  { apiToken, fromEmail, replyTo, messageStream, to, subject, html, text },
  { fetchFn = fetch } = {},
) {
  const meta = TRANSACTIONAL_PROVIDER_META[provider];
  if (!meta) {
    throw Object.assign(new Error("Unsupported transactional email provider."), {
      code: "UNSUPPORTED_EMAIL_PROVIDER",
      statusCode: 400,
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    if (provider === "POSTMARK") {
      const response = await fetchFn("https://api.postmarkapp.com/email", {
        method: "POST",
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-Postmark-Server-Token": apiToken,
        },
        body: JSON.stringify({
          From: fromEmail,
          To: to,
          Subject: subject,
          ...(html ? { HtmlBody: html } : {}),
          ...(text ? { TextBody: text } : {}),
          ...(replyTo ? { ReplyTo: replyTo } : {}),
          MessageStream: messageStream || "outbound",
        }),
      });
      const data = await response.json().catch(() => ({}));
      const messageId = data?.MessageID;
      if (!response.ok || data?.ErrorCode || !messageId) {
        throw Object.assign(new Error("Postmark could not send this transactional email."), {
          code: data?.ErrorCode ? `POSTMARK_${data.ErrorCode}` : `HTTP_${response.status}`,
          statusCode: response.status,
        });
      }
      return { data: { id: String(messageId) } };
    }

    if (provider === "SENDGRID") {
      const content = [
        ...(text ? [{ type: "text/plain", value: text }] : []),
        ...(html ? [{ type: "text/html", value: html }] : []),
      ];
      const response = await fetchFn("https://api.sendgrid.com/v3/mail/send", {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: to }] }],
          from: { email: fromEmail },
          ...(replyTo ? { reply_to: { email: replyTo } } : {}),
          subject,
          content: content.length ? content : [{ type: "text/plain", value: subject }],
        }),
      });
      if (!response.ok) {
        throw Object.assign(new Error("SendGrid could not send this transactional email."), {
          code: `HTTP_${response.status}`,
          statusCode: response.status,
        });
      }
      const messageId = response.headers.get("x-message-id") || `sg_${Date.now()}`;
      return { data: { id: messageId } };
    }

    const response = await fetchFn("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "api-key": apiToken,
      },
      body: JSON.stringify({
        sender: { email: fromEmail },
        to: [{ email: to }],
        ...(replyTo ? { replyTo: { email: replyTo } } : {}),
        subject,
        ...(html ? { htmlContent: html } : {}),
        ...(text ? { textContent: text } : {}),
      }),
    });
    const data = await response.json().catch(() => ({}));
    const messageId = data?.messageId;
    if (!response.ok || !messageId) {
      throw Object.assign(new Error("Brevo could not send this transactional email."), {
        code: data?.code || `HTTP_${response.status}`,
        statusCode: response.status,
      });
    }
    return { data: { id: String(messageId) } };
  } catch (error) {
    if (error.code) throw error;
    throw Object.assign(new Error(`Could not reach ${meta.label}.`), {
      code: error.name === "AbortError" ? "EMAIL_PROVIDER_TIMEOUT" : "EMAIL_PROVIDER_UNREACHABLE",
      statusCode: null,
    });
  } finally {
    clearTimeout(timeout);
  }
}
