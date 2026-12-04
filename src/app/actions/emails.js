"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { Resend } from "resend";

import { Prisma } from "@/generated/prisma/client";
import { getWorkspaceEntitlements, WorkspacePlanError } from "@/lib/billing/plans.mjs";
import { getCampaignPosition } from "@/lib/campaigns/referral-position.mjs";
import { toSqliteIso } from "@/lib/db/sqlite-helpers.mjs";
import { escapeHtmlText, renderEmailMarkdown } from "@/lib/email-markdown.mjs";
import { emailBrandFromSnapshot } from "@/lib/email/brand.mjs";
import {
  countEligibleRecipients,
  enqueueBroadcast,
  sampleEligibleEmails,
} from "@/lib/email/broadcast-queue.mjs";
import {
  interpolateEmail,
  subscriberEmailHtml,
  validateComposerContent,
} from "@/lib/email/composer.mjs";
import { BROADCAST_SEGMENTS, normalizeSegment } from "@/lib/email/segments.mjs";
import { seedPreviewVars } from "@/lib/email/variables.mjs";
import { notifyBroadcastSummary } from "@/lib/emails/founder-notifications.mjs";
import { emailStatusLabel } from "@/lib/emails/status-label.mjs";
import { emailTemplateType, normalizeEmailTemplate } from "@/lib/emails/templates.mjs";
import { deliverTestEmail, senderForWaitlist } from "@/lib/emails/test-delivery.mjs";
import { env } from "@/lib/env.mjs";
import { captureServerException } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma";
import { consumePublicBudget, PublicRateLimitError } from "@/lib/security/public-rate-limit.mjs";
import { AUDIT_ACTIONS, recordWaitlistAuditEvent } from "@/lib/workspaces/audit.mjs";
import { requireAuth, requireCampaign, requireCampaignFeature } from "@/lib/workspaces/authorize";
import { AccessError } from "@/lib/workspaces/service.mjs";

