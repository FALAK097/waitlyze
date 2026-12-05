export const COMPOSIO_TEMPLATE_TOKENS = Object.freeze([
  ["subscriber.email", "Subscriber email"],
  ["subscriber.name", "Subscriber name"],
  ["subscriber.phone", "Subscriber phone"],
  ["subscriber.marketingConsent", "Current marketing consent (boolean)"],
  ["subscriber.referralCode", "Referral code"],
  ["subscriber.points", "Referral points"],
  ["subscriber.rank", "Queue position"],
  ["subscriber.verifiedAt", "Verified timestamp (ISO)"],
  ["subscriber.utmSource", "UTM source"],
  ["subscriber.utmMedium", "UTM medium"],
  ["subscriber.utmCampaign", "UTM campaign"],
  ["subscriber.referrer", "Referrer URL"],
  ["waitlist.name", "Waitlist name"],
  ["waitlist.slug", "Waitlist slug"],
  ["event.count", "Milestone or referral count"],
  ["event.reward", "Unlocked reward name"],
]);

export const COMPOSIO_ALLOWED_TOKEN_SET = new Set(COMPOSIO_TEMPLATE_TOKENS.map(([token]) => token));

export const FEATURED_COMPOSIO_CATEGORIES = Object.freeze([
  { slug: "chat", name: "Team chat" },
  { slug: "spreadsheets", name: "Spreadsheets & databases" },
  { slug: "email", name: "Email & audience" },
  { slug: "crm", name: "CRM & lead pipelines" },
  { slug: "operations", name: "Launch & project tracking" },
  { slug: "scheduling", name: "Onboarding & scheduling" },
  { slug: "files", name: "Files & storage" },
]);

export const FEATURED_COMPOSIO_TOOLKITS = Object.freeze([
  {
    slug: "resend",
    name: "Resend",
    description: "Connect Resend for event-triggered email actions.",
    logo: "/integrations/resend.svg",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "googlesheets",
    name: "Google Sheets",
    description: "Append verified subscribers, referral counts, and UTM fields to a live sheet.",
    logo: "/integrations/googlesheets.svg",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "notion",
    name: "Notion",
    description:
      "Add waitlist signups, beta applicants, and launch milestones to Notion databases.",
    logo: "/integrations/notion.svg",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "airtable",
    name: "Airtable",
    description: "Sync verified subscribers and referral tiers into Airtable bases.",
    logo: "/integrations/airtable.svg",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "slack",
    name: "Slack",
    description: "Post signup confirmations, milestones, and referral rewards to Slack channels.",
    logo: "/integrations/slack.svg",
    categorySlug: "chat",
    categoryName: "Team chat",
  },
  {
    slug: "hubspot",
    name: "HubSpot",
    description: "Create or update CRM contacts and launch pipeline leads on signup verification.",
    logo: "/integrations/hubspot.png",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "discord",
    name: "Discord",
    description: "Send launch milestones, signups, and reward updates to Discord channels.",
    logo: "/integrations/discord.svg",
    categorySlug: "chat",
    categoryName: "Team chat",
  },
  {
    slug: "mailchimp",
    name: "Mailchimp",
    description: "Add confirmed waitlist subscribers and tags to a Mailchimp audience.",
    logo: "/integrations/mailchimp.png",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "klaviyo",
    name: "Klaviyo",
    description: "Sync opted-in subscribers and referral milestones to Klaviyo lists and profiles.",
    logo: "/integrations/klaviyo.png",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "attio",
    name: "Attio",
    description: "Route high-intent signups into Attio people records and launch lists.",
    logo: "/integrations/attio.svg",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "linear",
    name: "Linear",
    description:
      "Create onboarding or beta-review issues when referral rewards or milestones fire.",
    logo: "/integrations/linear.png",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
  },
  {
    slug: "microsoft_teams",
    name: "Microsoft Teams",
    description: "Notify channels in Microsoft Teams when signups verify or milestones trigger.",
    logo: "/integrations/teams.svg",
    categorySlug: "chat",
    categoryName: "Team chat",
  },
  {
    slug: "google_chat",
    name: "Google Chat",
    description: "Send waitlist activity updates to Google Chat spaces.",
    logo: "/integrations/google-chat.svg",
    categorySlug: "chat",
    categoryName: "Team chat",
  },
  {
    slug: "telegram",
    name: "Telegram",
    description: "Deliver real-time signup and milestone alerts to a Telegram chat or channel.",
    logo: "/integrations/telegram.jpg",
    categorySlug: "chat",
    categoryName: "Team chat",
  },
  {
    slug: "postmark",
    name: "Postmark",
    description: "Deliver transactional signup and launch emails through Postmark.",
    logo: "/integrations/postmark.png",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "sendgrid",
    name: "SendGrid",
    description: "Send transactional notifications and sync contacts with SendGrid.",
    logo: "/integrations/sendgrid.webp",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "brevo",
    name: "Brevo",
    description: "Sync confirmed waitlist contacts and email updates with Brevo.",
    logo: "/integrations/brevo.png",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "pipedrive",
    name: "Pipedrive",
    description: "Create leads and person records in Pipedrive from verified signups.",
    logo: "/integrations/pipedrive.png",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "salesforce",
    name: "Salesforce",
    description: "Push qualified beta signups into Salesforce Lead or Contact objects.",
    logo: "/integrations/salesforce.svg",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "intercom",
    name: "Intercom",
    description: "Create or tag Intercom contacts when subscribers verify or unlock beta access.",
    logo: "/integrations/intercom.svg",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "coda",
    name: "Coda",
    description: "Insert rows into Coda launch tables for verified subscribers and milestones.",
    logo: "/integrations/coda.png",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "calendly",
    name: "Calendly",
    description: "Trigger founder onboarding scheduling workflows for qualified subscribers.",
    logo: "/integrations/calendly.png",
    categorySlug: "scheduling",
    categoryName: "Onboarding & scheduling",
  },
  {
    slug: "cal",
    name: "Cal.com",
    description: "Connect booking workflows for founder calls and beta onboarding.",
    logo: "/integrations/cal.png",
    categorySlug: "scheduling",
    categoryName: "Onboarding & scheduling",
  },
  {
    slug: "googlecalendar",
    name: "Google Calendar",
    description: "Log launch milestones or schedule onboarding holds on Google Calendar.",
    logo: "/integrations/googlecalendar.svg",
    categorySlug: "scheduling",
    categoryName: "Onboarding & scheduling",
  },
  {
    slug: "clickup",
    name: "ClickUp",
    description: "Create beta review tasks in ClickUp when waitlist events trigger.",
    logo: "/integrations/clickup.png",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
  },
  {
    slug: "asana",
    name: "Asana",
    description: "Add launch checklist or customer onboarding tasks in Asana.",
    logo: "/integrations/asana.png",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
  },
  {
    slug: "jira",
    name: "Jira",
    description: "Open onboarding or launch-readiness issues in Jira projects.",
    logo: "/integrations/jira.svg",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
  },
  {
    slug: "cloudflare",
    name: "Cloudflare",
    description: "Connect Cloudflare workflows for domain, routing, and launch automation.",
    logo: "/integrations/cloudflare.png",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
  },
  {
    slug: "zoho",
    name: "Zoho CRM",
    description: "Create CRM leads or contacts from verified subscribers and referrals.",
    logo: "/integrations/zoho.png",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "dropbox",
    name: "Dropbox",
    description: "Store selected launch records or files in a connected Dropbox account.",
    logo: "/integrations/dropbox.svg",
    categorySlug: "files",
    categoryName: "Files & storage",
  },
]);

