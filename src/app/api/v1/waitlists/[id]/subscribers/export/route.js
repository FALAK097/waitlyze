import { NextResponse } from "next/server";

import { listSubscribersOp } from "@/lib/api/platform-ops.mjs";
import {
  applyBudgetHeaders,
  authenticateV1,
  requireV1Waitlist,
  v1CorsResponse,
  v1Json,
  v1Error,
} from "@/lib/api/v1-auth.mjs";
import { mapOpError } from "@/lib/api/v1-errors.mjs";
import { csvCell, buildExportRow } from "@/lib/audience-query.mjs";
import {
  answerExportRows,
  groupExportRows,
  needsRevisionScopedExport,
} from "@/lib/forms/answer-export.mjs";
import prisma from "@/lib/prisma.js";
import { templateSnapshotSchema, sanitizeLegacySnapshotForRead } from "@/lib/templates/catalog.mjs";

const escapeCsvCell = csvCell;

export function OPTIONS() {
  return v1CorsResponse();
}

export async function GET(request, { params }) {
  const { id } = await params;
  const auth = await authenticateV1(request, "subscribers:read");
  if (auth.response) return auth.response;
  const { authContext, budget } = auth;

  const check = await requireV1Waitlist(authContext, id, "viewAudience", {
    id: true,
    workspaceId: true,
    publicSlug: true,
    publishedRevision: true,
    showReferrals: true,
  });
  if (check.error) return check.error;

  const url = new URL(request.url);
  const format = (url.searchParams.get("format") || "json").toLowerCase();
  const rawLimit = Number.parseInt(url.searchParams.get("limit") || "1000", 10);
  const rawOffset = Number.parseInt(url.searchParams.get("offset") || "0", 10);
  const pageMaximum = format === "csv" ? 64 : 2000;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(rawLimit, 1), pageMaximum)
    : Math.min(1000, pageMaximum);
  const offset = Number.isFinite(rawOffset) ? Math.max(rawOffset, 0) : 0;
  const status = (url.searchParams.get("status") || "ALL").toUpperCase();

  try {
    const result = await listSubscribersOp({
      waitlist: check.waitlist,
      includeAnswers: format === "csv",
      status,
      limit,
      offset,
      sortBy: url.searchParams.get("sortBy") || "createdAt",
      sortOrder: url.searchParams.get("sortOrder") || "asc",
    });

    if (format === "csv") {
      if (["answers", "groups"].includes(url.searchParams.get("layout"))) {
        const groupLayout = url.searchParams.get("layout") === "groups";
        const response = new NextResponse(
          groupLayout ? groupExportRows(result.items) : answerExportRows(result.items),
          {
            headers: {
              "Content-Type": "text/csv; charset=utf-8",
              "Cache-Control": "private, no-store",
              "Content-Disposition": `attachment; filename="${check.waitlist.publicSlug || id}-${groupLayout ? "groups" : "answers"}.csv"`,
              "X-Total-Count": String(result.total),
              "X-Page-Size": String(result.items.length),
              "X-Next-Offset":
                offset + result.items.length < result.total
                  ? String(offset + result.items.length)
                  : "",
              "Access-Control-Expose-Headers":
                "X-Total-Count, X-Page-Size, X-Next-Offset, X-Pagination-Unit",
              "X-Pagination-Unit": "responses",
              "Access-Control-Allow-Origin": "*",
            },
          },
        );
        return applyBudgetHeaders(response, budget);
      }
      const requestedIds = url.searchParams.get("questionIds");
      const requestedColumns =
        requestedIds === null ? null : requestedIds.split(",").filter(Boolean);
      if (
        requestedColumns &&
        (requestedColumns.length > 80 ||
          requestedColumns.some((key) => !/^[a-zA-Z0-9_.-]{1,80}$/.test(key)) ||
          new Set(requestedColumns).size !== requestedColumns.length)
      )
        return v1Error(400, "INVALID_REQUEST", "Use up to 80 unique question IDs.", {}, budget);
      if (needsRevisionScopedExport(result.items, check.waitlist.publishedRevision))
        return v1Error(
          409,
          "ANSWER_IDENTITY_REQUIRED",
          "Use layout=answers for historical or unversioned answers. Wide columns cannot safely identify these question generations.",
          { recovery: { layout: "answers", paginationUnit: "responses" } },
          budget,
        );
      const publication = check.waitlist.publishedRevision
        ? await prisma.waitListPublicationRevision.findUnique({
            where: {
              waitListId_revision: { waitListId: id, revision: check.waitlist.publishedRevision },
            },
            select: { snapshot: true },
          })
        : null;
      const definitions = new Map();
      for (const snapshot of [publication?.snapshot]) {
        const parsed = templateSnapshotSchema.safeParse(sanitizeLegacySnapshotForRead(snapshot));
        if (!parsed.success) continue;
        for (const field of parsed.data.form.customFields)
          if (!["hidden", "statement"].includes(field.type) && !definitions.has(field.id))
            definitions.set(field.id, field.label);
        for (const calculation of parsed.data.form.calculations)
          if (!definitions.has("calc." + calculation.id))
            definitions.set("calc." + calculation.id, calculation.label);
      }
      for (const row of result.items)
        for (const answer of Array.isArray(row.customFields) ? row.customFields : []) {
          if (
            typeof answer?.id === "string" &&
            !definitions.has(answer.id) &&
            !["hidden", "statement"].includes(answer.type)
          )
            definitions.set(answer.id, typeof answer.label === "string" ? answer.label : answer.id);
        }
      const columnIds = requestedColumns ?? [...definitions.keys()];
      const questionKeys = columnIds.map((key) => "cf:" + key);

      const headers = [
        "id",
        "email",
        "phone",
        "referralCode",
        "position",
        "points",
        "referralCount",
        "isVerified",
        "verifiedAt",
        "marketingConsent",
        "country",
        "city",
        "device",
        "utmSource",
        "utmMedium",
        "utmCampaign",
        "createdAt",
        ...columnIds.map((key) => "Question [" + key + "]"),
      ];
      const rows = [
        headers.map(csvCell).join(","),
        ...result.items.map(
          (item) =>
            [
              item.id,
              item.email,
              item.phone || "",
              item.referralCode || "",
              item.position ?? "",
              item.points ?? 0,
              item.referralCount ?? 0,
              item.isVerified ? "true" : "false",
              item.verifiedAt ? new Date(item.verifiedAt).toISOString() : "",
              item.marketingConsent ? "true" : "false",
              item.country || "",
              item.city || "",
              item.device || "",
              item.utmSource || "",
              item.utmMedium || "",
              item.utmCampaign || "",
              item.createdAt ? new Date(item.createdAt).toISOString() : "",
            ]
              .map(escapeCsvCell)
              .join(",") + (questionKeys.length ? "," + buildExportRow(item, questionKeys) : ""),
        ),
      ];
      const slug = check.waitlist.publicSlug || check.waitlist.id;
      const response = new NextResponse(rows.join("\r\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Cache-Control": "private, no-store",
          "Content-Disposition": `attachment; filename="${slug}-subscribers.csv"`,
          "X-Total-Count": String(result.total),
          "X-Page-Size": String(result.items.length),
          "X-Next-Offset":
            offset + result.items.length < result.total ? String(offset + result.items.length) : "",
          "Access-Control-Expose-Headers":
            "X-Total-Count, X-Page-Size, X-Next-Offset, X-Pagination-Unit",
          "X-Pagination-Unit": "responses",
          "Access-Control-Allow-Origin": "*",
        },
      });
      return applyBudgetHeaders(response, budget);
    }

    return v1Json(result.items, {
      budget,
      pagination: {
        total: result.total,
        limit,
        offset,
        hasMore: offset + result.items.length < result.total,
      },
    });
  } catch (error) {
    return mapOpError(error, budget);
  }
}
