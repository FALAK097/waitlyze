import console from "node:console";
import { ReadableStream } from "node:stream/web";
import { URL } from "node:url";
import { TextEncoder } from "node:util";

import { NextResponse } from "next/server";

import { Prisma } from "@/generated/prisma/client";
import {
  AUDIENCE_PAGE_SIZE,
  audienceOrderBy,
  audienceWhere,
  buildExportRow,
  csvCell,
  exportHeaderRow,
  isJoinedSort,
  isPositionSort,
  parseAudienceFilters,
  parseExportColumns,
} from "@/lib/audience-query.mjs";
import { audienceVisibility } from "@/lib/billing/audience-visibility.mjs";
import {
  getCampaignPositions,
  getEligibleReferralCounts,
} from "@/lib/campaigns/referral-position.mjs";
import { toSqliteIso } from "@/lib/db/sqlite-helpers.mjs";
import prisma from "@/lib/prisma";
import { sanitizeLegacySnapshotForRead, templateSnapshotSchema } from "@/lib/templates/catalog.mjs";
import { campaignRouteAccess } from "@/lib/workspaces/campaign-route-access.mjs";

function parseSqliteDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.valueOf()) ? null : value;
  const raw = String(value).trim();
  if (!raw) return null;
  const normalized = raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.valueOf()) ? null : parsed;
}

function parseJsonValue(value) {
  if (value == null) return null;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(String(value));
  } catch {
    return null;
  }
}

async function getAccess(request, id) {
  const access = await campaignRouteAccess({
    request,
    id,
    permission: "viewAudience",
    select: {
      id: true,
      workspaceId: true,
      kind: true,
      showReferrals: true,
      sendEmailsToSubscribers: true,
      publicSlug: true,
      publishedRevision: true,
      templateSnapshot: true,
    },
  });
  if (access.response) return access;
  const [visibility, publication] = await Promise.all([
    audienceVisibility(prisma, access.waitlist.workspaceId),
    access.waitlist.publishedRevision
      ? prisma.waitListPublicationRevision.findUnique({
          where: {
            waitListId_revision: {
              waitListId: access.waitlist.id,
              revision: access.waitlist.publishedRevision,
            },
          },
          select: { snapshot: true },
        })
      : null,
  ]);
  const defsMap = new Map();
  for (const snap of [publication?.snapshot, access.waitlist.templateSnapshot]) {
    if (!snap) continue;
    const parsed = templateSnapshotSchema.safeParse(sanitizeLegacySnapshotForRead(snap));
    if (!parsed.success) continue;
    const fields = Array.isArray(parsed.data.form?.customFields)
      ? parsed.data.form.customFields
      : [];
    for (const f of fields) {
      if (f.type !== "statement" && f.type !== "hidden" && !defsMap.has(f.id)) {
        defsMap.set(f.id, {
          id: f.id,
          label: f.label,
          type: f.type,
          options: f.options,
          min: f.min,
          max: f.max,
        });
      }
    }
  }
  return {
    reviewer:
      publication?.snapshot?.form?.enableReviews &&
      (await prisma.workspaceMember.findFirst({
        where: {
          workspaceId: access.waitlist.workspaceId,
          userId: access.user.id,
          role: { in: ["OWNER", "ADMIN"] },
        },
        select: { userId: true },
      })),
    scope: access.scope,
    visibility,
    ...access.waitlist,
    formFieldDefs: Array.from(defsMap.values()),
  };
}

async function verificationDelivery(waitListId, signupIds) {
  if (!signupIds.length) return new Map();
  const events = await prisma.$queryRaw`
    WITH ranked AS (
      SELECT
        json_extract(event."payload", '$.signUpId') AS "signUpId",
        event."payload",
        event."status" AS status,
        event."lastErrorCode",
        event."createdAt",
        event."processedAt",
        ROW_NUMBER() OVER (
          PARTITION BY json_extract(event."payload", '$.signUpId')
          ORDER BY REPLACE(event."createdAt", ' ', 'T') DESC, event."id" DESC
        ) AS rn
      FROM "outbox_events" AS event
      WHERE event."waitListId" = ${waitListId}
        AND event."type" = 'SIGNUP_VERIFICATION_REQUESTED'
        AND json_extract(event."payload", '$.signUpId') IN (${Prisma.join(signupIds)})
    )
    SELECT "signUpId", "payload", status, "lastErrorCode", "createdAt", "processedAt"
    FROM ranked
    WHERE rn = 1
  `;
  const latest = new Map();
  for (const event of events) {
    const payload = parseJsonValue(event.payload);
    const signupId = event.signUpId || payload?.signUpId;
    if (typeof signupId === "string" && !latest.has(signupId))
      latest.set(signupId, {
        status: event.status,
        issue: event.lastErrorCode,
        createdAt: parseSqliteDate(event.createdAt),
        processedAt: parseSqliteDate(event.processedAt),
      });
  }
  return latest;
}

const escapeLike = (v) => String(v ?? "").replace(/[\\%_]/g, (m) => "\\" + m);

