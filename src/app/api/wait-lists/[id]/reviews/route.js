import { handleApplicationReview } from "@/lib/forms/application-reviews.mjs";
import prisma from "@/lib/prisma";
import { campaignRouteAccess } from "@/lib/workspaces/campaign-route-access.mjs";

async function handle(request, { params }) {
  const { id } = await params;
  const access = await campaignRouteAccess({
    request,
    id,
    permission: "manageAudience",
    select: { kind: true, workspaceId: true, publishedRevision: true },
  });
  if (access.response) return access.response;
  return handleApplicationReview({
    db: prisma,
    actorId: access.user.id,
    waitlist: access.waitlist,
    scope: access.scope,
    signupId: request.nextUrl.searchParams.get("response"),
    id,
    method: request.method,
    input: request.method === "POST" ? await request.json().catch(() => null) : undefined,
  });
}
export { handle as GET, handle as POST };
