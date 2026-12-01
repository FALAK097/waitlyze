import { isUniqueConstraintError, parseJsonStringArray } from "@/lib/db/sqlite-helpers.mjs";

import { queueComposioActions } from "./composio-actions.mjs";
import { CHAT_TRIGGERS } from "./integration-triggers.mjs";
import { decryptIntegrationSecret } from "./secrets.mjs";

export const CHAT_PROVIDERS = Object.freeze([
  "SLACK",
  "DISCORD",
  "TEAMS",
  "GOOGLE_CHAT",
  "TELEGRAM",
]);

export const CHAT_PROVIDER_LABELS = Object.freeze({
  SLACK: "Slack",
  DISCORD: "Discord",
  TEAMS: "Microsoft Teams",
  GOOGLE_CHAT: "Google Chat",
  TELEGRAM: "Telegram",
});

export { CHAT_TRIGGERS };

export function validChatTriggers(triggers) {
  return (
    Array.isArray(triggers) &&
    triggers.length > 0 &&
    triggers.length <= CHAT_TRIGGERS.length &&
    new Set(triggers).size === triggers.length &&
    triggers.every((trigger) => CHAT_TRIGGERS.includes(trigger))
  );
}

export function isSupportedChatProvider(value) {
  return CHAT_PROVIDERS.includes(value);
}

export function parseChatProvider(raw) {
  const normalized = String(raw || "")
    .trim()
    .toUpperCase()
    .replaceAll("-", "_");
  if (normalized === "MICROSOFT_TEAMS") return "TEAMS";
  return isSupportedChatProvider(normalized) ? normalized : null;
}

function isValidTeamsEndpoint(url) {
  const host = url.hostname.toLowerCase();
  if (
    (host === "webhook.office.com" ||
      host.endsWith(".webhook.office.com") ||
      host === "outlook.office.com" ||
      host === "outlook.office365.com") &&
    /^\/webhookb2\/[A-Za-z0-9@._-]+\/IncomingWebhook\/[A-Za-z0-9/_-]+$/.test(url.pathname)
  ) {
    return true;
  }
  if (
    host.endsWith(".logic.azure.com") &&
    /^\/workflows\/[A-Za-z0-9-]+\/triggers\/manual\/paths\/invoke$/.test(url.pathname) &&
    Boolean(url.searchParams.get("sig"))
  ) {
    return true;
  }
  if (
    host.endsWith(".environment.api.powerplatform.com") &&
    /^\/powerautomate\/automations\/direct\/workflows\/[A-Za-z0-9-]+\/triggers\/manual\/paths\/invoke$/.test(
      url.pathname,
    ) &&
    Boolean(url.searchParams.get("sig"))
  ) {
    return true;
  }
  return false;
}

function isValidGoogleChatEndpoint(url) {
  return (
    url.hostname === "chat.googleapis.com" &&
    /^\/v1\/spaces\/[A-Za-z0-9_-]+\/messages$/.test(url.pathname) &&
    Boolean(url.searchParams.get("key")) &&
    Boolean(url.searchParams.get("token"))
  );
}

function isValidTelegramEndpoint(url) {
  if (url.hostname !== "api.telegram.org") return false;
  if (!/^\/bot\d+:[A-Za-z0-9_-]{20,120}\/sendMessage$/.test(url.pathname)) return false;
  const chatId = url.searchParams.get("chat_id") || "";
  if (!/^(?:-?\d{4,24}|@[A-Za-z0-9_]{5,64})$/.test(chatId)) return false;
  const threadId = url.searchParams.get("message_thread_id");
  if (threadId !== null && !/^\d{1,12}$/.test(threadId)) return false;
  for (const key of url.searchParams.keys()) {
    if (key !== "chat_id" && key !== "message_thread_id") return false;
  }
  return true;
}

