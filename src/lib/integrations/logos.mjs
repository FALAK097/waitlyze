// Keep brand assets local so the product and docs render without a catalog request.
// Google product icons, Cal.com, Zoho and Dropbox: https://logos.composio.dev/api/<slug>
// Jira: @atlaskit/logo 23.3.3 /jira/icon (Composio returns the Atlassian mark).
const INTEGRATION_LOGOS = new Map([
  ["airtable", "/integrations/airtable.png"],
  ["asana", "/integrations/asana.png"],
  ["attio", "/integrations/attio.svg"],
  ["brevo", "/integrations/brevo.png"],
  ["cal", "/integrations/cal.svg"],
  ["dropbox", "/integrations/dropbox.svg"],
  ["zoho", "/integrations/zoho.svg"],
  ["zoho-crm", "/integrations/zoho.svg"],
  ["google_chat", "/integrations/google-chat.svg"],
  ["microsoft_teams", "/integrations/teams.png"],
  ["calendly", "/integrations/calendly.png"],
  ["clickup", "/integrations/clickup.png"],
  ["cloudflare", "/integrations/cloudflare.png"],
  ["coda", "/integrations/coda.png"],
  ["discord", "/integrations/discord.jpg"],
  ["google-chat", "/integrations/google-chat.svg"],
  ["google-calendar", "/integrations/googlecalendar.svg"],
  ["googlecalendar", "/integrations/googlecalendar.svg"],
  ["google-sheets", "/integrations/googlesheets.svg"],
  ["googlesheets", "/integrations/googlesheets.svg"],
  ["hubspot", "/integrations/hubspot.png"],
  ["intercom", "/integrations/intercom.svg"],
  ["jira", "/integrations/jira.svg"],
  ["klaviyo", "/integrations/klaviyo.png"],
  ["linear", "/integrations/linear.png"],
  ["mailchimp", "/integrations/mailchimp.png"],
  ["microsoft-teams", "/integrations/teams.png"],
  ["teams", "/integrations/teams.png"],
  ["notion", "/integrations/notion.svg"],
  ["pipedrive", "/integrations/pipedrive.png"],
  ["postmark", "/integrations/postmark.png"],
  ["resend", "/integrations/resend.png"],
  ["salesforce", "/integrations/salesforce.svg"],
  ["sendgrid", "/integrations/sendgrid.svg"],
  ["slack", "/integrations/slack.svg"],
  ["telegram", "/integrations/telegram.jpg"],
  ["webhooks", "/integrations/webhooks.svg"],
  ["zapier", "/integrations/zapier.webp"],
]);

export function integrationLogo(slug) {
  return INTEGRATION_LOGOS.get(slug) || null;
}
