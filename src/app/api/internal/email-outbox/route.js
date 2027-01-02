import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { toSqliteIso } from "@/lib/db/sqlite-helpers.mjs";
import { dispatchPendingOutboxEvents } from "@/lib/email/outbox.mjs";
import { createPlatformSender } from "@/lib/emails/platform.mjs";
import { env } from "@/lib/env.mjs";
import { createWorkspaceEmailSender } from "@/lib/integrations/customer-email-sender.mjs";
import { createTransactionalEmailSender } from "@/lib/integrations/transactional-email-sender.mjs";
import { captureServerException } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma";
import { dispatchPendingWebhooks } from "@/lib/webhooks/delivery.mjs";

export const runtime = "nodejs";

const BATCH_SIZE = 40;
const MAX_BATCHES = 10;
const DRAIN_BUDGET_MS = 25_000;
// Must match the stale-lock windows used by the outbox and webhook dispatchers.
const OUTBOX_STALE_LOCK_MS = 5 * 60 * 1000;
const WEBHOOK_STALE_LOCK_MS = 60 * 1000;
const INACTIVITY_REMINDER_MIN_AGE_MS = 3 * 24 * 60 * 60 * 1000;
const INACTIVITY_REMINDER_SECOND_AGE_MS = 7 * 24 * 60 * 60 * 1000;

async function pingOutboxHeartbeat() {
  if (!env.OUTBOX_HEARTBEAT_URL) return;
  // A notification outage must never retry already-sent customer messages.
  try {
    const ping = await fetch(env.OUTBOX_HEARTBEAT_URL, {
      method: "POST",
      signal: AbortSignal.timeout(3000),
    });
    if (!ping.ok) console.warn("Outbox heartbeat rejected", ping.status);
  } catch {
    console.warn("Outbox heartbeat unavailable");
  }
}

/**
 * Single existence check covering every kind of work the dispatcher can act
 * on, including the scheduled broadcast and inactivity sweeps that can enqueue
 * new outbox events. A false result proves the tick would be a no-op.
 */
async function hasDueOutboxWork(now) {
  const nowIso = toSqliteIso(now);
  const staleLockIso = toSqliteIso(new Date(now.getTime() - OUTBOX_STALE_LOCK_MS));
  const webhookStaleIso = toSqliteIso(new Date(now.getTime() - WEBHOOK_STALE_LOCK_MS));
  const reminderCutoffIso = toSqliteIso(new Date(now.getTime() - INACTIVITY_REMINDER_MIN_AGE_MS));
  const reminderSecondIso = toSqliteIso(
    new Date(now.getTime() - INACTIVITY_REMINDER_SECOND_AGE_MS),
  );
  const [row] = await prisma.$queryRaw`
    SELECT
      EXISTS (
        SELECT 1 FROM "outbox_events"
        WHERE ("status" = 'PENDING' AND julianday("availableAt") <= julianday(${nowIso}))
           OR ("status" = 'PROCESSING' AND "lockedAt" IS NOT NULL AND julianday("lockedAt") < julianday(${staleLockIso}))
      ) AS outboxDue,
      EXISTS (
        SELECT 1 FROM "marketing_broadcasts"
        WHERE "status" = 'SCHEDULED'
          AND "scheduledAt" IS NOT NULL
          AND julianday("scheduledAt") <= julianday(${nowIso})
      ) AS broadcastDue,
      EXISTS (
        SELECT 1 FROM "webhook_deliveries"
        WHERE ("status" = 'PENDING' AND julianday("availableAt") <= julianday(${nowIso}))
           OR ("status" = 'PROCESSING' AND "lockedAt" IS NOT NULL AND julianday("lockedAt") < julianday(${webhookStaleIso}))
           OR ("status" = 'PAUSED' AND "lastErrorCode" = 'FREE_AUDIENCE_HIDDEN'
               AND EXISTS (
                 SELECT 1 FROM "webhook_subscriptions" sub
                 WHERE sub."id" = "webhook_deliveries"."subscriptionId" AND sub."enabled" = 1
               ))
      ) AS webhookDue,
      EXISTS (
        SELECT 1 FROM "wait_lists" w
        WHERE w."status" IN ('DRAFT', 'PUBLISHED')
          AND julianday(w."createdAt") <= julianday(${reminderCutoffIso})
          AND NOT EXISTS (SELECT 1 FROM "sign_ups" s WHERE s."waitListId" = w."id")
          AND NOT EXISTS (
            SELECT 1 FROM "outbox_events" o
            WHERE o."eventKey" LIKE 'founder-notice:inactivity:' || w."id" || ':' ||
              CASE
                WHEN julianday(w."createdAt") <= julianday(${reminderSecondIso}) THEN '7'
                ELSE '3'
              END || ':%'
          )
      ) AS inactivityDue
  `;
  if (!row) return true;
  return Boolean(
    Number(row.outboxDue) ||
    Number(row.broadcastDue) ||
    Number(row.webhookDue) ||
    Number(row.inactivityDue),
  );
}

