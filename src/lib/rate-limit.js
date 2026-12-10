import { createHash } from "node:crypto";

import { toSqliteIso } from "@/lib/db/sqlite-helpers.mjs";

function validateRateLimitInput(db, userId, limit, windowMs, requireQueryRaw = false) {
  if (
    (requireQueryRaw ? !db?.$queryRaw : !db?.rateLimitBucket?.findUnique) ||
    typeof userId !== "string" ||
    !userId ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    !Number.isFinite(windowMs) ||
    windowMs < 1
  ) {
    throw new TypeError("Rate limit configuration is invalid.");
  }
}

const bucketKey = (userId) => `user-action:${createHash("sha256").update(userId).digest("hex")}`;

/** Read-only preflight used when a request must be classified before consuming its budget. */
export async function isRateLimitExceeded(db, userId, limit = 10, windowMs = 60 * 60 * 1000) {
  validateRateLimitInput(db, userId, limit, windowMs);
  try {
    const bucket = await db.rateLimitBucket.findUnique({
      where: { key: bucketKey(userId) },
      select: { count: true, updatedAt: true },
    });
    if (!bucket) return false;
    const elapsedMs = Math.max(0, Date.now() - new Date(bucket.updatedAt).getTime());
    const remainingFraction = Math.min(1, Math.max(0, (windowMs - elapsedMs) / windowMs));
    return Math.ceil(bucket.count * remainingFraction) >= limit;
  } catch (error) {
    console.error("Rate limit storage unavailable", error?.code || error?.name || "unknown error");
    throw Object.assign(new Error("Rate limiting is temporarily unavailable."), {
      code: "RATE_LIMIT_UNAVAILABLE",
    });
  }
}

/** Atomic SQLite / Cloudflare D1 sliding-window rate limiter. */
export async function checkRateLimit(db, userId, limit = 10, windowMs = 60 * 60 * 1000) {
  validateRateLimitInput(db, userId, limit, windowMs, true);

  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowMs);
  const nowIso = toSqliteIso(now);
  const expiresIso = toSqliteIso(expiresAt);
  const key = bucketKey(userId);

  try {
    // SQLite equivalent of positive-number CEIL(x):
    // CAST(x AS INTEGER) + CASE WHEN x > CAST(x AS INTEGER) THEN 1 ELSE 0 END
    const rows = await db.$queryRaw`
      INSERT INTO "rate_limit_buckets" ("key", "count", "expiresAt", "updatedAt")
      VALUES (${key}, 1, ${expiresIso}, ${nowIso})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = (
          CAST(
            CAST("rate_limit_buckets"."count" AS REAL) * MIN(
              1.0,
              MAX(
                0.0,
                (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
                / CAST(${windowMs} AS REAL)
              )
            ) AS INTEGER
          )
          + CASE
              WHEN (
                CAST("rate_limit_buckets"."count" AS REAL) * MIN(
                  1.0,
                  MAX(
                    0.0,
                    (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
                    / CAST(${windowMs} AS REAL)
                  )
                )
              ) > CAST(
                CAST("rate_limit_buckets"."count" AS REAL) * MIN(
                  1.0,
                  MAX(
                    0.0,
                    (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
                    / CAST(${windowMs} AS REAL)
                  )
                ) AS INTEGER
              ) THEN 1 ELSE 0 END
          + 1
        ),
        "expiresAt" = ${expiresIso},
        "updatedAt" = ${nowIso}
      WHERE (
        CAST(
          CAST("rate_limit_buckets"."count" AS REAL) * MIN(
            1.0,
            MAX(
              0.0,
              (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
              / CAST(${windowMs} AS REAL)
            )
          ) AS INTEGER
        )
        + CASE
            WHEN (
              CAST("rate_limit_buckets"."count" AS REAL) * MIN(
                1.0,
                MAX(
                  0.0,
                  (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
                  / CAST(${windowMs} AS REAL)
                )
              )
            ) > CAST(
              CAST("rate_limit_buckets"."count" AS REAL) * MIN(
                1.0,
                MAX(
                  0.0,
                  (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
                  / CAST(${windowMs} AS REAL)
                )
              ) AS INTEGER
            ) THEN 1 ELSE 0 END
        + 1
      ) <= ${limit}
      RETURNING "count"
    `;
    return rows.length > 0;
  } catch (error) {
    console.error("Rate limit storage unavailable", error?.code || error?.name || "unknown error");
    throw Object.assign(new Error("Rate limiting is temporarily unavailable.", { cause: error }), {
      code: "RATE_LIMIT_UNAVAILABLE",
    });
  }
}

