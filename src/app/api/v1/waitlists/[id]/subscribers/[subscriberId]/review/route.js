import {
  authenticateV1,
  requireV1Waitlist,
  v1CorsResponse,
  v1Json,
  v1Error,
} from "@/lib/api/v1-auth.mjs";
import { mapOpError } from "@/lib/api/v1-errors.mjs";
import { handleApplicationReview } from "@/lib/forms/application-reviews.mjs";
import prisma from "@/lib/prisma.js";

export function OPTIONS() {
  return v1CorsResponse();
}
async function handle(request, { params }) {
  const { id, subscriberId } = await params;
  const write = request.method === "POST";
  const auth = await authenticateV1(request, write ? "subscribers:write" : "subscribers:read");
  if (auth.response) return auth.response;
  const { authContext, budget } = auth;
  const check = await requireV1Waitlist(authContext, id, "manageAudience", {
    kind: true,
    workspaceId: true,
    publishedRevision: true,
  });
  if (check.error) return check.error;
  try {
    const response = await handleApplicationReview({
      db: prisma,
      actorId: authContext.userId,
      waitlist: check.waitlist,
      scope: check.scope,
      signupId: subscriberId,
      id,
      method: request.method,
      input: write ? await request.json().catch(() => null) : undefined,
    });
    const data = await response.json();
    return response.ok
      ? v1Json(data, { budget })
      : v1Error(
          response.status,
          response.status === 409
            ? "CONFLICT"
            : response.status === 404
              ? "NOT_FOUND"
              : "INVALID_REQUEST",
          data.message || "Review unavailable.",
          {},
          budget,
        );
  } catch (error) {
    return mapOpError(error, budget);
  }
}
export { handle as GET, handle as POST };
