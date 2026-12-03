import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const FLAGSHIP_INTEGRATIONS = [
  {
    name: "Resend",
    category: "Verified email",
    logo: "/integrations/resend.svg",
    description: "Send confirmation emails, broadcasts, and automated sequences from your domain.",
  },
  {
    name: "Cloudflare Email",
    category: "Verification mail",
    logo: "/integrations/cloudflare.svg",
    description: "Route transactional signup confirmations through your Cloudflare domain.",
  },
  {
    name: "Webhooks & Zapier",
    category: "Signed events",
    logo: "/integrations/webhooks.svg",
    description:
      "Stream HMAC-signed signup, referral, and milestone payloads with delivery replay.",
  },
  {
    name: "Slack",
    category: "Team chat",
    logo: "/integrations/slack.svg",
    description: "Alert team channels via Composio when signups confirm or hit milestones.",
  },
  {
    name: "Discord",
    category: "Community",
    logo: "/integrations/discord.svg",
    description: "Share milestone updates and referral reward unlocks inside launch channels.",
  },
  {
    name: "Google Sheets",
    category: "Spreadsheets",
    logo: "/integrations/googlesheets.svg",
    description: "Append verified subscribers, referral points, and UTM parameters automatically.",
  },
  {
    name: "HubSpot",
    category: "CRM pipeline",
    logo: "/integrations/hubspot.svg",
    description: "Sync confirmed leads and launch properties straight into your CRM.",
  },
  {
    name: "Notion",
    category: "Databases",
    logo: "/integrations/notion.svg",
    description: "Log beta signups, feedback notes, and referral tiers into shared databases.",
  },
  {
    name: "Airtable",
    category: "Bases",
    logo: "/integrations/airtable.svg",
    description: "Populate launch ops tables with verified subscriber records and queue ranks.",
  },
  {
    name: "Mailchimp",
    category: "Audience sync",
    logo: "/integrations/mailchimp.svg",
    description: "Keep launch audiences and campaign tags updated through Composio.",
  },
  {
    name: "Linear",
    category: "Project ops",
    logo: "/integrations/linear.svg",
    description: "Open onboarding or beta-review issues automatically when rewards unlock.",
  },
  {
    name: "Salesforce",
    category: "Enterprise CRM",
    logo: "/integrations/salesforce.svg",
    description: "Push qualified waitlist signups directly into sales pipeline objects.",
  },
];

const CATEGORY_GROUPS = [
  {
    title: "Email delivery",
    description: "Native Resend & Cloudflare Email senders plus Composio email and audience sync.",
    apps: [
      { name: "Resend", logo: "/integrations/resend.svg" },
      { name: "Cloudflare Email", logo: "/integrations/cloudflare.svg" },
      { name: "Postmark", logo: "/integrations/postmark.svg" },
      { name: "SendGrid", logo: "/integrations/sendgrid.svg" },
      { name: "Brevo", logo: "/integrations/brevo.svg" },
      { name: "Mailchimp", logo: "/integrations/mailchimp.svg" },
      { name: "Klaviyo", logo: "/integrations/klaviyo.svg" },
    ],
  },
  {
    title: "Team chat & community",
    description: "Send verified signups, milestones, and referral reward alerts where teams work.",
    apps: [
      { name: "Slack", logo: "/integrations/slack.svg" },
      { name: "Discord", logo: "/integrations/discord.svg" },
      { name: "Microsoft Teams", logo: "/integrations/teams.svg" },
      { name: "Google Chat", logo: "/integrations/google-chat.svg" },
      { name: "Telegram", logo: "/integrations/telegram.svg" },
    ],
  },
  {
    title: "Spreadsheets & databases",
    description: "Map signup fields, UTM tags, referral codes, and queue ranks without glue code.",
    apps: [
      { name: "Google Sheets", logo: "/integrations/googlesheets.svg" },
      { name: "Notion", logo: "/integrations/notion.svg" },
      { name: "Airtable", logo: "/integrations/airtable.svg" },
      { name: "Coda", logo: "/integrations/coda.svg" },
    ],
  },
  {
    title: "CRM & lead pipelines",
    description: "Turn confirmed beta signups into qualified contacts and customer records.",
    apps: [
      { name: "HubSpot", logo: "/integrations/hubspot.svg" },
      { name: "Attio", logo: "/integrations/attio.svg" },
      { name: "Pipedrive", logo: "/integrations/pipedrive.svg" },
      { name: "Salesforce", logo: "/integrations/salesforce.svg" },
      { name: "Intercom", logo: "/integrations/intercom.svg" },
    ],
  },
  {
    title: "Project tracking & scheduling",
    description: "Kick off onboarding tickets, beta reviews, and calendar holds on key events.",
    apps: [
      { name: "Linear", logo: "/integrations/linear.svg" },
      { name: "ClickUp", logo: "/integrations/clickup.svg" },
      { name: "Asana", logo: "/integrations/asana.svg" },
      { name: "Jira", logo: "/integrations/jira.svg" },
      { name: "Cloudflare", logo: "/integrations/cloudflare.svg" },
      { name: "Calendly", logo: "/integrations/calendly.svg" },
      { name: "Google Calendar", logo: "/integrations/googlecalendar.svg" },
    ],
  },
  {
    title: "Signed webhooks & developer workflows",
    description: "Route HMAC-signed payloads to Zapier, backend queues, API keys, and MCP agents.",
    apps: [
      { name: "Webhooks", logo: "/integrations/webhooks.svg" },
      { name: "Zapier", logo: "/integrations/zapier.webp" },
    ],
  },
];