/**
 * Sliding-window limiter that returns the window state so callers can emit
 * standard RFC 9331 RateLimit headers (used on API auth failures, where the
 * per-key budget does not exist yet).
 */
export async function consumeRateLimit(db, userId, limit = 60, windowMs = 60 * 1000) {
  validateRateLimitInput(db, userId, limit, windowMs, true);

  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowMs);
  const nowIso = toSqliteIso(now);
  const expiresIso = toSqliteIso(expiresAt);
  const key = bucketKey(userId);

  try {
    const rows = await db.$queryRaw`
      INSERT INTO "rate_limit_buckets" ("key", "count", "expiresAt", "updatedAt")
      VALUES (${key}, 1, ${expiresIso}, ${nowIso})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = (
          CAST(
            CAST("rate_limit_buckets"."count" AS REAL) * MIN(
              1.0,
              MAX(
                0.0,
                (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
                / CAST(${windowMs} AS REAL)
              )
            ) AS INTEGER
          )
          + CASE
              WHEN (
                CAST(
                  CAST("rate_limit_buckets"."count" AS REAL) * MIN(
                    1.0,
                    MAX(
                      0.0,
                      (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
                      / CAST(${windowMs} AS REAL)
                    )
                  ) AS INTEGER
                )
              ) > CAST(
                CAST("rate_limit_buckets"."count" AS REAL) * MIN(
                  1.0,
                  MAX(
                    0.0,
                    (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
                    / CAST(${windowMs} AS REAL)
                  )
                ) AS INTEGER
              ) THEN 1 ELSE 0 END
          + 1
        ),
        "expiresAt" = ${expiresIso},
        "updatedAt" = ${nowIso}
      WHERE (
        CAST(
          CAST("rate_limit_buckets"."count" AS REAL) * MIN(
            1.0,
            MAX(
              0.0,
              (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
              / CAST(${windowMs} AS REAL)
            )
          ) AS INTEGER
        )
        + CASE
            WHEN (
              CAST(
                CAST("rate_limit_buckets"."count" AS REAL) * MIN(
                  1.0,
                  MAX(
                    0.0,
                    (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
                    / CAST(${windowMs} AS REAL)
                  )
                ) AS INTEGER
              )
            ) > CAST(
              CAST("rate_limit_buckets"."count" AS REAL) * MIN(
                1.0,
                MAX(
                  0.0,
                  (CAST(${windowMs} AS REAL) - ((julianday(${nowIso}) - julianday("rate_limit_buckets"."updatedAt")) * 86400000.0))
                  / CAST(${windowMs} AS REAL)
                )
              ) AS INTEGER
            ) THEN 1 ELSE 0 END
        + 1
      ) <= ${limit}
      RETURNING "count", "updatedAt"
    `;
    if (rows.length === 0) {
      return { allowed: false, limit, remaining: 0, resetSeconds: Math.ceil(windowMs / 1000) };
    }
    const count = Number(rows[0].count);
    const updatedMs = new Date(rows[0].updatedAt).getTime();
    const resetSeconds = Math.max(
      1,
      Math.ceil((windowMs - Math.max(0, Date.now() - updatedMs)) / 1000),
    );
    return { allowed: true, limit, remaining: Math.max(0, limit - count), resetSeconds };
  } catch (error) {
    console.error("Rate limit storage unavailable", error?.code || error?.name || "unknown error");
    throw Object.assign(new Error("Rate limiting is temporarily unavailable."), {
      code: "RATE_LIMIT_UNAVAILABLE",
    });
  }
}
