import {
  renderBroadcastSummary,
  renderSignupMilestone,
  renderWaitlistPublished,
} from "@/emails/render.jsx";
import {
  broadcastSummaryText,
  signupMilestoneText,
  waitlistPublishedText,
} from "@/emails/text.mjs";
import { FREE_VISIBLE_SIGNUPS, getWorkspaceEntitlements } from "@/lib/billing/plans.mjs";
import { getPublishedFormConfig } from "@/lib/campaigns/form-rules.mjs";
import { env } from "@/lib/env.mjs";
import { queueChatNotification } from "@/lib/integrations/chat-notifiers.mjs";
import { POSTHOG_EVENTS } from "@/lib/posthog/events.mjs";
import { trackServerEvent } from "@/lib/posthog/server.mjs";
import { enqueueWebhookEvent } from "@/lib/webhooks/delivery.mjs";

// Product notices from Waitlyze to the people who own a workspace.
//
// Delivery: every notice is enqueued as a FOUNDER_NOTICE_REQUESTED outbox
// event and sent by the dispatcher through the Cloudflare Email Sending
// binding (Waitlyze's verified sender, support reply-to, HTML + plain-text
// fallback, retries). Nothing here calls Resend directly, so a provider blip
// delays a notice instead of dropping it - and enqueueing never blocks a
// signup, a publish, or a broadcast.
//
// Occasion matrix (Phase 7a audit):
//   exists via outbox - account welcome, first signup, milestones
//     (10/100/1000), waitlist published, broadcast summaries,
//     workspace invitations (sent directly: the invite flow needs a
//     synchronous delivery verdict for its SEND_FAILED retry state).
//   exists elsewhere - subscriber verification (founder→list path, 7b),
//     feedback-to-inbox (internal, user-visible errors, not retried).
//   deferred - founder email verification (no password auth; social only),
//     invitation-accepted notice, billing + plan limits (no billing yet,
//     Phase 9), re-engagement + changelog digests (need product decisions).
const MILESTONE_COUNTS = new Set([1, 10, 100, 1000]);
const MAX_NOTICE_RECIPIENTS = 5;