export const FEATURED_COMPOSIO_BY_SLUG = new Map(
  FEATURED_COMPOSIO_TOOLKITS.map((item, index) => [item.slug, { ...item, rank: index }]),
);

export const VISIBLE_COMPOSIO_TOOLKITS = Object.freeze(
  FEATURED_COMPOSIO_TOOLKITS.filter((item) =>
    [
      "resend",
      "googlesheets",
      "notion",
      "airtable",
      "slack",
      "hubspot",
      "discord",
      "mailchimp",
      "linear",
      "jira",
      "googlecalendar",
      "calendly",
    ].includes(item.slug),
  ),
);

function suggestedValueForField(fieldName, schema = {}) {
  const lower = fieldName.toLowerCase();
  if (schema?.type === "boolean") return true;
  if (schema?.type === "number" || schema?.type === "integer") return 1;
  if (schema?.type === "array") {
    if (lower.includes("value") || lower.includes("row")) {
      return [
        "{{subscriber.email}}",
        "{{subscriber.name}}",
        "{{subscriber.referralCode}}",
        "{{subscriber.utmSource}}",
      ];
    }
    return [];
  }
  if (schema?.type === "object") return {};
  if (lower.includes("email")) return "{{subscriber.email}}";
  if (lower === "phone" || lower.includes("phone_number")) return "{{subscriber.phone}}";
  if (lower === "name" || lower === "full_name" || lower === "firstname" || lower === "first_name")
    return "{{subscriber.name}}";
  if (lower.includes("title") || lower.includes("subject") || lower.includes("summary"))
    return "{{waitlist.name}} · {{subscriber.email}}";
  if (lower.includes("text") || lower.includes("body") || lower.includes("description"))
    return "New event on {{waitlist.name}} ({{subscriber.email}})";
  return "";
}

export function scaffoldToolArguments(inputParameters) {
  const properties =
    inputParameters?.properties && typeof inputParameters.properties === "object"
      ? inputParameters.properties
      : null;
  if (!properties) return {};
  const required = Array.isArray(inputParameters?.required) ? inputParameters.required : [];
  const keys = required.length > 0 ? required.slice(0, 10) : Object.keys(properties).slice(0, 5);
  if (!keys.length) return {};
  return Object.fromEntries(keys.map((key) => [key, suggestedValueForField(key, properties[key])]));
}
