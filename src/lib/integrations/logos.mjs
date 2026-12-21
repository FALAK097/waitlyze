// Hosted URLs returned by Composio's toolkit meta.logo (verified 2026-12-05).
// This snapshot supplies icons before catalog hydration and in the docs sidebar.
const COMPOSIO_LOGOS = new Map([
  ["tally", "https://logos.composio.dev/api/tally"],
  ["jotform", "https://logos.composio.dev/api/jotform"],
  ["fillout_forms", "https://logos.composio.dev/api/fillout_forms"],

  ["airtable", "https://logos.composio.dev/api/airtable"],
  ["asana", "https://logos.composio.dev/api/asana"],
  ["attio", "https://logos.composio.dev/api/attio"],
  ["brevo", "https://logos.composio.dev/api/brevo"],
  ["cal", "https://logos.composio.dev/api/cal"],
  ["calendly", "https://logos.composio.dev/api/calendly"],
  ["clickup", "https://logos.composio.dev/api/clickup"],
  ["cloudflare", "https://logos.composio.dev/api/cloudflare"],
  ["coda", "https://logos.composio.dev/api/coda"],
  ["discord", "https://logos.composio.dev/api/discord"],
  ["dropbox", "https://logos.composio.dev/api/dropbox"],
  ["google_chat", "https://logos.composio.dev/api/google_chat"],
  ["googlecalendar", "https://logos.composio.dev/api/googlecalendar"],
  ["googleforms", "https://logos.composio.dev/api/googleforms"],
  ["googlesheets", "https://logos.composio.dev/api/googlesheets"],
  ["hubspot", "https://logos.composio.dev/api/hubspot"],
  ["intercom", "https://logos.composio.dev/api/intercom"],
  ["jira", "https://logos.composio.dev/api/jira"],
  ["klaviyo", "https://logos.composio.dev/api/klaviyo"],
  ["linear", "https://logos.composio.dev/api/linear"],
  ["loops_so", "https://logos.composio.dev/api/loops_so"],
  ["mailchimp", "https://logos.composio.dev/api/mailchimp"],
  ["microsoft_teams", "https://logos.composio.dev/api/microsoft_teams"],
  ["notion", "https://logos.composio.dev/api/notion"],
  ["pipedrive", "https://logos.composio.dev/api/pipedrive"],
  ["postmark", "https://logos.composio.dev/api/postmark"],
  ["resend", "https://logos.composio.dev/api/resend"],
  ["salesforce", "https://logos.composio.dev/api/salesforce"],
  ["sendgrid", "https://logos.composio.dev/api/sendgrid"],
  ["slack", "https://logos.composio.dev/api/slack"],
  ["telegram", "https://logos.composio.dev/api/telegram"],
  ["typeform", "https://logos.composio.dev/api/typeform"],
  ["zoho", "https://logos.composio.dev/api/zoho"],
]);

const LOGO_ALIASES = new Map([
  ["google-chat", "google_chat"],
  ["google-calendar", "googlecalendar"],
  ["google-sheets", "googlesheets"],
  ["loops", "loops_so"],
  ["microsoft-teams", "microsoft_teams"],
  ["teams", "microsoft_teams"],
  ["zoho-crm", "zoho"],
]);

// Composio currently returns Atlassian's mark for Jira and a different Zoho mark.
// Jira: official @atlaskit/logo 23.3.3; Zoho: exact SVG supplied by the product owner.
const LOGO_OVERRIDES = new Map([
  ["googleforms", "/competitors/google-forms.svg"],
  ["typeform", "/competitors/typeform.svg"],
  ["tally", "/competitors/tally.svg"],
  ["jotform", "/competitors/jotform.svg"],
  ["fillout_forms", "/competitors/fillout.svg"],
  ["mailchimp", "/competitors/mailchimp.png"],
  ["jira", "/integrations/jira.svg"],
  ["zoho", "/integrations/zoho.svg"],
  ["webhooks", "/integrations/webhooks.svg"],
  ["zapier", "/integrations/zapier.webp"],
]);

export function integrationLogo(slug, providerLogo = null) {
  const canonicalSlug = LOGO_ALIASES.get(slug) || slug;
  return (
    LOGO_OVERRIDES.get(canonicalSlug) || providerLogo || COMPOSIO_LOGOS.get(canonicalSlug) || null
  );
}
