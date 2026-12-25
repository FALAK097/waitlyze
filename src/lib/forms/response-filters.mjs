import { Prisma } from "@/generated/prisma/client";
import { isPositionSort } from "@/lib/audience-query.mjs";

const escapeLike = (v) => String(v ?? "").replace(/[\\%_]/g, (m) => "\\" + m);
const validDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};

export function positionAudienceWhere(waitListId, filters) {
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

export function responseFilter(params, access, filters) {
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
    [from, until].some((date) => date && !validDate(date)) ||
    (from && until && from > until) ||
    [
      ["min", "max"],
      ["score", "maxScore"],
    ].some(([a, b]) => get(a) && get(b) && Number(get(a)) > Number(get(b))) ||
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
  if (from) clauses.push(Prisma.sql`date(COALESCE(signup.submittedAt, signup.createdAt))>=${from}`);
  if (until)
    clauses.push(Prisma.sql`date(COALESCE(signup.submittedAt, signup.createdAt))<=${until}`);
  if (tag)
    clauses.push(
      Prisma.sql`CASE WHEN json_type(signup.tags)='array' THEN EXISTS(SELECT 1 FROM json_each(signup.tags) WHERE lower(value)=lower(${tag})) ELSE 0 END`,
    );
  if (get("score")) clauses.push(Prisma.sql`signup.qualificationScore>=${Number(get("score"))}`);
  if (get("maxScore"))
    clauses.push(Prisma.sql`signup.qualificationScore<=${Number(get("maxScore"))}`);
  if (field) {
    const test = [
      Prisma.sql`json_type(a.value)='object'`,
      Prisma.sql`CASE WHEN json_type(a.value)='object' THEN json_extract(a.value,'$.id') END=${field}`,
      Prisma.sql`CASE WHEN json_type(a.value)='object' THEN coalesce(json_extract(a.value,'$.value'),'') END NOT IN ('','[]')`,
    ];
    if (answer)
      test.push(
        Prisma.sql`(CASE WHEN json_type(a.value)='object' THEN EXISTS(SELECT 1 FROM json_each(a.value,'$.value') v WHERE lower(v.value)=lower(${answer})) ELSE 0 END OR (CASE WHEN json_type(a.value)='object' THEN json_extract(a.value,'$.type') END='matrix' AND CASE WHEN json_type(a.value)='object' THEN json_type(a.value,'$.parts') END='object' AND EXISTS(SELECT 1 FROM json_each(a.value,'$.parts') r WHERE json_type(r.value)='array' AND EXISTS(SELECT 1 FROM json_each(r.value) v WHERE lower(v.value)=lower(${answer})))))`,
      );
    if (get("min") || get("max")) {
      test.push(
        Prisma.sql`CASE WHEN json_type(a.value)='object' THEN json_extract(a.value,'$.value') END!='' AND CASE WHEN json_type(a.value)='object' THEN json_extract(a.value,'$.type') END IN ('number','nps','rating','scale')`,
      );
      if (get("min"))
        test.push(
          Prisma.sql`CASE WHEN json_type(a.value)='object' THEN CAST(json_extract(a.value,'$.value') AS REAL) END>=${Number(get("min"))}`,
        );
      if (get("max"))
        test.push(
          Prisma.sql`CASE WHEN json_type(a.value)='object' THEN CAST(json_extract(a.value,'$.value') AS REAL) END<=${Number(get("max"))}`,
        );
    }
    clauses.push(
      Prisma.sql`CASE WHEN json_type(signup.customFields)='array' THEN EXISTS(SELECT 1 FROM json_each(signup.customFields) a WHERE ${Prisma.join(test, " AND ")}) ELSE 0 END`,
    );
  }
  if (filters.status === "completed") {
    filters.status = "all";
    clauses.push(Prisma.sql`signup.submissionStatus='COMPLETED'`);
  }
  return Prisma.join(clauses, " AND ");
}
