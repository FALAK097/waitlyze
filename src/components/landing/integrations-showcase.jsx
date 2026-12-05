import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { integrationLogo } from "@/lib/integrations/logos.mjs";

const FLAGSHIP_INTEGRATIONS = [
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
    description: "Alert team channels when signups confirm or hit milestones.",
  },
  {
    name: "Discord",
    category: "Community",
    logo: "/integrations/discord.jpg",
    description: "Share milestone updates and referral reward unlocks inside launch channels.",
  },
  {
    name: "Google Sheets",
    category: "Spreadsheets",
    logo: integrationLogo("googlesheets"),
    description: "Append verified subscribers, referral points, and UTM parameters automatically.",
  },
  {
    name: "Resend",
    category: "Email tools",
    logo: "/integrations/resend.png",
    description: "Connect Resend for event-triggered email actions.",
  },
  {
    name: "Klaviyo",
    category: "Audience sync",
    logo: "/integrations/klaviyo.png",
    description: "Sync opted-in subscribers and referral milestones to Klaviyo lists and profiles.",
  },
  {
    name: "HubSpot",
    category: "CRM pipeline",
    logo: "/integrations/hubspot.png",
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
    logo: "/integrations/airtable.png",
    description: "Populate launch ops tables with verified subscriber records and queue ranks.",
  },
  {
    name: "Mailchimp",
    category: "Audience sync",
    logo: "/integrations/mailchimp.png",
    description: "Keep launch audiences and campaign tags synced automatically.",
  },
  {
    name: "Linear",
    category: "Project ops",
    logo: "/integrations/linear.png",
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
    description: "Connect email delivery and audience tools for launch communication.",
    apps: [
      { name: "Postmark", logo: "/integrations/postmark.png" },
      { name: "SendGrid", logo: "/integrations/sendgrid.svg" },
      { name: "Brevo", logo: "/integrations/brevo.png" },
      { name: "Mailchimp", logo: "/integrations/mailchimp.png" },
      { name: "Klaviyo", logo: "/integrations/klaviyo.png" },
    ],
  },
  {
    title: "Team chat & community",
    description: "Send verified signups, milestones, and referral reward alerts where teams work.",
    apps: [
      { name: "Slack", logo: "/integrations/slack.svg" },
      { name: "Discord", logo: "/integrations/discord.jpg" },
      { name: "Microsoft Teams", logo: "/integrations/teams.png" },
      { name: "Google Chat", logo: integrationLogo("google_chat") },
      { name: "Telegram", logo: "/integrations/telegram.jpg" },
    ],
  },
  {
    title: "Spreadsheets & databases",
    description: "Map signup fields, UTM tags, referral codes, and queue ranks without glue code.",
    apps: [
      { name: "Google Sheets", logo: integrationLogo("googlesheets") },
      { name: "Notion", logo: "/integrations/notion.svg" },
      { name: "Airtable", logo: "/integrations/airtable.png" },
      { name: "Coda", logo: "/integrations/coda.png" },
    ],
  },
  {
    title: "CRM & lead pipelines",
    description: "Turn confirmed beta signups into qualified contacts and customer records.",
    apps: [
      { name: "HubSpot", logo: "/integrations/hubspot.png" },
      { name: "Attio", logo: "/integrations/attio.svg" },
      { name: "Pipedrive", logo: "/integrations/pipedrive.png" },
      { name: "Salesforce", logo: "/integrations/salesforce.svg" },
      { name: "Intercom", logo: "/integrations/intercom.svg" },
    ],
  },
  {
    title: "Project tracking & scheduling",
    description: "Kick off onboarding tickets, beta reviews, and calendar holds on key events.",
    apps: [
      { name: "Linear", logo: "/integrations/linear.png" },
      { name: "ClickUp", logo: "/integrations/clickup.png" },
      { name: "Asana", logo: "/integrations/asana.png" },
      { name: "Jira", logo: "/integrations/jira.svg" },
      { name: "Cloudflare", logo: "/integrations/cloudflare.png" },
      { name: "Calendly", logo: "/integrations/calendly.png" },
      { name: "Google Calendar", logo: integrationLogo("googlecalendar") },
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

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-product-border-subtle bg-product-bg-surface px-5 py-4 lg:flex-nowrap">
          <p className="m-0 text-sm text-product-text-secondary lg:flex-1 lg:whitespace-nowrap">
            Connect launch tools, automate signed events, and browse email apps in Settings →
            Integrations.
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
          Connect supported apps with OAuth, map Waitlyze fields, and test automations before
          enabling live triggers.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/docs/integrations/overview" />}
          >
            Integrations guide
          </Button>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href="/docs/webhooks" />}
          >
            Webhooks docs <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