export default function IntegrationsShowcase({ compact = false }) {
  if (compact) {
    return (
      <div className="mt-12 grid gap-6">
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {FLAGSHIP_INTEGRATIONS.map((item) => (
            <Card
              key={item.name}
              className="gap-3 bg-product-bg-surface py-4 ring-product-border-subtle transition-colors duration-150 hover:ring-product-border-control"
            >
              <CardHeader className="gap-2.5 px-4">
                <div className="flex items-center justify-between gap-2">
                  <Image
                    src={item.logo}
                    width={28}
                    height={28}
                    alt=""
                    unoptimized
                    className="size-7 shrink-0 rounded-md object-contain"
                  />
                  <Badge variant="outline" className="font-normal">
                    {item.category}
                  </Badge>
                </div>
                <div className="min-w-0">
                  <CardTitle className="text-sm font-semibold text-product-text-primary">
                    {item.name}
                  </CardTitle>
                  <CardDescription className="mt-1 line-clamp-2 text-xs leading-relaxed text-product-text-secondary">
                    {item.description}
                  </CardDescription>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-product-border-subtle bg-product-bg-surface px-5 py-4">
          <p className="m-0 text-sm text-product-text-secondary">
            Manage <strong className="font-medium text-product-text-primary">Resend</strong>,{" "}
            <strong className="font-medium text-product-text-primary">Cloudflare Email</strong>,
            signed <strong className="font-medium text-product-text-primary">Webhooks</strong>, and{" "}
            <strong className="font-medium text-product-text-primary">1,000+ Composio apps</strong>{" "}
            globally from Settings → Integrations.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/features#integrations" />}
            >
              Explore all integrations
            </Button>
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href="/docs/integrations/overview" />}
            >
              Read docs <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CATEGORY_GROUPS.map((group) => (
          <Card
            key={group.title}
            className="gap-4 bg-product-bg-surface py-5 ring-product-border-subtle"
          >
            <CardHeader className="gap-1.5 px-5">
              <CardTitle className="font-product-display text-xl font-semibold tracking-tight text-product-text-primary">
                {group.title}
              </CardTitle>
              <CardDescription className="text-xs leading-relaxed text-product-text-secondary">
                {group.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5">
              <div className="flex flex-wrap gap-1.5">
                {group.apps.map((app) => (
                  <Badge
                    key={app.name}
                    variant="outline"
                    className="h-7 gap-1.5 bg-product-bg-inset px-2.5 py-1 font-normal text-product-text-primary"
                  >
                    <Image
                      src={app.logo}
                      width={14}
                      height={14}
                      alt=""
                      unoptimized
                      className="size-3.5 shrink-0 object-contain"
                    />
                    {app.name}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-product-border-subtle bg-product-bg-inset px-5 py-4">
        <p className="m-0 text-sm text-product-text-secondary">
          Search 1,000+ apps with Composio OAuth, map Waitlyze fields in JSON, and test automations
          before enabling live triggers.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/docs/integrations/composio" />}
          >
            Composio guide
          </Button>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href="/docs/integrations/overview" />}
          >
            All integration docs{" "}
            <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
