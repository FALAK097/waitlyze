import { createHmac } from "node:crypto";
import { isIP } from "node:net";

import { toSqliteIso } from "@/lib/db/sqlite-helpers.mjs";

export class PublicRateLimitError extends Error {
  constructor(status = 429) {
    super(
      status === 429
        ? "Too many requests. Please try again later."
        : "Signups are temporarily unavailable. Please try again later.",
    );
    this.status = status;
  }
}

/** Trust Cloudflare's edge-overwritten client IP header, never a caller's forwarded-for value. */
export function publicClientIdentity(headers) {
  const value = headers.get("cf-connecting-ip")?.trim();
  if (!value || !isIP(value)) return "untrusted-client";
  return isIP(value) === 6 ? new URL(`http://[${value}]/`).hostname.slice(1, -1) : value;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const policies = {
  formAvailability: { global: [1000000, DAY], campaign: [200000, DAY], client: [600, HOUR] },
  formVisit: { global: [1000000, DAY], campaign: [200000, DAY], client: [600, HOUR] },
  // Autosaves must never consume the final submission or verification email budget.
  draft: {
    global: [500000, DAY],
    campaign: [100000, DAY],
    client: [240, HOUR],
    recipient: [2, DAY],
    optionalRecipient: true,
  },
  signup: {
    global: [250000, DAY],
    campaign: [100000, DAY],
    client: [60, HOUR],
    recipient: [5, DAY],
    optionalRecipient: true,
  },
  apiSignup: {
    global: [250000, DAY],
    campaign: [100000, DAY],
    client: [10000, HOUR],
    recipient: [5, DAY],
    optionalRecipient: true,
    authenticated: true,
  },
  impression: { global: [500000, HOUR], campaign: [100000, HOUR], client: [240, HOUR] },
  share: { global: [100000, HOUR], campaign: [20000, HOUR], client: [120, HOUR] },
  leaderboard: { global: [100000, HOUR], campaign: [20000, HOUR], client: [120, HOUR] },
  widget: { global: [500000, HOUR], campaign: [100000, HOUR], client: [600, HOUR] },
  welcome: { global: [5000, DAY], campaign: [1000, DAY], client: [20, HOUR], recipient: [2, DAY] },
  testEmail: {
    global: [1000, DAY],
    campaign: [100, DAY],
    client: [20, HOUR],
    recipient: [3, DAY],
    authenticated: true,
  },
  invitation: {
    global: [1000, DAY],
    campaign: [100, DAY],
    client: [20, HOUR],
    recipient: [3, DAY],
    authenticated: true,
  },
  chatTest: {
    global: [1000, DAY],
    campaign: [100, DAY],
    client: [20, HOUR],
    authenticated: true,
  },
  status: { global: [500000, HOUR], campaign: [100000, HOUR], client: [240, HOUR] },
  apiStatus: {
    global: [500000, DAY],
    campaign: [100000, DAY],
    client: [10000, HOUR],
    authenticated: true,
  },
  follow: { global: [100000, HOUR], campaign: [20000, HOUR], client: [120, HOUR] },
  points: { global: [250000, HOUR], campaign: [50000, HOUR], client: [600, HOUR] },
};

/** Atomic SQLite/D1 counters shared by all instances; failure never permits a send. */
export async function consumePublicBudget(
  db,
  { kind, campaignId, headers, email, actorId },
  { now = new Date(), secret = process.env.BETTER_AUTH_SECRET } = {},
) {
  const policy = policies[kind];
  if (
    !policy ||
    typeof campaignId !== "string" ||
    !campaignId ||
    campaignId.length > 128 ||
    !secret
  ) {
    throw new PublicRateLimitError(503);
  }
  if (policy.authenticated && (typeof actorId !== "string" || !actorId || actorId.length > 128)) {
    throw new PublicRateLimitError(503);
  }
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (policy.recipient) {
    if (policy.optionalRecipient) {
      if (
        email !== undefined &&
        email !== null &&
        (typeof email !== "string" || email.length > 320)
      ) {
        throw new PublicRateLimitError(503);
      }
    } else if (typeof email !== "string" || !normalizedEmail || email.length > 320) {
      throw new PublicRateLimitError(503);
    }
  }

  const hash = (value) => createHmac("sha256", secret).update(value).digest("hex");
  // Check/consume narrowest buckets first (recipient -> client -> campaign -> global)
  // so a single abusive recipient/client cannot exhaust campaign or global budgets.
  const buckets = [
    ...(policy.recipient && normalizedEmail
      ? [[`public:${kind}:recipient:${hash(normalizedEmail)}`, ...policy.recipient]]
      : []),
    [
      `public:${kind}:client:${hash(policy.authenticated ? `actor:${actorId}` : publicClientIdentity(headers))}`,
      ...policy.client,
    ],
    [`public:${kind}:campaign:${hash(campaignId)}`, ...policy.campaign],
    [`public:${kind}:global`, ...policy.global],
  ];

  const nowIso = toSqliteIso(now);

  try {
    // Bounded cleanup of expired buckets on ~5% of requests to avoid a DELETE write on every call.
    if (Math.random() < 0.05) {
      await db.$executeRaw`
        DELETE FROM "rate_limit_buckets"
        WHERE "key" IN (
          SELECT "key" FROM "rate_limit_buckets"
          WHERE julianday("expiresAt") <= julianday(${nowIso})
          ORDER BY "expiresAt" ASC
          LIMIT 200
        )`;
    }

    // Single atomic statement: block without touching any sibling bucket when an
    // active bucket is exhausted, otherwise upsert/reset every bucket together.
    const limitRows = buckets
      .map((_, index) =>
        index === 0 ? 'SELECT ? AS "key", ? AS "lim", ? AS "win_exp"' : "SELECT ?, ?, ?",
      )
      .join(" UNION ALL ");
    const params = [];
    for (const [key, limit, window] of buckets) {
      params.push(key, limit, toSqliteIso(new Date(now.getTime() + window)));
    }
    params.push(nowIso, nowIso, nowIso, nowIso);
    const rows = await db.$queryRawUnsafe(
      `WITH limits AS (${limitRows})
       INSERT INTO "rate_limit_buckets" ("key", "count", "expiresAt", "updatedAt")
       SELECT l."key", 1, l."win_exp", ?
       FROM limits l
       WHERE NOT EXISTS (
         SELECT 1
         FROM "rate_limit_buckets" b
         JOIN limits l2 ON l2."key" = b."key"
         WHERE julianday(b."expiresAt") > julianday(?) AND b."count" >= l2."lim"
       )
       ON CONFLICT ("key") DO UPDATE SET
         "count" = CASE
           WHEN julianday("rate_limit_buckets"."expiresAt") <= julianday(?) THEN 1
           ELSE "rate_limit_buckets"."count" + 1
         END,
         "expiresAt" = CASE
           WHEN julianday("rate_limit_buckets"."expiresAt") <= julianday(?) THEN excluded."expiresAt"
           ELSE "rate_limit_buckets"."expiresAt"
         END,
         "updatedAt" = excluded."updatedAt"
       RETURNING "key"`,
      ...params,
    );
    if (rows.length !== buckets.length) throw new PublicRateLimitError();
  } catch (error) {
    if (error instanceof PublicRateLimitError) throw error;
    console.error(
      "Public rate-limit check failed",
      kind,
      error?.code || error?.name || "unknown",
      "-",
      String(error?.message || "").slice(0, 400),
    );
    throw new PublicRateLimitError(503);
  }
}
