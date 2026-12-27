import { audienceVisibility } from "../billing/audience-visibility.mjs";
import { toSqliteIso } from "../db/sqlite-helpers.mjs";
import { sanitizeLegacySnapshotForRead, templateSnapshotSchema } from "../templates/catalog.mjs";
import { createFormAnswerAccumulator } from "./form-answer-accumulator.mjs";
import { formProgress } from "./form-progress.mjs";

const MAX_DAYS = 90;

function parseSqliteDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.valueOf()) ? null : value;
  const raw = String(value).trim();
  if (!raw) return null;
  const normalized = raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.valueOf()) ? null : parsed;
}

function getTimeZoneFormatter(timeZone, withTime = false) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(withTime
      ? { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }
      : {}),
  });
}

function formatLocalDate(date, timeZone) {
  const parts = getTimeZoneFormatter(timeZone, false).formatToParts(date);
  const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

function localMidnightToUtc(dateStr, timeZone) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const formatter = getTimeZoneFormatter(timeZone, true);
  let utc = Date.UTC(year, month - 1, day, 0, 0, 0);
  for (let pass = 0; pass < 2; pass += 1) {
    const parts = formatter.formatToParts(new Date(utc));
    const map = Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]));
    const localAsUtc = Date.UTC(
      map.year,
      map.month - 1,
      map.day,
      map.hour === 24 ? 0 : map.hour,
      map.minute,
      map.second,
    );
    const targetAsUtc = Date.UTC(year, month - 1, day, 0, 0, 0);
    utc += targetAsUtc - localAsUtc;
  }
  return new Date(utc);
}

function addDaysToIsoDate(dateStr, deltaDays) {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + deltaDays)).toISOString().slice(0, 10);
}

function toGroupRows(rows) {
  return rows.map((row) => ({
    ...row,
    _count: { _all: number(row.count) },
  }));
}

function coarseDateBounds(startIso, endIso) {
  return {
    lower: addDaysToIsoDate(startIso.slice(0, 10), -1),
    upper: addDaysToIsoDate(endIso.slice(0, 10), 1),
  };
}

function compareSqliteValues(left, right) {
  if (left === right) return 0;
  if (left == null) return -1;
  if (right == null) return 1;
  if (typeof left === "number" && typeof right === "number") return left - right;
  const leftText = String(left);
  const rightText = String(right);
  let leftIndex = 0;
  let rightIndex = 0;
  while (leftIndex < leftText.length && rightIndex < rightText.length) {
    const leftCodePoint = leftText.codePointAt(leftIndex);
    const rightCodePoint = rightText.codePointAt(rightIndex);
    if (leftCodePoint !== rightCodePoint) return leftCodePoint - rightCodePoint;
    leftIndex += leftCodePoint > 0xffff ? 2 : 1;
    rightIndex += rightCodePoint > 0xffff ? 2 : 1;
  }
  return leftText.length - rightText.length;
}

function aggregateGroupRows(rows, keys) {
  const grouped = new Map();
  for (const row of rows) {
    const key = JSON.stringify(keys.map((field) => row[field] ?? null));
    const existing = grouped.get(key);
    if (existing) {
      existing.count += number(row.count);
      continue;
    }
    const entry = { count: number(row.count) };
    for (const field of keys) entry[field] = row[field];
    grouped.set(key, entry);
  }
  return Array.from(grouped.values()).sort((left, right) => {
    for (const field of keys) {
      const order = compareSqliteValues(left[field], right[field]);
      if (order !== 0) return order;
    }
    return 0;
  });
}

function validTimeZone(timeZone) {
  if (typeof timeZone !== "string" || timeZone.length > 64)
    throw new TypeError("Choose a valid time zone.");
  try {
    new Intl.DateTimeFormat("en", { timeZone }).format();
    return timeZone;
  } catch {
    throw new TypeError("Choose a valid time zone.");
  }
}

function validDays(days) {
  if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) {
    throw new TypeError(`Choose a date range from 1 to ${MAX_DAYS} days.`);
  }
  return days;
}

const ratio = (numerator, denominator) =>
  denominator === 0 ? null : Math.round((numerator / denominator) * 10000) / 100;

const number = (value) => Number(value ?? 0);
const percentChange = (current, previous) => {
  if (current == null || previous == null) return null;
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
};

function prettifyDevice(deviceType) {
  if (!deviceType) return "Unknown";
  return deviceType.charAt(0).toUpperCase() + deviceType.slice(1);
}

