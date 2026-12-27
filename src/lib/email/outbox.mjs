import { createHash } from "node:crypto";

import { renderSubscriberVerification } from "../../emails/render.jsx";
import { getWorkspaceEntitlements } from "../billing/plans.mjs";
import { checkFormLifecycle, getPublishedFormConfig } from "../campaigns/form-rules.mjs";
import { getEligibleReferralCounts } from "../campaigns/referral-position.mjs";
import { notifyBroadcastSummary } from "../emails/founder-notifications.mjs";
import {
  inactivityReminderEligible,
  queueInactivityReminders,
} from "../emails/inactivity-reminders.mjs";
import { digest } from "../forms/access.mjs";
import { deliverChatNotification } from "../integrations/chat-notifiers.mjs";
import { deliverComposioAction } from "../integrations/composio-actions.mjs";
import {
  DESTINATION_RECONCILE_EVENT,
  DESTINATION_SYNC_EVENT,
  deliverDestinationSync,
  queueDestinationSync,
} from "../integrations/destination-sync.mjs";
import { decryptIntegrationSecret } from "../integrations/secrets.mjs";
import { getPublishedRewards } from "../referrals/rewards.mjs";
import { dispatchAutomationStep, processAutomationTrigger } from "./automations.mjs";
import { emailBrandFromSnapshot } from "./brand.mjs";
import { queueDueBroadcasts } from "./broadcast-queue.mjs";
import { interpolateEmail, legacyEmailContent, subscriberEmailHtml } from "./composer.mjs";
import { CustomerSenderNotConnectedError } from "./sender-resolution.mjs";
import { applyKnownProviderEvents } from "./suppression.mjs";
import { createUnsubscribeToken } from "./unsubscribe.mjs";
import { interpolateVars, interpolateVarsHtml, resolveSubscriberVars } from "./variables.mjs";

const MAX_ATTEMPTS = 6;
const STALE_LOCK_MS = 5 * 60 * 1000;
const RETRY_BASE_MS = 30 * 1000;
// Signup verification: one inline send, then three retries spaced out. The
// scheduler calls the dispatcher every 5 minutes, so the delays are multiples of that.
const VERIFICATION_MAX_ATTEMPTS = 4;
const VERIFICATION_RETRY_DELAYS_MS = [5, 15, 30].map((minutes) => minutes * 60 * 1000);
const transient = (error) =>
  error?.statusCode === 429 ||
  error?.statusCode >= 500 ||
  (error?.statusCode === 409 && error?.code === "concurrent_idempotent_requests") ||
  (error?.name === "application_error" && error?.statusCode === null) ||
  // Cloudflare Email Sending connection failures (timeout, unreachable, DNS)
  // carry no HTTP status but must stay retryable so verification keeps its
  // remaining attempts instead of failing on the first blip.
  error?.code === "EMAIL_PROVIDER_TIMEOUT" ||
  error?.code === "EMAIL_PROVIDER_UNREACHABLE" ||
  error?.name === "TypeError";
const normalizeEmail = (email) =>
  String(email || "")
    .trim()
    .toLowerCase();

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );
}

function formatReceiptAnswer(item) {
  const val = item?.value;
  if (Array.isArray(val)) {
    if (val.length === 0) return "-";
    if (item?.type === "ranking") {
      return val.map((v, idx) => `${idx + 1}. ${String(v)}`).join("; ");
    }
    if (item?.type === "group" || (val[0] && typeof val[0] === "object" && "values" in val[0])) {
      return val
        .map((row, idx) => {
          const parts = Object.entries(row?.values || {}).map(
            ([k, text]) => `${item?.columns?.find((c) => c.id === k)?.label || k}: ${String(text)}`,
          );
          return `Entry ${idx + 1} (${parts.join("; ")})`;
        })
        .join("; ");
    }
    return val.map((v) => v?.name ?? v).join(", ");
  }
  if (val && typeof val === "object") {
    return val.name || val.url || "Attachment";
  }
  return val == null || val === "" ? "-" : String(val);
}

