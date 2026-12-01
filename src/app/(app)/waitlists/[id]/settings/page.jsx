import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";

import { ComposioWaitlistActions } from "@/components/product/composio-waitlist-actions";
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
import { parseJsonStringArray } from "@/lib/db/sqlite-helpers.mjs";
import { env } from "@/lib/env.mjs";
import { EMAIL_PROVIDER_LABELS } from "@/lib/integrations/smtp-api-email-senders.mjs";
import prisma from "@/lib/prisma";
import { SITE_URL } from "@/lib/site-metadata";
import { getClaimedBlueprintForWaitlist } from "@/lib/tools/blueprint.mjs";
import { getToolBySlug } from "@/lib/tools/registry.mjs";
import { validateWebhookUrl } from "@/lib/webhooks/security.mjs";
import { requireCampaignPage } from "@/lib/workspaces/authorize";

export const metadata = { title: "Waitlist settings" };

const VALID_SECTIONS = new Set(["referral", "domain", "integrations", "delete"]);
const LEGACY_INTEGRATION_SECTIONS = new Set(["webhooks", "notifications"]);

const webhookSelect = {
  id: true,
  name: true,
  url: true,
  eventTypes: true,
  enabled: true,
  includeSubscriberData: true,
  createdAt: true,
  lastDeliveredAt: true,
  deliveries: {
    select: {
      id: true,
      eventType: true,
      status: true,
      attempts: true,
      responseStatus: true,
      lastErrorCode: true,
      createdAt: true,
      deliveredAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 10,
  },
};

const notificationSelect = {
  id: true,
  waitListId: true,
  provider: true,
  status: true,
  triggers: true,
  lastTestedAt: true,
  lastErrorCode: true,
  updatedAt: true,
};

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
  composioConfigured,
  initialSectionData,
  composioToolkit,
}) {
  if (section === "integrations") {
    const waitlistSender = initialSectionData?.email?.waitlistSender;
    const workspaceSender = initialSectionData?.email?.workspaceSender;
    const transactionalSender = initialSectionData?.email?.transactionalSender;
    const providerLogos = {
      RESEND: "/integrations/resend.svg",
      CLOUDFLARE_EMAIL: "/integrations/cloudflare.svg",
      POSTMARK: "/integrations/postmark.svg",
      SENDGRID: "/integrations/sendgrid.svg",
      BREVO: "/integrations/brevo.svg",
    };
    const effectiveSender =
      waitlistSender?.status === "CONNECTED"
        ? {
            connected: true,
            logo: "/integrations/resend.svg",
            title: `${waitlistSender.fromEmail} · Waitlist Resend override`,
            detail: `${waitlistSender.fromEmail} · Sends confirmations and campaigns for this waitlist.`,
          }
        : workspaceSender?.status === "CONNECTED"
          ? {
              connected: true,
              logo: "/integrations/resend.svg",
              title: `${workspaceSender.fromEmail} · Workspace Resend`,
              detail:
                transactionalSender?.status === "CONNECTED"
                  ? `Campaigns via Resend; confirmations via ${EMAIL_PROVIDER_LABELS[transactionalSender.provider] || transactionalSender.provider}.`
                  : `${workspaceSender.fromEmail} · Inherited from workspace connections.`,
            }
          : transactionalSender?.status === "CONNECTED"
            ? {
                connected: true,
                logo: providerLogos[transactionalSender.provider] || "/integrations/resend.svg",
                title: `${transactionalSender.fromEmail} · Workspace ${EMAIL_PROVIDER_LABELS[transactionalSender.provider] || transactionalSender.provider}`,
                detail: `${transactionalSender.fromEmail} · Sends signup confirmation email.`,
              }
            : {
                connected: false,
                logo: "/integrations/resend.svg",
                title: "No customer email sender connected",
                detail:
                  "Connect Resend, Cloudflare Email, Postmark, SendGrid, or Brevo in workspace settings.",
              };
    return (
      <section className="min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <header className="mb-5">
          <h2 id="settings-panel-heading" className="mb-1.5!">
            Integrations
          </h2>
          <p className="m-0 max-w-prose text-product-text-secondary">
            Connect notifications, webhooks, email, spreadsheets, and CRMs for this waitlist.
          </p>
        </header>
        <ComposioWaitlistActions
          waitListId={waitlist.id}
          workspaceId={waitlist.workspaceId}
          canManage={canManage}
          composioConfigured={composioConfigured}
          emailInfo={effectiveSender}
          initialNotifications={initialSectionData?.notifications || []}
          initialWebhooks={initialSectionData?.webhooks}
          initialData={initialSectionData?.composio}
          initialOpenToolkit={composioToolkit}
        />
      </section>
    );
  }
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
  const section = LEGACY_INTEGRATION_SECTIONS.has(requestedSection)
    ? "integrations"
    : VALID_SECTIONS.has(requestedSection)
      ? requestedSection
      : "referral";
  const { campaign: waitlist, role } = await requireCampaignPage(id, "viewCampaign");
  const canManage = ["OWNER", "ADMIN"].includes(role);

  const [entitlements, claimedBlueprint, initialSectionData] = await Promise.all([
    getWorkspaceEntitlements(prisma, waitlist.workspaceId),
    getClaimedBlueprintForWaitlist(prisma, waitlist.id),
    (async () => {
      if (section === "integrations") {
        const [
          rows,
          channels,
          waitlistSender,
          workspaceSenders,
          composioConnections,
          composioActions,
        ] = await Promise.all([
          prisma.webhookSubscription.findMany({
            where: { waitListId: waitlist.id },
            select: webhookSelect,
            orderBy: { createdAt: "asc" },
          }),
          prisma.waitlistNotificationChannel.findMany({
            where: { waitListId: waitlist.id },
            select: notificationSelect,
          }),
          prisma.waitlistEmailSender.findUnique({
            where: { waitListId: waitlist.id },
            select: {
              id: true,
              status: true,
              fromEmail: true,
              lastTestedAt: true,
              lastErrorCode: true,
            },
          }),
          prisma.workspaceIntegration.findMany({
            where: { workspaceId: waitlist.workspaceId },
            select: {
              id: true,
              provider: true,
              status: true,
              fromEmail: true,
              lastTestedAt: true,
              lastErrorCode: true,
              updatedAt: true,
            },
            orderBy: { updatedAt: "desc" },
          }),
          prisma.workspaceComposioConnection.findMany({
            where: { workspaceId: waitlist.workspaceId, status: "ACTIVE" },
            select: {
              id: true,
              toolkitSlug: true,
              connectedAccountId: true,
              accountLabel: true,
              status: true,
            },
            orderBy: [{ toolkitSlug: "asc" }, { createdAt: "desc" }],
          }),
          prisma.waitlistComposioAction.findMany({
            where: { waitListId: waitlist.id, workspaceId: waitlist.workspaceId },
            select: {
              id: true,
              connectionId: true,
              trigger: true,
              toolSlug: true,
              arguments: true,
              enabled: true,
              lastRunAt: true,
              lastErrorCode: true,
              updatedAt: true,
            },
            orderBy: { updatedAt: "desc" },
          }),
        ]);
        const workspaceSender = workspaceSenders.find((row) => row.provider === "RESEND") || null;
        const transactionalSender =
          workspaceSenders.find((row) => row.provider !== "RESEND" && row.status === "CONNECTED") ||
          null;
        return JSON.parse(
          JSON.stringify({
            email: { waitlistSender, workspaceSender, transactionalSender },
            notifications: channels.map((channel) => ({
              ...channel,
              triggers: parseJsonStringArray(channel.triggers, ["MILESTONE_COUNTS"]),
            })),
            webhooks: {
              data: rows.map((row) => ({
                ...row,
                eventTypes: parseJsonStringArray(row.eventTypes),
                url: validateWebhookUrl(row.url).safeUrl,
              })),
              configured: Boolean(env.WEBHOOK_SECRET_ENCRYPTION_KEY),
            },
            composio: {
              connections: composioConnections,
              actions: canManage
                ? composioActions
                : composioActions.map((action) => ({ ...action, arguments: undefined })),
            },
          }),
        );
      }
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
          composioConfigured={Boolean(env.COMPOSIO_API_KEY)}
          initialSectionData={initialSectionData}
          composioToolkit={typeof query.composioToolkit === "string" ? query.composioToolkit : null}
        />
      </div>
    </div>
  );
}