const clean = (value) =>
  String(value || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Deterministic queue key: concurrent trips of the same occasion collapse to
// one row via upsert, and the provider collapses duplicate sends on the
// matching idempotency key.
export async function enqueueFounderNotice(
  db,
  { kind, waitListId, to, subject, html, text, idempotencyKey, availableAt, digestDay },
) {
  const recipient = String(to || "")
    .trim()
    .toLowerCase();
  if (!recipient || !subject || !html || !idempotencyKey) return null;
  const eventKey = `founder-notice:${idempotencyKey}:${recipient}`;
  const row = await db.outboxEvent.upsert({
    where: { eventKey },
    update: {},
    create: {
      eventKey,
      type: "FOUNDER_NOTICE_REQUESTED",
      ...(availableAt ? { availableAt } : {}),
      ...(waitListId ? { waitListId } : {}),
      payload: {
        kind,
        ...(digestDay ? { digestDay } : {}),
        to: recipient,
        subject: clean(subject),
        html,
        ...(text ? { text } : {}),
        idempotencyKey: `${idempotencyKey}:${recipient}`,
      },
    },
  });
  return row.eventKey;
}

async function workspaceOwners(db, workspaceId) {
  if (!workspaceId) return [];
  const owners = await db.workspaceMember.findMany({
    where: { workspaceId, role: "OWNER" },
    take: MAX_NOTICE_RECIPIENTS,
    select: { user: { select: { email: true } } },
  });
  return owners.map((owner) => owner.user?.email).filter(Boolean);
}

async function notifyOwners(
  db,
  workspaceId,
  { kind, waitListId, subject, html, text, idempotencyKey },
) {
  const recipients = await workspaceOwners(db, workspaceId);
  if (!recipients.length) return { queued: 0, eventKeys: [] };
  // workspaceOwners caps this independent, idempotent fan-out at five owners.
  const queuedKeys = await Promise.all(
    recipients.map(async (to) => {
      try {
        return await enqueueFounderNotice(db, {
          kind,
          waitListId,
          to,
          subject,
          html,
          text,
          idempotencyKey,
        });
      } catch (error) {
        console.error("Owner notice enqueue failed", error?.message || "unknown error");
        return null;
      }
    }),
  );
  const eventKeys = queuedKeys.filter(Boolean);
  return { queued: eventKeys.length, eventKeys };
}

export async function maybeNotifyFreeAudienceLimit(
  db,
  workspaceId,
  total,
  threshold = Math.floor(FREE_VISIBLE_SIGNUPS * 0.9),
  month = new Date().toISOString().slice(0, 7),
) {
  try {
    const entitlements = await getWorkspaceEntitlements(db, workspaceId);
    if (entitlements.plan !== "FREE") return;
    const url = `${String(env.BETTER_AUTH_URL || "").replace(/\/$/, "")}/settings?section=billing`;
    const reached = threshold >= FREE_VISIBLE_SIGNUPS || total >= FREE_VISIBLE_SIGNUPS;
    const lead = reached
      ? `Your Free workspace has reached ${FREE_VISIBLE_SIGNUPS} visible responses this month.`
      : `Your Free workspace is approaching ${FREE_VISIBLE_SIGNUPS} visible responses this month.`;
    await notifyOwners(db, workspaceId, {
      kind: "free-audience-limit",
      subject: reached
        ? `You’ve reached ${FREE_VISIBLE_SIGNUPS} visible responses this month`
        : `You’re nearly at ${FREE_VISIBLE_SIGNUPS} visible responses this month`,
      html: `<p>${lead} Waitlyze keeps collecting every response after ${FREE_VISIBLE_SIGNUPS}. Free shows and exports up to ${FREE_VISIBLE_SIGNUPS} responses per month—upgrade to Pro anytime to view and export all saved responses.</p><p><a href="${url}">View Pro plans</a></p>`,
      text: `${lead} Waitlyze keeps collecting every response after ${FREE_VISIBLE_SIGNUPS}. Free shows and exports up to ${FREE_VISIBLE_SIGNUPS} responses per month—upgrade to Pro anytime to view and export all saved responses.\n\nView Pro plans: ${url}`,
      idempotencyKey: `free-audience-limit:${workspaceId}:${month}:${threshold}`,
    });
  } catch (error) {
    console.error("Free audience limit notice failed", error?.message || "unknown error");
  }
}

// Fires only on exact milestone counts. Races (two signups landing together)
// resolve to the same event key, so the dispatcher sends exactly one notice.
// Also enqueues a milestone.reached customer webhook so founders can drive
// their own celebrations; webhook delivery is retried/replayable independently
// of this best-effort owner email.
export async function maybeNotifySignupMilestone(db, waitListId, { signupId } = {}) {
  try {
    const count = await db.signUp.count({ where: { waitListId } });
    if (!MILESTONE_COUNTS.has(count)) return false;
    const waitList = await db.waitList.findUnique({
      where: { id: waitListId },
      select: { kind: true, name: true, status: true, workspaceId: true, showReferrals: true },
    });
    if (!waitList || waitList.status !== "PUBLISHED") return false;
    // Deterministic event id: concurrent trips of the same milestone count
    // collapse to one delivery via skipDuplicates (first writer wins on
    // triggeringSignupId), and receivers can dedupe on the event id too.
    await enqueueWebhookEvent(db, {
      waitListId,
      eventType: "milestone.reached",
      eventId: `milestone:${waitListId}:${count}`,
      signupId: undefined,
      extra: {
        count,
        ...(typeof signupId === "string" ? { triggeringSignupId: signupId } : {}),
      },
    });

    let shouldTrackMilestone = false;
    try {
      await db.outboxEvent.create({
        data: {
          eventKey: `posthog:milestone:${waitListId}:${count}`,
          type: "ANALYTICS_MILESTONE_CLAIMED",
          // This row is the deduplication receipt for inline tracking, not a send job.
          status: "DELIVERED",
          processedAt: new Date(),
          waitListId,
          payload: { count },
        },
      });
      shouldTrackMilestone = true;
    } catch (claimError) {
      if (claimError?.code !== "P2002") {
        console.warn("Milestone claim check failed:", claimError?.message || claimError);
      }
    }

    if (shouldTrackMilestone) {
      trackServerEvent({
        distinctId: `waitlist_${waitListId}`,
        event: POSTHOG_EVENTS.WAITLIST_MILESTONE_REACHED,
        properties: {
          $insert_id: `milestone:${waitListId}:${count}`,
          waitlist_id: waitListId,
          workspace_id: waitList.workspaceId,
          milestone_count: count,
        },
        groups: waitList.workspaceId ? { company: waitList.workspaceId } : {},
      }).catch(() => {});
    }

    if (waitList.kind === "FORM") return false;
    const waitlistName = waitList.name || "Your waitlist";
    // A deterministic outbox key avoids duplicate milestone pings when
    // concurrent signups observe the same count.
    try {
      await queueChatNotification(db, {
        waitListId,
        trigger: "MILESTONE_COUNTS",
        eventKey: `milestone:${waitListId}:${count}`,
        payload: { count },
      });
    } catch (error) {
      console.error("Chat milestone notice failed", error?.message || "unknown error");
    }
    const url = `${String(env.BETTER_AUTH_URL || "").replace(/\/$/, "")}/waitlists/${encodeURIComponent(waitListId)}/subscribers`;
    const props = { waitlistName, count, url, showReferrals: waitList.showReferrals };
    const html = await renderSignupMilestone(props);
    const subject =
      count === 1 ? `Your first signup on ${waitlistName}` : `${count} signups on ${waitlistName}`;
    const { queued } = await notifyOwners(db, waitList.workspaceId, {
      kind: "signup-milestone",
      waitListId,
      subject,
      html,
      text: signupMilestoneText(props),
      idempotencyKey: `signup-milestone:${waitListId}:${count}`,
    });
    return queued > 0;
  } catch (error) {
    console.error("Signup milestone notice failed", error?.message || "unknown error");
    return false;
  }
}

export async function notifyBroadcastSummary(db, broadcastId) {
  try {
    const broadcast = await db.marketingBroadcast.findUnique({
      where: { id: broadcastId },
      select: {
        id: true,
        name: true,
        subject: true,
        status: true,
        waitList: { select: { id: true, name: true, workspaceId: true } },
      },
    });
    if (!broadcast || broadcast.status === "SENDING" || broadcast.status === "DRAFT") return false;
    const counts = await db.broadcastRecipient.groupBy({
      by: ["status"],
      where: { broadcastId },
      _count: { _all: true },
    });
    const tally = Object.fromEntries(counts.map((row) => [row.status, row._count._all]));
    const waitlistName = broadcast.waitList?.name || "Your waitlist";
    const url = `${String(env.BETTER_AUTH_URL || "").replace(/\/$/, "")}/waitlists/${encodeURIComponent(broadcast.waitList?.id || "")}/emails/broadcasts`;
    const props = {
      waitlistName,
      subject: broadcast.subject || broadcast.name || "Your broadcast",
      status: broadcast.status,
      delivered: tally.DELIVERED || 0,
      failed: tally.FAILED || 0,
      skipped: tally.SKIPPED || 0,
      canceled: tally.CANCELED || 0,
      url,
    };
    const html = await renderBroadcastSummary(props);
    const subject =
      broadcast.status === "SENT"
        ? `Broadcast finished - ${waitlistName}`
        : broadcast.status === "CANCELED"
          ? `Broadcast canceled - ${waitlistName}`
          : `Broadcast needs attention - ${waitlistName}`;
    const { queued } = await notifyOwners(db, broadcast.waitList?.workspaceId, {
      kind: "broadcast-summary",
      waitListId: broadcast.waitList?.id,
      subject,
      html,
      text: broadcastSummaryText(props),
      idempotencyKey: `broadcast-summary:${broadcastId}`,
    });
    return queued > 0;
  } catch (error) {
    console.error("Broadcast summary notice failed", error?.message || "unknown error");
    return false;
  }
}

// First-publish notice. Called once per waitlist (the publish action only
// invokes it when the list was not already PUBLISHED); re-publishes after an
// edit stay quiet on purpose.
export async function notifyWaitlistPublished(db, waitListId) {
  try {
    const waitList = await db.waitList.findUnique({
      where: { id: waitListId },
      select: { id: true, name: true, publicSlug: true, status: true, workspaceId: true },
    });
    if (!waitList || waitList.status !== "PUBLISHED" || !waitList.publicSlug) return false;
    const base = String(env.BETTER_AUTH_URL || "").replace(/\/$/, "");
    const props = {
      waitlistName: waitList.name || "Your waitlist",
      pageUrl: `${base}/w/${encodeURIComponent(waitList.publicSlug)}`,
      dashboardUrl: `${base}/waitlists/${encodeURIComponent(waitList.id)}`,
    };
    const html = await renderWaitlistPublished(props);
    const { queued } = await notifyOwners(db, waitList.workspaceId, {
      kind: "waitlist-published",
      waitListId,
      subject: `${props.waitlistName} is live - share your page`,
      html,
      text: waitlistPublishedText(props),
      idempotencyKey: `waitlist-published:${waitListId}`,
    });
    return queued > 0;
  } catch (error) {
    console.error("Published notice failed", error?.message || "unknown error");
    return false;
  }
}

function escapeNoticeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );
}