function failedVerificationWhere(waitListId, filters) {
  return Prisma.sql`
    "signup"."waitListId" = ${waitListId}
    AND (${filters.visibleOnly === false} OR "signup"."freeAudienceVisible" = 1)
    AND (${filters.status} = 'all'
      OR (${filters.status} = 'verified' AND "signup"."verifiedAt" IS NOT NULL)
      OR (${filters.status} = 'pending' AND "signup"."submissionStatus"!='PARTIAL' AND "signup"."verifiedAt" IS NULL)
      OR (${filters.status} = 'partial' AND "signup"."submissionStatus" = 'PARTIAL')
      OR (${filters.status} = 'qualified' AND "signup"."submissionStatus" = 'QUALIFIED')
      OR (${filters.status} = 'disqualified' AND "signup"."submissionStatus" = 'DISQUALIFIED'))
    AND (${filters.query} = '' OR "signup"."id" = ${filters.query} OR LOWER("signup"."email") LIKE LOWER(${`%${escapeLike(filters.query)}%`}) ESCAPE '\\')
    AND (${filters.country} = '' OR LOWER("signup"."country") LIKE LOWER(${`%${escapeLike(filters.country)}%`}) ESCAPE '\\')
    AND (${filters.city} = '' OR LOWER("signup"."city") LIKE LOWER(${`%${escapeLike(filters.city)}%`}) ESCAPE '\\')
    AND (${filters.source} = '' OR LOWER("signup"."utmSource") LIKE LOWER(${`%${escapeLike(filters.source)}%`}) ESCAPE '\\')
    AND (${filters.landing} = '' OR LOWER("signup"."landingPage") LIKE LOWER(${`%${escapeLike(filters.landing)}%`}) ESCAPE '\\')
    AND (${filters.device} = ''
      OR LOWER("signup"."deviceType") LIKE LOWER(${`%${escapeLike(filters.device)}%`}) ESCAPE '\\'
      OR LOWER("signup"."device") LIKE LOWER(${`%${escapeLike(filters.device)}%`}) ESCAPE '\\')
    AND (${filters.utm} = ''
      OR LOWER("signup"."utmMedium") LIKE LOWER(${`%${escapeLike(filters.utm)}%`}) ESCAPE '\\'
      OR LOWER("signup"."utmCampaign") LIKE LOWER(${`%${escapeLike(filters.utm)}%`}) ESCAPE '\\'
      OR LOWER("signup"."utmTerm") LIKE LOWER(${`%${escapeLike(filters.utm)}%`}) ESCAPE '\\'
      OR LOWER("signup"."utmContent") LIKE LOWER(${`%${escapeLike(filters.utm)}%`}) ESCAPE '\\'
      OR LOWER("signup"."referrer") LIKE LOWER(${`%${escapeLike(filters.utm)}%`}) ESCAPE '\\')
    AND EXISTS (
      SELECT 1
      FROM "outbox_events" AS "latest"
      WHERE "latest"."waitListId" = "signup"."waitListId"
        AND "latest"."type" = 'SIGNUP_VERIFICATION_REQUESTED'
        AND json_extract("latest"."payload", '$.signUpId') = "signup"."id"
        AND "latest"."status" = 'FAILED'
        AND "latest"."lastErrorCode" IS NOT 'RECIPIENT_SUPPRESSED'
        AND (
          "latest"."lastErrorCode" IS NOT 'SIGNUP_NOT_SENDABLE'
          OR (
            EXISTS (
              SELECT 1
              FROM "wait_lists" AS "eligibleWaitList"
              WHERE "eligibleWaitList"."id" = "signup"."waitListId"
                AND "eligibleWaitList"."status" = 'PUBLISHED'
                AND NOT EXISTS (
                  SELECT 1
                  FROM "email_suppressions" AS "suppression"
                  WHERE "suppression"."workspaceId" = "eligibleWaitList"."workspaceId"
                    AND "suppression"."emailNormalized" = COALESCE(NULLIF("signup"."emailNormalized", ''), LOWER(TRIM("signup"."email")))
                )
            )
          )
        )
        AND NOT EXISTS (
          SELECT 1
          FROM "outbox_events" AS "newer"
          WHERE "newer"."waitListId" = "latest"."waitListId"
            AND "newer"."type" = "latest"."type"
            AND json_extract("newer"."payload", '$.signUpId') = json_extract("latest"."payload", '$.signUpId')
            AND (REPLACE("newer"."createdAt", ' ', 'T') > REPLACE("latest"."createdAt", ' ', 'T')
              OR (REPLACE("newer"."createdAt", ' ', 'T') = REPLACE("latest"."createdAt", ' ', 'T') AND "newer"."id" > "latest"."id"))
        )
    )`;
}

function failedVerificationAfter(filters, cursor) {
  if (!cursor) return Prisma.empty;
  if (filters.sort === "joined_asc") {
    const cursorIso = toSqliteIso(cursor.createdAt);
    return Prisma.sql`AND (julianday("signup"."createdAt") > julianday(${cursorIso}) OR (julianday("signup"."createdAt") = julianday(${cursorIso}) AND "signup"."id" > ${cursor.id}))`;
  }
  if (filters.sort === "joined_desc") {
    const cursorIso = toSqliteIso(cursor.createdAt);
    return Prisma.sql`AND (julianday("signup"."createdAt") < julianday(${cursorIso}) OR (julianday("signup"."createdAt") = julianday(${cursorIso}) AND "signup"."id" < ${cursor.id}))`;
  }
  if (filters.sort === "email_asc") {
    return Prisma.sql`AND ("signup"."email" > ${cursor.email} OR ("signup"."email" = ${cursor.email} AND "signup"."id" > ${cursor.id}))`;
  }
  if (filters.sort === "email_desc") {
    return Prisma.sql`AND ("signup"."email" < ${cursor.email} OR ("signup"."email" = ${cursor.email} AND "signup"."id" > ${cursor.id}))`;
  }
  if (filters.sort === "points_asc") {
    return Prisma.sql`AND ("signup"."points" > ${cursor.points} OR ("signup"."points" = ${cursor.points} AND "signup"."id" > ${cursor.id}))`;
  }
  if (filters.sort === "points_desc") {
    return Prisma.sql`AND ("signup"."points" < ${cursor.points} OR ("signup"."points" = ${cursor.points} AND "signup"."id" > ${cursor.id}))`;
  }
  if (filters.sort === "status_desc") {
    return cursor.verifiedAt
      ? Prisma.sql`AND ("signup"."verifiedAt" IS NULL OR ("signup"."verifiedAt" IS NOT NULL AND "signup"."id" > ${cursor.id}))`
      : Prisma.sql`AND "signup"."verifiedAt" IS NULL AND "signup"."id" > ${cursor.id}`;
  }
  if (filters.sort === "status_asc") {
    return cursor.verifiedAt
      ? Prisma.sql`AND "signup"."verifiedAt" IS NOT NULL AND "signup"."id" > ${cursor.id}`
      : Prisma.sql`AND ("signup"."verifiedAt" IS NOT NULL OR ("signup"."verifiedAt" IS NULL AND "signup"."id" > ${cursor.id}))`;
  }
  return Prisma.empty;
}

