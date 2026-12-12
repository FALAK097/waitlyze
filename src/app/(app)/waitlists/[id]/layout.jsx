import { Suspense } from "react";

import { ProductContentSkeleton } from "@/components/product/content-skeleton";
import { WaitlistNav } from "@/components/product/waitlist-nav";
import { requireCampaignPage } from "@/lib/workspaces/authorize";

async function AuthorizedWaitlistLayout({ children, params }) {
  const { id } = await params;
  const { campaign, role } = await requireCampaignPage(id, "viewCampaign");
  const canSendEmail = ["OWNER", "ADMIN"].includes(role);
  const kind = campaign.kind || "WAITLIST";
  return (
    <section className="product-waitlist-detail">
      <div className="mt-2 mb-4 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1 max-sm:-mx-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-0">
        <div className="flex min-w-0 items-center gap-2.5 max-sm:px-4">
          <h1 className="mt-0! mb-0! min-w-0 text-xl! wrap-anywhere">
            {campaign.name || (kind === "FORM" ? "Untitled form" : "Untitled waitlist")}
          </h1>
          <span className="inline-flex shrink-0 items-center rounded-full border border-product-border-subtle bg-product-bg-inset px-2 py-0.5 text-[11px] font-medium text-product-text-secondary">
            {kind === "FORM" ? "Form" : "Waitlist"}
          </span>
        </div>
        <WaitlistNav
          workspaceId={campaign.workspaceId}
          id={id}
          canSendEmail={canSendEmail}
          kind={kind}
        />
      </div>
      {children}
    </section>
  );
}

export default function WaitlistLayout({ children, params }) {
  return (
    <Suspense fallback={<ProductContentSkeleton label="Loading project" variant="campaign" />}>
      <AuthorizedWaitlistLayout params={params}>{children}</AuthorizedWaitlistLayout>
    </Suspense>
  );
}
