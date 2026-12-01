export const COMPOSIO_TEMPLATE_TOKENS = Object.freeze([
  ["subscriber.email", "Subscriber email"],
  ["subscriber.name", "Subscriber name"],
  ["subscriber.phone", "Subscriber phone"],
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
  { slug: "spreadsheets", name: "Spreadsheets & databases" },
  { slug: "crm", name: "CRM & lead pipelines" },
  { slug: "email-marketing", name: "Audience & lifecycle email" },
  { slug: "operations", name: "Launch & project tracking" },
  { slug: "scheduling", name: "Onboarding & scheduling" },
]);

export const FEATURED_COMPOSIO_TOOLKITS = Object.freeze([
  {
    slug: "googlesheets",
    name: "Google Sheets",
    description: "Append verified subscribers, referral counts, and UTM fields to a live sheet.",
    logo: "/integrations/googlesheets.svg",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
    quickConnect: true,
  },
  {
    slug: "hubspot",
    name: "HubSpot",
    description: "Create or update CRM contacts and launch pipeline leads on signup verification.",
    logo: "/integrations/hubspot.svg",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
    quickConnect: true,
  },
  {
    slug: "notion",
    name: "Notion",
    description:
      "Add waitlist signups, beta applicants, and launch milestones to Notion databases.",
    logo: "/integrations/notion.svg",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
    quickConnect: true,
  },
  {
    slug: "airtable",
    name: "Airtable",
    description: "Sync verified subscribers and referral tiers into Airtable bases.",
    logo: "/integrations/airtable.svg",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
    quickConnect: true,
  },
  {
    slug: "mailchimp",
    name: "Mailchimp",
    description: "Add confirmed waitlist subscribers and tags to a Mailchimp audience.",
    logo: "/integrations/mailchimp.svg",
    categorySlug: "email-marketing",
    categoryName: "Audience & lifecycle email",
    quickConnect: true,
  },
  {
    slug: "klaviyo",
    name: "Klaviyo",
    description: "Sync opted-in subscribers and referral milestones to Klaviyo lists and profiles.",
    logo: "/integrations/klaviyo.svg",
    categorySlug: "email-marketing",
    categoryName: "Audience & lifecycle email",
    quickConnect: true,
  },
  {
    slug: "attio",
    name: "Attio",
    description: "Route high-intent signups into Attio people records and launch lists.",
    logo: "/integrations/attio.svg",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
    quickConnect: true,
  },
  {
    slug: "linear",
    name: "Linear",
    description:
      "Create onboarding or beta-review issues when referral rewards or milestones fire.",
    logo: "/integrations/linear.svg",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
    quickConnect: true,
  },
  {
    slug: "brevo",
    name: "Brevo CRM",
    description: "Sync confirmed waitlist contacts into Brevo CRM lists.",
    logo: "/integrations/brevo.svg",
    categorySlug: "email-marketing",
    categoryName: "Audience & lifecycle email",
    quickConnect: true,
  },
  {
    slug: "pipedrive",
    name: "Pipedrive",
    description: "Create leads and person records in Pipedrive from verified signups.",
    logo: "/integrations/pipedrive.svg",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
    quickConnect: true,
  },
  {
    slug: "salesforce",
    name: "Salesforce",
    description: "Push qualified beta signups into Salesforce Lead or Contact objects.",
    logo: "/integrations/salesforce.svg",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
    quickConnect: true,
  },
  {
    slug: "intercom",
    name: "Intercom",
    description: "Create or tag Intercom contacts when subscribers verify or unlock beta access.",
    logo: "/integrations/intercom.svg",
    categorySlug: "crm",
    categoryName: "CRM & lead pipelines",
    quickConnect: true,
  },
  {
    slug: "coda",
    name: "Coda",
    description: "Insert rows into Coda launch tables for verified subscribers and milestones.",
    logo: "/integrations/coda.svg",
    categorySlug: "spreadsheets",
    categoryName: "Spreadsheets & databases",
    quickConnect: true,
  },
  {
    slug: "calendly",
    name: "Calendly",
    description: "Trigger founder onboarding scheduling workflows for qualified subscribers.",
    logo: "/integrations/calendly.svg",
    categorySlug: "scheduling",
    categoryName: "Onboarding & scheduling",
    quickConnect: true,
  },
  {
    slug: "googlecalendar",
    name: "Google Calendar",
    description: "Log launch milestones or schedule onboarding holds on Google Calendar.",
    logo: "/integrations/googlecalendar.svg",
    categorySlug: "scheduling",
    categoryName: "Onboarding & scheduling",
    quickConnect: true,
  },
  {
    slug: "clickup",
    name: "ClickUp",
    description: "Create beta review tasks in ClickUp when waitlist events trigger.",
    logo: "/integrations/clickup.svg",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
    quickConnect: true,
  },
  {
    slug: "asana",
    name: "Asana",
    description: "Add launch checklist or customer onboarding tasks in Asana.",
    logo: "/integrations/asana.svg",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
    quickConnect: true,
  },
  {
    slug: "jira",
    name: "Jira",
    description: "Open onboarding or launch-readiness issues in Jira projects.",
    logo: "/integrations/jira.svg",
    categorySlug: "operations",
    categoryName: "Launch & project tracking",
    quickConnect: true,
  },
]);

export const QUICK_CONNECT_COMPOSIO_TOOLKITS = Object.freeze(
  FEATURED_COMPOSIO_TOOLKITS.filter((item) => item.quickConnect),
);

export const FEATURED_COMPOSIO_BY_SLUG = new Map(
  FEATURED_COMPOSIO_TOOLKITS.map((item, index) => [item.slug, { ...item, rank: index }]),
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