function audienceExportAfter(sort, cursor) {
  if (!cursor) return {};
  if (sort === "joined_asc") {
    return {
      OR: [
        { createdAt: { gt: cursor.createdAt } },
        { createdAt: cursor.createdAt, id: { gt: cursor.id } },
      ],
    };
  }
  if (sort === "joined_desc") {
    return {
      OR: [
        { createdAt: { lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, id: { lt: cursor.id } },
      ],
    };
  }
  if (sort === "email_asc" || sort === "email_desc") {
    return {
      OR: [
        { email: { [sort === "email_asc" ? "gt" : "lt"]: cursor.email } },
        { email: cursor.email, id: { gt: cursor.id } },
      ],
    };
  }
  if (sort === "points_asc" || sort === "points_desc") {
    return {
      OR: [
        { points: { [sort === "points_asc" ? "gt" : "lt"]: cursor.points } },
        { points: cursor.points, id: { gt: cursor.id } },
      ],
    };
  }
  if (sort === "status_desc") {
    return cursor.verifiedAt
      ? {
          OR: [
            { verifiedAt: { lt: cursor.verifiedAt } },
            { verifiedAt: null },
            { verifiedAt: cursor.verifiedAt, id: { gt: cursor.id } },
          ],
        }
      : { verifiedAt: null, id: { gt: cursor.id } };
  }
  if (sort === "status_asc") {
    return cursor.verifiedAt
      ? {
          OR: [
            { verifiedAt: { gt: cursor.verifiedAt } },
            { verifiedAt: cursor.verifiedAt, id: { gt: cursor.id } },
          ],
        }
      : {
          OR: [{ verifiedAt: null, id: { gt: cursor.id } }, { verifiedAt: { not: null } }],
        };
  }
  return {};
}

function positionAudienceWhere(waitListId, filters) {
  return Prisma.sql`
    "signup"."waitListId" = ${waitListId}
    AND (${filters.visibleOnly === false} OR "signup"."freeAudienceVisible" = 1)
    AND (${filters.status} = 'all'
      OR (${filters.status} = 'verified' AND "signup"."verifiedAt" IS NOT NULL)
      OR (${filters.status} = 'pending' AND "signup"."submissionStatus"!='PARTIAL' AND "signup"."verifiedAt" IS NULL)
      OR (${filters.status} = 'partial' AND "signup"."submissionStatus" = 'PARTIAL')
      OR (${filters.status} = 'qualified' AND "signup"."submissionStatus" = 'QUALIFIED')
      OR (${filters.status} = 'disqualified' AND "signup"."submissionStatus" = 'DISQUALIFIED'))
    AND (${filters.query} = '' OR "signup"."id" = ${filters.query} OR LOWER("signup"."email") LIKE LOWER(${`%${escapeLike(filters.query)}%`}) ESCAPE '\\')
    AND (${filters.country} = '' OR LOWER("signup"."country") LIKE LOWER(${`%${escapeLike(filters.country)}%`}) ESCAPE '\\')
    AND (${filters.city} = '' OR LOWER("signup"."city") LIKE LOWER(${`%${escapeLike(filters.city)}%`}) ESCAPE '\\')
    AND (${filters.source} = '' OR LOWER("signup"."utmSource") LIKE LOWER(${`%${escapeLike(filters.source)}%`}) ESCAPE '\\')
    AND (${filters.landing} = '' OR LOWER("signup"."landingPage") LIKE LOWER(${`%${escapeLike(filters.landing)}%`}) ESCAPE '\\')
    AND (${filters.device} = ''
      OR LOWER("signup"."deviceType") LIKE LOWER(${`%${escapeLike(filters.device)}%`}) ESCAPE '\\'
      OR LOWER("signup"."device") LIKE LOWER(${`%${escapeLike(filters.device)}%`}) ESCAPE '\\')
    AND (${filters.utm} = ''
      OR LOWER("signup"."utmMedium") LIKE LOWER(${`%${escapeLike(filters.utm)}%`}) ESCAPE '\\'
      OR LOWER("signup"."utmCampaign") LIKE LOWER(${`%${escapeLike(filters.utm)}%`}) ESCAPE '\\'
      OR LOWER("signup"."utmTerm") LIKE LOWER(${`%${escapeLike(filters.utm)}%`}) ESCAPE '\\'
      OR LOWER("signup"."utmContent") LIKE LOWER(${`%${escapeLike(filters.utm)}%`}) ESCAPE '\\'
      OR LOWER("signup"."referrer") LIKE LOWER(${`%${escapeLike(filters.utm)}%`}) ESCAPE '\\')
  `;
}

async function rankedAudiencePage(waitListId, filters, pageIndex) {
  const where = positionAudienceWhere(waitListId, filters);
  return prisma.$queryRaw`
    WITH referral_scores AS (
      SELECT referral."referredById" AS "referrerId", COUNT(*) AS score
      FROM "referrals" AS referral
      INNER JOIN "sign_ups" AS referred ON referred."id" = referral."signUpId"
      INNER JOIN "sign_ups" AS referrer
        ON referrer."id" = referral."referredById"
       AND referrer."waitListId" = referred."waitListId"
      INNER JOIN "wait_lists" AS campaign
        ON campaign."id" = referred."waitListId"
       AND campaign."showReferrals" = 1
      WHERE referred."waitListId" = ${waitListId}
        AND referred."verifiedAt" IS NOT NULL
        AND referrer."verifiedAt" IS NOT NULL
        AND referral."reviewStatus" IN ('CLEAR', 'APPROVED')
        AND referral."referredById" IS NOT NULL
        AND referral."referredById" <> referral."signUpId"
      GROUP BY referral."referredById"
    ), ranked AS (
      SELECT signup."id", signup."createdAt",
        ROW_NUMBER() OVER (
          ORDER BY COALESCE(score.score, 0) DESC, REPLACE(signup."createdAt", ' ', 'T') ASC, signup."id" ASC
        ) AS position
      FROM "sign_ups" AS signup
      LEFT JOIN referral_scores AS score ON score."referrerId" = signup."id"
      WHERE signup."waitListId" = ${waitListId}
    )
    SELECT ranked."id", ranked.position
    FROM ranked
    INNER JOIN "sign_ups" AS signup ON signup."id" = ranked."id"
    WHERE ${where}
    ORDER BY
      CASE WHEN ${filters.sort} = 'position_asc' THEN ranked.position END ASC,
      CASE WHEN ${filters.sort} = 'position_desc' THEN ranked.position END DESC,
      REPLACE(ranked."createdAt", ' ', 'T') ASC,
      ranked."id" ASC
    LIMIT ${AUDIENCE_PAGE_SIZE + 1}
    OFFSET ${pageIndex * AUDIENCE_PAGE_SIZE}
  `;
}

async function rankedFailedAudiencePage(waitListId, filters, pageIndex) {
  const where = filteredWhere(waitListId, filters);
  return prisma.$queryRaw`
    WITH referral_scores AS (
      SELECT referral."referredById" AS "referrerId", COUNT(*) AS score
      FROM "referrals" AS referral
      INNER JOIN "sign_ups" AS referred ON referred."id" = referral."signUpId"
      INNER JOIN "sign_ups" AS referrer
        ON referrer."id" = referral."referredById"
       AND referrer."waitListId" = referred."waitListId"
      INNER JOIN "wait_lists" AS campaign
        ON campaign."id" = referred."waitListId"
       AND campaign."showReferrals" = 1
      WHERE referred."waitListId" = ${waitListId}
        AND referred."verifiedAt" IS NOT NULL
        AND referrer."verifiedAt" IS NOT NULL
        AND referral."reviewStatus" IN ('CLEAR', 'APPROVED')
        AND referral."referredById" IS NOT NULL
        AND referral."referredById" <> referral."signUpId"
      GROUP BY referral."referredById"
    ), ranked AS (
      SELECT signup."id", signup."createdAt",
        ROW_NUMBER() OVER (
          ORDER BY COALESCE(score.score, 0) DESC, REPLACE(signup."createdAt", ' ', 'T') ASC, signup."id" ASC
        ) AS position
      FROM "sign_ups" AS signup
      LEFT JOIN referral_scores AS score ON score."referrerId" = signup."id"
      WHERE signup."waitListId" = ${waitListId}
    )
    SELECT ranked."id", ranked.position
    FROM ranked
    INNER JOIN "sign_ups" AS signup ON signup."id" = ranked."id"
    WHERE ${where}
    ORDER BY
      CASE WHEN ${filters.sort} = 'position_asc' THEN ranked.position END ASC,
      CASE WHEN ${filters.sort} = 'position_desc' THEN ranked.position END DESC,
      REPLACE(ranked."createdAt", ' ', 'T') ASC,
      ranked."id" ASC
    LIMIT ${AUDIENCE_PAGE_SIZE + 1}
    OFFSET ${pageIndex * AUDIENCE_PAGE_SIZE}
  `;
}

// Position export needs one snapshot across chunks so ranks never shift between
// batches. We query all matching { id, position } pairs in fixed rank order, then
// yield slices of 500 to hydrate full signup fields without loading all columns.
function rankedPositionQuerySql(waitListId, filters, whereBuilder) {
  const where = whereBuilder(waitListId, filters);
  const direction = filters.sort === "position_desc" ? Prisma.raw("DESC") : Prisma.raw("ASC");
  return Prisma.sql`
    WITH referral_scores AS (
      SELECT referral."referredById" AS "referrerId", COUNT(*) AS score
      FROM "referrals" AS referral
      INNER JOIN "sign_ups" AS referred ON referred."id" = referral."signUpId"
      INNER JOIN "sign_ups" AS referrer
        ON referrer."id" = referral."referredById"
       AND referrer."waitListId" = referred."waitListId"
      INNER JOIN "wait_lists" AS campaign
        ON campaign."id" = referred."waitListId"
       AND campaign."showReferrals" = 1
      WHERE referred."waitListId" = ${waitListId}
        AND referred."verifiedAt" IS NOT NULL
        AND referrer."verifiedAt" IS NOT NULL
        AND referral."reviewStatus" IN ('CLEAR', 'APPROVED')
        AND referral."referredById" IS NOT NULL
        AND referral."referredById" <> referral."signUpId"
      GROUP BY referral."referredById"
    ), ranked AS (
      SELECT signup."id", signup."createdAt",
        ROW_NUMBER() OVER (
          ORDER BY COALESCE(score.score, 0) DESC, REPLACE(signup."createdAt", ' ', 'T') ASC, signup."id" ASC
        ) AS position
      FROM "sign_ups" AS signup
      LEFT JOIN referral_scores AS score ON score."referrerId" = signup."id"
      WHERE signup."waitListId" = ${waitListId}
    )
    SELECT ranked."id", ranked.position
    FROM ranked
    INNER JOIN "sign_ups" AS signup ON signup."id" = ranked."id"
    WHERE ${where}
    ORDER BY ranked.position ${direction}
  `;
}

async function* streamRankedPositions(sql, { batchSize = 500 } = {}) {
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 5000) {
    throw new RangeError("batchSize must be an integer between 1 and 5000");
  }
  const rows = await prisma.$queryRaw(sql);
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    yield rows.slice(offset, offset + batchSize);
  }
}