function renderLegacyTemplateEmail({ template, waitList, variables }) {
  const replaceVars = (text) =>
    text.replace(/\{\{([^}]+)\}\}/g, (_, key) => variables[key.trim()] ?? `{{${key}}}`);
  const subject = replaceVars(template.subject);
  const previewText = replaceVars(template.previewText);
  const header = renderEmailMarkdown(replaceVars(template.header));
  const subHeader = renderEmailMarkdown(replaceVars(template.subHeader));
  const mainBody = renderEmailMarkdown(replaceVars(template.mainBody));
  const subBody = renderEmailMarkdown(replaceVars(template.subBody));
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtmlText(subject)}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      padding: 0;
      margin: 0;
      background-color: #f7f7f7;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      padding: 30px 20px;
    }
    .email-body {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 30px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    .header {
      font-size: 20px;
      font-weight: 600;
      margin-bottom: 8px;
      color: #111827;
    }
    .subheader {
      font-size: 16px;
      color: #6b7280;
      margin-bottom: 24px;
    }
    .content {
      font-size: 14px;
      margin-bottom: 24px;
    }
    .footer {
      font-size: 12px;
      color: #6b7280;
      margin-bottom: 24px;
    }
    .divider {
      border-top: 1px solid #e5e7eb;
      margin: 24px 0;
    }
    .email-footer {
      font-size: 12px;
      color: #9ca3af;
      text-align: center;
      margin-top: 24px;
    }
    h1, h2, h3, h4, h5, h6 {
      margin-top: 0;
      color: #111827;
    }
    h1 { font-size: 22px; }
    h2 { font-size: 20px; }
    h3 { font-size: 18px; }
    h4 { font-size: 16px; }
    a {
      color: #2563eb;
      text-decoration: underline;
    }
    p {
      margin-top: 0;
    }
    code {
      font-family: monospace;
      background-color: #f3f4f6;
      padding: 2px 4px;
      border-radius: 3px;
    }
    pre {
      background-color: #f3f4f6;
      padding: 12px;
      border-radius: 6px;
      overflow-x: auto;
    }
    blockquote {
      border-left: 4px solid #e5e7eb;
      margin-left: 0;
      padding-left: 12px;
      color: #6b7280;
    }
    ul, ol {
      padding-left: 24px;
    }
    img {
      max-width: 100%;
      height: auto;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="email-body">
      <div class="header">${header}</div>
      <div class="subheader">${subHeader}</div>
      <div class="content">${mainBody}</div>
      <div class="footer">${subBody}</div>
      <div class="divider"></div>
      <div class="email-footer">
        Need help? Reply to this email • © ${new Date().getFullYear()} ${escapeHtmlText(waitList.name || "This waitlist")}
      </div>
    </div>
  </div>
</body>
</html>`;
  const richHtml = template.renderedHtml
    ? subscriberEmailHtml({
        name: waitList.name || "Your project",
        content: interpolateEmail(template.renderedHtml, variables),
        previewText,
        brand: emailBrandFromSnapshot(waitList.templateSnapshot),
      })
    : null;

  return {
    subject,
    html: richHtml || html,
    text: template.renderedText ? replaceVars(template.renderedText) : undefined,
  };
}

export async function upsertEmailTemplate({ waitListId, templateType, data }) {
  try {
    await requireAuth();
    const enumType = emailTemplateType(templateType);
    if (!enumType) return { success: false, message: "Invalid template type" };
    const content = validateComposerContent(data);
    if (
      typeof data.subject !== "string" ||
      !data.subject.trim() ||
      data.subject.length > 160 ||
      /[\r\n]/.test(data.subject) ||
      typeof data.previewText !== "string" ||
      data.previewText.length > 180
    )
      return {
        success: false,
        message: "Add a subject and keep the preview text under 180 characters.",
      };
    const { scope } = await requireCampaignFeature(waitListId, "sendEmail", "emailMarketing");
    const updated = await prisma.emailTemplate.upsert({
      where: {
        waitListId_type: {
          waitListId,
          type: enumType,
        },
        waitList: scope,
      },
      update: {
        subject: data.subject.trim(),
        previewText: data.previewText,
        ...content,
      },
      create: {
        waitList: { connect: { id: waitListId, ...scope } },
        type: enumType,
        subject: data.subject.trim(),
        previewText: data.previewText,
        header: "",
        subHeader: "",
        mainBody: content.renderedText,
        subBody: "",
        ...content,
      },
    });

    return {
      success: true,
      message: "Template saved",
      template: normalizeEmailTemplate(updated),
    };
  } catch (e) {
    if (e instanceof AccessError || e instanceof WorkspacePlanError) {
      return { success: false, message: e.message };
    }
    console.error(e);
    await captureServerException(e, { service: "actions", source: "emails" });
    return {
      success: false,
      message:
        e.message === "Write a message before saving." ||
        e.message?.startsWith("This email is too long")
          ? e.message
          : "Failed to save template",
    };
  }
}

export async function sendTestEmail({ waitListId, templateType, to }) {
  let enumType;
  return deliverTestEmail({
    waitListId,
    to,
    waitlistSelect: { name: true, templateSnapshot: true },
    validate: () => {
      enumType = emailTemplateType(templateType);
      return enumType ? null : "Invalid template type";
    },
    prepareEmail: async ({ waitList, scope }) => {
      const tpl = await prisma.emailTemplate.findUnique({
        where: {
          waitListId_type: { waitListId, type: enumType },
          waitList: scope,
        },
      });
      if (!tpl) return { error: "Template not found" };

      const vars = {
        ...seedPreviewVars(waitList.name),
        waitlist_url: `https://waitlyze.com/forms/${waitListId}`,
      };
      return { email: renderLegacyTemplateEmail({ template: tpl, waitList, variables: vars }) };
    },
    successMessage: () => "Test email sent",
  });
}

// 1-click test send for a broadcast draft: renders the saved draft with seed
// preview data and delivers immediately (outside the outbox - tests never
// touch real recipients or the delivery report).
export async function sendBroadcastTestEmail({ waitListId, broadcastId, to }) {
  return deliverTestEmail({
    waitListId,
    to,
    waitlistSelect: { name: true },
    prepareEmail: async ({ waitList }) => {
      const broadcast = await prisma.marketingBroadcast.findFirst({
        where: { id: broadcastId, waitListId, status: { in: ["DRAFT", "SCHEDULED"] } },
      });
      if (!broadcast) return { error: "Draft not found" };
      const { interpolateVars, interpolateVarsHtml } = await import("@/lib/email/variables.mjs");
      const vars = seedPreviewVars(waitList.name);
      return {
        email: {
          subject: `[Test] ${interpolateVars(broadcast.subject, vars)}`,
          html: broadcast.renderedHtml
            ? subscriberEmailHtml({
                name: waitList.name || "Waitlist",
                content: interpolateVarsHtml(broadcast.renderedHtml, vars),
                previewText: interpolateVars(broadcast.previewText, vars),
              })
            : undefined,
          text: broadcast.renderedText
            ? interpolateVars(broadcast.renderedText, vars)
            : interpolateVars(broadcast.body, vars),
        },
      };
    },
    successMessage: (recipient) => `Test sent to ${recipient}.`,
  });
}

