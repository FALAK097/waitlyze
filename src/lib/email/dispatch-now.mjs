import { after } from "next/server";

import { dispatchPendingOutboxEvents } from "@/lib/email/outbox.mjs";
import { createPlatformSender } from "@/lib/emails/platform.mjs";
import { createWorkspaceEmailSender } from "@/lib/integrations/customer-email-sender.mjs";
import { createTransactionalEmailSender } from "@/lib/integrations/transactional-email-sender.mjs";
import prisma from "@/lib/prisma";

// Sends one queued signup verification email. Failures are logged and left
// PENDING/RETRY in the outbox; the signup itself still succeeds.
export async function dispatchVerificationNow(eventKey) {
  if (!eventKey) return;
  try {
    const sendEmail = createWorkspaceEmailSender({
      db: prisma,
    });
    await dispatchPendingOutboxEvents(prisma, {
      send: sendEmail,
      sendVerification: createTransactionalEmailSender({ db: prisma }),
      eventKeys: [eventKey],
    });
  } catch (error) {
    console.error("Verification email dispatch failed", error);
  }
}

// Runs the verification send after the response is sent so provider latency
// never blocks signup or retry APIs. Outside a Next.js request scope after()
// throws; the outbox event is already durable and the scheduler retry ladder
// delivers it.
export function scheduleVerificationDispatch(eventKey) {
  if (!eventKey) return;
  try {
    after(() => dispatchVerificationNow(eventKey));
  } catch (error) {
    console.error("Could not schedule verification email dispatch", error);
  }
}

// Best-effort immediate send for founder notices queued by the auth hook and
// similar latency-sensitive paths. Failures stay queued for the scheduler;
// the triggering action always succeeds regardless.
export async function dispatchFounderNoticesNow(eventKeys) {
  const keys = [
    ...new Set((eventKeys ?? []).filter((key) => typeof key === "string" && key)),
  ].slice(0, 5);
  if (!keys.length) return;
  try {
    await dispatchPendingOutboxEvents(prisma, {
      send: createWorkspaceEmailSender({
        db: prisma,
      }),
      sendPlatform: createPlatformSender(),
      eventKeys: keys,
      batchSize: keys.length,
    });
  } catch (error) {
    console.error("Founder notice dispatch failed", error);
  }
}

// Best-effort immediate send for bulk-offboard goodbyes. Only the first page
// goes out inline so a 1,000-recipient batch cannot blow the request budget;
// the scheduler delivers whatever is still pending. Failures stay queued.
export async function dispatchOffboardNow(eventKeys) {
  const keys = [
    ...new Set((eventKeys ?? []).filter((key) => typeof key === "string" && key)),
  ].slice(0, 25);
  if (!keys.length) return;
  try {
    const sendEmail = createWorkspaceEmailSender({
      db: prisma,
    });
    await dispatchPendingOutboxEvents(prisma, {
      send: sendEmail,
      eventKeys: keys,
      batchSize: keys.length,
    });
  } catch (error) {
    console.error("Offboard email dispatch failed", error);
  }
}