function responseFilter(params, access, filters) {
  const get = (k) => params.get(k)?.trim() || "";
  const mine = get("mine");
  const field = get("question"),
    answer = get("answer"),
    tag = get("tag"),
    from = get("from"),
    until = get("until");
  const numeric = ["min", "max", "score", "maxScore"];
  if (
    ![mine, field, answer, tag, from, until, ...numeric.map(get)].some(Boolean) &&
    filters.status !== "completed"
  )
    return null;
  if (
    access.kind !== "FORM" ||
    isPositionSort(filters.sort) ||
    answer.length > 300 ||
    tag.length > 40 ||
    (field && !access.formFieldDefs.some((f) => f.id === field)) ||
    (!field && (answer || get("min") || get("max"))) ||
    [from, until].some((date) => date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) ||
    numeric.some((k) => get(k) && !Number.isFinite(Number(get(k))))
  )
    return false;
  const clauses = [];
  if (mine) {
    if (!access.reviewer || mine !== "1") return false;
    clauses.push(
      Prisma.sql`EXISTS(SELECT 1 FROM application_reviews r WHERE r.signupId=signup.id AND r.assigneeId=${access.reviewer.userId})`,
    );
  }
  if (from) clauses.push(Prisma.sql`date(signup.createdAt)>=${from}`);
  if (until) clauses.push(Prisma.sql`date(signup.createdAt)<=${until}`);
  if (tag)
    clauses.push(
      Prisma.sql`EXISTS(SELECT 1 FROM json_each(signup.tags) WHERE lower(value)=lower(${tag}))`,
    );
  if (get("score")) clauses.push(Prisma.sql`signup.qualificationScore>=${Number(get("score"))}`);
  if (get("maxScore"))
    clauses.push(Prisma.sql`signup.qualificationScore<=${Number(get("maxScore"))}`);
  if (field) {
    const test = [
      Prisma.sql`json_extract(a.value,'$.id')=${field}`,
      Prisma.sql`coalesce(json_extract(a.value,'$.value'),'') NOT IN ('','[]')`,
    ];
    if (answer)
      test.push(
        Prisma.sql`EXISTS(SELECT 1 FROM json_each(a.value,'$.value') v WHERE lower(v.value)=lower(${answer}))`,
      );
    if (get("min") || get("max")) {
      test.push(
        Prisma.sql`json_extract(a.value,'$.value')!='' AND json_extract(a.value,'$.type') IN ('number','nps','rating','scale')`,
      );
      if (get("min"))
        test.push(Prisma.sql`CAST(json_extract(a.value,'$.value') AS REAL)>=${Number(get("min"))}`);
      if (get("max"))
        test.push(Prisma.sql`CAST(json_extract(a.value,'$.value') AS REAL)<=${Number(get("max"))}`);
    }
    clauses.push(
      Prisma.sql`EXISTS(SELECT 1 FROM json_each(signup.customFields) a WHERE ${Prisma.join(test, " AND ")})`,
    );
  }
  if (filters.status === "completed") {
    filters.status = "all";
    clauses.push(Prisma.sql`signup.submissionStatus='COMPLETED'`);
  }
  return Prisma.join(clauses, " AND ");
}
function filteredWhere(id, filters) {
  const base =
    filters.delivery === "failed"
      ? failedVerificationWhere(id, filters)
      : positionAudienceWhere(id, filters);
  return filters.extra ? Prisma.sql`${base} AND ${filters.extra}` : base;
}
async function filteredPage(waitListId, filters, cursor, take, offset = null) {
  const where = filteredWhere(waitListId, filters);
  const after = offset == null ? failedVerificationAfter(filters, cursor) : Prisma.empty;
  const paging =
    offset == null ? Prisma.sql`LIMIT ${take}` : Prisma.sql`LIMIT ${take} OFFSET ${offset}`;
  const rows = await prisma.$queryRaw`
    SELECT "signup"."id", "signup"."email", "signup"."phone", "signup"."createdAt", "signup"."verifiedAt",
      "signup"."country", "signup"."city", "signup"."timezone",
      "signup"."device", "signup"."deviceType",
      "signup"."referralCode", "signup"."utmSource", "signup"."utmMedium",
      "signup"."utmCampaign", "signup"."utmTerm", "signup"."utmContent",
      "signup"."landingPage", "signup"."referrer", "signup"."points", "signup"."submissionStatus", "signup"."qualificationScore",
       "signup"."customFields", "signup"."tags","signup"."hiddenFields","signup"."endingId","signup"."editHistory","signup"."editRevision","signup"."editUntil","signup"."draftExpiresAt"
    FROM "sign_ups" AS "signup"
    WHERE ${where} ${after}
    ORDER BY
      CASE WHEN ${filters.sort} = 'joined_asc' THEN julianday("signup"."createdAt") END ASC,
      CASE WHEN ${filters.sort} = 'joined_desc' THEN julianday("signup"."createdAt") END DESC,
      CASE WHEN ${filters.sort} = 'email_asc' THEN "signup"."email" END ASC,
      CASE WHEN ${filters.sort} = 'email_desc' THEN "signup"."email" END DESC,
      CASE WHEN ${filters.sort} = 'points_desc' THEN "signup"."points" END DESC,
      CASE WHEN ${filters.sort} = 'points_asc' THEN "signup"."points" END ASC,
      CASE WHEN ${filters.sort} = 'status_desc' THEN ("signup"."verifiedAt" IS NOT NULL) END DESC,
      CASE WHEN ${filters.sort} = 'status_asc' THEN ("signup"."verifiedAt" IS NOT NULL) END ASC,
      CASE WHEN ${filters.sort} IN ('position_asc', 'position_desc') THEN julianday("signup"."createdAt") END ASC,
      CASE WHEN ${filters.sort} IN ('position_asc', 'position_desc') THEN "signup"."id" END ASC,
      CASE WHEN ${filters.sort} = 'joined_asc' THEN "signup"."id" END ASC,
      CASE WHEN ${filters.sort} = 'joined_desc' THEN "signup"."id" END DESC,
      CASE WHEN ${filters.sort} NOT IN ('joined_asc', 'joined_desc') THEN "signup"."id" END ASC
    ${paging}`;
  return rows.map((row) => ({
    ...row,
    createdAt: parseSqliteDate(row.createdAt),
    verifiedAt: parseSqliteDate(row.verifiedAt),
    points: Number(row.points ?? 0),
    qualificationScore: Number(row.qualificationScore || 0),
    editRevision: Number(row.editRevision || 0),
    ...Object.fromEntries(
      ["tags", "customFields", "hiddenFields", "editHistory"].map((k) => [
        k,
        typeof row[k] === "string" ? JSON.parse(row[k]) : row[k],
      ]),
    ),
  }));
}