// 1-click test send for an automation recipe: same seed-data rendering.
export async function sendAutomationTestEmail({ waitListId, recipeId, to }) {
  return deliverTestEmail({
    waitListId,
    to,
    waitlistSelect: { name: true },
    prepareEmail: async ({ waitList }) => {
      const recipe = await prisma.automationRecipe.findFirst({
        where: { id: recipeId, waitListId },
        include: { versions: { orderBy: { version: "desc" }, take: 1 } },
      });
      if (!recipe?.versions[0]) return { error: "Recipe not found" };
      const config = recipe.versions[0].config;
      const [{ AUTOMATION_DEFAULTS }, { interpolateVars, interpolateVarsHtml }] = await Promise.all(
        [import("@/lib/email/automations.mjs"), import("@/lib/email/variables.mjs")],
      );
      const vars = seedPreviewVars(waitList.name);
      const title = AUTOMATION_DEFAULTS[recipe.type]?.title || recipe.type;
      return {
        email: {
          subject: `[Test: ${title}] ${interpolateVars(config.subject, vars)}`,
          html: config.renderedHtml
            ? subscriberEmailHtml({
                name: waitList.name || "Waitlist",
                content: interpolateVarsHtml(config.renderedHtml, vars),
              })
            : undefined,
          text: interpolateVars(config.renderedText || config.body, vars),
        },
      };
    },
    successMessage: (recipient) => `Test sent to ${recipient}.`,
  });
}

async function renderTemplate({ waitListId, enumType, varsOverride = {} }) {
  const waitList = await prisma.waitList.findUnique({
    where: { id: waitListId, status: "PUBLISHED" },
    select: {
      id: true,
      name: true,
      workspaceId: true,
      sendEmailsToSubscribers: true,
      templateSnapshot: true,
    },
  });
  if (!waitList) return { error: "Waitlist not found" };

  const tpl = await prisma.emailTemplate.findUnique({
    where: {
      waitListId_type: {
        waitListId,
        type: enumType,
      },
    },
  });
  if (!tpl) return { error: "Template not found" };

  const baseVars = {
    waitlist: waitList.name || "Your Project",
    waitlist_url: `https://waitlyze.com/forms/${waitListId}`,
    position: "",
    referral_link: "",
    referral_count: "",
    rewards: "",
    expiry_time: "",
    reason: "",
    feedback_link: "",
    total_signups: "",
  };
  const vars = { ...baseVars, ...varsOverride };
  const email = renderLegacyTemplateEmail({ template: tpl, waitList, variables: vars });
  return {
    waitList,
    subject: email.subject,
    htmlBody: email.html,
    textBody: email.text,
  };
}