function formatAnswerText(val) {
  if (Array.isArray(val)) return val.join(", ");
  if (val && typeof val === "object") return val.name || val.url || "Attachment";
  return String(val ?? "-");
}

// Recheck access and delivery preferences when the queued summary becomes due.
export async function responseSummary(db, waitListId, recipient, day) {
  const project = await db.waitList.findUnique({
    where: { id: waitListId },
    select: { workspaceId: true },
  });
  if (!project) return null;
  const config = await getPublishedFormConfig(db, waitListId);
  if (config?.noticeFrequency !== "daily") return null;
  const owners =
    config.notifyOwners === false ? [] : await workspaceOwners(db, project.workspaceId);
  if (![...owners, ...(config.notifyEmails ?? [])].some((to) => to.toLowerCase() === recipient))
    return null;
  // Count delivery-eligible submissions on their submission day. Draft creation
  // and later email verification can both fall on different days.
  const count = await db.outboxEvent.count({
    where: {
      waitListId,
      type: "FORM_DIGEST_ENTRY",
      eventKey: {
        startsWith: `form-entry:${waitListId}:${day}:${config.noticeQualifiedOnly ? "QUALIFIED:" : ""}`,
      },
    },
  });
  return count
    ? `${day} (UTC) · ${count} ${config.noticeQualifiedOnly ? "qualified " : ""}${count === 1 ? "response" : "responses"}`
    : null;
}

