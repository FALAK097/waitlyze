import { loader, llms } from "fumadocs-core/source";
import { createElement } from "react";

import { docs } from "../../.source/server";
import { docsRoute } from "./docs-shared";

const INTEGRATION_ICONS = new Map([
  ["airtable", "/integrations/airtable.png"],
  ["asana", "/integrations/asana.png"],
  ["attio", "/integrations/attio.svg"],
  ["brevo", "/integrations/brevo.png"],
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
