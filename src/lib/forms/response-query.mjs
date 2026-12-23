import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import { parseAudienceFilters } from "@/lib/audience-query.mjs";
import { audienceVisibility } from "@/lib/billing/audience-visibility.mjs";
import { positionAudienceWhere, responseFilter } from "@/lib/forms/response-filters.mjs";
import { InputValidationError } from "@/lib/observability/input-validation-error.mjs";
import { sanitizeLegacySnapshotForRead, templateSnapshotSchema } from "@/lib/templates/catalog.mjs";

export const responseQuerySchema = z.strictObject({
  q: z.string().trim().max(120).optional(),
  status: z
    .enum(["all", "verified", "pending", "completed", "partial", "qualified", "disqualified"])
    .optional(),
  sort: z.enum(["joined_asc", "joined_desc"]).optional(),
  country: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
  source: z.string().trim().max(80).optional(),
  landing: z.string().trim().max(80).optional(),
  utm: z.string().trim().max(80).optional(),
  device: z.string().trim().max(80).optional(),
  mine: z.boolean().optional(),
  question: z.string().max(80).optional(),
  answer: z.string().trim().max(300).optional(),
  min: z.number().finite().optional(),
  max: z.number().finite().optional(),
  score: z.number().finite().optional(),
  maxScore: z.number().finite().optional(),
  tag: z.string().trim().max(40).optional(),
  from: z.string().max(10).optional(),
  until: z.string().max(10).optional(),
});

export function responseQueryFromParams(params) {
  const input = {};
  for (const key of Object.keys(responseQuerySchema.shape)) {
    if (!params.has(key) || params.get(key) === "") continue;
    const value = params.get(key);
    input[key] = ["min", "max", "score", "maxScore"].includes(key)
      ? Number(value)
      : key === "mine"
        ? value === "1"
          ? true
          : value === "0"
            ? false
            : value
        : value;
  }
  return input;
}

// Callers authorize viewAudience and the requested project before invoking this service.
export async function queryFormResponses({
  db,
  waitlist,
  userId,
  query = {},
  limit = 32,
  offset = 0,
}) {
  if (waitlist.kind !== "FORM") throw new InputValidationError("Choose a form project.");
  const parsed = responseQuerySchema.safeParse(query);
  if (
    !parsed.success ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 64 ||
    !Number.isInteger(offset) ||
    offset < 0
  )
    throw new InputValidationError("Check response filters and pagination.");
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(parsed.data)) {
    if (key === "mine") {
      if (value) params.set(key, "1");
    } else params.set(key, String(value));
  }
  const filters = parseAudienceFilters(params);
  if (filters.error) throw new InputValidationError(filters.error);
  const [visibility, publication, draft, membership] = await Promise.all([
    audienceVisibility(db, waitlist.workspaceId),
    waitlist.publishedRevision
      ? db.waitListPublicationRevision.findUnique({
          where: {
            waitListId_revision: { waitListId: waitlist.id, revision: waitlist.publishedRevision },
          },
          select: { snapshot: true },
        })
      : null,
    db.waitList.findUnique({ where: { id: waitlist.id }, select: { templateSnapshot: true } }),
    db.workspaceMember.findFirst({
      where: { workspaceId: waitlist.workspaceId, userId, role: { in: ["OWNER", "ADMIN"] } },
      select: { userId: true },
    }),
  ]);
  const definitions = new Map();
  for (const snapshot of [publication?.snapshot, draft?.templateSnapshot]) {
    const result = templateSnapshotSchema.safeParse(sanitizeLegacySnapshotForRead(snapshot));
    if (!result.success) continue;
    for (const field of result.data.form.customFields)
      if (!["hidden", "statement"].includes(field.type) && !definitions.has(field.id))
        definitions.set(field.id, field);
  }
  const reviewer = publication?.snapshot?.form?.enableReviews === true ? membership : null;
  filters.visibleOnly = !visibility.unrestricted;
  const extra = responseFilter(
    params,
    { kind: "FORM", reviewer, formFieldDefs: [...definitions.values()] },
    filters,
  );
  if (extra === false) throw new InputValidationError("Check response filters.");
  const where = Prisma.sql`${positionAudienceWhere(waitlist.id, filters)} ${extra ? Prisma.sql`AND ${extra}` : Prisma.empty}`;
  const direction = filters.sort === "joined_asc" ? Prisma.sql`ASC` : Prisma.sql`DESC`;
  const [counts, page] = await Promise.all([
    db.$queryRaw`SELECT COUNT(*) AS total FROM sign_ups signup WHERE ${where}`,
    db.$queryRaw`SELECT signup.id FROM sign_ups signup WHERE ${where} ORDER BY REPLACE(signup.createdAt,' ','T') ${direction}, signup.id ${direction} LIMIT ${limit} OFFSET ${offset}`,
  ]);
  const rows = page.length
    ? await db.signUp.findMany({
        where: {
          waitListId: waitlist.id,
          id: { in: page.map((row) => row.id) },
          ...visibility.where,
        },
        select: {
          id: true,
          email: true,
          createdAt: true,
          submissionStatus: true,
          qualificationScore: true,
          tags: true,
          customFields: true,
          ...(reviewer ? { review: { select: { state: true, assigneeId: true } } } : {}),
        },
      })
    : [];
  const byId = new Map(rows.map((row) => [row.id, row]));
  const items = page.map(({ id }) => byId.get(id)).filter(Boolean);
  const total = Number(counts[0]?.total || 0);
  const next = offset + items.length;
  return {
    items,
    pagination: {
      unit: "responses",
      total,
      limit,
      offset,
      hasMore: next < total,
      nextOffset: next < total ? next : null,
    },
  };
}