// Genuinely public unauthenticated action: sends confirmation link to signup email with IP rate-limiting
// react-doctor-disable-next-line react-doctor/server-auth-actions
export async function sendSignupEmail({ waitListId, to }) {
  if (
    typeof waitListId !== "string" ||
    !waitListId ||
    waitListId.length > 128 ||
    typeof to !== "string" ||
    to.length > 320 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)
  ) {
    return { success: false, message: "Enter a valid email and waitlist." };
  }
  try {
    await consumePublicBudget(prisma, {
      kind: "welcome",
      campaignId: waitListId,
      headers: await headers(),
      email: to,
    });
  } catch (error) {
    if (error instanceof PublicRateLimitError) return { success: false, message: error.message };
    return { success: false, message: "Email delivery is temporarily unavailable." };
  }

  // Public action: never reveal whether this address is on the waitlist.
  const generic = {
    success: true,
    message: "If this address is on the waitlist, its confirmation email is on the way.",
  };

  const signUp = await prisma.signUp.findFirst({
    where: { waitListId, email: to, verifiedAt: { not: null }, waitList: { status: "PUBLISHED" } },
    select: { id: true, signUpEmailSent: true },
  });

  if (!signUp) return generic;

  const position = await getCampaignPosition(prisma, waitListId, signUp.id);
  const totalSignUps = await prisma.signUp.count({
    where: { waitListId, waitList: { status: "PUBLISHED" } },
  });

  const { waitList, subject, htmlBody, textBody, error } = await renderTemplate({
    waitListId,
    enumType: "SIGNUP",
    varsOverride: {
      position: position != null ? String(position) : String(totalSignUps),
      total_signups: String(totalSignUps),
    },
  });

  if (error === "Waitlist not found") return { success: false, message: error };
  if (error === "Template not found") return generic;
  if (!waitList.sendEmailsToSubscribers) return generic;
  const entitlements = await getWorkspaceEntitlements(prisma, waitList.workspaceId);
  if (!entitlements.emailMarketing) return generic;

  if (signUp?.signUpEmailSent) {
    return generic;
  }

  try {
    const provider = await senderForWaitlist(waitListId);
    if (!provider?.apiKey) return generic;
    const { error: sendError } = await new Resend(provider.apiKey).emails.send(
      {
        from: provider.fromEmail,
        to,
        subject,
        replyTo: provider.replyTo,
        html: htmlBody,
        text: textBody,
      },
      { idempotencyKey: `signup-welcome:${signUp.id}` },
    );
    if (sendError) {
      console.error("Resend send error:", sendError);
      await captureServerException(sendError, { service: "actions", source: "emails" });
      return generic;
    }

    if (signUp?.id) {
      await prisma.signUp.update({
        where: { id: signUp.id },
        data: { signUpEmailSent: true },
      });
    }

    return generic;
  } catch (e) {
    if (e instanceof AccessError || e instanceof WorkspacePlanError) {
      return { success: false, message: e.message };
    }
    console.error(e);
    await captureServerException(e, { service: "actions", source: "emails" });
    return generic;
  }
}

const broadcastPath = (waitListId) => `/waitlists/${waitListId}/emails/broadcasts`;
const broadcastInput = (input) => {
  if (!input || typeof input !== "object") return null;
  let content;
  try {
    content = validateComposerContent(input);
  } catch (error) {
    return {
      error:
        typeof error?.message === "string" && error.message
          ? error.message
          : "Write a message before saving.",
    };
  }
  const value = {
    name: String(input.name || "").trim(),
    subject: String(input.subject || "").trim(),
    previewText: String(input.previewText || "").trim(),
    body: content.renderedText,
    ...content,
  };
  if (
    value.name.length > 120 ||
    value.subject.length > 160 ||
    /[\r\n]/.test(value.subject) ||
    value.previewText.length > 180
  )
    return null;
  return value;
};