async function filteredCount(waitListId, filters) {
  const where = filteredWhere(waitListId, filters);
  const [result] = await prisma.$queryRaw(
    Prisma.sql`SELECT COUNT(*) AS total FROM "sign_ups" AS "signup" WHERE ${where}`,
  );
  return Number(result?.total ?? 0);
}

// The cursor row only supplies keyset coordinates; it must not have to still
// match the failed-delivery predicate (a retry on that row removes it from the
// failed set, and the next page would otherwise dead-end at 400).
async function failedVerificationCursor(waitListId, cursorId) {
  const [row] = await prisma.$queryRaw(Prisma.sql`
    SELECT "signup"."id", "signup"."createdAt"
    FROM "sign_ups" AS "signup"
    WHERE "signup"."waitListId" = ${waitListId} AND "signup"."id" = ${cursorId}
    LIMIT 1`);
  if (!row) return null;
  return { id: row.id, createdAt: parseSqliteDate(row.createdAt) };
}

const ROW_SELECT = {
  id: true,
  email: true,
  phone: true,
  createdAt: true,
  verifiedAt: true,
  country: true,
  city: true,
  timezone: true,
  device: true,
  deviceType: true,
  referralCode: true,
  referrer: true,
  landingPage: true,
  utmSource: true,
  utmMedium: true,
  utmCampaign: true,
  utmTerm: true,
  utmContent: true,
  points: true,
  customFields: true,
  editHistory: true,
  editRevision: true,
  editUntil: true,
  draftExpiresAt: true,
  submissionStatus: true,
  qualificationScore: true,
  tags: true,
  hiddenFields: true,
  endingId: true,
  referredBy: {
    select: {
      referredBy: {
        select: {
          id: true,
          email: true,
          freeAudienceVisible: true,
          phone: true,
          verifiedAt: true,
          createdAt: true,
          country: true,
          city: true,
          device: true,
          deviceType: true,
          referralCode: true,
          utmSource: true,
          points: true,
        },
      },
    },
  },
};

