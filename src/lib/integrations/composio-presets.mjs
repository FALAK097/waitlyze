import { integrationLogo } from "./logos.mjs";

export const COMPOSIO_TEMPLATE_TOKENS = Object.freeze([
  ["subscriber.email", "Subscriber email"],
  ["response.id", "Response ID"],
  ["response.email", "Response email (blank for anonymous forms)"],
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

export function isComposioToken(token) {
  return COMPOSIO_ALLOWED_TOKEN_SET.has(token) || /^answer\.[a-zA-Z0-9-]{1,40}$/.test(token);
}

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
    slug: "loops_so",
    name: "Loops",
    description: "Connect your own Loops account to sync contacts and trigger email workflows.",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "resend",
    name: "Resend",
    description: "Connect Resend for event-triggered email actions.",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "googlesheets",
    name: "Google Sheets",
    description: "Send form answers and verified signups to a spreadsheet.",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "googleforms",
    name: "Google Forms",
    description: "Import questions from a Google form.",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "typeform",
    name: "Typeform",
    description: "Import questions from a Typeform.",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "tally",
    name: "Tally",
    description: "Import questions from Tally.",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "jotform",
    name: "Jotform",
    description: "Import questions from Jotform.",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "fillout_forms",
    name: "Fillout",
    description: "Import questions from Fillout.",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "notion",
    name: "Notion",
    description: "Send form answers and signups to a Notion database.",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "airtable",
    name: "Airtable",
    description: "Create Airtable records from form responses and waitlist signups.",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "slack",
    name: "Slack",
    description: "Notify Slack about form responses and waitlist signups.",
    categorySlug: "chat",
    categoryName: "Team chat",
  },
  {
    slug: "hubspot",
    name: "HubSpot",
    description: "Create or update CRM contacts and launch pipeline leads on signup verification.",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "discord",
    name: "Discord",
    description: "Send launch milestones, signups, and reward updates to Discord channels.",
    categorySlug: "chat",
    categoryName: "Team chat",
  },
  {
    slug: "mailchimp",
    name: "Mailchimp",
    description: "Add confirmed waitlist subscribers and tags to a Mailchimp audience.",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "klaviyo",
    name: "Klaviyo",
    description: "Sync opted-in subscribers and referral milestones to Klaviyo lists and profiles.",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "attio",
    name: "Attio",
    description: "Route high-intent signups into Attio people records and launch lists.",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "linear",
    name: "Linear",
    description:
      "Create onboarding or beta-review issues when referral rewards or milestones fire.",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
  },
  {
    slug: "microsoft_teams",
    name: "Microsoft Teams",
    description: "Notify channels in Microsoft Teams when signups verify or milestones trigger.",
    categorySlug: "chat",
    categoryName: "Team chat",
  },
  {
    slug: "google_chat",
    name: "Google Chat",
    description: "Send response and signup updates to Google Chat spaces.",
    categorySlug: "chat",
    categoryName: "Team chat",
  },
  {
    slug: "telegram",
    name: "Telegram",
    description: "Deliver real-time signup and milestone alerts to a Telegram chat or channel.",
    categorySlug: "chat",
    categoryName: "Team chat",
  },
  {
    slug: "postmark",
    name: "Postmark",
    description: "Deliver transactional signup and launch emails through Postmark.",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "sendgrid",
    name: "SendGrid",
    description: "Send transactional notifications and sync contacts with SendGrid.",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "brevo",
    name: "Brevo",
    description: "Sync confirmed waitlist contacts and email updates with Brevo.",
    categorySlug: "email",
    categoryName: "Email & audience",
  },
  {
    slug: "pipedrive",
    name: "Pipedrive",
    description: "Create leads and person records in Pipedrive from verified signups.",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "salesforce",
    name: "Salesforce",
    description: "Push qualified beta signups into Salesforce Lead or Contact objects.",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "intercom",
    name: "Intercom",
    description: "Create or tag Intercom contacts when subscribers verify or unlock beta access.",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "coda",
    name: "Coda",
    description: "Insert rows into Coda launch tables for verified subscribers and milestones.",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
  },
  {
    slug: "calendly",
    name: "Calendly",
    description: "Trigger founder onboarding scheduling workflows for qualified subscribers.",
    categorySlug: "scheduling",
    categoryName: "Onboarding & scheduling",
  },
  {
    slug: "cal",
    name: "Cal.com",
    description: "Connect booking workflows for founder calls and beta onboarding.",
    categorySlug: "scheduling",
    categoryName: "Onboarding & scheduling",
  },
  {
    slug: "googlecalendar",
    name: "Google Calendar",
    description: "Log launch milestones or schedule onboarding holds on Google Calendar.",
    categorySlug: "scheduling",
    categoryName: "Onboarding & scheduling",
  },
  {
    slug: "clickup",
    name: "ClickUp",
    description: "Create beta review tasks in ClickUp when waitlist events trigger.",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
  },
  {
    slug: "asana",
    name: "Asana",
    description: "Add launch checklist or customer onboarding tasks in Asana.",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
  },
  {
    slug: "jira",
    name: "Jira",
    description: "Open onboarding or launch-readiness issues in Jira projects.",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
  },
  {
    slug: "cloudflare",
    name: "Cloudflare",
    description: "Connect Cloudflare workflows for domain, routing, and launch automation.",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
  },
  {
    slug: "zoho",
    name: "Zoho CRM",
    description: "Create CRM leads or contacts from verified subscribers and referrals.",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
  },
  {
    slug: "dropbox",
    name: "Dropbox",
    description: "Store selected launch records or files in a connected Dropbox account.",
    categorySlug: "files",
    categoryName: "Files & storage",
  },
]);

export const FEATURED_COMPOSIO_BY_SLUG = new Map(
  FEATURED_COMPOSIO_TOOLKITS.map((item, index) => [item.slug, { ...item, rank: index }]),
);

export const VISIBLE_COMPOSIO_TOOLKITS = Object.freeze(
  FEATURED_COMPOSIO_TOOLKITS.slice(0, 50).map((preset) => ({
    ...preset,
    logo: integrationLogo(preset.slug),
  })),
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