function browserOf(userAgent) {
  const agent = String(userAgent || "");
  if (/Instagram/i.test(agent)) return "Instagram";
  if (/FBAN|FBAV/i.test(agent)) return "Facebook";
  if (/LinkedInApp/i.test(agent)) return "LinkedIn";
  if (/SamsungBrowser/i.test(agent)) return "Samsung Internet";
  if (/Edg(?:A|iOS)?\//i.test(agent)) return "Edge";
  if (/OPR\/|Opera/i.test(agent)) return "Opera";
  if (/Firefox\/|FxiOS\//i.test(agent)) return "Firefox";
  if (/CriOS\/|Chrome\//i.test(agent)) return "Chrome";
  if (/Safari\//i.test(agent)) return "Safari";
  return agent && agent !== "unknown" ? "Other" : "Unknown";
}

function operatingSystemOf(userAgent) {
  const agent = String(userAgent || "");
  if (/Windows NT/i.test(agent)) return "Windows";
  if (/iPad/i.test(agent)) return "iPadOS";
  if (/iPhone|iPod/i.test(agent)) return "iOS";
  if (/Android/i.test(agent)) return "Android";
  if (/CrOS/i.test(agent)) return "ChromeOS";
  if (/Macintosh|Mac OS X/i.test(agent)) return "macOS";
  if (/Linux/i.test(agent)) return "Linux";
  return agent && agent !== "unknown" ? "Other" : "Unknown";
}

function hostMatches(host, domain) {
  return host === domain || host.endsWith(`.${domain}`);
}

const SOCIAL_HOSTS = [
  "twitter.com",
  "x.com",
  "t.co",
  "reddit.com",
  "linkedin.com",
  "facebook.com",
  "instagram.com",
  "tiktok.com",
  "youtube.com",
];
const SEARCH_HOST_PATTERN =
  /(^|\.)(google|bing|yahoo|duckduckgo|baidu|yandex|brave)(\.[a-z]{2,3})?\.[a-z]{2,}$/;
const SOCIAL_SOURCES = new Set([
  "twitter",
  "x",
  "x.com",
  "t.co",
  "reddit",
  "linkedin",
  "facebook",
  "instagram",
  "tiktok",
  "youtube",
]);

function channelOf({ utmMedium, utmSource, referrer }) {
  const medium = String(utmMedium || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const source = String(utmSource || "")
    .trim()
    .toLowerCase();
  let host = "";
  try {
    const parsed = referrer ? new URL(referrer).hostname.replace(/^www\./, "").toLowerCase() : "";
    host = parsed === "waitlyze.com" ? "" : parsed;
  } catch {
    host = "";
  }

  if (["cpc", "ppc", "paid_search", "paidsearch", "sem"].includes(medium)) return "Paid search";
  if (["paid_social", "paidsocial", "social_paid"].includes(medium)) return "Paid social";
  if (["email", "newsletter"].includes(medium)) return "Email";
  if (["affiliate", "partner"].includes(medium)) return "Affiliate";
  if (["display", "banner", "cpm", "programmatic"].includes(medium)) return "Display";
  if (["social", "social_network", "social_media", "organic_social"].includes(medium))
    return "Organic social";
  if (["organic", "organic_search", "seo"].includes(medium)) return "Organic search";
  if (SOCIAL_SOURCES.has(source) || SOCIAL_HOSTS.some((domain) => hostMatches(host, domain)))
    return "Organic social";
  if (SEARCH_HOST_PATTERN.test(host)) return "Organic search";
  if (host) return "Referral";
  if (medium || source) return "Other";
  return "Direct";
}

/** Computes range metrics, breakdowns, referral totals, and K-factor for one waitlist. */
export async function getWaitlistAnalytics(
  db,
  {
    waitListId,
    days = 30,
    endDate = null,
    timeZone = "UTC",
    now = new Date(),
    skipWaitlistFormInsights = false,
    includeEmails = false,
  },
) {
  if (typeof waitListId !== "string" || !waitListId)
    throw new TypeError("Waitlist ID is required.");
  const rangeDays = validDays(days);
  const zone = validTimeZone(timeZone);
  if (!(now instanceof Date) || Number.isNaN(now.valueOf()))
    throw new TypeError("Choose a valid end time.");
  const resolvedEndDate =
    typeof endDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(endDate)
      ? endDate
      : formatLocalDate(now, zone);

  const startDateStr = addDaysToIsoDate(resolvedEndDate, -(rangeDays - 1));
  const nextAfterEndStr = addDaysToIsoDate(resolvedEndDate, 1);
  const previousStartDateStr = addDaysToIsoDate(resolvedEndDate, -(rangeDays * 2 - 1));

  const startUtc = localMidnightToUtc(startDateStr, zone);
  const endUtc = localMidnightToUtc(nextAfterEndStr, zone);
  const previousStartUtc = localMidnightToUtc(previousStartDateStr, zone);

  const prevStartIso = toSqliteIso(previousStartUtc);
  const startIso = toSqliteIso(startUtc);
  const endIso = toSqliteIso(endUtc);
  const previousDateBounds = coarseDateBounds(prevStartIso, endIso);
  const currentDateBounds = coarseDateBounds(startIso, endIso);
  const inRange = { gte: startUtc, lt: endUtc };
  const waitlist = await db.waitList.findUnique({
    where: { id: waitListId },
    select: {
      workspaceId: true,
      kind: true,
      templateSnapshot: true,
      publishedRevision: true,
    },
  });
  const visibility = await audienceVisibility(db, waitlist?.workspaceId);

  const calendarDates = [];
  for (let i = 0; i < rangeDays; i += 1) {
    calendarDates.push(addDaysToIsoDate(startDateStr, i));
  }

  const [
    impressionHourRows,
    signupHourRows,
    convertedWindowRows,
    referralPeriodRows,
    pointsPeriodRows,
    impressionBreakdownRows,
    signupBreakdownRows,
    broadcasts,
    topReferrerRows,
    shareCount,
    linkVisitCount,
  ] = await Promise.all([
    db.$queryRaw`
      SELECT substr(REPLACE("createdAt", ' ', 'T'), 1, 14) ||
               printf('%02d:00Z', (CAST(substr(REPLACE("createdAt", ' ', 'T'), 15, 2) AS INTEGER) / 15) * 15) AS hour_utc,
             COUNT(*) AS count
      FROM "impressions"
      WHERE "waitListId" = ${waitListId}
        AND "uniqueUserId" <> ''
        AND "createdAt" >= ${previousDateBounds.lower}
        AND "createdAt" < ${previousDateBounds.upper}
        AND julianday("createdAt") >= julianday(${prevStartIso})
        AND julianday("createdAt") < julianday(${endIso})
      GROUP BY hour_utc
    `,
    db.$queryRaw`
      SELECT substr(REPLACE(signup."createdAt", ' ', 'T'), 1, 14) ||
               printf('%02d:00Z', (CAST(substr(REPLACE(signup."createdAt", ' ', 'T'), 15, 2) AS INTEGER) / 15) * 15) AS hour_utc,
             CASE WHEN EXISTS (
               SELECT 1 FROM "referrals" AS held_referral
               WHERE held_referral."signUpId" = signup."id"
                 AND held_referral."reviewStatus" IN ('NEEDS_REVIEW', 'EXCLUDED')
             ) THEN 1 ELSE 0 END AS is_held,
             COUNT(*) AS signups,
             SUM(CASE WHEN signup."verifiedAt" IS NOT NULL THEN 1 ELSE 0 END) AS verified_signups,
             COUNT(DISTINCT CASE
               WHEN imp."id" IS NOT NULL
                AND julianday(imp."createdAt") >= julianday(CASE WHEN julianday(signup."createdAt") >= julianday(${startIso}) THEN ${startIso} ELSE ${prevStartIso} END)
                AND julianday(imp."createdAt") <= julianday(signup."createdAt")
               THEN imp."uniqueUserId"
             END) AS converted_visitors
      FROM "sign_ups" AS signup
      LEFT JOIN "impressions" AS imp ON imp."id" = signup."impressionId"
      WHERE signup."waitListId" = ${waitListId}
        AND signup."submissionStatus" != 'PARTIAL'
        AND signup."createdAt" >= ${previousDateBounds.lower}
        AND signup."createdAt" < ${previousDateBounds.upper}
        AND julianday(signup."createdAt") >= julianday(${prevStartIso})
        AND julianday(signup."createdAt") < julianday(${endIso})
      GROUP BY hour_utc, is_held
    `,
    db.$queryRaw`
      SELECT
        COUNT(DISTINCT CASE
          WHEN julianday(signup."createdAt") >= julianday(${startIso})
           AND julianday(signup."createdAt") < julianday(${endIso})
           AND imp."id" IS NOT NULL
           AND julianday(imp."createdAt") >= julianday(${startIso})
           AND julianday(imp."createdAt") <= julianday(signup."createdAt")
          THEN imp."uniqueUserId"
        END) AS current_converted,
        COUNT(DISTINCT CASE
          WHEN julianday(signup."createdAt") >= julianday(${prevStartIso})
           AND julianday(signup."createdAt") < julianday(${startIso})
           AND imp."id" IS NOT NULL
           AND julianday(imp."createdAt") >= julianday(${prevStartIso})
           AND julianday(imp."createdAt") <= julianday(signup."createdAt")
          THEN imp."uniqueUserId"
        END) AS previous_converted
      FROM "sign_ups" AS signup
      LEFT JOIN "impressions" AS imp ON imp."id" = signup."impressionId"
      WHERE signup."waitListId" = ${waitListId}
        AND signup."submissionStatus" != 'PARTIAL'
        AND signup."createdAt" >= ${previousDateBounds.lower}
        AND signup."createdAt" < ${previousDateBounds.upper}
        AND julianday(signup."createdAt") >= julianday(${prevStartIso})
        AND julianday(signup."createdAt") < julianday(${endIso})
        AND NOT EXISTS (
          SELECT 1 FROM "referrals" AS held_referral
          WHERE held_referral."signUpId" = signup."id"
            AND held_referral."reviewStatus" IN ('NEEDS_REVIEW', 'EXCLUDED')
        )
    `,
    db.$queryRaw`
      SELECT
        (SELECT COUNT(*)
         FROM "referrals" AS referral
         INNER JOIN "sign_ups" AS referred ON referred."id" = referral."signUpId"
         WHERE referred."waitListId" = ${waitListId}
           AND referred."submissionStatus" != 'PARTIAL'
           AND referral."referredById" IS NOT NULL
           AND referral."reviewStatus" IN ('CLEAR', 'APPROVED')
           AND referred."createdAt" >= ${currentDateBounds.lower}
           AND referred."createdAt" < ${currentDateBounds.upper}
           AND julianday(referred."createdAt") >= julianday(${startIso})
           AND julianday(referred."createdAt") < julianday(${endIso})) AS referred,
        (SELECT COUNT(DISTINCT referral."referredById")
         FROM "referrals" AS referral
         INNER JOIN "sign_ups" AS referred ON referred."id" = referral."signUpId"
         WHERE referred."waitListId" = ${waitListId}
           AND referred."submissionStatus" != 'PARTIAL'
           AND referral."referredById" IS NOT NULL
           AND referral."reviewStatus" IN ('CLEAR', 'APPROVED')
           AND referred."createdAt" >= ${currentDateBounds.lower}
           AND referred."createdAt" < ${currentDateBounds.upper}
           AND julianday(referred."createdAt") >= julianday(${startIso})
           AND julianday(referred."createdAt") < julianday(${endIso})) AS referrers
    `,
    db.$queryRaw`
      SELECT
        COALESCE(SUM(CASE WHEN ledger."kind" = 'SIGNUP_VERIFIED' THEN ledger."points" ELSE 0 END), 0) AS signup_points,
        COALESCE(SUM(CASE WHEN ledger."kind" = 'REFERRAL_CREDIT' THEN ledger."points" ELSE 0 END), 0) AS referral_points
      FROM "point_ledger" AS ledger
      WHERE ledger."waitListId" = ${waitListId}
        AND ledger."createdAt" >= ${currentDateBounds.lower}
        AND ledger."createdAt" < ${currentDateBounds.upper}
        AND julianday(ledger."createdAt") >= julianday(${startIso})
        AND julianday(ledger."createdAt") < julianday(${endIso})
    `,
    db.$queryRaw`
      SELECT "utmMedium", "utmSource", "utmCampaign", "referrer",
             "country", "region", "city", "deviceType", "device",
             COUNT(*) AS "count"
      FROM "impressions"
      WHERE "waitListId" = ${waitListId}
        AND "createdAt" >= ${currentDateBounds.lower}
        AND "createdAt" < ${currentDateBounds.upper}
        AND julianday("createdAt") >= julianday(${startIso})
        AND julianday("createdAt") < julianday(${endIso})
      GROUP BY "utmMedium", "utmSource", "utmCampaign", "referrer",
               "country", "region", "city", "deviceType", "device"
    `,
    db.$queryRaw`
      SELECT signup."utmMedium" AS "utmMedium", signup."utmSource" AS "utmSource",
             signup."utmCampaign" AS "utmCampaign", signup."referrer" AS "referrer",
             signup."country" AS "country", imp."country" AS "impressionCountry",
             imp."region" AS "region", signup."city" AS "city",
             signup."deviceType" AS "deviceType", signup."device" AS "device",
             COUNT(*) AS "count"
      FROM "sign_ups" AS signup
      LEFT JOIN "impressions" AS imp ON imp."id" = signup."impressionId"
      WHERE signup."waitListId" = ${waitListId}
        AND signup."submissionStatus" != 'PARTIAL'
        AND signup."createdAt" >= ${currentDateBounds.lower}
        AND signup."createdAt" < ${currentDateBounds.upper}
        AND julianday(signup."createdAt") >= julianday(${startIso})
        AND julianday(signup."createdAt") < julianday(${endIso})
        AND NOT EXISTS (
          SELECT 1 FROM "referrals" AS held_referral
          WHERE held_referral."signUpId" = signup."id"
            AND held_referral."reviewStatus" IN ('NEEDS_REVIEW', 'EXCLUDED')
        )
      GROUP BY signup."utmMedium", signup."utmSource", signup."utmCampaign", signup."referrer",
               signup."country", imp."country", imp."region", signup."city",
               signup."deviceType", signup."device"
    `,
    includeEmails
      ? db.marketingBroadcast.findMany({
          where: { waitListId, status: "SENT", sentAt: inRange },
          select: { id: true, name: true, sentAt: true },
          orderBy: { sentAt: "desc" },
          take: 5,
        })
      : Promise.resolve([]),
    db.$queryRaw`
      SELECT referral."referredById" AS id,
             referrer."email" AS email,
             COUNT(*) AS signups
      FROM "referrals" AS referral
      INNER JOIN "sign_ups" AS referred ON referred."id" = referral."signUpId"
      INNER JOIN "sign_ups" AS referrer ON referrer."id" = referral."referredById"
      WHERE referred."waitListId" = ${waitListId}
           AND referred."submissionStatus" != 'PARTIAL'
        AND referrer."waitListId" = ${waitListId}
        AND (${visibility.unrestricted} OR referrer."freeAudienceVisible" = 1)
        AND referral."referredById" IS NOT NULL
        AND referral."reviewStatus" IN ('CLEAR', 'APPROVED')
        AND referred."createdAt" >= ${currentDateBounds.lower}
        AND referred."createdAt" < ${currentDateBounds.upper}
        AND julianday(referred."createdAt") >= julianday(${startIso})
        AND julianday(referred."createdAt") < julianday(${endIso})
      GROUP BY referral."referredById", referrer."email"
      ORDER BY COUNT(*) DESC, referrer."email" ASC
      LIMIT 5
    `,
    db.shareEvent.count({ where: { waitListId, createdAt: inRange } }),
    db.impression.count({
      where: {
        waitListId,
        createdAt: inRange,
        OR: [{ landingPage: { contains: "?r=" } }, { landingPage: { contains: "&r=" } }],
      },
    }),
  ]);

  const startMs = startUtc.getTime();
  const endMs = endUtc.getTime();
  const prevStartMs = previousStartUtc.getTime();

  const impressionSourceRows = aggregateGroupRows(impressionBreakdownRows, [
    "utmMedium",
    "utmSource",
    "utmCampaign",
    "referrer",
  ]);
  const impressionGeoRows = aggregateGroupRows(impressionBreakdownRows, [
    "country",
    "region",
    "city",
  ]);
  const impressionTechRows = aggregateGroupRows(impressionBreakdownRows, ["deviceType", "device"]);
  const signupSourceRows = aggregateGroupRows(signupBreakdownRows, [
    "utmMedium",
    "utmSource",
    "utmCampaign",
    "referrer",
  ]);
  const signupGeoRows = aggregateGroupRows(signupBreakdownRows, [
    "country",
    "impressionCountry",
    "region",
    "city",
  ]);
  const signupTechRows = aggregateGroupRows(signupBreakdownRows, ["deviceType", "device"]);

  const dailyBuckets = new Map(
    calendarDates.map((date) => [
      date,
      {
        date,
        visitors: 0,
        signups: 0,
        verified_signups: 0,
        converted_visitors: 0,
      },
    ]),
  );

  let visitors = 0;
  let previousVisitors = 0;
  for (const row of impressionHourRows) {
    const created = parseSqliteDate(row.hour_utc);
    if (!created) continue;
    const ms = created.getTime();
    const count = number(row.count);
    if (ms >= startMs && ms < endMs) {
      visitors += count;
      const bucket = dailyBuckets.get(formatLocalDate(created, zone));
      if (bucket) bucket.visitors += count;
    } else if (ms >= prevStartMs && ms < startMs) {
      previousVisitors += count;
    }
  }

  let signups = 0;
  let verifiedSignups = 0;
  let previousSignups = 0;
  let previousVerifiedSignups = 0;
  let heldCount = 0;

  for (const row of signupHourRows) {
    const created = parseSqliteDate(row.hour_utc);
    if (!created) continue;
    const ms = created.getTime();
    const rowSignups = number(row.signups);
    const rowVerified = number(row.verified_signups);
    const rowConverted = number(row.converted_visitors);
    const isHeld = Number(row.is_held) === 1;
    if (isHeld) {
      if (ms >= startMs && ms < endMs) heldCount += rowSignups;
      continue;
    }
    if (ms >= startMs && ms < endMs) {
      signups += rowSignups;
      verifiedSignups += rowVerified;
      const bucket = dailyBuckets.get(formatLocalDate(created, zone));
      if (bucket) {
        bucket.signups += rowSignups;
        bucket.verified_signups += rowVerified;
        bucket.converted_visitors += rowConverted;
      }
    } else if (ms >= prevStartMs && ms < startMs) {
      previousSignups += rowSignups;
      previousVerifiedSignups += rowVerified;
    }
  }

  const convertedVisitors = number(convertedWindowRows?.[0]?.current_converted);
  const previousConvertedVisitors = number(convertedWindowRows?.[0]?.previous_converted);
  const conversionRate = ratio(convertedVisitors, visitors);
  const verificationRate = ratio(verifiedSignups, signups);
  const previousConversionRate = ratio(previousConvertedVisitors, previousVisitors);
  const previousVerificationRate = ratio(previousVerifiedSignups, previousSignups);

  const referralPeriod = referralPeriodRows?.[0] ?? {};
  const pointsPeriod = pointsPeriodRows?.[0] ?? {};
  const first = {
    period_referred: referralPeriod.referred,
    period_referrers: referralPeriod.referrers,
    period_held: heldCount,
    points_signup: pointsPeriod.signup_points,
    points_referral: pointsPeriod.referral_points,
    start_date: startDateStr,
    end_date: resolvedEndDate,
  };
  const rows = Array.from(dailyBuckets.values(), (bucket) => ({
    date: bucket.date,
    visitors: bucket.visitors,
    signups: bucket.signups,
    verified_signups: bucket.verified_signups,
    converted_visitors: bucket.converted_visitors,
  }));

  const emailStats =
    includeEmails && broadcasts.length
      ? await db.broadcastRecipient.groupBy({
          by: ["broadcastId", "status"],
          _count: { _all: true },
          where: { broadcastId: { in: broadcasts.map((broadcast) => broadcast.id) } },
        })
      : [];

  const channelGroups = toGroupRows(impressionSourceRows);
  const campaignGroups = channelGroups;
  const referrerGroups = channelGroups;
  const sourceGroups = channelGroups;
  const countryGroups = toGroupRows(impressionGeoRows);
  const regionGroups = countryGroups;
  const cityGroups = countryGroups;
  const deviceGroups = toGroupRows(impressionTechRows);
  const userAgentGroups = deviceGroups;

  const signupChannelGroups = toGroupRows(signupSourceRows);
  const signupCampaignGroups = signupChannelGroups;
  const signupReferrerGroups = signupChannelGroups;
  const signupSourceGroups = signupChannelGroups;
  const signupCountryGroups = toGroupRows(signupGeoRows);
  const signupRegionGroups = signupCountryGroups;
  const signupCityGroups = signupCountryGroups;
  const signupDeviceGroups = toGroupRows(signupTechRows);
  const signupUserAgentGroups = signupDeviceGroups;

  const rankCounts = (groups, label) => {
    const merged = new Map();
    for (const group of groups) {
      const key = group._label ?? label(group);
      merged.set(key, (merged.get(key) ?? 0) + group._count._all);
    }
    return merged;
  };
  const rank = (visitorGroups, signupDimensionGroups, label, limit = 5) => {
    const visitorCounts = rankCounts(visitorGroups, label);
    const signupCounts = rankCounts(signupDimensionGroups, label);
    const labels = new Set([...visitorCounts.keys(), ...signupCounts.keys()]);
    const visitorTotal =
      visitorGroups[0]?._total ??
      Array.from(visitorCounts.values()).reduce((sum, value) => sum + value, 0);
    const signupTotal =
      signupDimensionGroups[0]?._total ??
      Array.from(signupCounts.values()).reduce((sum, value) => sum + value, 0);
    const sqlBounded = visitorGroups.some((group) => group._label != null);
    const compareLabels = (left, right) => {
      const leftCodePoints = Array.from(left, (character) => character.codePointAt(0));
      const rightCodePoints = Array.from(right, (character) => character.codePointAt(0));
      const length = Math.min(leftCodePoints.length, rightCodePoints.length);
      for (let index = 0; index < length; index += 1) {
        if (leftCodePoints[index] !== rightCodePoints[index])
          return leftCodePoints[index] - rightCodePoints[index];
      }
      return leftCodePoints.length - rightCodePoints.length;
    };
    const rankedRows = Array.from(labels, (rowLabel) => {
      const visitorCount = visitorCounts.get(rowLabel) ?? 0;
      const signupCount = signupCounts.get(rowLabel) ?? 0;
      return {
        label: rowLabel,
        visitors: visitorCount,
        signups: signupCount,
        visitorsShare:
          visitorTotal === 0 ? 0 : Math.round((visitorCount / visitorTotal) * 1000) / 10,
        signupsShare: signupTotal === 0 ? 0 : Math.round((signupCount / signupTotal) * 1000) / 10,
      };
    });
    const byVisitors = [...rankedRows]
      // SQL uses label ASC for deterministic ties; preserve that tie-only clarification here.
      .sort(
        (a, b) =>
          b.visitors - a.visitors ||
          (sqlBounded ? compareLabels(a.label, b.label) : b.signups - a.signups),
      )
      .slice(0, limit);
    const bySignups =
      signupTotal === 0
        ? byVisitors
        : [...rankedRows]
            .sort(
              (a, b) =>
                b.signups - a.signups ||
                (sqlBounded ? compareLabels(a.label, b.label) : b.visitors - a.visitors),
            )
            .slice(0, limit);
    return Array.from(
      new Map([...byVisitors, ...bySignups].map((row) => [row.label, row])).values(),
    );
  };
  const hostOf = (referrer) => {
    if (!referrer) return "Direct";
    try {
      const host = new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
      return !host || host === "waitlyze.com" ? "Direct" : host;
    } catch {
      return "Direct";
    }
  };

  const toIsoDate = (value) => {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.valueOf()) ? null : date.toISOString().slice(0, 10);
  };

  const referred = number(first?.period_referred);
  const referrers = number(first?.period_referrers);
  const referrals = {
    referred,
    organic: Math.max(signups - referred, 0),
    share: ratio(referred, signups),
    referrers,
    perReferrer: referrers === 0 ? 0 : Math.round((referred / referrers) * 10) / 10,
    held: number(first?.period_held),
    top: topReferrerRows.map((row) => ({
      id: String(row.id),
      label: row.email || "Unknown",
      signups: number(row.signups),
      share: ratio(number(row.signups), referred),
    })),
  };

  const shares = number(shareCount);
  const linkVisits = number(linkVisitCount);
  const invitesPerSignup = signups === 0 ? null : shares / signups;
  const shareConversion = linkVisits === 0 ? null : ratio(referred, linkVisits);
  const rawKFactor =
    invitesPerSignup == null
      ? null
      : invitesPerSignup === 0
        ? 0
        : shareConversion == null
          ? null
          : invitesPerSignup * (shareConversion / 100);
  const kFactor =
    rawKFactor == null
      ? null
      : rawKFactor > 0
        ? Math.max(0.001, Math.round(rawKFactor * 1000) / 1000)
        : 0;

  return {
    range: {
      days: rangeDays,
      timeZone: zone,
      startDate: toIsoDate(first?.start_date),
      endDate: toIsoDate(first?.end_date),
    },
    summary: {
      visitors,
      signups,
      verifiedSignups,
      pendingVerification: signups - verifiedSignups,
      convertedVisitors,
      conversionRate,
      verificationRate,
      change: {
        visitors: percentChange(visitors, previousVisitors),
        signups: percentChange(signups, previousSignups),
        conversionRate: percentChange(conversionRate, previousConversionRate),
        verificationRate: percentChange(verificationRate, previousVerificationRate),
      },
      pointsTotal: number(first?.points_signup) + number(first?.points_referral),
      pointsSignup: number(first?.points_signup),
      pointsReferral: number(first?.points_referral),
    },
    referrals,
    kFactor: { value: kFactor, invitesPerSignup, shareConversion, shares, linkVisits },
    sources: {
      channels: rank(channelGroups, signupChannelGroups, channelOf, 8),
      campaigns: rank(
        campaignGroups,
        signupCampaignGroups,
        (group) => group.utmCampaign || "No campaign",
      ),
      referrers: rank(referrerGroups, signupReferrerGroups, (group) => hostOf(group.referrer)),
      sources: rank(sourceGroups, signupSourceGroups, (group) => group.utmSource || "No source"),
    },
    geo: {
      countries: rank(countryGroups, signupCountryGroups, (group) => group.country || "Unknown"),
      mapCountries: rank(
        countryGroups,
        signupCountryGroups,
        (group) => group.country || "Unknown",
        250,
      ),
      regions: rank(regionGroups, signupRegionGroups, (group) => {
        const country = group.region
          ? Object.hasOwn(group, "impressionCountry")
            ? group.impressionCountry
            : group.country
          : group.country;
        return [group.region || "Unknown region", country].filter(Boolean).join(", ");
      }),
      cities: rank(cityGroups, signupCityGroups, (group) =>
        [group.city || "Unknown city", group.country].filter(Boolean).join(", "),
      ),
    },
    technology: {
      browsers: rank(userAgentGroups, signupUserAgentGroups, (group) => browserOf(group.device), 8),
      operatingSystems: rank(
        userAgentGroups,
        signupUserAgentGroups,
        (group) => operatingSystemOf(group.device),
        8,
      ),
      devices: rank(
        deviceGroups,
        signupDeviceGroups,
        (group) => prettifyDevice(group.deviceType),
        8,
      ),
    },
    ...(includeEmails
      ? {
          emails: broadcasts.map((broadcast) => {
            const counts = { delivered: 0, failed: 0, total: 0 };
            for (const stat of emailStats) {
              if (stat.broadcastId !== broadcast.id) continue;
              counts.total += stat._count._all;
              if (stat.status === "DELIVERED") counts.delivered = stat._count._all;
              else if (["FAILED", "SKIPPED", "CANCELED"].includes(stat.status))
                counts.failed += stat._count._all;
            }
            return {
              id: broadcast.id,
              name: broadcast.name,
              sentAt: broadcast.sentAt?.toISOString() ?? null,
              delivered: counts.delivered,
              failed: counts.failed,
              total: counts.total,
              deliveredRate: ratio(counts.delivered, counts.total),
            };
          }),
        }
      : {}),
    series: rows.map((row) => ({
      date: row.date,
      visitors: number(row.visitors),
      signups: number(row.signups),
      verifiedSignups: number(row.verified_signups),
      convertedVisitors: number(row.converted_visitors),
    })),
    caveats: [
      "Visitor identifiers represent browser storage, not people. Clearing storage or changing devices can count one person more than once.",
      "Conversion includes only signups linked to a stored impression; direct or legacy signups without that link remain in total signups but not converted visitors.",
      "Verification totals reflect current status. Later verification decisions can update historical cohorts.",
      "Ranges that end today may include only partial-day activity.",
      "Legacy records may predate the current deduplication and verification rules; use older periods as directional comparisons.",
      "Acquisition and geography breakdowns describe visitors with stored impression metadata; unknown values remain visible rather than being inferred.",
      "Signups held for fraud review or excluded by a reviewer are omitted from signup, verification, conversion, and breakdown totals until a reviewer approves them.",
      "Referral counts include only referred signups whose referral credit is clear or approved.",
    ],
    formInsights:
      skipWaitlistFormInsights && waitlist?.kind !== "FORM"
        ? null
        : await computeFormInsights(db, {
            waitListId,
            waitlist,
            visibility,
            inRange,
            visitors,
          }),
  };
}

export async function getFormInsights(
  db,
  { waitListId, days = 30, endDate = null, timeZone = "UTC", now = new Date() },
) {
  if (typeof waitListId !== "string" || !waitListId) throw new TypeError("Project ID is required.");
  const rangeDays = validDays(days);
  const zone = validTimeZone(timeZone);
  const resolvedEndDate =
    typeof endDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(endDate)
      ? endDate
      : formatLocalDate(now, zone);
  const startDateStr = addDaysToIsoDate(resolvedEndDate, -(rangeDays - 1));
  const nextAfterEndStr = addDaysToIsoDate(resolvedEndDate, 1);
  const inRange = {
    gte: localMidnightToUtc(startDateStr, zone),
    lt: localMidnightToUtc(nextAfterEndStr, zone),
  };
  const waitlist = await db.waitList.findUnique({
    where: { id: waitListId },
    select: {
      workspaceId: true,
      kind: true,
      templateSnapshot: true,
      publishedRevision: true,
    },
  });
  if (!waitlist) throw new TypeError("Project not found.");
  const visibility = await audienceVisibility(db, waitlist.workspaceId);
  const visitors = await db.impression.count({ where: { waitListId, createdAt: inRange } });
  return computeFormInsights(db, { waitListId, waitlist, visibility, inRange, visitors });
}

async function computeFormInsights(db, { waitListId, waitlist, visibility, inRange, visitors }) {
  let snapshot = waitlist?.templateSnapshot;
  if (waitlist?.publishedRevision) {
    const pub = await db.waitListPublicationRevision.findUnique({
      where: { waitListId_revision: { waitListId, revision: waitlist.publishedRevision } },
      select: { snapshot: true },
    });
    if (pub?.snapshot) snapshot = pub.snapshot;
  }
  const parsed = templateSnapshotSchema.safeParse(sanitizeLegacySnapshotForRead(snapshot));
  const fieldDefs = parsed.success ? parsed.data.form.customFields : [];
  const questionFields = fieldDefs.filter((field) => !["hidden", "statement"].includes(field.type));
  const hasAnswerableFields = questionFields.length > 0;

  const accumulator = createFormAnswerAccumulator(fieldDefs);
  const where = { waitListId, createdAt: inRange, ...visibility.where };
  // Exact population totals are independent of the bounded answer-analysis window.
  const statuses = await db.signUp.groupBy({
    by: ["submissionStatus"],
    where,
    _count: { _all: true },
  });
  const countStatus = (status) =>
    statuses.find((row) => row.submissionStatus === status)?._count._all || 0;
  const totalRows = statuses.reduce((sum, row) => sum + row._count._all, 0);
  const partial = countStatus("PARTIAL"),
    completed = totalRows - partial;
  const qualified = countStatus("QUALIFIED"),
    disqualified = countStatus("DISQUALIFIED");
  const rowLimit = 50000,
    batchSize = 2000;
  let processedRows = 0;
  const tagCounts = new Map();
  let tagsTruncated = false;
  let answerCursor;
  while (processedRows < Math.min(totalRows, rowLimit)) {
    const batch = await db.signUp.findMany({
      where: {
        waitListId,
        createdAt: inRange,
        ...visibility.where,
      },
      select: {
        id: true,
        ...(hasAnswerableFields ? { customFields: true } : {}),
        submissionStatus: true,
        tags: true,
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: Math.min(batchSize, rowLimit - processedRows),
      ...(answerCursor ? { cursor: { id: answerCursor }, skip: 1 } : {}),
    });
    for (const row of batch) {
      processedRows++;
      if (hasAnswerableFields && row.submissionStatus !== "PARTIAL")
        accumulator.addRow(row.customFields);
      for (const tag of Array.isArray(row.tags) ? row.tags : []) {
        if (typeof tag !== "string" || !tag) continue;
        if (tag.length > 200) {
          tagsTruncated = true;
          continue;
        }
        if (!tagCounts.has(tag) && tagCounts.size >= 5000) {
          tagsTruncated = true;
          continue;
        }
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      }
    }
    if (batch.length < batchSize) break;
    answerCursor = batch.at(-1).id;
  }
  const questions = accumulator.finish();

  const formContactRows =
    waitlist?.kind === "FORM"
      ? await db.$queryRaw`
          SELECT
            COALESCE(SUM(CASE WHEN "email" != '' THEN 1 ELSE 0 END), 0) AS "emails",
            COALESCE(SUM(CASE WHEN "phone" IS NOT NULL AND "phone" != '' THEN 1 ELSE 0 END), 0) AS "phones",
            COUNT(DISTINCT COALESCE(NULLIF("emailNormalized", ''), "uniqueUserId")) AS "uniqueTotal"
          FROM "sign_ups"
          WHERE "waitListId" = ${waitListId}
            AND "submissionStatus" != 'PARTIAL'
            AND julianday(COALESCE("submittedAt", "createdAt")) >= julianday(${inRange.gte.toISOString()})
            AND julianday(COALESCE("submittedAt", "createdAt")) < julianday(${inRange.lt.toISOString()})
            AND (${visibility.unrestricted} OR "freeAudienceVisible" = 1)
        `
      : [{ emails: 0, phones: 0, uniqueTotal: 0 }];
  const completedEmailCount = Number(formContactRows?.[0]?.emails || 0);
  const completedPhoneCount = Number(formContactRows?.[0]?.phones || 0);
  const uniqueRespondents = Number(formContactRows?.[0]?.uniqueTotal || 0);

  const formLogicRules =
    parsed.success && Array.isArray(parsed.data.form.logicRules) ? parsed.data.form.logicRules : [];
  const hasQualificationRules = formLogicRules.some((r) =>
    ["qualify", "disqualify", "add_points"].includes(r?.action),
  );

  return {
    hasQualificationRules,
    progress:
      waitlist?.kind === "FORM"
        ? await formProgress(db, {
            waitListId,
            waitlist,
            inRange,
            visibility,
            visitors,
            questions,
            contactCounts: { email: completedEmailCount, phone: completedPhoneCount },
            uniqueRespondents,
            currentSnapshot: parsed.success ? parsed.data : null,
          })
        : undefined,
    projectKind: waitlist?.kind || "WAITLIST",
    funnel: {
      views: visitors,
      started: completed + partial,
      partial,
      completed,
      qualified,
      disqualified,
      completionRate:
        completed + partial > 0
          ? Math.round((completed / (completed + partial)) * 1000) / 10
          : null,
    },
    tags: Array.from(tagCounts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count),
    questions,
    questionCount: questionFields.length,
    answerSample: {
      rows: processedRows,
      totalRows,
      limit: rowLimit,
      sampled: processedRows < totalRows,
      appliesTo: ["questions", "tags"],
    },
    ...(tagsTruncated ? { tagsTruncated: true } : {}),
  };
}
