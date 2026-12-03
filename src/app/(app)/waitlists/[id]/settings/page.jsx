import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CustomDomainSettings } from "@/components/product/custom-domain-settings";
import { DeleteWaitlist } from "@/components/product/delete-waitlist";
import { ReferralSettings } from "@/components/product/referral-settings";
import { WaitlistSettingsNavigation } from "@/components/product/waitlist-settings-nav";
import {
  InProductToolDrawer,
  OriginatingBlueprintBanner,
} from "@/components/tools/in-product-launch-lab";
import { Button } from "@/components/ui/button";
import { getWorkspaceEntitlements } from "@/lib/billing/plans.mjs";
import { env } from "@/lib/env.mjs";
import prisma from "@/lib/prisma";
import { SITE_URL } from "@/lib/site-metadata";
import { getClaimedBlueprintForWaitlist } from "@/lib/tools/blueprint.mjs";
import { getToolBySlug } from "@/lib/tools/registry.mjs";
import { requireCampaignPage } from "@/lib/workspaces/authorize";

export const metadata = { title: "Waitlist settings" };

const VALID_SECTIONS = new Set(["referral", "domain", "delete"]);
const REDIRECT_TO_GLOBAL_EMAIL_SENDER = new Set(["email-sender", "resend"]);
const REDIRECT_TO_GLOBAL_INTEGRATIONS = new Set(["integrations", "webhooks", "notifications"]);

function safeDomain(row) {
  if (!row) return null;
  const hasCloudflareHostname = Boolean(row.providerId);
  return {
    id: row.id,
    hostname: row.hostname,
    status: hasCloudflareHostname ? row.status : row.status === "ACTIVE" ? "NEEDS_DNS" : row.status,
    verification: hasCloudflareHostname ? row.verification : [],
    dnsRecords: hasCloudflareHostname
      ? row.dnsRecords
      : [
          {
            type: "CNAME",
            name: row.hostname,
            value: process.env.CLOUDFLARE_CUSTOM_HOSTNAME_TARGET || "customers.waitlyze.com",
          },
        ],
    lastCheckedAt: row.lastCheckedAt,
    lastErrorCode: row.lastErrorCode,
  };
}

function SelectedWaitlistSettings({
  section,
  waitlist,
  canManage,
  canManageBilling,
  domainAvailable,
  proAvailable,
  initialSectionData,
}) {
  if (section === "domain")
    return (
      <section className="max-w-190 min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <header className="mb-9 flex flex-wrap items-start justify-between gap-x-4 gap-y-2 max-[760px]:mb-6 [&>div]:min-w-0">
          <div>
            <h2 id="settings-panel-heading" className="mb-1.5!">
              Custom domain
            </h2>
            <p className="text-product-text-secondary">Publish on a domain you own.</p>
          </div>
          <Button
            variant="ghost"
            nativeButton={false}
            render={<Link prefetch={false} href="/docs/domains" target="_blank" rel="noreferrer" />}
          >
            View docs <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} aria-hidden="true" />
          </Button>
        </header>
        <CustomDomainSettings
          waitListId={waitlist.id}
          workspaceId={waitlist.workspaceId}
          canManage={canManage}
          canManageBilling={canManageBilling}
          available={domainAvailable}
          proAvailable={proAvailable}
          initialDomain={initialSectionData}
        />
      </section>
    );
  if (section === "delete")
    return (
      <section className="max-w-190 min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <header className="mb-9 max-[760px]:mb-6">
          <h2 id="settings-panel-heading" className="mb-1.5!">
            Delete waitlist
          </h2>
          <p className="text-product-text-secondary">
            Permanently remove this waitlist and its data.
          </p>
        </header>
        {canManage ? (
          <DeleteWaitlist id={waitlist.id} name={waitlist.name || "Untitled waitlist"} />
        ) : (
          <p className="mb-5! max-w-prose text-sm leading-relaxed text-product-text-secondary">
            An owner or admin can delete this waitlist.
          </p>
        )}
      </section>
    );
  return (
    <section className="max-w-190 min-w-0 flex-1" aria-labelledby="settings-panel-heading">
      <header className="mb-9 max-[760px]:mb-6">
        <h2 id="settings-panel-heading" className="mb-1.5!">
          Referral sharing
        </h2>
        <p className="text-product-text-secondary">
          Let subscribers invite others with a personal link.
        </p>
      </header>
      <ReferralSettings waitListId={waitlist.id} initialEnabled={waitlist.showReferrals} />
    </section>
  );
}

export default async function WaitlistSettings({ params, searchParams }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const requestedSection = typeof query?.section === "string" ? query.section : "";
  const { campaign: waitlist, role } = await requireCampaignPage(id, "viewCampaign");
  if (REDIRECT_TO_GLOBAL_EMAIL_SENDER.has(requestedSection)) {
    redirect(
      `/settings?section=email-sender&workspaceId=${encodeURIComponent(waitlist.workspaceId)}`,
    );
  }
  if (REDIRECT_TO_GLOBAL_INTEGRATIONS.has(requestedSection)) {
    redirect(
      `/settings?section=integrations&workspaceId=${encodeURIComponent(waitlist.workspaceId)}`,
    );
  }

  const section = VALID_SECTIONS.has(requestedSection) ? requestedSection : "referral";
  const canManage = ["OWNER", "ADMIN"].includes(role);

  const [entitlements, claimedBlueprint, initialSectionData] = await Promise.all([
    getWorkspaceEntitlements(prisma, waitlist.workspaceId),
    getClaimedBlueprintForWaitlist(prisma, waitlist.id),
    (async () => {
      if (section === "domain") {
        const domainRow = await prisma.customDomain.findUnique({
          where: { waitListId: waitlist.id },
        });
        return JSON.parse(JSON.stringify(safeDomain(domainRow)));
      }
      return null;
    })(),
  ]);

  const domainAvailable = Boolean(env.CLOUDFLARE_API_TOKEN && env.CLOUDFLARE_ZONE_ID);
  const publicUrl = waitlist.publicSlug
    ? `${(process.env.BETTER_AUTH_URL || SITE_URL).replace(/\/$/, "")}/w/${waitlist.publicSlug}`
    : "";
  const blueprintToolMeta = claimedBlueprint ? getToolBySlug(claimedBlueprint.toolSlug) : null;
  return (
    <div className="mx-auto w-full max-w-280">
      <div className="mb-4 flex justify-end">
        <InProductToolDrawer
          surface="settings"
          waitlistUrl={publicUrl}
          waitlistKeyId={waitlist.id}
        />
      </div>
      {claimedBlueprint ? (
        <OriginatingBlueprintBanner
          blueprint={claimedBlueprint}
          toolTitle={blueprintToolMeta?.shortTitle}
        />
      ) : null}
      <div className="flex items-start gap-8 max-[760px]:flex-col max-[760px]:gap-8 lg:gap-12 xl:gap-18">
        <aside className="sticky top-6 w-52.5 min-w-0 shrink-0 max-[760px]:static max-[760px]:w-full">
          <WaitlistSettingsNavigation waitlistId={waitlist.id} section={section} />
        </aside>
        <SelectedWaitlistSettings
          section={section}
          waitlist={waitlist}
          canManage={canManage}
          canManageBilling={role === "OWNER"}
          domainAvailable={domainAvailable}
          proAvailable={entitlements.customDomains}
          initialSectionData={initialSectionData}
        />
      </div>
    </div>
  );
}
