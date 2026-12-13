import { WaitlistAnalytics } from "@/components/product/waitlist-analytics";
import { OriginatingBlueprintBanner } from "@/components/tools/in-product-launch-lab";
import prisma from "@/lib/prisma";
import { getClaimedBlueprintForWaitlist } from "@/lib/tools/blueprint.mjs";
import { getToolBySlug } from "@/lib/tools/registry.mjs";
import { requireCampaignPage } from "@/lib/workspaces/authorize";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage({ params }) {
  const { id } = await params;
  const { campaign: waitlist } = await requireCampaignPage(id, "viewCampaign");
  const claimedBlueprint = await getClaimedBlueprintForWaitlist(prisma, waitlist.id);
  const blueprintToolMeta = claimedBlueprint ? getToolBySlug(claimedBlueprint.toolSlug) : null;
  return (
    <>
      {claimedBlueprint ? (
        <OriginatingBlueprintBanner
          blueprint={claimedBlueprint}
          toolTitle={blueprintToolMeta?.shortTitle}
        />
      ) : null}
      <WaitlistAnalytics
        key={waitlist.id}
        waitListId={waitlist.id}
        kind={waitlist.kind}
        emailsEnabled={waitlist.sendEmailsToSubscribers}
      />
    </>
  );
}
