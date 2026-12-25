import { NextResponse } from "next/server";

import {
  authenticateV1,
  requireV1Waitlist,
  v1CorsResponse,
  v1Json,
  applyBudgetHeaders,
} from "@/lib/api/v1-auth.mjs";
import { mapOpError } from "@/lib/api/v1-errors.mjs";
import { answerExportRows, groupExportRows } from "@/lib/forms/answer-export.mjs";
import { queryFormResponses, responseQueryFromParams } from "@/lib/forms/response-query.mjs";
import { InputValidationError } from "@/lib/observability/input-validation-error.mjs";
import prisma from "@/lib/prisma";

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
    kind: true,
    workspaceId: true,
    publishedRevision: true,
  });
  if (check.error) return check.error;
  try {
    const search = new URL(request.url).searchParams;
    const format = search.get("format") || "json";
    const layout = search.get("layout") || "answers";
    if (!["json", "csv"].includes(format) || !["answers", "groups"].includes(layout))
      throw new InputValidationError("Choose JSON or an answer/group CSV layout.");
    const result = await queryFormResponses({
      db: prisma,
      waitlist: check.waitlist,
      userId: authContext.userId,
      query: responseQueryFromParams(search),
      limit: Number(search.get("limit") || 32),
      offset: Number(search.get("offset") || 0),
    });
    if (format === "json") return v1Json(result.items, { budget, pagination: result.pagination });
    const response = new NextResponse(
      layout === "groups" ? groupExportRows(result.items) : answerExportRows(result.items),
      {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Cache-Control": "private, no-store",
          "Content-Disposition": `attachment; filename="form-${layout}.csv"`,
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Expose-Headers":
            "X-Total-Count, X-Next-Offset, X-Page-Size, X-Pagination-Unit",
          "X-Total-Count": String(result.pagination.total),
          "X-Next-Offset":
            result.pagination.nextOffset === null ? "" : String(result.pagination.nextOffset),
          "X-Page-Size": String(result.items.length),
          "X-Pagination-Unit": "responses",
        },
      },
    );
    return applyBudgetHeaders(response, budget);
  } catch (error) {
    return mapOpError(error, budget);
  }
}
