import { authenticateV1, requireV1Waitlist, v1CorsResponse, v1Json } from "@/lib/api/v1-auth.mjs";
import { mapOpError } from "@/lib/api/v1-errors.mjs";
import { audienceVisibility } from "@/lib/billing/audience-visibility.mjs";
import { loadReferralReviews } from "@/lib/campaigns/referral-review-read.mjs";
import prisma from "@/lib/prisma.js";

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
  });
  if (check.error) return check.error;

  try {
    const visibility = await audienceVisibility(prisma, check.waitlist.workspaceId);
    const reviews = await loadReferralReviews(prisma, check.waitlist.id, visibility.where);
    return v1Json(reviews, { budget });
  } catch (error) {
    return mapOpError(error, budget);
  }
}