function authorized(request) {
  const secret = env.OUTBOX_DISPATCH_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  if (!secret || !/^Bearer\s+/i.test(request.headers.get("authorization") || "")) return false;
  const suppliedBytes = Buffer.from(supplied);
  const secretBytes = Buffer.from(secret);
  return suppliedBytes.length === secretBytes.length && timingSafeEqual(suppliedBytes, secretBytes);
}

export async function POST(request) {
  if (!authorized(request)) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  const started = Date.now();
  let dueWork = true;
  try {
    dueWork = await hasDueOutboxWork(new Date(started));
  } catch (error) {
    console.warn("Outbox idle check failed:", error?.message || error);
  }
  if (!dueWork) {
    await pingOutboxHeartbeat();
    return NextResponse.json({
      accepted: 0,
      retried: 0,
      failed: 0,
      exhausted: 0,
      skipped: 0,
      claimed: 0,
      batches: 1,
      pendingCount: 0,
      durationMs: Date.now() - started,
      chat: {
        accepted: 0,
        retried: 0,
        failed: 0,
        exhausted: 0,
        skipped: 0,
        claimed: 0,
        batches: 1,
      },
      webhooks: { considered: 0, delivered: 0, failed: 0 },
    });
  }
  const sendEmail = createWorkspaceEmailSender({ db: prisma });
  const sendPlatform = createPlatformSender();
  const sendVerification = createTransactionalEmailSender({ db: prisma });
  // Drain several small batches rather than claiming the entire queue at
  // once. Finish in-flight sends before returning, even when the budget is up.
  async function drainEmail() {
    const result = {
      accepted: 0,
      retried: 0,
      failed: 0,
      exhausted: 0,
      skipped: 0,
      claimed: 0,
      batches: 0,
    };
    while (result.batches < MAX_BATCHES && Date.now() - started < DRAIN_BUDGET_MS) {
      const batch = await dispatchPendingOutboxEvents(prisma, {
        send: sendEmail,
        sendVerification,
        sendPlatform,
        batchSize: BATCH_SIZE,
        sweepScheduled: result.batches === 0,
      });
      result.batches++;
      for (const key of ["accepted", "retried", "failed", "exhausted", "skipped", "claimed"])
        result[key] += batch[key] || 0;
      // No more due events, or another dispatcher won all the claims.
      if (batch.claimed === 0 || batch.claimed < BATCH_SIZE) break;
    }
    return result;
  }
  async function drainChat() {
    const result = {
      accepted: 0,
      retried: 0,
      failed: 0,
      exhausted: 0,
      skipped: 0,
      claimed: 0,
      batches: 0,
    };
    while (result.batches < 4 && Date.now() - started < DRAIN_BUDGET_MS) {
      const batch = await dispatchPendingOutboxEvents(prisma, {
        send: sendEmail,
        sendVerification,
        sendPlatform,
        chatOnly: true,
        sweepScheduled: false,
        batchSize: 20,
        concurrency: 2,
      });
      result.batches++;
      for (const key of ["accepted", "retried", "failed", "exhausted", "skipped", "claimed"])
        result[key] += batch[key] || 0;
      if (batch.claimed < 20) break;
    }
    return result;
  }
  // Email, chat, and webhook drains have independent capacity. Wait for all
  // before surfacing a failure so neither queue is left unobserved.
  const [outboxResult, chatResult, webhooksResult] = await Promise.allSettled([
    drainEmail(),
    drainChat(),
    dispatchPendingWebhooks(prisma),
  ]);
  if (outboxResult.status === "rejected") throw outboxResult.reason;
  if (chatResult.status === "rejected") throw chatResult.reason;
  if (webhooksResult.status === "rejected") throw webhooksResult.reason;
  const pendingCount = await prisma.outboxEvent.count({
    where: { status: "PENDING", availableAt: { lte: new Date() } },
  });
  const failed =
    outboxResult.value.failed + chatResult.value.failed + (webhooksResult.value.failed || 0);
  // External customer webhook exhaustion (webhooksResult.value.exhausted, returned in
  // the JSON response) reflects third-party customer endpoints and is intentionally
  // excluded from Waitlyze's platform exception alert and OUTBOX_HEARTBEAT_URL suppression.
  const exhausted = outboxResult.value.exhausted + chatResult.value.exhausted;
  if (exhausted > 0) {
    await captureServerException(new Error("Outbox deliveries exhausted retries"), {
      service: "outbox",
      failed,
      exhausted,
    });
  }
  if (exhausted === 0) {
    await pingOutboxHeartbeat();
  }
  return NextResponse.json({
    ...outboxResult.value,
    pendingCount,
    durationMs: Date.now() - started,
    chat: chatResult.value,
    webhooks: webhooksResult.value,
  });
}
