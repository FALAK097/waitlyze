import { createElement } from "react";

const SECTION_PATHS = {
  api: ["/docs/api", "/docs/api-keys", "/docs/custom-frontend"],
  integrations: [
    "/docs/integrations",
    "/docs/resend",
    "/docs/slack",
    "/docs/discord",
    "/docs/webhooks",
    "/docs/zapier",
    "/docs/esp-sync",
  ],
};

function matchesSectionPath(pathname, paths) {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function getDocsSection(pathname) {
  if (pathname === "/docs/changelog") return "changelog";
  if (matchesSectionPath(pathname, SECTION_PATHS.api)) return "api";
  if (matchesSectionPath(pathname, SECTION_PATHS.integrations)) return "integrations";
  return "documentation";
}

function pruneChildren(children, includePage, hiddenSeparatorLabels) {
  const result = [];
  let pendingSeparator;

  for (const node of children) {
    if (node.type === "separator") {
      if (
        hiddenSeparatorLabels.has(
          String(node.name || "")
            .trim()
            .toLowerCase(),
        )
      ) {
        pendingSeparator = undefined;
        continue;
      }
      pendingSeparator = node;
      continue;
    }

    let filtered = node;
    if (node.type === "page") {
      if (!includePage(node.url)) filtered = null;
    } else if (node.type === "folder") {
      const index = node.index && includePage(node.index.url) ? node.index : undefined;
      const nested = pruneChildren(node.children, includePage, hiddenSeparatorLabels);
      if (!index && nested.length === 0) {
        filtered = null;
      } else {
        filtered = { ...node, children: nested, ...(node.index ? { index } : {}) };
      }
    }

    if (filtered) {
      if (pendingSeparator) result.push(pendingSeparator);
      result.push(filtered);
    }
    pendingSeparator = undefined;
  }

  return result;
}

export function filterDocsTree(tree, section) {
  const selected = section === "api" || section === "integrations" ? section : "documentation";
  const includePage = (url) => {
    const belongsToApi = matchesSectionPath(url, SECTION_PATHS.api);
    const belongsToIntegrations = matchesSectionPath(url, SECTION_PATHS.integrations);
    if (selected === "api") return belongsToApi;
    if (selected === "integrations") return belongsToIntegrations;
    return !belongsToApi && !belongsToIntegrations;
  };
  const hiddenSeparatorLabels = new Set(
    selected === "api" ? ["api reference"] : selected === "integrations" ? ["integrations"] : [],
  );

  const children = pruneChildren(tree.children, includePage, hiddenSeparatorLabels);

  return {
    ...tree,
    $id: `${tree.$id || "docs"}-${selected}`,
    children,
  };
}

function sectionPage(name, url, icon) {
  const logoFile =
    typeof name === "string"
      ? {
          Make: "make.svg",
          n8n: "n8n.svg",
          Carrd: "carrd.svg",
          Webflow: "webflow.svg",
          Framer: "framer.svg",
          WordPress: "wordpress.svg",
          Squarespace: "squarespace.svg",
          Shopify: "shopify.svg",
          Tally: "tally.png",
          Typeform: "typeform.svg",
          Jotform: "jotform.png",
          Fillout: "fillout.png",
          "Zoho CRM": "zoho.svg",
          "Cal.com": "cal.svg",
          Dropbox: "dropbox.svg",
        }[name]
      : null;
  const resolvedIcon = icon || (logoFile ? integrationLogo(logoFile) : null);
  return { type: "page", name, url, ...(resolvedIcon ? { icon: resolvedIcon } : {}) };
}

function apiEndpointPage(name, method, url) {
  const methodClass =
    method === "GET"
      ? "docs-http-method docs-http-method--get"
      : "docs-http-method docs-http-method--post";

  return sectionPage(
    createElement("span", { className: "inline-flex min-w-0 items-center gap-2" }, [
      createElement("span", { key: "name", className: "min-w-0" }, name),
      createElement("span", { key: "method", className: methodClass }, method),
    ]),
    url,
  );
}

function integrationLogo(file) {
  const preferredFile =
    {
      "zapier.webp": "zapier.png",
      "airtable.svg": "airtable.png",
      "hubspot.svg": "hubspot.png",
      "clickup.svg": "clickup.png",
      "asana.svg": "asana.png",
      "calendly.svg": "calendly.png",
    }[file] || file;
  return createElement("img", {
    src: `/integrations/${preferredFile}`,
    alt: "",
    width: 16,
    height: 16,
    style: { width: 16, height: 16, objectFit: "contain", flexShrink: 0 },
  });
}

export function getDocsSectionTree(tree, section) {
  if (section === "api") {
    return {
      type: "root",
      $id: "waitlyze-api-docs",
      name: "API Reference",
      children: [
        sectionPage("API Reference", "/docs/api/reference"),
        sectionPage("API keys", "/docs/api-keys"),
        {
          type: "folder",
          name: "Waitlist endpoints",
          defaultOpen: true,
          children: [
            apiEndpointPage("Create signup", "POST", "/docs/api/create-signup"),
            apiEndpointPage("Look up signup", "GET", "/docs/api/lookup-signup"),
            apiEndpointPage("Award custom points", "POST", "/docs/api/award-points"),
          ],
        },
        sectionPage("CLI", "/docs/api/cli"),
        sectionPage("MCP", "/docs/api/mcp"),
        sectionPage("Custom frontend guide", "/docs/custom-frontend"),
      ],
    };
  }

  if (section === "integrations") {
    return {
      type: "root",
      $id: "waitlyze-integration-docs",
      name: "Integrations",
      children: [
        sectionPage("Overview", "/docs/integrations/overview"),
        sectionPage("Webhooks", "/docs/webhooks", integrationLogo("webhooks.svg")),
        {
          type: "folder",
          name: "Automation",
          defaultOpen: false,
          children: [
            sectionPage("Zapier", "/docs/zapier", integrationLogo("zapier.webp")),
            sectionPage("Make", "/docs/integrations/make"),
            sectionPage("n8n", "/docs/integrations/n8n"),
          ],
        },
        {
          type: "folder",
          name: "Website builders",
          defaultOpen: false,
          children: [
            sectionPage("Carrd", "/docs/integrations/carrd"),
            sectionPage("Webflow", "/docs/integrations/webflow"),
            sectionPage("Framer", "/docs/integrations/framer"),
            sectionPage("WordPress", "/docs/integrations/wordpress"),
            sectionPage("Squarespace", "/docs/integrations/squarespace"),
            sectionPage("Shopify", "/docs/integrations/shopify"),
          ],
        },
        {
          type: "folder",
          name: "Form sources",
          defaultOpen: false,
          children: [
            sectionPage("Tally", "/docs/integrations/tally"),
            sectionPage("Typeform", "/docs/integrations/typeform"),
            sectionPage("Jotform", "/docs/integrations/jotform"),
            sectionPage("Fillout", "/docs/integrations/fillout"),
          ],
        },
        {
          type: "folder",
          name: "Team chat",
          defaultOpen: true,
          children: [
            sectionPage("Slack", "/docs/slack", integrationLogo("slack.svg")),
            sectionPage("Discord", "/docs/discord", integrationLogo("discord.jpg")),
            sectionPage(
              "Microsoft Teams",
              "/docs/integrations/microsoft-teams",
              integrationLogo("teams.png"),
            ),
            sectionPage(
              "Google Chat",
              "/docs/integrations/google-chat",
              integrationLogo("google-chat.svg"),
            ),
            sectionPage("Telegram", "/docs/integrations/telegram", integrationLogo("telegram.jpg")),
          ],
        },
        {
          type: "folder",
          name: "Spreadsheets & databases",
          defaultOpen: true,
          children: [
            sectionPage(
              "Google Sheets",
              "/docs/integrations/google-sheets",
              integrationLogo("googlesheets.svg"),
            ),
            sectionPage("Notion", "/docs/integrations/notion", integrationLogo("notion.svg")),
            sectionPage("Airtable", "/docs/integrations/airtable", integrationLogo("airtable.png")),
            sectionPage("Coda", "/docs/integrations/coda", integrationLogo("coda.png")),
          ],
        },
        {
          type: "folder",
          name: "Email & audience",
          defaultOpen: false,
          children: [
            sectionPage("Resend", "/docs/resend", integrationLogo("resend.png")),
            sectionPage(
              "Mailchimp",
              "/docs/integrations/mailchimp",
              integrationLogo("mailchimp.png"),
            ),
            sectionPage("Klaviyo", "/docs/integrations/klaviyo", integrationLogo("klaviyo.png")),
            sectionPage("Postmark", "/docs/integrations/postmark", integrationLogo("postmark.png")),
            sectionPage("SendGrid", "/docs/integrations/sendgrid", integrationLogo("sendgrid.svg")),
            sectionPage("Brevo", "/docs/integrations/brevo", integrationLogo("brevo.png")),
          ],
        },
        {
          type: "folder",
          name: "CRM & support",
          defaultOpen: false,
          children: [
            sectionPage("HubSpot", "/docs/integrations/hubspot", integrationLogo("hubspot.png")),
            sectionPage("Attio", "/docs/integrations/attio", integrationLogo("attio.svg")),
            sectionPage(
              "Pipedrive",
              "/docs/integrations/pipedrive",
              integrationLogo("pipedrive.png"),
            ),
            sectionPage(
              "Salesforce",
              "/docs/integrations/salesforce",
              integrationLogo("salesforce.svg"),
            ),
            sectionPage("Intercom", "/docs/integrations/intercom", integrationLogo("intercom.svg")),
            sectionPage("Zoho CRM", "/docs/integrations/zoho-crm"),
          ],
        },
        {
          type: "folder",
          name: "Projects & scheduling",
          defaultOpen: false,
          children: [
            sectionPage("Linear", "/docs/integrations/linear", integrationLogo("linear.png")),
            sectionPage("ClickUp", "/docs/integrations/clickup", integrationLogo("clickup.png")),
            sectionPage("Asana", "/docs/integrations/asana", integrationLogo("asana.png")),
            sectionPage("Jira", "/docs/integrations/jira", integrationLogo("jira.svg")),
            sectionPage("Calendly", "/docs/integrations/calendly", integrationLogo("calendly.png")),
            sectionPage("Cal.com", "/docs/integrations/cal"),
            sectionPage(
              "Google Calendar",
              "/docs/integrations/google-calendar",
              integrationLogo("googlecalendar.svg"),
            ),
            sectionPage(
              "Cloudflare",
              "/docs/integrations/cloudflare",
              integrationLogo("cloudflare.png"),
            ),
          ],
        },
        {
          type: "folder",
          name: "Files",
          defaultOpen: false,
          children: [sectionPage("Dropbox", "/docs/integrations/dropbox")],
        },
      ],
    };
  }

  return filterDocsTree(tree, "documentation");
}
