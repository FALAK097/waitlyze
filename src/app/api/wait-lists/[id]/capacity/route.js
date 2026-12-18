import { campaignRouteAccess } from "@/lib/workspaces/campaign-route-access.mjs";

export async function GET(request, { params }) {
  const { id } = await params;
  const access = await campaignRouteAccess({
    request,
    id,
    permission: "editCampaign",
    select: {
      _count: {
        select: { signUps: { where: { canceledAt: null, submissionStatus: { not: "PARTIAL" } } } },
      },
    },
  });
  if (access.response) return access.response;
  return Response.json(
    { count: access.waitlist._count.signUps },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