// "Select all" support: every matching id (capped), honoring the same filters
// and workspace scope as the list itself.
const ID_SELECT_LIMIT = 2000;

export async function GET(request, { params }) {
  const { id } = await params;
  try {
    const access = await getAccess(request, id);
    if (access.response) return access.response;
    const url = new URL(request.url);
    const filters = parseAudienceFilters(url.searchParams);
    if (filters.error) return NextResponse.json({ error: filters.error }, { status: 400 });
    filters.visibleOnly = !access.visibility.unrestricted;
    const direction = filters.sort === "joined_asc" ? "asc" : "desc";
    const cursor = url.searchParams.get("cursor");
    const pageIndex = Math.max(0, Number.parseInt(url.searchParams.get("page") || "0", 10) || 0);
    filters.extra = responseFilter(url.searchParams, access, filters);
    if (filters.extra === false)
      return NextResponse.json({ error: "Check response filters." }, { status: 400 });
    const failedOnly = filters.delivery === "failed" || Boolean(filters.extra);
    const cursorMode = isJoinedSort(filters.sort);
    if (cursor && cursorMode && cursor.length > 128)
      return NextResponse.json({ error: "Invalid page cursor." }, { status: 400 });

    if (url.searchParams.get("select") === "ids") {
      const ids = failedOnly
        ? (await filteredPage(id, filters, null, ID_SELECT_LIMIT + 1)).map((row) => row.id)
        : (
            await prisma.signUp.findMany({
              where: audienceWhere(id, access.scope, filters),
              select: { id: true },
              orderBy: [{ id: "asc" }],
              take: ID_SELECT_LIMIT + 1,
            })
          ).map((row) => row.id);
      return NextResponse.json({
        ids: ids.slice(0, ID_SELECT_LIMIT),
        truncated: ids.length > ID_SELECT_LIMIT,
      });
    }

    let positions = new Map();

    let rows;
    let total;
    if (cursorMode && !failedOnly) {
      const where = audienceWhere(id, access.scope, filters);
      if (cursor) {
        const cursorExists = await prisma.signUp.findFirst({
          where: { ...where, id: cursor },
          select: { id: true },
        });
        if (!cursorExists)
          return NextResponse.json({ error: "Invalid page cursor." }, { status: 400 });
      }
      [rows, total] = await Promise.all([
        prisma.signUp.findMany({
          where,
          select: ROW_SELECT,
          orderBy: [{ createdAt: direction }, { id: direction }],
          take: AUDIENCE_PAGE_SIZE + 1,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        }),
        prisma.signUp.count({ where }),
      ]);
    } else if (cursorMode) {
      const after = cursor ? await failedVerificationCursor(id, cursor) : null;
      if (cursor && !after)
        return NextResponse.json({ error: "Invalid page cursor." }, { status: 400 });
      [rows, total] = await Promise.all([
        filteredPage(id, filters, after, AUDIENCE_PAGE_SIZE + 1),
        filteredCount(id, filters),
      ]);
    } else if (!failedOnly && !isPositionSort(filters.sort)) {
      const where = audienceWhere(id, access.scope, filters);
      [rows, total] = await Promise.all([
        prisma.signUp.findMany({
          where,
          select: ROW_SELECT,
          orderBy: audienceOrderBy(filters.sort),
          skip: pageIndex * AUDIENCE_PAGE_SIZE,
          take: AUDIENCE_PAGE_SIZE + 1,
        }),
        prisma.signUp.count({ where }),
      ]);
    } else if (!failedOnly) {
      const where = audienceWhere(id, access.scope, filters);
      const [matches, count] = await Promise.all([
        access.showReferrals
          ? rankedAudiencePage(id, filters, pageIndex)
          : prisma.signUp.findMany({
              where,
              select: { id: true, createdAt: true },
              orderBy: [{ createdAt: "asc" }, { id: "asc" }],
              skip: pageIndex * AUDIENCE_PAGE_SIZE,
              take: AUDIENCE_PAGE_SIZE + 1,
            }),
        prisma.signUp.count({ where }),
      ]);
      total = count;
      const slice = access.showReferrals
        ? matches.map((row) => ({ ...row, position: Number(row.position) }))
        : matches;
      positions = new Map(
        slice
          .filter((row) => Number.isSafeInteger(row.position) && row.position > 0)
          .map((row) => [row.id, row.position]),
      );
      const fetched = await prisma.signUp.findMany({
        where: { id: { in: slice.map((row) => row.id) } },
        select: ROW_SELECT,
      });
      const byId = new Map(fetched.map((row) => [row.id, row]));
      rows = slice.map((row) => byId.get(row.id)).filter(Boolean);
    } else {
      const [matches, count] = await Promise.all([
        access.showReferrals && isPositionSort(filters.sort)
          ? rankedFailedAudiencePage(id, filters, pageIndex)
          : filteredPage(id, filters, null, AUDIENCE_PAGE_SIZE + 1, pageIndex * AUDIENCE_PAGE_SIZE),
        filteredCount(id, filters),
      ]);
      total = count;
      if (access.showReferrals && isPositionSort(filters.sort)) {
        positions = new Map(
          matches
            .map((row) => ({ id: row.id, position: Number(row.position) }))
            .filter((row) => Number.isSafeInteger(row.position) && row.position > 0)
            .map((row) => [row.id, row.position]),
        );
        const fetched = await prisma.signUp.findMany({
          where: { id: { in: matches.map((row) => row.id) } },
          select: ROW_SELECT,
        });
        const byId = new Map(fetched.map((row) => [row.id, row]));
        rows = matches.map((row) => byId.get(row.id)).filter(Boolean);
      } else {
        rows = matches;
      }
    }
    const hasMore = rows.length > AUDIENCE_PAGE_SIZE;
    const pageRows = rows.slice(0, AUDIENCE_PAGE_SIZE);
    const [referralCounts, delivery, pagePositions] = await Promise.all([
      access.showReferrals
        ? getEligibleReferralCounts(
            prisma,
            id,
            pageRows.map((row) => row.id),
          )
        : new Map(),
      verificationDelivery(
        id,
        pageRows.map((row) => row.id),
      ),
      access.showReferrals && !failedOnly && !isPositionSort(filters.sort)
        ? getCampaignPositions(
            prisma,
            id,
            pageRows.map((row) => row.id),
          )
        : positions,
    ]);
    const reviews = access.reviewer
      ? await prisma.applicationReview.findMany({
          where: { signupId: { in: pageRows.map((r) => r.id) } },
          select: { signupId: true, state: true },
        })
      : [];
    const page = pageRows.map((row) => ({
      reviewState:
        access.reviewer && row.submissionStatus !== "PARTIAL"
          ? reviews.find((r) => r.signupId === row.id)?.state || "Unreviewed"
          : undefined,
      ...row,
      referredBy:
        row.referredBy?.[0]?.referredBy &&
        (!filters.visibleOnly || row.referredBy[0].referredBy.freeAudienceVisible)
          ? row.referredBy[0].referredBy
          : null,
      verificationDelivery: delivery.get(row.id) ?? null,
      referralCount: referralCounts.get(row.id) ?? 0,
      position: pagePositions.get(row.id) ?? null,
    }));
    const flags = {
      reviewsEnabled: !!access.reviewer,
      projectKind: access.kind || "WAITLIST",
      formFieldDefs: access.formFieldDefs || [],
      showReferrals: access.showReferrals,
      sendEmailsToSubscribers: access.sendEmailsToSubscribers,
      publicSlug: access.publicSlug,
      hiddenSignups: filters.visibleOnly
        ? await prisma.signUp.count({ where: { waitListId: id, freeAudienceVisible: false } })
        : 0,
    };
    return NextResponse.json({
      data: page,
      total,
      flags,
      nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null,
      hasMore,
    });
  } catch (error) {
    console.error("Error fetching audience:", error);
    return NextResponse.json({ error: "Unable to load subscribers." }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  const { id } = await params;
  try {
    const access = await getAccess(request, id);
    if (access.response) return access.response;
    const url = new URL(request.url);
    const filters = parseAudienceFilters(url.searchParams);
    if (filters.error) return NextResponse.json({ error: filters.error }, { status: 400 });
    filters.visibleOnly = !access.visibility.unrestricted;
    // Rank positions only exist when the campaign shows referrals. The list
    // endpoint ignores a position sort otherwise and returns join order, so
    // normalize the same way here: a hand-crafted ?sort=position_desc export
    // must still match the rows and order shown in the table.
    if (isPositionSort(filters.sort) && !access.showReferrals) filters.sort = "joined_asc";
    const formFieldDefs = Array.isArray(access.formFieldDefs) ? access.formFieldDefs : [];
    const customFieldMap = new Map(formFieldDefs.map((field) => [field.id, field.label]));
    const columns = parseExportColumns(
      url.searchParams.get("columns"),
      formFieldDefs.map((field) => field.id),
    );
    if (!columns)
      return NextResponse.json({ error: "Select at least one export column." }, { status: 400 });
    const direction = filters.sort === "joined_asc" ? "asc" : "desc";
    filters.extra = responseFilter(url.searchParams, access, filters);
    if (filters.extra === false)
      return NextResponse.json({ error: "Check response filters." }, { status: 400 });
    const failedOnly = filters.delivery === "failed" || Boolean(filters.extra);
    const where = audienceWhere(id, access.scope, filters);
    const needReferrals = columns.includes("referrals");
    const needPosition = columns.includes("position") && access.showReferrals;
    const select = { id: true, email: true, createdAt: true, verifiedAt: true };
    if (columns.includes("submission_status") || columns.includes("status"))
      select.submissionStatus = true;
    if (columns.includes("qualification_score")) select.qualificationScore = true;
    if (columns.includes("tags")) select.tags = true;
    if (columns.some((col) => col.startsWith("cf:"))) select.customFields = true;
    if (columns.includes("phone")) select.phone = true;
    if (columns.includes("country")) select.country = true;
    if (columns.includes("city")) select.city = true;
    if (columns.includes("timezone")) select.timezone = true;
    if (columns.includes("device")) select.device = true;
    if (columns.includes("device_type")) select.deviceType = true;
    if (columns.includes("source")) select.utmSource = true;
    if (columns.includes("utm_medium")) select.utmMedium = true;
    if (columns.includes("utm_campaign")) select.utmCampaign = true;
    if (columns.includes("utm_term")) select.utmTerm = true;
    if (columns.includes("utm_content")) select.utmContent = true;
    if (columns.includes("landing_page")) select.landingPage = true;
    if (columns.includes("referrer")) select.referrer = true;
    if (columns.includes("points") || filters.sort.startsWith("points_")) select.points = true;
    if (columns.includes("referral_code")) select.referralCode = true;
    if (columns.includes("referred_by"))
      select.referredBy = {
        select: { referredBy: { select: { email: true, freeAudienceVisible: true } } },
      };
    const joinedSort = isJoinedSort(filters.sort);
    const positionSort = isPositionSort(filters.sort);
    const children = url.searchParams.get("rows") === "groups";
    if (children) select.customFields = true;
    const encoder = new TextEncoder();
    async function* generateCsv() {
      yield `${children ? "Response ID,Group ID,Group,Row ID,Field ID,Field,Answer" : exportHeaderRow(columns, customFieldMap)}\r\n`;

      // Position-sort rows carry their rank from the cursor below, so the global
      // positions map is only needed when the position column is exported under
      // some other sort order.
      const positions =
        needPosition && !positionSort ? await getCampaignPositions(prisma, id) : new Map();
      const enrichAndStream = async function* (rows) {
        const ids = rows.map((row) => row.id);
        const counts = needReferrals ? await getEligibleReferralCounts(prisma, id, ids) : new Map();
        for (const row of rows) {
          if (filters.visibleOnly && row.referredBy?.[0]?.referredBy?.freeAudienceVisible === false)
            row.referredBy = [];
          const position = row.position ?? positions.get(row.id) ?? "";
          if (children) {
            for (const group of row.customFields || [])
              if (group.type === "group")
                for (const entry of group.value)
                  for (const col of group.columns)
                    yield (
                      [
                        row.id,
                        group.id,
                        group.label,
                        entry.id,
                        col.id,
                        col.label,
                        entry.values[col.id],
                      ]
                        .map(csvCell)
                        .join(",") + "\r\n"
                    );
            continue;
          }
          yield `${buildExportRow(row, columns, { referralCount: counts.get(row.id) ?? 0, position, customFieldMap })}\r\n`;
        }
      };

      // Stream a position sort in exact rank order. The server-side cursor pins
      // the ranked snapshot so order cannot shift between batches; we then fetch
      // full rows for each bounded id batch (reusing the dynamic `select`) and
      // reorder them to match the cursor, the same id-then-fields pattern the
      // list endpoint uses, but batched so memory stays flat.
      const streamPositionCursor = async function* (whereBuilder) {
        const cursorSql = rankedPositionQuerySql(id, filters, whereBuilder);
        for await (const batch of streamRankedPositions(cursorSql)) {
          const orderedRefs = batch.map((row) => ({ id: row.id, position: Number(row.position) }));
          const rows = await prisma.signUp.findMany({
            where: { id: { in: orderedRefs.map((ref) => ref.id) } },
            select,
          });
          const byId = new Map(rows.map((row) => [row.id, row]));
          const orderedRows = orderedRefs
            .map((ref) => {
              const row = byId.get(ref.id);
              return row ? { ...row, position: ref.position } : null;
            })
            .filter(Boolean);
          for await (const row of enrichAndStream(orderedRows)) yield row;
        }
      };

      if (!failedOnly && !positionSort) {
        const orderBy = joinedSort
          ? [{ createdAt: direction }, { id: direction }]
          : audienceOrderBy(filters.sort);
        let cursor;
        while (true) {
          const rows = await prisma.signUp.findMany({
            where: cursor ? { AND: [where, audienceExportAfter(filters.sort, cursor)] } : where,
            select,
            orderBy,
            take: 500,
          });
          for await (const row of enrichAndStream(rows)) yield row;
          if (rows.length < 500) break;
          cursor = rows.at(-1);
        }
      } else if (!failedOnly) {
        // Regular position sort: stream ids in fixed rank order from the cursor.
        for await (const row of streamPositionCursor(positionAudienceWhere)) yield row;
      } else if (joinedSort) {
        let failedCursor;
        while (true) {
          const rows = await filteredPage(id, filters, failedCursor, 500);
          for await (const row of enrichAndStream(rows)) yield row;
          if (rows.length < 500) break;
          failedCursor = { id: rows.at(-1).id, createdAt: rows.at(-1).createdAt };
        }
      } else if (!positionSort) {
        let failedCursor;
        while (true) {
          const rows = await filteredPage(id, filters, failedCursor, 500);
          for await (const row of enrichAndStream(rows)) yield row;
          if (rows.length < 500) break;
          failedCursor = rows.at(-1);
        }
      } else {
        // Failed position sort: same cursor, but the failed-delivery predicate
        // selects the subset. Ranks stay global, matching the list endpoint.
        for await (const row of streamPositionCursor(failedVerificationWhere)) yield row;
      }
    }

    const csvRows = generateCsv();
    const body = new ReadableStream({
      async pull(controller) {
        try {
          const chunks = [];
          let chunkLength = 0;
          while (chunkLength < 16_384) {
            const { done, value } = await csvRows.next();
            if (done) {
              if (chunks.length) controller.enqueue(encoder.encode(chunks.join("")));
              controller.close();
              return;
            }
            chunks.push(value);
            chunkLength += value.length;
          }
          controller.enqueue(encoder.encode(chunks.join("")));
        } catch (error) {
          console.error("Error exporting audience:", error);
          controller.error(error);
        }
      },
      async cancel() {
        await csvRows.return();
      },
    });
    return new NextResponse(body, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=subscribers.csv",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Error exporting audience:", error);
    return NextResponse.json({ error: "Unable to export subscribers." }, { status: 500 });
  }
}