export function validateChatWebhookUrl(provider, value) {
  if (typeof value !== "string" || !value.trim() || value.length > 2048 || /[\r\n\s]/.test(value))
    return { error: "Enter the incoming-webhook URL." };
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return { error: "Enter a valid https webhook URL." };
  }
  if (
    url.protocol !== "https:" ||
    (url.port && url.port !== "443") ||
    url.username ||
    url.password ||
    url.hash
  ) {
    return {
      error: `Enter an official ${CHAT_PROVIDER_LABELS[provider] || "notification"} HTTPS URL.`,
    };
  }

  if (provider === "SLACK") {
    if (
      url.hostname !== "hooks.slack.com" ||
      !/^\/services\/[A-Za-z0-9/_-]+$/.test(url.pathname) ||
      url.search
    ) {
      return { error: "Enter an official Slack webhook URL." };
    }
    return { url: url.toString() };
  }

  if (provider === "DISCORD") {
    const allowedHosts = new Set(["discord.com", "discordapp.com", "ptb.discord.com"]);
    const threadId = url.searchParams.get("thread_id");
    const extraParams = [...url.searchParams.keys()].some((key) => key !== "thread_id");
    if (
      !allowedHosts.has(url.hostname) ||
      !/^\/api\/(?:v\d+\/)?webhooks\/\d+\/[A-Za-z0-9_-]+$/.test(url.pathname) ||
      extraParams ||
      (threadId !== null && !/^\d+$/.test(threadId))
    ) {
      return { error: "Enter an official Discord webhook URL." };
    }
    return { url: url.toString() };
  }

  if (provider === "TEAMS") {
    if (!isValidTeamsEndpoint(url)) {
      return { error: "Enter an official Microsoft Teams incoming webhook or Workflows URL." };
    }
    return { url: url.toString() };
  }

  if (provider === "GOOGLE_CHAT") {
    if (!isValidGoogleChatEndpoint(url)) {
      return { error: "Enter an official Google Chat space webhook URL." };
    }
    return { url: url.toString() };
  }

  if (provider === "TELEGRAM") {
    if (!isValidTelegramEndpoint(url)) {
      return { error: "Enter a valid Telegram bot token and chat ID." };
    }
    return { url: url.toString() };
  }

  return { error: "Unsupported notification provider." };
}

async function postJson(url, payload, { fetchFn = fetch } = {}) {
  const response = await fetchFn(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw Object.assign(new Error(`Chat webhook rejected the message (HTTP ${response.status}).`), {
      code: `HTTP_${response.status}`,
    });
  }
  return true;
}

/** Posts plain text to a Slack incoming webhook. The URL is never logged. */
export function postSlackMessage(webhookUrl, text, options) {
  return postJson(webhookUrl, { text: String(text).slice(0, 2000) }, options);
}

/** Posts plain text to a Discord webhook. The URL is never logged. */
export function postDiscordMessage(webhookUrl, text, options) {
  return postJson(
    webhookUrl,
    { content: String(text).slice(0, 2000), allowed_mentions: { parse: [] } },
    options,
  );
}

/** Posts an Adaptive Card + text message compatible with Teams Connectors and Workflows. */
export function postTeamsMessage(webhookUrl, text, options) {
  const message = String(text).slice(0, 2000);
  return postJson(
    webhookUrl,
    {
      type: "message",
      text: message,
      attachments: [
        {
          contentType: "application/vnd.microsoft.card.adaptive",
          content: {
            $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
            type: "AdaptiveCard",
            version: "1.4",
            body: [{ type: "TextBlock", text: message, wrap: true }],
          },
        },
      ],
    },
    options,
  );
}

/** Posts plain text to a Google Chat space incoming webhook. */
export function postGoogleChatMessage(webhookUrl, text, options) {
  return postJson(webhookUrl, { text: String(text).slice(0, 2000) }, options);
}

/** Posts plain text to a Telegram chat/channel via the Bot API without query params on wire. */
export function postTelegramMessage(webhookUrl, text, options) {
  const parsed = new URL(webhookUrl);
  const chatId = parsed.searchParams.get("chat_id");
  const threadId = parsed.searchParams.get("message_thread_id");
  const endpoint = `${parsed.origin}${parsed.pathname}`;
  return postJson(
    endpoint,
    {
      chat_id: chatId,
      text: String(text).slice(0, 2000),
      disable_web_page_preview: true,
      ...(threadId ? { message_thread_id: Number(threadId) } : {}),
    },
    options,
  );
}

const postByProvider = Object.freeze({
  SLACK: postSlackMessage,
  DISCORD: postDiscordMessage,
  TEAMS: postTeamsMessage,
  GOOGLE_CHAT: postGoogleChatMessage,
  TELEGRAM: postTelegramMessage,
});

export function postChatNotification(provider, webhookUrl, text, options) {
  const post = postByProvider[provider];
  if (!post) throw new TypeError("Unsupported chat notification provider.");
  const sanitized = String(text).replaceAll("@", "＠");
  const message =
    provider === "SLACK"
      ? sanitized.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
      : sanitized;
  return post(webhookUrl, message, options);
}

/**
 * Best-effort fan-out of a milestone line to every CONNECTED chat channel on
 * the waitlist. Failures mark the channel NEEDS_ATTENTION but never throw -
 * callers treat chat as a courtesy copy, not a delivery guarantee.
 */