function broadcastHtml({ campaignName, previewText, body, unsubscribeUrl }) {
  const paragraphs = escapeHtml(body)
    .split(/\n{2,}/)
    .map((text) => `<p>${text.replaceAll("\n", "<br>")}</p>`)
    .join("");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(campaignName)}</title><body style="margin:0;background:#f5f5f1;color:#191919;font:16px/1.6 Arial,sans-serif"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(previewText)}</div><main style="max-width:600px;margin:32px auto;padding:32px;background:#fff;border:1px solid #e8e8e2;border-radius:16px"><p style="margin:0 0 24px;color:#70706a;font-size:13px">${escapeHtml(campaignName)}</p>${paragraphs}<hr style="border:0;border-top:1px solid #e8e8e2;margin:32px 0"><p style="color:#70706a;font-size:13px">You’re receiving this because you opted in to updates about this waitlist.</p><p style="font-size:13px"><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe from updates</a></p></main></body></html>`;
}

async function finishBroadcastIfReady(db, broadcastId, now) {
  // Existence probe instead of COUNT(*): this runs after every recipient event
  // and must stay O(1) instead of scanning the remaining pending index range.
  const active = await db.broadcastRecipient.findFirst({
    where: { broadcastId, status: { in: ["PENDING", "PROCESSING"] } },
    select: { id: true },
  });
  if (active) return;
  const [delivered, failed, skipped, canceled] = await Promise.all([
    db.broadcastRecipient.count({ where: { broadcastId, status: "DELIVERED" } }),
    db.broadcastRecipient.count({ where: { broadcastId, status: "FAILED" } }),
    db.broadcastRecipient.count({ where: { broadcastId, status: "SKIPPED" } }),
    db.broadcastRecipient.count({ where: { broadcastId, status: "CANCELED" } }),
  ]);
  const status =
    canceled && !delivered && !failed && !skipped
      ? "CANCELED"
      : delivered
        ? "SENT"
        : canceled
          ? "CANCELED"
          : "FAILED";
  const transitioned = await db.marketingBroadcast.updateMany({
    where: { id: broadcastId, status: "SENDING" },
    data: { status, sentAt: now },
  });
  // Only the caller that flips the broadcast out of SENDING reports the result,
  // so one send produces exactly one delivery summary to the workspace owners.
  if (transitioned.count === 1) {
    try {
      await notifyBroadcastSummary(db, broadcastId);
    } catch (error) {
      console.error("Broadcast summary notice failed", error?.message || "unknown error");
    }
  }
}

async function dispatchBroadcast(db, event, payload, send, now, attempt, result, canSendMarketing) {
  if (typeof payload?.broadcastId !== "string" || typeof payload?.recipientId !== "string") {
    await db.outboxEvent.update({
      where: { id: event.id },
      data: {
        status: "FAILED",
        processedAt: now,
        lockedAt: null,
        payload: {},
        lastErrorCode: "INVALID_BROADCAST_EVENT",
      },
    });
    result.failed++;
    return;
  }

  const claimedRecipient = await db.broadcastRecipient.updateMany({
    where: {
      id: payload.recipientId,
      broadcastId: payload.broadcastId,
      status: { in: ["PENDING", "PROCESSING"] },
      broadcast: { status: "SENDING" },
    },
    data: { status: "PROCESSING", lastErrorCode: null },
  });
  const recipient =
    claimedRecipient.count === 1
      ? await db.broadcastRecipient.findUnique({
          where: { id: payload.recipientId },
          include: {
            signUp: true,
            broadcast: {
              include: {
                waitList: {
                  select: {
                    id: true,
                    name: true,
                    status: true,
                    workspaceId: true,
                    templateSnapshot: true,
                  },
                },
              },
            },
          },
        })
      : null;
  if (!recipient) {
    await db.outboxEvent.update({
      where: { id: event.id },
      data: {
        status: "FAILED",
        processedAt: now,
        lockedAt: null,
        payload: { broadcastId: payload.broadcastId, recipientId: payload.recipientId },
        lastErrorCode: "BROADCAST_CANCELED",
      },
    });
    result.skipped++;
    return;
  }

  const { broadcast, signUp } = recipient;
  const waitList = broadcast.waitList;
  if (!(await canSendMarketing(waitList.workspaceId))) {
    await db.$transaction([
      db.broadcastRecipient.update({
        where: { id: recipient.id },
        data: { status: "SKIPPED", lastErrorCode: "PLAN_REQUIRES_PRO" },
      }),
      db.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: "FAILED",
          processedAt: now,
          lockedAt: null,
          payload: { broadcastId: broadcast.id, recipientId: recipient.id },
          lastErrorCode: "PLAN_REQUIRES_PRO",
        },
      }),
    ]);
    result.skipped++;
    await finishBroadcastIfReady(db, broadcast.id, now);
    return;
  }
  const emailNormalized = normalizeEmail(signUp.emailNormalized || signUp.email);
  const suppressed =
    waitList.workspaceId &&
    (await db.emailSuppression.findUnique({
      where: {
        workspaceId_emailNormalized: { workspaceId: waitList.workspaceId, emailNormalized },
      },
    }));
  if (
    waitList.status !== "PUBLISHED" ||
    !signUp.verifiedAt ||
    !signUp.marketingConsentAt ||
    signUp.marketingUnsubscribedAt ||
    suppressed ||
    emailNormalized !== recipient.emailNormalized
  ) {
    const errorCode = suppressed
      ? "RECIPIENT_SUPPRESSED"
      : signUp.marketingUnsubscribedAt
        ? "RECIPIENT_UNSUBSCRIBED"
        : "RECIPIENT_NOT_ELIGIBLE";
    await db.$transaction([
      db.broadcastRecipient.update({
        where: { id: recipient.id },
        data: { status: "SKIPPED", lastErrorCode: errorCode },
      }),
      db.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: "FAILED",
          processedAt: now,
          lockedAt: null,
          payload: { broadcastId: broadcast.id, recipientId: recipient.id },
          lastErrorCode: errorCode,
        },
      }),
    ]);
    result.skipped++;
    await finishBroadcastIfReady(db, broadcast.id, now);
    return;
  }

  const token = createUnsubscribeToken(signUp.id, waitList.id);
  const unsubscribeUrl = `${String(process.env.BETTER_AUTH_URL || "").replace(/\/$/, "")}/api/email/unsubscribe?token=${encodeURIComponent(token)}`;
  // Per-recipient variables were snapshotted server-side at queue time
  // (position, referral link, points). Older rows without a snapshot fall
  // back to name + waitlist derived live from the signup.
  const snapshot = recipient.vars && typeof recipient.vars === "object" ? recipient.vars : null;
  const vars = snapshot
    ? { ...snapshot, waitlist: waitList.name || snapshot.waitlist || "the waitlist" }
    : resolveSubscriberVars({ waitlist: waitList, signup: signUp });
  const subject = interpolateVars(broadcast.subject, vars);
  const previewText = interpolateVars(broadcast.previewText, vars);
  try {
    const response = await send({
      to: recipient.email,
      subject,
      html: broadcast.renderedHtml
        ? subscriberEmailHtml({
            name: waitList.name || "Waitlist",
            content: interpolateVarsHtml(broadcast.renderedHtml, vars),
            previewText,
            unsubscribeUrl,
            brand: emailBrandFromSnapshot(waitList.templateSnapshot),
          })
        : broadcastHtml({
            campaignName: waitList.name || "Waitlist",
            previewText,
            body: interpolateVars(broadcast.body, vars),
            unsubscribeUrl,
          }),
      text: broadcast.renderedText
        ? `${interpolateVars(broadcast.renderedText, vars).trim()}\n\nUnsubscribe: ${unsubscribeUrl}`
        : undefined,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
      idempotencyKey: event.eventKey,
      workspaceId: waitList.workspaceId,
      waitListId: waitList.id,
    });
    if (response?.error) throw response.error;
    const providerMessageId = response?.data?.id || response?.id;
    if (!providerMessageId)
      throw Object.assign(new Error("Provider accepted no message id"), {
        code: "MISSING_PROVIDER_ID",
      });
    await db.$transaction([
      db.broadcastRecipient.update({
        where: { id: recipient.id },
        data: { status: "DELIVERED", providerMessageId, deliveredAt: now, lastErrorCode: null },
      }),
      db.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: "DELIVERED",
          providerMessageId,
          processedAt: now,
          lockedAt: null,
          payload: { broadcastId: broadcast.id, recipientId: recipient.id },
          lastErrorCode: null,
        },
      }),
    ]);
    result.accepted++;
    try {
      await applyKnownProviderEvents(db, providerMessageId, waitList.workspaceId, recipient.email);
    } catch (error) {
      console.error(
        "Could not apply provider suppression event:",
        error?.message || "unknown error",
      );
    }
  } catch (error) {
    const code =
      String(error?.code || error?.name || "PROVIDER_ERROR")
        .replace(/[^A-Za-z0-9_.-]/g, "")
        .slice(0, 80) || "PROVIDER_ERROR";
    const currentBroadcast = await db.marketingBroadcast.findUnique({
      where: { id: broadcast.id },
      select: { status: true },
    });
    const isTransient = transient(error);
    const canRetry =
      currentBroadcast?.status === "SENDING" && isTransient && attempt < MAX_ATTEMPTS;
    const delay = Math.min(RETRY_BASE_MS * 2 ** Math.min(attempt - 1, 6), 60 * 60 * 1000);
    await db.$transaction([
      db.broadcastRecipient.update({
        where: { id: recipient.id },
        data: {
          status: canRetry
            ? "PENDING"
            : currentBroadcast?.status === "CANCELED"
              ? "CANCELED"
              : "FAILED",
          lastErrorCode: code,
        },
      }),
      db.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: canRetry ? "PENDING" : "FAILED",
          availableAt: canRetry ? new Date(now.getTime() + delay) : now,
          processedAt: canRetry ? null : now,
          lockedAt: null,
          payload: { broadcastId: broadcast.id, recipientId: recipient.id },
          lastErrorCode: code,
        },
      }),
    ]);
    if (canRetry) result.retried++;
    else {
      result.failed++;
      if (currentBroadcast?.status === "SENDING" && isTransient && attempt >= MAX_ATTEMPTS)
        result.exhausted++;
    }
  }
  await finishBroadcastIfReady(db, broadcast.id, now);
}

function offboardVars({ waitList, signup }) {
  const base = String(process.env.BETTER_AUTH_URL || "").replace(/\/$/, "");
  const pageUrl = waitList.publicSlug ? `${base}/w/${waitList.publicSlug}` : "";
  return {
    waitlist: waitList.name || "Your Project",
    waitlist_url: pageUrl,
    email: signup.email,
    reason: "You were removed from marketing updates for this waitlist.",
    // Position is deliberately blank: per-recipient rank lookups each scan the
    // whole list and do not scale inside bulk sends. The row (and its real
    // position) is untouched by the offboard itself.
    position: "",
    referral_link:
      pageUrl && waitList.showReferrals && signup.referralCode
        ? `${pageUrl}?r=${encodeURIComponent(signup.referralCode)}`
        : "",
    referral_count: "",
    rewards: "",
    expiry_time: "",
    feedback_link: "",
    total_signups: "",
  };
}

// Goodbye email for bulk offboard. Unlike broadcasts this send must go through
// even though the recipient just unsubscribed - the unsubscribe is the reason
// for the email. Suppression-list hits and missing rows/templates still skip.
async function dispatchOffboard(db, event, send, now, attempt, result) {
  const raw = event.payload && typeof event.payload === "object" ? event.payload : null;
  const signUpId = raw?.signUpId;
  const waitListId = event.waitListId || raw?.waitListId;
  async function fail(code, counted) {
    await db.outboxEvent.update({
      where: { id: event.id },
      data: {
        status: "FAILED",
        processedAt: now,
        lockedAt: null,
        payload: { signUpId, waitListId },
        lastErrorCode: code,
      },
    });
    result[counted]++;
  }
  if (typeof signUpId !== "string" || !signUpId) {
    await fail("INVALID_OFFBOARD_EVENT", "failed");
    return;
  }
  const [signup, waitList] = await Promise.all([
    db.signUp.findUnique({
      where: { id: signUpId },
      select: { id: true, email: true, emailNormalized: true, referralCode: true },
    }),
    typeof waitListId === "string" && waitListId
      ? db.waitList.findUnique({
          where: { id: waitListId },
          select: {
            id: true,
            name: true,
            publicSlug: true,
            showReferrals: true,
            workspaceId: true,
          },
        })
      : null,
  ]);
  if (!signup || !waitList) {
    await fail("SIGNUP_NOT_SENDABLE", "skipped");
    return;
  }
  const template = await db.emailTemplate.findUnique({
    where: { waitListId_type: { waitListId: waitList.id, type: "OFFBOARDING" } },
  });
  if (!template) {
    await fail("OFFBOARD_TEMPLATE_MISSING", "skipped");
    return;
  }
  const suppressed =
    waitList.workspaceId &&
    (await db.emailSuppression.findUnique({
      where: {
        workspaceId_emailNormalized: {
          workspaceId: waitList.workspaceId,
          emailNormalized: normalizeEmail(signup.emailNormalized || signup.email),
        },
      },
    }));
  if (suppressed) {
    await fail("RECIPIENT_SUPPRESSED", "skipped");
    return;
  }
  const vars = offboardVars({ waitList, signup });
  const subject = interpolateVars(template.subject, vars);
  const previewText = interpolateVars(template.previewText, vars);
  const html = template.renderedHtml
    ? subscriberEmailHtml({
        name: waitList.name || "Waitlist",
        content: interpolateEmail(template.renderedHtml, vars),
        previewText,
      })
    : subscriberEmailHtml({
        name: waitList.name || "Waitlist",
        content: legacyEmailContent({
          header: interpolateVars(template.header, vars),
          subHeader: interpolateVars(template.subHeader, vars),
          mainBody: interpolateVars(template.mainBody, vars),
          subBody: interpolateVars(template.subBody, vars),
        }),
        previewText,
      });
  const text = template.renderedText
    ? interpolateVars(template.renderedText, vars)
    : interpolateVars(template.mainBody, vars) || undefined;
  try {
    const response = await send({
      to: signup.email,
      subject,
      html,
      text,
      idempotencyKey: event.eventKey,
      workspaceId: waitList.workspaceId,
      waitListId: waitList.id,
    });
    if (response?.error) throw response.error;
    const providerMessageId = response?.data?.id || response?.id;
    if (!providerMessageId)
      throw Object.assign(new Error("Provider accepted no message id"), {
        code: "MISSING_PROVIDER_ID",
      });
    await db.outboxEvent.update({
      where: { id: event.id },
      data: {
        status: "DELIVERED",
        providerMessageId,
        processedAt: now,
        lockedAt: null,
        payload: { signUpId, waitListId: waitList.id },
        lastErrorCode: null,
      },
    });
    result.accepted++;
    try {
      await applyKnownProviderEvents(
        db,
        providerMessageId,
        waitList.workspaceId,
        signup.emailNormalized || signup.email,
      );
    } catch (error) {
      console.error(
        "Could not apply provider suppression event:",
        error?.message || "unknown error",
      );
    }
  } catch (error) {
    const code =
      String(error?.code || error?.name || "PROVIDER_ERROR")
        .replace(/[^A-Za-z0-9_.-]/g, "")
        .slice(0, 80) || "PROVIDER_ERROR";
    const isTransient = transient(error);
    const canRetry = isTransient && attempt < MAX_ATTEMPTS;
    const delay = Math.min(RETRY_BASE_MS * 2 ** Math.min(attempt - 1, 6), 60 * 60 * 1000);
    await db.outboxEvent.update({
      where: { id: event.id },
      data: {
        status: canRetry ? "PENDING" : "FAILED",
        availableAt: canRetry ? new Date(now.getTime() + delay) : now,
        processedAt: canRetry ? null : now,
        lockedAt: null,
        payload: canRetry ? event.payload : { signUpId, waitListId: waitList.id },
        lastErrorCode: code,
      },
    });
    if (canRetry) result.retried++;
    else {
      result.failed++;
      if (isTransient && attempt >= MAX_ATTEMPTS) result.exhausted++;
    }
  }
}

function safePayload(payload, eventType) {
  if (
    !payload ||
    typeof payload !== "object" ||
    typeof payload.signUpId !== "string" ||
    (eventType !== "FORM_SUBMISSION_RECEIPT_REQUESTED" && typeof payload.token !== "string")
  )
    return null;
  return payload;
}

function reconciliationPayload(payload) {
  if (!payload || typeof payload !== "object") return null;
  const waitListId = typeof payload.waitListId === "string" ? payload.waitListId : "";
  const signupId = typeof payload.signupId === "string" ? payload.signupId : "";
  const kind = typeof payload.kind === "string" ? payload.kind : "signup";
  if (!waitListId || (kind === "signup" && !signupId)) return null;
  return { ...payload, waitListId, ...(signupId ? { signupId } : {}), kind };
}

// Founder notice (us → our users) via the platform sender. No suppression or
// eligibility checks: these recipients are workspace owners, not subscribers.
// Retries mirror the subscriber paths; a missing platform sender requeues so
// a misconfigured inline caller cannot strand a notice.
async function dispatchFounderNotice(db, event, sendPlatform, now, attempt, result) {
  const raw = event.payload && typeof event.payload === "object" ? event.payload : null;
  const to = typeof raw?.to === "string" ? raw.to : "";
  const subject = typeof raw?.subject === "string" ? raw.subject : "";
  const html = typeof raw?.html === "string" ? raw.html : "";
  const text = typeof raw?.text === "string" && raw.text ? raw.text : undefined;
  const idempotencyKey = typeof raw?.idempotencyKey === "string" ? raw.idempotencyKey : undefined;
  async function fail(code, counted) {
    await db.outboxEvent.update({
      where: { id: event.id },
      data: {
        status: "FAILED",
        processedAt: now,
        lockedAt: null,
        lastErrorCode: code,
      },
    });
    result[counted]++;
  }
  if (
    raw?.kind === "form-submission" ||
    raw?.kind === "form-digest" ||
    (String(raw?.kind || "").startsWith("inactivity-") &&
      !(await inactivityReminderEligible(db, event, now)))
  ) {
    await fail("NOTICE_DISABLED_OR_NO_LONGER_ELIGIBLE", "skipped");
    return;
  }
  if (!to || !subject || !html) {
    await fail("INVALID_FOUNDER_NOTICE", "failed");
    return;
  }
  if (typeof sendPlatform !== "function") {
    await db.outboxEvent.update({
      where: { id: event.id },
      data: {
        status: "PENDING",
        availableAt: new Date(now.getTime() + 60 * 1000),
        lockedAt: null,
        lastErrorCode: "PLATFORM_SENDER_UNAVAILABLE",
      },
    });
    result.retried++;
    return;
  }
  try {
    const response = await sendPlatform({
      to,
      subject,
      html,
      text,
      idempotencyKey,
    });
    if (response?.error) throw response.error;
    const providerMessageId = response?.data?.id || response?.id;
    await db.outboxEvent.update({
      where: { id: event.id },
      data: {
        status: "DELIVERED",
        ...(providerMessageId ? { providerMessageId } : {}),
        processedAt: now,
        lockedAt: null,
        lastErrorCode: null,
      },
    });
    result.accepted++;
  } catch (error) {
    const code =
      String(error?.code || error?.name || "PROVIDER_ERROR")
        .replace(/[^A-Za-z0-9_.-]/g, "")
        .slice(0, 80) || "PROVIDER_ERROR";
    const isTransient = transient(error);
    const canRetry = isTransient && attempt < MAX_ATTEMPTS;
    const delay = Math.min(RETRY_BASE_MS * 2 ** Math.min(attempt - 1, 6), 60 * 60 * 1000);
    await db.outboxEvent.update({
      where: { id: event.id },
      data: {
        status: canRetry ? "PENDING" : "FAILED",
        availableAt: canRetry ? new Date(now.getTime() + delay) : now,
        processedAt: canRetry ? null : now,
        lockedAt: null,
        lastErrorCode: code,
      },
    });
    if (canRetry) result.retried++;
    else {
      result.failed++;
      if (isTransient && attempt >= MAX_ATTEMPTS) result.exhausted++;
    }
  }
}

export async function dispatchPendingOutboxEvents(
  db,
  {
    send,
    sendVerification,
    sendPlatform,
    now = new Date(),
    batchSize = 20,
    concurrency = 5,
    chatOnly = false,
    sweepScheduled = true,
    waitListId,
    eventKeys,
  } = {},
) {
  if (typeof send !== "function") throw new TypeError("A provider send function is required.");
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 10)
    throw new TypeError("Outbox concurrency must be between 1 and 10.");
  // Fan out due scheduled broadcasts before claiming send events, so a
  // scheduled send starts within one dispatcher tick of its scheduled time.
  // Skipped for targeted dispatches (eventKeys): those run inline in
  // user-facing requests (signup verification, offboard goodbyes) and must
  // never absorb a broadcast fan-out in their latency path.
  if (!eventKeys && sweepScheduled) {
    try {
      await queueDueBroadcasts(db, now);
      if (!chatOnly) {
        await db.signUp.deleteMany({
          where: { submissionStatus: "PARTIAL", draftExpiresAt: { lte: now } },
        });
        await queueInactivityReminders(db, now);
      }
    } catch (error) {
      console.error("Scheduled broadcast sweep failed:", error?.message || "unknown error");
    }
  }
  const staleBefore = new Date(now.getTime() - STALE_LOCK_MS);
  if (chatOnly) {
    // A crashed process may have posted to the provider before it died.
    // Incoming webhooks have no idempotency key, so never replay a stale
    // PROCESSING chat event. Operators can see the uncertain outcome.
    await db.outboxEvent.updateMany({
      where: {
        type: "CHAT_NOTIFICATION_REQUESTED",
        status: "PROCESSING",
        lockedAt: { lt: staleBefore },
      },
      data: {
        status: "FAILED",
        processedAt: now,
        lockedAt: null,
        lastErrorCode: "DELIVERY_UNCERTAIN",
      },
    });
  }
  const events = await db.outboxEvent.findMany({
    where: {
      type: chatOnly ? "CHAT_NOTIFICATION_REQUESTED" : { not: "CHAT_NOTIFICATION_REQUESTED" },
      ...(waitListId ? { waitListId } : {}),
      ...(eventKeys ? { eventKey: { in: eventKeys } } : {}),
      availableAt: { lte: now },
      OR: chatOnly
        ? [{ status: "PENDING" }]
        : [{ status: "PENDING" }, { status: "PROCESSING", lockedAt: { lt: staleBefore } }],
    },
    orderBy: [{ availableAt: "asc" }, { createdAt: "asc" }],
    take: batchSize,
  });
  const result = { accepted: 0, retried: 0, failed: 0, skipped: 0, claimed: 0, exhausted: 0 };
  const marketingFeatureCache = new Map();
  async function canSendMarketing(workspaceId) {
    if (!workspaceId) return false;
    if (!marketingFeatureCache.has(workspaceId)) {
      marketingFeatureCache.set(
        workspaceId,
        getWorkspaceEntitlements(db, workspaceId, now).then(
          (entitlements) => entitlements.emailMarketing,
        ),
      );
    }
    return marketingFeatureCache.get(workspaceId);
  }
  async function dispatchEvent(event) {
    const claimed = await db.outboxEvent.updateMany({
      where: {
        id: event.id,
        attempts: event.attempts,
        OR: chatOnly
          ? [{ status: "PENDING" }]
          : [{ status: "PENDING" }, { status: "PROCESSING", lockedAt: { lt: staleBefore } }],
      },
      data: { status: "PROCESSING", lockedAt: now, attempts: { increment: 1 } },
    });
    if (claimed.count !== 1) return;
    result.claimed++;
    const payload = safePayload(event.payload, event.type);
    const attempt = event.attempts + 1;
    if (event.type === "DRAFT_REMINDER") {
      let status = "DELIVERED";
      try {
        const { token, to } = JSON.parse(decryptIntegrationSecret(event.payload.encrypted));
        const draft = await db.signUp.findFirst({
          where: {
            id: event.payload.id,
            waitListId: event.waitListId,
            email: to,
            resumeTokenHash: digest(token),
            draftExpiresAt: { gt: now },
            submissionStatus: "PARTIAL",
            waitList: { status: "PUBLISHED" },
          },
          select: {
            draftState: true,
            waitList: { select: { publicSlug: true, publishedRevision: true } },
          },
        });
        const form =
          draft?.draftState?.reminder &&
          draft.draftState.revision === draft.waitList.publishedRevision
            ? await getPublishedFormConfig(db, event.waitListId)
            : null;
        if (
          form?.enablePartialSubmissions &&
          checkFormLifecycle(
            form,
            await db.signUp.count({
              where: {
                waitListId: event.waitListId,
                canceledAt: null,
                submissionStatus: { not: "PARTIAL" },
              },
            }),
            now,
          ).open
        ) {
          const url = new URL(
            "/f/" + encodeURIComponent(draft.waitList.publicSlug),
            process.env.BETTER_AUTH_URL,
          );
          url.hash = "resume=" + token;
          const response = await sendPlatform({
            to,
            subject: "Finish your saved form",
            text:
              "You requested a reminder. Use this private link to finish or discard your draft: " +
              url.href,
            html: `<p>You requested a reminder. Use the button below to finish or discard your saved draft.</p><p><a href="${url.href}">Finish or discard your saved form</a></p><p data-email-part="footer">You’re receiving this email because you requested a reminder to finish a saved form.</p>`,
            idempotencyKey: event.id,
          });
          if (response?.error) throw new Error("Delivery failed");
          result.accepted++;
        } else result.skipped++;
      } catch (error) {
        status = "FAILED";
        result.failed++;
        if (transient(error)) result.exhausted++;
      }
      await db.outboxEvent.update({
        where: { id: event.id },
        data: {
          status,
          processedAt: now,
          lockedAt: null,
          payload: { id: event.payload.id },
          lastErrorCode: status === "FAILED" ? "REMINDER_FAILED" : null,
        },
      });
      return;
    }
    if (event.type === "CHAT_NOTIFICATION_REQUESTED") {
      try {
        // Webhook POSTs have no provider idempotency key. Do not retry a
        // partially completed fan-out and double-post to a healthy channel.
        const { sent, eligible } = await deliverChatNotification(db, event);
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: eligible && !sent ? "FAILED" : "DELIVERED",
            processedAt: now,
            lockedAt: null,
            lastErrorCode: !eligible
              ? "NO_ELIGIBLE_CHANNEL"
              : sent < eligible
                ? "PARTIAL_DELIVERY"
                : null,
          },
        });
        if (!eligible) result.skipped++;
        else if (!sent) result.failed++;
        else result.accepted++;
      } catch (error) {
        console.error("Chat notification dispatch failed", error?.message || "unknown error");
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: "FAILED",
            processedAt: now,
            lockedAt: null,
            lastErrorCode: "CHAT_DELIVERY_FAILED",
          },
        });
        result.failed++;
      }
      return;
    }
    if (event.type === "COMPOSIO_ACTION_REQUESTED") {
      const actionId =
        event.payload && typeof event.payload.actionId === "string" ? event.payload.actionId : "";
      let outcome;
      if (event.status === "PROCESSING") {
        outcome = { ok: false, errorCode: "DELIVERY_UNCERTAIN" };
        if (actionId) {
          await db.waitlistComposioAction.updateMany({
            where: {
              id: actionId,
              OR: [{ waitListId: event.waitListId }, { waitListId: null }],
            },
            data: { lastRunAt: now, lastErrorCode: outcome.errorCode },
          });
        }
      } else {
        outcome = await deliverComposioAction(db, event, now);
      }
      const retryable = outcome.errorCode === "RATE_LIMITED";
      const retry = retryable && attempt < MAX_ATTEMPTS;
      await db.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: retry ? "PENDING" : outcome.ok ? "DELIVERED" : "FAILED",
          ...(retry
            ? { availableAt: new Date(now.getTime() + RETRY_BASE_MS * 2 ** (attempt - 1)) }
            : {}),
          processedAt: retry ? null : now,
          lockedAt: null,
          // Keep only the original reference for a failed delivery, never a copy of answers.
          ...(outcome.ok ? { payload: { actionId, trigger: event.payload?.trigger } } : {}),
          lastErrorCode: outcome.skipped
            ? "SKIPPED_NO_MARKETING_CONSENT"
            : outcome.ok
              ? null
              : outcome.errorCode || "COMPOSIO_ACTION_FAILED",
        },
      });
      if (retry) {
        result.retried++;
        return;
      }
      if (outcome.ok) result.accepted++;
      else {
        result.failed++;
        if (retryable && attempt >= MAX_ATTEMPTS) result.exhausted++;
      }
      return;
    }
    if (event.type === DESTINATION_SYNC_EVENT) {
      const destinationId =
        event.payload && typeof event.payload.destinationId === "string"
          ? event.payload.destinationId
          : "";
      const destinationEventKey =
        event.payload && typeof event.payload.eventKey === "string"
          ? event.payload.eventKey
          : "__missing_destination_event_key__";
      let outcome;
      if (event.status === "PROCESSING") {
        outcome = { ok: false, errorCode: "DELIVERY_UNCERTAIN", retryable: false };
      } else {
        outcome = await deliverDestinationSync(db, event, now);
      }
      const retryable = outcome.retryable === true;
      const retry = retryable && attempt < MAX_ATTEMPTS;
      const skipped = outcome.skipped === true;
      const nextAvailableAt = retry
        ? new Date(now.getTime() + RETRY_BASE_MS * 2 ** (attempt - 1))
        : null;
      await db.$transaction([
        db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: retry ? "PENDING" : skipped || outcome.ok ? "DELIVERED" : "FAILED",
            ...(nextAvailableAt ? { availableAt: nextAvailableAt } : {}),
            processedAt: retry ? null : now,
            lockedAt: null,
            lastErrorCode: skipped
              ? outcome.errorCode || "DESTINATION_SKIPPED"
              : outcome.ok
                ? null
                : outcome.errorCode || "DESTINATION_SYNC_FAILED",
            ...(outcome.ok || skipped
              ? { payload: { destinationId, eventKey: destinationEventKey } }
              : {}),
          },
        }),
        ...(destinationId
          ? [
              db.integrationDelivery.updateMany({
                where: { destinationId, eventKey: destinationEventKey },
                data: {
                  status: retry
                    ? "PENDING"
                    : skipped
                      ? "SKIPPED"
                      : outcome.ok
                        ? "DELIVERED"
                        : "FAILED",
                  attempts: attempt,
                  ...(nextAvailableAt ? { availableAt: nextAvailableAt } : {}),
                  processedAt: retry ? null : now,
                  lockedAt: null,
                  providerRecordId: outcome.providerRecordId || null,
                  lastErrorCode: skipped
                    ? null
                    : outcome.ok
                      ? null
                      : outcome.errorCode || "DESTINATION_SYNC_FAILED",
                },
              }),
              db.integrationDestination.updateMany({
                where: { id: destinationId },
                data: skipped
                  ? { lastErrorCode: null }
                  : outcome.ok
                    ? { lastTestedAt: now, lastErrorCode: null }
                    : { lastErrorCode: outcome.errorCode || "DESTINATION_SYNC_FAILED" },
              }),
            ]
          : []),
      ]);
      if (retry) result.retried++;
      else if (skipped) result.skipped++;
      else if (outcome.ok) result.accepted++;
      else {
        result.failed++;
        if (retryable && attempt >= MAX_ATTEMPTS) result.exhausted++;
      }
      return;
    }
    if (event.type === DESTINATION_RECONCILE_EVENT) {
      const reconciliation = reconciliationPayload(event.payload);
      const signupId = reconciliation?.signupId || "";
      const waitListId = reconciliation?.waitListId || event.waitListId;
      const kind = reconciliation?.kind || "signup";
      const signup = signupId
        ? await db.signUp.findFirst({
            where: { id: signupId, waitListId },
            select: { id: true, verifiedAt: true, waitList: { select: { workspaceId: true } } },
          })
        : null;
      if (kind === "referral.approved") {
        try {
          const referral = await db.referral.findFirst({
            where: { id: reconciliation.referralId, signUp: { waitListId } },
            select: {
              referredById: true,
              signUp: { select: { id: true, verifiedAt: true } },
            },
          });
          const workspace = await db.waitList.findUnique({
            where: { id: waitListId },
            select: { workspaceId: true },
          });
          if (!referral?.referredById || !referral.signUp?.verifiedAt || !workspace?.workspaceId)
            throw new Error("REFERRAL_NOT_READY");
          const { tiers } = await getPublishedRewards(db, waitListId);
          await queueDestinationSync(db, {
            workspaceId: workspace.workspaceId,
            eventType: "referral.completed",
            eventKey: `referral.completed:${referral.referredById}:${referral.signUp.id}`,
            sourceId: referral.referredById,
            payload: { waitListId, referredSignupId: referral.signUp.id },
          });
          const counts = await getEligibleReferralCounts(db, waitListId, [referral.referredById]);
          const count = counts.get(referral.referredById) ?? 0;
          for (const tier of tiers.filter((item) => item?.referrals <= count)) {
            await queueDestinationSync(db, {
              workspaceId: workspace.workspaceId,
              eventType: "reward.unlocked",
              eventKey: `reward.unlocked:${referral.referredById}:${tier.referrals}`,
              sourceId: referral.referredById,
              payload: { waitListId, reward: tier.reward, referrals: tier.referrals },
            });
          }
          await db.outboxEvent.update({
            where: { id: event.id },
            data: {
              status: "DELIVERED",
              processedAt: now,
              lockedAt: null,
              payload: reconciliation,
              lastErrorCode: null,
            },
          });
          result.accepted++;
        } catch (error) {
          const canRetry = attempt < MAX_ATTEMPTS;
          await db.outboxEvent.update({
            where: { id: event.id },
            data: {
              status: canRetry ? "PENDING" : "FAILED",
              availableAt: canRetry ? new Date(now.getTime() + RETRY_BASE_MS) : now,
              processedAt: canRetry ? null : now,
              lockedAt: null,
              payload: reconciliation || { waitListId },
              lastErrorCode: String(
                error?.code || error?.message || "REFERRAL_RECONCILE_FAILED",
              ).slice(0, 80),
            },
          });
          if (canRetry) result.retried++;
          else {
            result.failed++;
            if (attempt >= MAX_ATTEMPTS) result.exhausted++;
          }
        }
        return;
      }
      const signupForm = signup?.waitList?.workspaceId
        ? await db.waitList.findUnique({ where: { id: waitListId }, select: { kind: true } })
        : null;
      if (!reconciliation || !signup || !signup.verifiedAt || !signup.waitList?.workspaceId) {
        const canRetry = attempt < MAX_ATTEMPTS;
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: canRetry ? "PENDING" : "FAILED",
            availableAt: canRetry ? new Date(now.getTime() + RETRY_BASE_MS) : now,
            processedAt: canRetry ? null : now,
            lockedAt: null,
            payload: reconciliation || { signupId, waitListId, kind },
            lastErrorCode: signup ? "SIGNUP_NOT_VERIFIED" : "SIGNUP_NOT_FOUND",
          },
        });
        if (canRetry) result.retried++;
        else {
          result.failed++;
          if (attempt >= MAX_ATTEMPTS) result.exhausted++;
        }
        return;
      }
      try {
        await queueDestinationSync(db, {
          workspaceId: signup.waitList.workspaceId,
          eventType: "signup.verified",
          eventKey: `signup.verified:${signup.id}`,
          sourceId: signup.id,
          payload: { waitListId },
        });
        if (signupForm?.kind === "FORM") {
          await queueDestinationSync(db, {
            workspaceId: signup.waitList.workspaceId,
            eventType: "form.response.created",
            eventKey: `form.response.created:${signup.id}`,
            sourceId: signup.id,
            payload: { waitListId },
          });
        }
        const referral = await db.referral.findUnique({
          where: { signUpId: signup.id },
          select: { referredById: true, reviewStatus: true },
        });
        if (referral?.referredById && ["CLEAR", "APPROVED"].includes(referral.reviewStatus)) {
          await queueDestinationSync(db, {
            workspaceId: signup.waitList.workspaceId,
            eventType: "referral.completed",
            eventKey: `referral.completed:${referral.referredById}:${signup.id}`,
            sourceId: referral.referredById,
            payload: { waitListId, referredSignupId: signup.id },
          });
          const { tiers } = await getPublishedRewards(db, waitListId);
          const counts = await getEligibleReferralCounts(db, waitListId, [referral.referredById]);
          const count = counts.get(referral.referredById) ?? 0;
          for (const tier of tiers.filter((item) => item?.referrals <= count)) {
            await queueDestinationSync(db, {
              workspaceId: signup.waitList.workspaceId,
              eventType: "reward.unlocked",
              eventKey: `reward.unlocked:${referral.referredById}:${tier.referrals}`,
              sourceId: referral.referredById,
              payload: { waitListId, reward: tier.reward, referrals: tier.referrals },
            });
          }
        }
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: "DELIVERED",
            processedAt: now,
            lockedAt: null,
            payload: reconciliation,
            lastErrorCode: null,
          },
        });
        result.accepted++;
      } catch (error) {
        const canRetry = attempt < MAX_ATTEMPTS;
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: canRetry ? "PENDING" : "FAILED",
            availableAt: canRetry ? new Date(now.getTime() + RETRY_BASE_MS) : now,
            processedAt: canRetry ? null : now,
            lockedAt: null,
            payload: reconciliation || { signupId, waitListId, kind },
            lastErrorCode: String(error?.code || "DESTINATION_RECONCILE_FAILED").slice(0, 80),
          },
        });
        if (canRetry) result.retried++;
        else {
          result.failed++;
          if (attempt >= MAX_ATTEMPTS) result.exhausted++;
        }
      }
      return;
    }
    if (event.type === "FOUNDER_NOTICE_REQUESTED") {
      await dispatchFounderNotice(db, event, sendPlatform, now, attempt, result);
      return;
    }
    if (event.type === "BROADCAST_EMAIL_REQUESTED") {
      const broadcastPayload =
        event.payload && typeof event.payload === "object" ? event.payload : null;
      await dispatchBroadcast(
        db,
        event,
        broadcastPayload,
        send,
        now,
        attempt,
        result,
        canSendMarketing,
      );
      return;
    }
    if (event.type === "MARKETING_AUTOMATION_TRIGGER_REQUESTED") {
      const waitList = event.waitListId
        ? await db.waitList.findUnique({
            where: { id: event.waitListId },
            select: { workspaceId: true },
          })
        : null;
      if (!(await canSendMarketing(waitList?.workspaceId))) {
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: "FAILED",
            processedAt: now,
            lockedAt: null,
            payload: { signUpId: event.payload?.signUpId },
            lastErrorCode: "PLAN_REQUIRES_PRO",
          },
        });
        result.skipped++;
        return;
      }
      try {
        await processAutomationTrigger(db, event, now);
      } catch (error) {
        const code =
          String(error?.code || error?.name || "AUTOMATION_TRIGGER_ERROR")
            .replace(/[^A-Za-z0-9_.-]/g, "")
            .slice(0, 80) || "AUTOMATION_TRIGGER_ERROR";
        const canRetry = attempt < MAX_ATTEMPTS;
        const delay = Math.min(RETRY_BASE_MS * 2 ** Math.min(attempt - 1, 6), 60 * 60 * 1000);
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: canRetry ? "PENDING" : "FAILED",
            availableAt: canRetry ? new Date(now.getTime() + delay) : now,
            processedAt: canRetry ? null : now,
            lockedAt: null,
            payload: { signUpId: event.payload?.signUpId },
            lastErrorCode: code,
          },
        });
        if (canRetry) result.retried++;
        else {
          result.failed++;
          if (attempt >= MAX_ATTEMPTS) result.exhausted++;
        }
      }
      return;
    }
    if (event.type === "MARKETING_AUTOMATION_STEP_REQUESTED") {
      await dispatchAutomationStep(
        db,
        event,
        event.payload,
        send,
        now,
        attempt,
        result,
        canSendMarketing,
      );
      return;
    }
    if (event.type === "OFFBOARD_EMAIL_REQUESTED") {
      const waitList = event.waitListId
        ? await db.waitList.findUnique({
            where: { id: event.waitListId },
            select: { workspaceId: true },
          })
        : null;
      if (!(await canSendMarketing(waitList?.workspaceId))) {
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: "FAILED",
            processedAt: now,
            lockedAt: null,
            payload: { signUpId: event.payload?.signUpId, waitListId: event.waitListId },
            lastErrorCode: "PLAN_REQUIRES_PRO",
          },
        });
        result.skipped++;
        return;
      }
      await dispatchOffboard(db, event, send, now, attempt, result);
      return;
    }
    if (event.type === "FORM_SUBMISSION_RECEIPT_REQUESTED" && payload) {
      const [signup, waitList] = await Promise.all([
        db.signUp.findUnique({
          where: { id: payload.signUpId, waitListId: event.waitListId || payload.waitListId },
          select: { id: true, email: true, emailNormalized: true, customFields: true },
        }),
        db.waitList.findUnique({
          where: { id: event.waitListId || payload.waitListId },
          select: { id: true, name: true, status: true, workspaceId: true },
        }),
      ]);
      const recipientEmail = signup?.email?.trim();
      if (!signup || !recipientEmail || !waitList || waitList.status !== "PUBLISHED") {
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: "FAILED",
            processedAt: now,
            lockedAt: null,
            payload: { signUpId: payload.signUpId, waitListId: waitList?.id || event.waitListId },
            lastErrorCode: "SIGNUP_NOT_SENDABLE",
          },
        });
        result.skipped++;
        return;
      }
      const suppressed =
        waitList.workspaceId &&
        (await db.emailSuppression.findUnique({
          where: {
            workspaceId_emailNormalized: {
              workspaceId: waitList.workspaceId,
              emailNormalized: normalizeEmail(signup.emailNormalized || recipientEmail),
            },
          },
        }));
      if (suppressed) {
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: "FAILED",
            processedAt: now,
            lockedAt: null,
            payload: { signUpId: payload.signUpId, waitListId: waitList.id },
            lastErrorCode: "RECIPIENT_SUPPRESSED",
          },
        });
        result.skipped++;
        return;
      }
      try {
        const answers = Array.isArray(signup.customFields) ? signup.customFields : [];
        const listHtml = answers
          .map(
            (item) =>
              `<tr><td style="padding:8px 12px 8px 0;font-weight:600;border-bottom:1px solid #eceee9">${escapeHtml(item.label || item.id)}</td><td style="padding:8px 0;border-bottom:1px solid #eceee9">${escapeHtml(formatReceiptAnswer(item))}</td></tr>`,
          )
          .join("");
        const listText = answers
          .map((item) => `${item.label || item.id}: ${formatReceiptAnswer(item)}`)
          .join("\n");
        const title = waitList.name || "Form submission";
        const html = `<!doctype html><html lang="en"><meta charset="utf-8"><body style="margin:0;background:#f7f8f2;color:#182018;font:15px/1.6 Arial,sans-serif"><main style="max-width:560px;margin:28px auto;padding:28px;background:#fff;border:1px solid #e5e7eb;border-radius:14px"><h1 style="margin:0 0 8px;font-size:20px">Thanks for submitting ${escapeHtml(title)}</h1><p style="margin:0 0 18px;color:#5a655a">Here is a copy of your responses for your records.</p>${listHtml ? `<table style="width:100%;border-collapse:collapse">${listHtml}</table>` : ""}</main></body></html>`;
        const text = `Thanks for submitting ${title}.\n\n${listText}`;
        const response = await send({
          to: recipientEmail,
          subject: `Copy of your submission: ${title}`,
          html,
          text,
          idempotencyKey: event.eventKey,
          workspaceId: waitList.workspaceId,
          waitListId: waitList.id,
        });
        if (response?.error) throw response.error;
        const providerMessageId = response?.data?.id || response?.id || "receipt-sent";
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: "DELIVERED",
            providerMessageId,
            processedAt: now,
            lockedAt: null,
            payload: { signUpId: payload.signUpId, waitListId: waitList.id },
            lastErrorCode: null,
          },
        });
        result.accepted++;
      } catch (error) {
        const senderDisconnected = error instanceof CustomerSenderNotConnectedError;
        const isTransient = transient(error);
        const canRetry = attempt < MAX_ATTEMPTS && (senderDisconnected || isTransient);
        const delay = senderDisconnected
          ? 15 * 60 * 1000
          : Math.min(RETRY_BASE_MS * 2 ** Math.min(attempt - 1, 6), 60 * 60 * 1000);
        await db.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: canRetry ? "PENDING" : "FAILED",
            availableAt: canRetry ? new Date(now.getTime() + delay) : now,
            processedAt: canRetry ? null : now,
            lockedAt: null,
            payload: canRetry ? payload : { signUpId: payload.signUpId, waitListId: waitList.id },
            lastErrorCode: String(error?.code || "RECEIPT_SEND_FAILED").slice(0, 80),
          },
        });
        if (canRetry) result.retried++;
        else {
          result.failed++;
          // CustomerSenderNotConnectedError (HTTP 424) is workspace config, not a platform outage.
          if (isTransient && attempt >= MAX_ATTEMPTS) result.exhausted++;
        }
      }
      return;
    }
    if (event.type !== "SIGNUP_VERIFICATION_REQUESTED" || !payload) {
      await db.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: "FAILED",
          processedAt: now,
          lockedAt: null,
          lastErrorCode: "UNSUPPORTED_EVENT",
        },
      });
      result.failed++;
      return;
    }
    const [signup, verification, waitList] = await Promise.all([
      db.signUp.findUnique({
        where: { id: payload.signUpId },
        select: { id: true, email: true, emailNormalized: true, verifiedAt: true },
      }),
      db.signUpVerification.findFirst({
        where: {
          signUpId: payload.signUpId,
          tokenHash: createHash("sha256").update(payload.token).digest("hex"),
          usedAt: null,
          expiresAt: { gt: now },
        },
        select: { id: true },
      }),
      db.waitList.findUnique({
        where: { id: event.waitListId || payload.waitListId },
        select: { id: true, name: true, publicSlug: true, status: true, workspaceId: true },
      }),
    ]);
    if (
      !signup ||
      (signup.verifiedAt && !payload.manualRetry) ||
      !verification ||
      !waitList ||
      waitList.status !== "PUBLISHED"
    ) {
      await db.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: "FAILED",
          processedAt: now,
          lockedAt: null,
          payload: { signUpId: payload.signUpId, waitListId: waitList?.id || event.waitListId },
          lastErrorCode: "SIGNUP_NOT_SENDABLE",
        },
      });
      result.skipped++;
      return;
    }
    const suppressed =
      waitList.workspaceId &&
      (await db.emailSuppression.findUnique({
        where: {
          workspaceId_emailNormalized: {
            workspaceId: waitList.workspaceId,
            emailNormalized: normalizeEmail(signup.emailNormalized || signup.email),
          },
        },
      }));
    if (suppressed) {
      await db.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: "FAILED",
          processedAt: now,
          lockedAt: null,
          payload: { signUpId: payload.signUpId, waitListId: waitList.id },
          lastErrorCode: "RECIPIENT_SUPPRESSED",
        },
      });
      result.skipped++;
      return;
    }
    try {
      const response = await (sendVerification || send)({
        to: signup.email,
        subject: `Confirm your spot on ${waitList.name || "the waitlist"}`,
        html: await renderSubscriberVerification({
          waitlistName: waitList.name || "the waitlist",
          url: `${String(process.env.BETTER_AUTH_URL || "").replace(/\/$/, "")}/verify/${encodeURIComponent(payload.token)}${waitList.publicSlug ? `?returnTo=${encodeURIComponent(`/w/${waitList.publicSlug}`)}` : ""}`,
        }),
        text: `Confirm your email to secure your place on ${waitList.name || "the waitlist"}. Open this link within 24 hours: ${String(process.env.BETTER_AUTH_URL || "").replace(/\/$/, "")}/verify/${encodeURIComponent(payload.token)}`,
        idempotencyKey: event.eventKey,
        workspaceId: waitList.workspaceId,
        waitListId: waitList.id,
      });
      if (response?.error) throw response.error;
      const providerMessageId = response?.data?.id || response?.id;
      if (!providerMessageId)
        throw Object.assign(new Error("Provider accepted no message id"), {
          code: "MISSING_PROVIDER_ID",
        });
      await db.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: "DELIVERED",
          providerMessageId,
          processedAt: now,
          lockedAt: null,
          payload: { signUpId: payload.signUpId, waitListId: waitList.id },
          lastErrorCode: null,
        },
      });
      result.accepted++;
      try {
        await applyKnownProviderEvents(
          db,
          providerMessageId,
          waitList.workspaceId,
          signup.emailNormalized || signup.email,
        );
      } catch (error) {
        console.error(
          "Could not apply provider suppression event:",
          error?.message || "unknown error",
        );
      }
    } catch (error) {
      const code =
        String(error?.code || error?.name || "PROVIDER_ERROR")
          .replace(/[^A-Za-z0-9_.-]/g, "")
          .slice(0, 80) || "PROVIDER_ERROR";
      const isVerificationEvent = event.type === "SIGNUP_VERIFICATION_REQUESTED";
      const maxAttempts = isVerificationEvent ? VERIFICATION_MAX_ATTEMPTS : MAX_ATTEMPTS;
      const senderDisconnected = error instanceof CustomerSenderNotConnectedError;
      const isTransient = transient(error);
      const canRetry = attempt < maxAttempts && (senderDisconnected || isTransient);
      const delay = senderDisconnected
        ? 15 * 60 * 1000
        : isVerificationEvent
          ? VERIFICATION_RETRY_DELAYS_MS[attempt - 1]
          : Math.min(RETRY_BASE_MS * 2 ** Math.min(attempt - 1, 6), 60 * 60 * 1000);
      await db.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: canRetry ? "PENDING" : "FAILED",
          availableAt: canRetry ? new Date(now.getTime() + delay) : now,
          processedAt: canRetry ? null : now,
          lockedAt: null,
          payload: canRetry ? payload : { signUpId: payload.signUpId, waitListId: waitList.id },
          lastErrorCode: code,
        },
      });
      if (canRetry) result.retried++;
      else {
        result.failed++;
        // CustomerSenderNotConnectedError (HTTP 424) is workspace config, not a platform outage.
        if (isTransient && attempt >= maxAttempts) result.exhausted++;
      }
    }
  }
  // Bound provider requests and database transactions while preserving each
  // event's atomic claim and provider idempotency key.
  let next = 0;
  async function worker() {
    while (next < events.length) {
      const event = events[next++];
      await dispatchEvent(event);
    }
  }
  const workers = await Promise.allSettled(
    Array.from({ length: Math.min(concurrency, events.length) }, () => worker()),
  );
  const rejected = workers.find((outcome) => outcome.status === "rejected");
  if (rejected) throw rejected.reason;
  return result;
}
