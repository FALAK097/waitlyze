import { createHash, randomUUID } from "node:crypto";

import { env } from "@/lib/env.mjs";
import prisma from "@/lib/prisma";

import { platformMessageVariables } from "./message-variables.mjs";

// All platform callers share a published Loops template. The existing ledger
// table is retained for compatibility; keys are namespaced by provider.
const DAY = 86_400_000;

export async function sendPlatformEmail({
  to,
  subject,
  html,
  text,
  replyTo,
  attachments,
  idempotencyKey,
}) {
  const apiKey = process.env.LOOPS_API_KEY || env.LOOPS_API_KEY;
  const transactionalId =
    process.env.LOOPS_PLATFORM_TRANSACTIONAL_ID || env.LOOPS_PLATFORM_TRANSACTIONAL_ID;
  if (!apiKey || !transactionalId)
    throw Object.assign(new Error("Loops platform email is not configured."), {
      code: "PLATFORM_SENDER_UNAVAILABLE",
      statusCode: 503,
    });
  const key = createHash("sha256")
    .update(`loops:${idempotencyKey || randomUUID()}`)
    .digest("hex");
  const prior = await prisma.cloudflareEmailUsage.findUnique({ where: { idempotencyKey: key } });
  if (prior?.messageId) return { data: { id: prior.messageId } };
  // Loops deduplicates for 24h. Never replay an uncertain send after that window.
  if (prior && Date.now() - prior.createdAt.getTime() >= DAY)
    throw Object.assign(new Error("Platform email delivery needs reconciliation."), {
      code: "PLATFORM_EMAIL_DELIVERY_UNCERTAIN",
      statusCode: 409,
    });
  if (idempotencyKey) {
    const legacyKey = createHash("sha256").update(String(idempotencyKey)).digest("hex");
    const legacyPrior = await prisma.cloudflareEmailUsage.findUnique({
      where: { idempotencyKey: legacyKey },
    });
    if (legacyPrior?.messageId) return { data: { id: legacyPrior.messageId } };
    if (legacyPrior) {
      throw Object.assign(new Error("Platform email delivery needs reconciliation."), {
        code: "PLATFORM_EMAIL_DELIVERY_UNCERTAIN",
        statusCode: 409,
      });
    }
  }
  await prisma.cloudflareEmailUsage.upsert({
    where: { idempotencyKey: key },
    update: {},
    create: { idempotencyKey: key },
  });
  let response;
  try {
    response = await fetch("https://app.loops.so/api/v1/transactional", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": key,
        "User-Agent": "Waitlyze/1.0",
      },
      body: JSON.stringify({
        transactionalId,
        email: to,
        addToAudience: false,
        dataVariables: platformMessageVariables({ subject, text, html, replyTo }),
        ...(attachments?.length
          ? {
              attachments: attachments.map((a) => ({
                filename: a.filename,
                contentType: a.contentType || "application/octet-stream",
                data:
                  typeof a.content === "string"
                    ? a.content
                    : Buffer.from(a.content).toString("base64"),
              })),
            }
          : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw Object.assign(new Error("Loops could not be reached."), {
      code: "EMAIL_PROVIDER_UNREACHABLE",
      statusCode: 503,
    });
  }
  const body = await response.json().catch(() => ({}));
  const duplicate = response.status === 409 && /already been processed/i.test(body.message || "");
  if (!duplicate && (!response.ok || body.success !== true || !body.emailId)) {
    if ([400, 401, 403, 404, 422, 429].includes(response.status))
      await prisma.cloudflareEmailUsage.deleteMany({
        where: { idempotencyKey: key, messageId: null },
      });
    throw Object.assign(new Error("Loops did not accept the platform email."), {
      code: `LOOPS_HTTP_${response.status}`,
      statusCode: response.status,
    });
  }
  const id = body.emailId || `loops-deduplicated:${key}`;
  await prisma.cloudflareEmailUsage.update({
    where: { idempotencyKey: key },
    data: { messageId: id },
  });
  return { data: { id } };
}

export function createPlatformSender() {
  return (message) => sendPlatformEmail(message);
}