export async function notifyChatChannels(db, waitListId, text, trigger = "MILESTONE_COUNTS") {
  if (!waitListId || !text || !CHAT_TRIGGERS.includes(trigger)) return { sent: 0, eligible: 0 };
  const rows = await db.waitlistNotificationChannel.findMany({
    where: { waitListId, status: "CONNECTED" },
    select: {
      id: true,
      provider: true,
      status: true,
      triggers: true,
      secretCiphertext: true,
      secretIv: true,
      secretTag: true,
    },
  });
  const channels = rows.filter((row) =>
    parseJsonStringArray(row.triggers, [CHAT_TRIGGERS[0]]).includes(trigger),
  );
  const deliveries = await Promise.all(
    channels.map(async (record) => {
      if (record.status !== "CONNECTED" || !postByProvider[record.provider]) return false;
      try {
        const url = decryptIntegrationSecret(record);
        const validated = validateChatWebhookUrl(record.provider, url);
        if (validated.error)
          throw Object.assign(new Error("Invalid chat webhook"), { code: "INVALID_WEBHOOK" });
        await postChatNotification(record.provider, validated.url, text);
        return true;
      } catch (error) {
        await db.waitlistNotificationChannel
          .updateMany({
            where: {
              id: record.id,
              status: "CONNECTED",
              secretCiphertext: record.secretCiphertext,
              secretIv: record.secretIv,
              secretTag: record.secretTag,
            },
            data: {
              status: "NEEDS_ATTENTION",
              lastErrorCode: error?.code || "DELIVERY_FAILED",
            },
          })
          .catch(() => null);
      }
      return false;
    }),
  );
  return { sent: deliveries.filter(Boolean).length, eligible: channels.length };
}

// Queue only when a connected channel has opted into this trigger. Callers
// enqueue after their core transaction commits: chat failures never roll back
// verified signups, referral points, or rewards.
export async function queueChatNotification(db, { waitListId, trigger, eventKey, payload }) {
  if (!CHAT_TRIGGERS.includes(trigger)) throw new TypeError("Unknown chat trigger.");
  let composioQueued = false;
  try {
    composioQueued = await queueComposioActions(db, { waitListId, trigger, eventKey, payload });
  } catch {
    console.error("Composio action enqueue failed.");
  }
  const rows = await db.waitlistNotificationChannel.findMany({
    where: { waitListId, status: "CONNECTED" },
    select: { triggers: true },
  });
  const hasEligible = rows.some((row) =>
    parseJsonStringArray(row.triggers, [CHAT_TRIGGERS[0]]).includes(trigger),
  );
  if (!hasEligible) return composioQueued;
  try {
    await db.outboxEvent.create({
      data: {
        eventKey: `chat:${eventKey}`,
        type: "CHAT_NOTIFICATION_REQUESTED",
        waitListId,
        payload: { ...payload, trigger },
      },
    });
    return true;
  } catch (error) {
    if (isUniqueConstraintError(error)) return false;
    throw error;
  }
}

export async function queueVerifiedChatNotifications(db, { waitListId, signUpId, unlocks = [] }) {
  const notifications = [
    ...(signUpId
      ? [
          {
            waitListId,
            trigger: "VERIFIED_SIGNUP",
            eventKey: `verified:${signUpId}`,
            payload: { signUpId },
          },
        ]
      : []),
    ...unlocks.map(({ referrerId, count, reward }) => ({
      waitListId,
      trigger: "REWARD_TIER_UNLOCKED",
      eventKey: `reward:${waitListId}:${referrerId}:${count}`,
      payload: { signUpId: referrerId, count, reward },
    })),
  ];
  await Promise.all(
    notifications.map(async (notification) => {
      try {
        await queueChatNotification(db, notification);
      } catch (error) {
        console.error("Chat notification enqueue failed", error?.message || "unknown error");
      }
    }),
  );
}

export async function deliverChatNotification(db, event) {
  const { trigger, signUpId, count, reward } = event.payload || {};
  if (!CHAT_TRIGGERS.includes(trigger)) throw new TypeError("Unknown chat trigger.");
  const waitList = await db.waitList.findUnique({
    where: { id: event.waitListId },
    select: { name: true, status: true },
  });
  if (!waitList || waitList.status !== "PUBLISHED") return { sent: 0, eligible: 0 };
  const name = String(waitList.name || "Your waitlist")
    .replace(/[\r\n]+/g, " ")
    .slice(0, 100);
  let text;
  if (trigger === "MILESTONE_COUNTS" && [1, 10, 100, 1000].includes(count))
    text = `${name} just hit ${count} signup${count === 1 ? "" : "s"}.`;
  if (trigger === "VERIFIED_SIGNUP" && typeof signUpId === "string") {
    const signup = await db.signUp.findFirst({
      where: { id: signUpId, waitListId: event.waitListId, verifiedAt: { not: null } },
      select: { id: true },
    });
    if (signup) text = `A subscriber confirmed their spot on ${name}.`;
  }
  if (
    trigger === "REWARD_TIER_UNLOCKED" &&
    typeof signUpId === "string" &&
    Number.isInteger(count) &&
    typeof reward === "string"
  ) {
    text = `A subscriber unlocked ${reward.replace(/[\r\n]+/g, " ").slice(0, 120)} on ${name} with ${count} verified referrals.`;
  }
  return text ? notifyChatChannels(db, event.waitListId, text, trigger) : { sent: 0, eligible: 0 };
}
