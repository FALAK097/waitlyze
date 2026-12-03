import { loader, llms } from "fumadocs-core/source";
import { createElement } from "react";

import { docs } from "../../.source/server";
import { docsRoute } from "./docs-shared";

const INTEGRATION_ICONS = new Map([
  ["airtable", "/integrations/airtable.svg"],
  ["asana", "/integrations/asana.svg"],
  ["attio", "/integrations/attio.svg"],
  ["brevo", "/integrations/brevo.svg"],
  ["calendly", "/integrations/calendly.svg"],
  ["clickup", "/integrations/clickup.svg"],
  ["cloudflare", "/integrations/cloudflare.svg"],
  ["cloudflare-email", "/integrations/cloudflare.svg"],
  ["coda", "/integrations/coda.svg"],
  ["discord", "/integrations/discord.svg"],
  ["google-chat", "/integrations/google-chat.svg"],
  ["google-calendar", "/integrations/googlecalendar.svg"],
  ["googlecalendar", "/integrations/googlecalendar.svg"],
  ["google-sheets", "/integrations/googlesheets.svg"],
  ["googlesheets", "/integrations/googlesheets.svg"],
  ["hubspot", "/integrations/hubspot.svg"],
  ["intercom", "/integrations/intercom.svg"],
  ["jira", "/integrations/jira.svg"],
  ["klaviyo", "/integrations/klaviyo.svg"],
  ["linear", "/integrations/linear.svg"],
  ["mailchimp", "/integrations/mailchimp.svg"],
  ["microsoft-teams", "/integrations/teams.svg"],
  ["teams", "/integrations/teams.svg"],
  ["notion", "/integrations/notion.svg"],
  ["pipedrive", "/integrations/pipedrive.svg"],
  ["postmark", "/integrations/postmark.svg"],
  ["resend", "/integrations/resend.svg"],
  ["salesforce", "/integrations/salesforce.svg"],
  ["sendgrid", "/integrations/sendgrid.svg"],
  ["slack", "/integrations/slack.svg"],
  ["telegram", "/integrations/telegram.svg"],
  ["webhooks", "/integrations/webhooks.svg"],
  ["zapier", "/integrations/zapier.webp"],
]);

export const source = loader({
  baseUrl: docsRoute,
  source: docs.toFumadocsSource(),
  icon: (icon) => {
    const src = icon ? INTEGRATION_ICONS.get(icon) : undefined;
    if (src) {
      return createElement("img", {
        src,
        alt: "",
        width: 16,
        height: 16,
        style: { width: 16, height: 16, objectFit: "contain", flexShrink: 0 },
      });
    }
  },
});

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${await page.data.getText("processed")}`,
});
