import { getFormInsights } from "@/lib/analytics/waitlist-analytics.mjs";
import {
  authenticateV1,
  requireV1Waitlist,
  v1CorsResponse,
  v1Error,
  v1Json,
} from "@/lib/api/v1-auth.mjs";
import { mapOpError } from "@/lib/api/v1-errors.mjs";
import prisma from "@/lib/prisma";

export function OPTIONS() {
  return v1CorsResponse();
}
export async function GET(request, { params }) {
  const { id } = await params;
  const auth = await authenticateV1(request, "analytics:read");
  if (auth.response) return auth.response;
  const { authContext, budget } = auth;
  const check = await requireV1Waitlist(authContext, id, "viewCampaign", {
    id: true,
    workspaceId: true,
    kind: true,
  });
  if (check.error) return check.error;
  if (check.waitlist.kind !== "FORM")
    return v1Error(404, "NOT_FOUND", "Form not found.", {}, budget);
  const query = new URL(request.url).searchParams;
  const days = Number(query.get("days") || 30);
  if (!Number.isInteger(days) || days < 1 || days > 90)
    return v1Error(400, "INVALID_INPUT", "days must be between 1 and 90.", {}, budget);
  const timeZone = query.get("timeZone") || "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone }).format();
  } catch {
    return v1Error(400, "INVALID_INPUT", "Use a valid IANA time zone.", {}, budget);
  }
  try {
    return v1Json(await getFormInsights(prisma, { waitListId: id, days, timeZone }), { budget });
  } catch (error) {
    return mapOpError(error, budget);
  }
}