export async function maybeNotifyNewSubmission(db, waitListId, signUpId) {
  try {
    if (!waitListId || !signUpId) return false;
    const [waitList, signUp] = await Promise.all([
      db.waitList.findUnique({
        where: { id: waitListId },
        select: { id: true, name: true, kind: true, status: true, workspaceId: true },
      }),
      db.signUp.findUnique({
        where: { id: signUpId },
        select: {
          id: true,
          email: true,
          phone: true,
          customFields: true,
          tags: true,
          qualificationScore: true,
          submissionStatus: true,
          freeAudienceVisible: true,
        },
      }),
    ]);
    if (
      !waitList ||
      !signUp ||
      waitList.status !== "PUBLISHED" ||
      signUp.submissionStatus === "PARTIAL"
    )
      return false;
    if (!signUp.freeAudienceVisible) {
      const entitlements = await getWorkspaceEntitlements(db, waitList.workspaceId);
      if (entitlements.plan !== "PRO") return false;
    }

    const answers = Array.isArray(signUp.customFields) ? signUp.customFields : [];
    const formName = clean(waitList.name || "Your form");
    const respondentLabel = signUp.email ? clean(signUp.email) : "Anonymous respondent";
    const base = String(env.BETTER_AUTH_URL || "").replace(/\/$/, "");
    const viewUrl = `${base}/waitlists/${encodeURIComponent(waitListId)}/subscribers`;

    const answerRowsHtml = answers
      .slice(0, 15)
      .map(
        (item) =>
          `<tr><td style="padding:6px 12px 6px 0;font-weight:600;vertical-align:top;color:#182018">${escapeNoticeHtml(item.label || item.id)}</td><td style="padding:6px 0;color:#4a554a">${escapeNoticeHtml(formatAnswerText(item.value))}</td></tr>`,
      )
      .join("");
    const answerLines = answers
      .slice(0, 15)
      .map((item) => `- ${item.label || item.id}: ${formatAnswerText(item.value)}`)
      .join("\n");

    const tags = Array.isArray(signUp.tags) && signUp.tags.length ? signUp.tags.join(", ") : "";
    const subject = `New response on ${formName}${signUp.email ? ` from ${respondentLabel}` : ""}`;
    const html = `<p><strong>${escapeNoticeHtml(respondentLabel)}</strong> submitted a response on <strong>${escapeNoticeHtml(formName)}</strong>.</p>${tags ? `<p><strong>Tags:</strong> ${escapeNoticeHtml(tags)}</p>` : ""}${answerRowsHtml ? `<table style="border-collapse:collapse;margin:16px 0">${answerRowsHtml}</table>` : ""}<p><a href="${viewUrl}">View full response in Waitlyze</a></p>`;
    const text = `New response on ${formName} (${respondentLabel}).${tags ? `\nTags: ${tags}` : ""}${answerLines ? `\n\n${answerLines}` : ""}\n\nView response: ${viewUrl}`;

    const config = await getPublishedFormConfig(db, waitListId);
    if (!config || (config.noticeQualifiedOnly && signUp.submissionStatus !== "QUALIFIED"))
      return false;
    const daily = config.noticeFrequency === "daily";
    const day = new Date().toISOString().slice(0, 10);
    const notice =
      daily || config.noticeDetails === false
        ? {
            kind: daily ? "form-digest" : "form-submission",
            waitListId,
            subject: daily ? `Daily responses for ${formName}` : `New response on ${formName}`,
            html: `<p><a href="${viewUrl}">View responses for ${escapeNoticeHtml(formName)}</a></p>`,
            text: `View responses for ${formName}: ${viewUrl}`,
            ...(daily ? { digestDay: day, availableAt: new Date(Date.parse(day) + 86400000) } : {}),
            idempotencyKey: daily
              ? `form-digest:${waitListId}:${day}`
              : `form-submission:${signUpId}`,
          }
        : {
            kind: "form-submission",
            waitListId,
            subject,
            html,
            text,
            idempotencyKey: `form-submission:${signUpId}`,
          };
    let queued = 0;
    const owners =
      config.notifyOwners === false ? [] : await workspaceOwners(db, waitList.workspaceId);
    const recipients = new Set(
      [...owners, ...(config.notifyEmails ?? [])].map((email) => email.toLowerCase()),
    );
    if (daily && recipients.size) {
      const eventKey = `form-entry:${waitListId}:${day}:${signUp.submissionStatus}:${signUpId}`;
      await db.outboxEvent.upsert({
        where: { eventKey },
        update: {},
        create: {
          eventKey,
          waitListId,
          type: "FORM_DIGEST_ENTRY",
          status: "DELIVERED",
          processedAt: new Date(),
          payload: {},
        },
      });
    }
    for (const to of recipients) {
      try {
        if (await enqueueFounderNotice(db, { ...notice, to })) queued += 1;
      } catch (error) {
        console.error("Response notice failed", error?.message || "unknown error");
      }
    }
    return queued > 0;
  } catch (error) {
    console.error("Form submission notice failed", error?.message || "unknown error");
    return false;
  }
}