export async function listBroadcasts(
  waitListId,
  { includeLatestContent = false, selectedBroadcastId = null, cursor = null, pageSize = 25 } = {},
) {
  const { campaign } = await requireCampaignFeature(waitListId, "sendEmail", "emailMarketing");
  const take = Number.isInteger(pageSize) ? Math.min(Math.max(pageSize, 1), 50) : 25;
  let pageCursor = null;
  if (cursor != null) {
    const cursorId = typeof cursor?.id === "string" ? cursor.id : "";
    const updatedAt =
      typeof cursor?.updatedAt === "string" ? new Date(cursor.updatedAt) : new Date(Number.NaN);
    if (!cursorId || cursorId.length > 128 || Number.isNaN(updatedAt.valueOf()))
      throw new TypeError("Choose a valid broadcast page cursor.");
    pageCursor = { id: cursorId, updatedAt };
  }

  const [broadcastRows, selectedBroadcast] = await Promise.all([
    prisma.marketingBroadcast.findMany({
      where: {
        waitListId: campaign.id,
        ...(pageCursor
          ? {
              OR: [
                { updatedAt: { lt: pageCursor.updatedAt } },
                { updatedAt: pageCursor.updatedAt, id: { lt: pageCursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: take + 1,
      select: {
        id: true,
        name: true,
        subject: true,
        previewText: true,
        status: true,
        segment: true,
        scheduledAt: true,
        recipientCount: true,
        createdAt: true,
        updatedAt: true,
        sentAt: true,
      },
    }),
    includeLatestContent
      ? (async () => {
          const select = {
            id: true,
            name: true,
            subject: true,
            previewText: true,
            body: true,
            editorDocument: true,
            renderedHtml: true,
            status: true,
            segment: true,
          };
          if (typeof selectedBroadcastId === "string" && selectedBroadcastId) {
            const matched = await prisma.marketingBroadcast.findFirst({
              where: { id: selectedBroadcastId, waitListId: campaign.id },
              select,
            });
            if (matched) return matched;
          }
          return prisma.marketingBroadcast.findFirst({
            where: { waitListId: campaign.id },
            orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
            select,
          });
        })()
      : Promise.resolve(null),
  ]);
  const hasMore = broadcastRows.length > take;
  const broadcasts = broadcastRows.slice(0, take);
  const broadcastIds = broadcasts.map((broadcast) => broadcast.id);
  const deliveryMetrics =
    broadcastIds.length > 0
      ? await prisma.$queryRaw`
          SELECT r."broadcastId", 'status' AS kind,
                 r."status" AS key, COUNT(*) AS count
          FROM "broadcast_recipients" r
          WHERE r."broadcastId" IN (${Prisma.join(broadcastIds)})
          GROUP BY r."broadcastId", r."status"
          UNION ALL
          SELECT r."broadcastId", 'reason' AS kind,
                 COALESCE(r."lastErrorCode", 'OTHER') AS key, COUNT(*) AS count
          FROM "broadcast_recipients" r
          WHERE r."broadcastId" IN (${Prisma.join(broadcastIds)})
            AND r."status" IN ('SKIPPED', 'FAILED')
          GROUP BY r."broadcastId", r."lastErrorCode"
        `
      : [];
  const lastBroadcast = broadcasts.at(-1);
  const metrics = new Map();
  const skippedByCode = new Map();
  // Delivery-report breakdown: bounced (provider failures), unsubscribed,
  // spam/suppression-list hits, and other skips - reconciled from the same
  // recipient rows the dispatcher wrote, so the report always adds up.
  for (const row of deliveryMetrics) {
    const count = Number(row.count || 0);
    if (row.kind === "reason") skippedByCode.set(`${row.broadcastId}:${row.key}`, count);
    else metrics.set(`${row.broadcastId}:${row.key}`, count);
  }
  const sumCodes = (id, codes) =>
    codes.reduce((n, code) => n + (skippedByCode.get(`${id}:${code}`) || 0), 0);
  return {
    broadcasts: broadcasts.map((broadcast) => ({
      ...broadcast,
      deliveredCount: metrics.get(`${broadcast.id}:DELIVERED`) || 0,
      failedCount: metrics.get(`${broadcast.id}:FAILED`) || 0,
      skippedCount: metrics.get(`${broadcast.id}:SKIPPED`) || 0,
      canceledCount: metrics.get(`${broadcast.id}:CANCELED`) || 0,
      unsubscribedCount: sumCodes(broadcast.id, ["RECIPIENT_UNSUBSCRIBED"]),
      suppressedCount: sumCodes(broadcast.id, ["RECIPIENT_SUPPRESSED"]),
      skippedOtherCount:
        (metrics.get(`${broadcast.id}:SKIPPED`) || 0) -
        sumCodes(broadcast.id, ["RECIPIENT_UNSUBSCRIBED", "RECIPIENT_SUPPRESSED"]),
    })),
    selectedBroadcast,
    hasMore,
    nextCursor:
      hasMore && lastBroadcast
        ? { id: lastBroadcast.id, updatedAt: lastBroadcast.updatedAt.toISOString() }
        : null,
  };
}

export async function getBroadcastContent(waitListId, broadcastId) {
  if (
    typeof waitListId !== "string" ||
    !waitListId ||
    typeof broadcastId !== "string" ||
    !broadcastId
  )
    return null;
  const { campaign } = await requireCampaignFeature(waitListId, "sendEmail", "emailMarketing");
  return prisma.marketingBroadcast.findFirst({
    where: { id: broadcastId, waitListId: campaign.id },
    select: {
      id: true,
      name: true,
      subject: true,
      previewText: true,
      body: true,
      editorDocument: true,
      renderedHtml: true,
      status: true,
      segment: true,
    },
  });
}

export async function createBroadcastDraft(waitListId) {
  let campaign;
  try {
    await requireAuth();
    ({ campaign } = await requireCampaignFeature(waitListId, "sendEmail", "emailMarketing"));
  } catch (error) {
    if (error instanceof AccessError || error instanceof WorkspacePlanError) {
      return { error: error.message };
    }
    throw error;
  }
  const draft = await prisma.marketingBroadcast.create({
    data: {
      waitListId: campaign.id,
      name: "New broadcast",
      subject: "",
      previewText: "",
      body: "",
    },
    select: {
      id: true,
      name: true,
      subject: true,
      previewText: true,
      body: true,
      editorDocument: true,
      renderedHtml: true,
      renderedText: true,
      status: true,
      recipientCount: true,
      updatedAt: true,
    },
  });
  revalidatePath(broadcastPath(waitListId));
  return draft;
}

export async function saveBroadcastDraft({ waitListId, broadcastId, data }) {
  const value = broadcastInput(data);
  if (!value || value.error)
    return {
      success: false,
      message:
        value?.error || "Keep the subject, preview, and message within their character limits.",
    };
  try {
    await requireCampaignFeature(waitListId, "sendEmail", "emailMarketing");
  } catch (error) {
    if (error instanceof AccessError || error instanceof WorkspacePlanError) {
      return { success: false, message: error.message };
    }
    throw error;
  }
  const updated = await prisma.marketingBroadcast.updateMany({
    where: { id: broadcastId, waitListId, status: "DRAFT" },
    data: value,
  });
  if (!updated.count) return { success: false, message: "This draft can no longer be edited." };
  revalidatePath(broadcastPath(waitListId));
  return { success: true, message: "Draft saved." };
}

export async function getBroadcastRecipients(waitListId, segment = "ALL") {
  const { campaign } = await requireCampaignFeature(waitListId, "sendEmail", "emailMarketing");
  const seg = normalizeSegment(segment);
  const [count, rows] = await Promise.all([
    countEligibleRecipients(prisma, campaign.id, seg),
    sampleEligibleEmails(prisma, campaign.id, seg, 5),
  ]);
  return {
    count,
    segment: seg,
    samples: rows.map(({ email }) => {
      const [local, domain] = String(email).split("@");
      return `${(local || "").slice(0, 1)}•••@${domain || ""}`;
    }),
  };
}

export async function listBroadcastSegments() {
  return Object.entries(BROADCAST_SEGMENTS).map(([key, meta]) => ({ key, ...meta }));
}

export async function queueBroadcast({ waitListId, broadcastId, expectedRecipientCount, segment }) {
  let campaign;
  let user;
  try {
    ({ campaign, user } = await requireCampaignFeature(waitListId, "sendEmail", "emailMarketing"));
  } catch (error) {
    if (error instanceof AccessError || error instanceof WorkspacePlanError) {
      return { success: false, message: error.message };
    }
    throw error;
  }
  if (!Number.isInteger(expectedRecipientCount) || expectedRecipientCount < 0)
    return { success: false, message: "Refresh the recipient preview before sending." };
  if (!env.OUTBOX_DISPATCH_SECRET)
    return { success: false, message: "Email delivery is not configured yet." };
  try {
    await senderForWaitlist(campaign.id);
  } catch {
    return {
      success: false,
      message: "Connect and verify a Resend sender before sending customer email.",
    };
  }
  const seg = normalizeSegment(segment);
  try {
    const count = await enqueueBroadcast(prisma, {
      waitListId: campaign.id,
      broadcastId,
      segment: seg,
      expectedRecipientCount,
      exact: true,
    });
    revalidatePath(broadcastPath(waitListId));
    await recordWaitlistAuditEvent(prisma, {
      userId: user.id,
      waitListId: campaign.id,
      action: AUDIT_ACTIONS.BROADCAST_SENT,
      resourceType: "broadcast",
      resourceId: broadcastId,
      detail: `Queued for ${count} opted-in subscriber${count === 1 ? "" : "s"} (${seg})`,
    });
    return {
      success: true,
      message: `Queued for ${count} opted-in subscriber${count === 1 ? "" : "s"}.`,
    };
  } catch (error) {
    return { success: false, message: error.message || "Could not queue this broadcast." };
  }
}

export async function scheduleBroadcast({
  waitListId,
  broadcastId,
  segment,
  scheduledAt,
  expectedRecipientCount,
}) {
  // Authenticate before checking delivery configuration so this early return
  // cannot reveal server setup to an unauthenticated caller.
  let campaign;
  let user;
  try {
    ({ campaign, user } = await requireCampaignFeature(waitListId, "sendEmail", "emailMarketing"));
  } catch (error) {
    if (error instanceof AccessError || error instanceof WorkspacePlanError) {
      return { success: false, message: error.message };
    }
    throw error;
  }
  if (!env.OUTBOX_DISPATCH_SECRET)
    return { success: false, message: "Email delivery is not configured yet." };
  try {
    await senderForWaitlist(campaign.id);
  } catch {
    return {
      success: false,
      message: "Connect and verify a Resend sender before sending customer email.",
    };
  }
  const seg = normalizeSegment(segment);
  // Contract with the client: scheduledAt arrives as an explicit UTC ISO
  // string (the picker wall clock is converted in the founder's browser
  // zone), so parsing here is zone-unambiguous by construction.
  const when = new Date(scheduledAt);
  if (!Number.isFinite(when.getTime()) || when.getTime() <= Date.now())
    return { success: false, message: "Pick a future date and time to schedule." };
  if (when.getTime() - Date.now() > 90 * 24 * 60 * 60 * 1000)
    return { success: false, message: "Schedule up to 90 days ahead." };
  if (!Number.isInteger(expectedRecipientCount) || expectedRecipientCount <= 0)
    return { success: false, message: "Refresh the recipient preview before scheduling." };
  try {
    const broadcast = await prisma.marketingBroadcast.findFirst({
      where: { id: broadcastId, waitListId: campaign.id },
      select: { id: true, status: true, subject: true, body: true },
    });
    if (!broadcast || broadcast.status !== "DRAFT")
      throw new Error("Only drafts can be scheduled.");
    if (!String(broadcast.subject || "").trim() || !String(broadcast.body || "").trim())
      throw new Error("Add a subject and message before scheduling.");
    const fresh = await countEligibleRecipients(prisma, campaign.id, seg);
    if (fresh !== expectedRecipientCount)
      throw new Error("The recipient list changed. Refresh the preview and confirm again.");
    if (!fresh) throw new Error("There are no eligible subscribers in this segment right now.");
    const updated = await prisma.marketingBroadcast.updateMany({
      where: { id: broadcastId, waitListId: campaign.id, status: "DRAFT" },
      data: { status: "SCHEDULED", segment: seg, scheduledAt: when },
    });
    if (updated.count !== 1) throw new Error("Only drafts can be scheduled.");
    const count = fresh;
    revalidatePath(broadcastPath(waitListId));
    await recordWaitlistAuditEvent(prisma, {
      userId: user.id,
      waitListId: campaign.id,
      action: AUDIT_ACTIONS.BROADCAST_SENT,
      resourceType: "broadcast",
      resourceId: broadcastId,
      detail: `Scheduled for ${count} subscriber${count === 1 ? "" : "s"} (${seg})`,
    });
    return {
      success: true,
      message: `Scheduled for ${count} subscriber${count === 1 ? "" : "s"}. Eligibility is re-checked at send time.`,
    };
  } catch (error) {
    return { success: false, message: error.message || "Could not schedule this broadcast." };
  }
}

export async function cancelBroadcast({ waitListId, broadcastId }) {
  // Cancellation is permitted after downgrade so queued customer mail can
  // always be stopped, even though creating/sending remains a Pro feature.
  let campaign;
  try {
    ({ campaign } = await requireCampaign(waitListId, "sendEmail"));
  } catch (error) {
    if (error instanceof AccessError) {
      return { success: false, message: error.message };
    }
    throw error;
  }
  const broadcast = await prisma.marketingBroadcast.findFirst({
    where: { id: broadcastId, waitListId: campaign.id },
    select: { id: true, status: true },
  });
  let canceled = null;
  if (broadcast?.status === "SCHEDULED") {
    const claimed = await prisma.marketingBroadcast.updateMany({
      where: { id: broadcastId, waitListId: campaign.id, status: "SCHEDULED" },
      data: { status: "CANCELED", scheduledAt: null },
    });
    if (claimed.count === 1) canceled = "SCHEDULED";
  } else if (broadcast?.status === "SENDING") {
    const claimed = await prisma.marketingBroadcast.updateMany({
      where: { id: broadcastId, waitListId: campaign.id, status: "SENDING" },
      data: { status: "CANCELED" },
    });
    if (claimed.count === 1) {
      const nowIso = toSqliteIso(new Date());
      await prisma.$executeRaw`
        UPDATE "outbox_events"
        SET "status" = 'FAILED', "processedAt" = ${nowIso}, "lockedAt" = NULL, "lastErrorCode" = 'BROADCAST_CANCELED'
        WHERE "type" = 'BROADCAST_EMAIL_REQUESTED'
          AND json_extract("payload", '$.broadcastId') = ${broadcastId}
          AND "status" = 'PENDING'`;
      await prisma.broadcastRecipient.updateMany({
        where: { broadcastId, status: { in: ["PENDING", "PROCESSING"] } },
        data: { status: "CANCELED", lastErrorCode: "BROADCAST_CANCELED" },
      });
      canceled = "SENDING";
    }
  }
  // Only SENDING fans out (unschedule does not send anything), so only that
  // path deserves a delivery summary notification.
  if (canceled === "SENDING") await notifyBroadcastSummary(prisma, broadcastId);
  revalidatePath(broadcastPath(waitListId));
  return {
    success: Boolean(canceled),
    message:
      canceled === "SCHEDULED"
        ? "Broadcast unscheduled."
        : canceled
          ? "Remaining queued emails were canceled."
          : "This broadcast is no longer sending.",
  };
}

export async function listEmailRuns(waitListId) {
  const { campaign } = await requireCampaignFeature(waitListId, "sendEmail", "emailMarketing");
  const [runs, broadcasts] = await Promise.all([
    prisma.automationRun.findMany({
      where: { waitListId: campaign.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        recipe: { select: { id: true, type: true } },
        signUp: { select: { email: true } },
        steps: { select: { status: true, lastErrorCode: true } },
      },
    }),
    prisma.marketingBroadcast.findMany({
      where: { waitListId: campaign.id, status: { not: "DRAFT" } },
      orderBy: { updatedAt: "desc" },
      take: 100,
      select: {
        id: true,
        name: true,
        subject: true,
        status: true,
        recipientCount: true,
        sentAt: true,
        updatedAt: true,
      },
    }),
  ]);
  const maskEmail = (email) => email.replace(/^([^@])[^@]*(@.+)$/, "$1•••$2");
  const automationTitle = (type) =>
    ({
      WELCOME: "Welcome after confirmation",
      WELCOME_FOLLOWUP: "Welcome follow-up",
      REFERRAL_REMINDER: "Referral reminder",
      REFERRAL_MILESTONE: "Referral milestone",
      LAUNCH_COUNTDOWN: "Launch countdown",
    })[type] || type;
  const items = [
    ...runs.map((run) => ({
      id: `run-${run.id}`,
      targetId: run.recipe.id,
      kind: "Automation",
      title: automationTitle(run.recipe.type),
      recipient: maskEmail(run.signUp.email),
      status: emailStatusLabel(run.status),
      statusCode: run.status,
      reason: (run.skipReason || run.steps.find((step) => step.lastErrorCode)?.lastErrorCode || "")
        .toLowerCase()
        .replaceAll("_", " "),
      at: (run.finishedAt || run.scheduledAt || run.createdAt).toISOString(),
    })),
    ...broadcasts.map((broadcast) => ({
      id: `bc-${broadcast.id}`,
      targetId: broadcast.id,
      kind: "Broadcast",
      title: broadcast.name || broadcast.subject || "Untitled broadcast",
      recipient: `${broadcast.recipientCount} recipient${broadcast.recipientCount === 1 ? "" : "s"}`,
      status: emailStatusLabel(broadcast.status),
      statusCode: broadcast.status,
      reason: "",
      at: (broadcast.sentAt || broadcast.updatedAt).toISOString(),
    })),
  ];
  items.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  return items.slice(0, 100);
}
