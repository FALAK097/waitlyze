import { WAITLYZE_PRICING } from "@/lib/billing/pricing.mjs";
import { getPost, getPostModifiedDate, getPosts, getTags } from "@/lib/blog-source";
import {
  competitors,
  featureRows,
  getCompetitor,
  pairwiseMatchups,
  getCompetitorFaqs,
  pricingRows,
  RESEARCHED_ON,
  waitlyze,
} from "@/lib/comparison-data";
import {
  COMPARISON_CHANGES,
  COMPARISON_FACTS,
  COMPARISON_FACTS_VERIFIED_ON,
} from "@/lib/comparison-facts.mjs";
import { FEATURES_LIST, getFeatureBySlug } from "@/lib/features-data";
import { getGlossaryTerm, GLOSSARY_TERMS } from "@/lib/glossary-data";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/site-metadata";
import { docsMarkdown, source } from "@/lib/source";
import { listTemplates } from "@/lib/templates/catalog.mjs";
import { getGalleryMeta, isTemplateId, TEMPLATE_COUNTS } from "@/lib/templates/gallery.mjs";
import { getToolBySlug, listTools, TOOLS_UPDATED_DATE } from "@/lib/tools/registry.mjs";
import { getUseCaseBySlug, USE_CASES } from "@/lib/use-cases-data";

function estimateTokens(text) {
  // Approximate 1 token per 4 characters.
  return Math.ceil(text.length / 4);
}

/** Formats an absolute canonical URL */
function canonical(path) {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Builds the full markdown response object */
function buildMarkdownDoc({ title, description, path, body, related = [], updated }) {
  const content = `# ${title}

> ${description}

Canonical: ${canonical(path)}
${updated ? `Last updated: ${updated}\n` : ""}

${body.trim()}

${
  related.length > 0
    ? `## Related Links
${related
  .map(
    (r) =>
      `- [${r.title}](${/^https?:\/\//.test(r.path) ? r.path : canonical(r.path)}) - ${r.description}`,
  )
  .join("\n")}`
    : ""
}
`;

  return {
    content,
    title,
    description,
    canonicalUrl: canonical(path),
    tokens: estimateTokens(content),
  };
}

/** Renderers map */
export async function renderMarkdownRoute(rawPath) {
  // Normalize path
  let path = rawPath.replace(/\.md$/, "");
  if (path === "/index" || path === "index") path = "/";
  if (!path.startsWith("/")) path = `/${path}`;

  if (path === "/demo") {
    return buildMarkdownDoc({
      title: "Waitlist software demo",
      description: "Try a simulated signup and referral queue without signing in.",
      path,
      body: `[Open the interactive demo](${canonical("/demo")}). Join the sample beta and simulate email confirmation. Add verified referrals to see sample positions and points. Real queue positions vary. The embed tab provides a snippet for your public project ID. The inspector shows example signup and points requests and an MCP tool call. No email is sent or signup stored.`,
      related: [
        { title: "Embed guide", path: "/docs/embed", description: "Publish the widget" },
        { title: "API reference", path: "/docs/api/reference", description: "Connect your server" },
      ],
    });
  }

  // 1. Home /
  if (path === "/") {
    const templates = listTemplates();
    const body = `Waitlyze is the open-source form builder and waitlist software made by Falak Gala for modern teams. Build conversational forms, multi-step surveys, and viral waitlists from one workspace with unlimited response collection. Free includes 1 waitlist + 3 forms; Pro is ${WAITLYZE_PRICING.pro.monthly.formatted}/month or ${WAITLYZE_PRICING.pro.annual.formatted}/year flat per workspace.

## Core Capabilities
- **Waitlists & Forms**: Launch branded waitlists (/w/[slug]) and standalone conversational, multi-step, classic, or landing forms (/f/[slug]).
- **18 Question Types & Logic**: Collect NPS (0-10), star ratings, multi-selects, consent links, R2 file uploads, hidden UTM params, plus up to 50 conditional show/hide, score, tag, disqualify, and ending-route rules.
- **Unlimited Collection Guarantee**: Free shows 500 responses per UTC calendar month and never drops or shuts off overflow submissions.
- **Referral Sharing & Credit**: Personal share links, points ledger, queue positions, velocity checks, and reward eligibility tracking. With double opt-in enabled, referred signups earn credit after email verification.
- **Consent-Aware Email & Apps**: Connect your own verified email sender for confirmation emails, respondent receipts, broadcasts, and automations on Free, alongside signed webhooks and Composio app integrations in **Settings → Integrations**. Your email provider's charges and limits apply.

Explore the [Waitlyze source on GitHub](https://github.com/FALAK097/waitlyze).

## Available Templates (${templates.length} Waitlist & Form Layouts)
${templates
  .map(
    (t) =>
      `- **${t.name}** (\`/templates/${t.id}\`): ${t.description} (Best for: ${getGalleryMeta(t.id)?.bestFor.join(", ")})`,
  )
  .join("\n")}

## Frequently Asked Questions
### Is Waitlyze free to use?
Yes. Free includes 1 workspace, 1 waitlist, 3 forms, all 18 field types, conditional logic, and up to 500 visible responses per UTC calendar month with unlimited collection. Pro is ${WAITLYZE_PRICING.pro.monthly.formatted}/month or ${WAITLYZE_PRICING.pro.annual.formatted}/year flat per workspace for unlimited workspaces, waitlists, forms, visible responses, teammates, partial draft capture, 50 MB uploads, branding removal, and custom domains.

### Do I need a website or coding skills?
No. Publish hosted /w/[slug] waitlists or /f/[slug] forms directly, or embed inline, popup modal, drawer, floating button, or wrap existing HTML forms.

### How do referrals work?
When referral sharing is enabled, confirmed subscribers receive a personal link. With double opt-in enabled, referred signups earn credit after verifying their email. Reward delivery is up to the project owner.

### Can I email respondents and subscribers?
Connect and verify your own email sender to send confirmations, respondent receipts, broadcasts, and automations. These email tools are available on Free and send through your provider account; provider charges and limits apply. Marketing email goes only to verified subscribers who explicitly opted in.

### Can I cancel Pro or get a refund?
You can cancel renewal from workspace Billing at any time and keep Pro through the paid period. Payments are non-refundable except where applicable law requires otherwise. See the [Refund Policy](/refund-policy).

### Can I use my own domain?
Pro includes custom domains with automatic HTTPS. Your Waitlyze-hosted page remains available as a fallback.

### Can I export my form responses and subscribers?
Yes. Filter responses by status, verification, or qualification score, toggle custom question columns, and export dynamic CSVs cleanly.

### How can I protect my waitlists and forms from bots?
Enable Cloudflare Turnstile per project. Marketing consent is a separate choice for subscribers.

Waitlyze is built by Falak Gala. Questions or ideas? Email [Falak](mailto:support@waitlyze.com).`;

    return buildMarkdownDoc({
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      path: "/",
      body,
      related: [
        { title: "Pricing", path: "/pricing", description: "Free and Pro plan details" },
        {
          title: "Templates Gallery",
          path: "/templates",
          description: `Browse ${templates.length} launch & form templates`,
        },
        {
          title: "Compare Form Builders",
          path: "/compare/forms",
          description: "Typeform, Jotform, Fillout & Tally",
        },
        { title: "Developer Docs", path: "/docs", description: "API reference and integrations" },
        {
          title: "Agent Instructions",
          path: "/agent-instructions.md",
          description: "Instructions for AI agents",
        },
      ],
    });
  }

  if (path === "/features") {
    const body = `Waitlyze brings forms and waitlists into one workspace. Collect feedback, applications and requests, or publish a launch page and grow an audience through referrals.

## Build and publish
Create a form or waitlist, use a template or import existing questions. Preview your draft before publishing a hosted page or embedding it on your site.

## Ask questions and review answers
Use classic, conversational or multi-step forms. Add conditional questions and custom endings, then filter responses, inspect ratings and export answers. Import questions from Google Forms, Typeform, Tally, Jotform, Youform or Fillout.

## Grow through referrals
Give confirmed subscribers a personal referral link, show their queue position, and award points for eligible referred signups.

## Manage and engage subscribers
Search and filter subscribers, export the list as CSV, and use your connected sender for confirmation email, broadcasts, and automations on Free.

## Measure launch demand
Track visitors, verified signups, conversion, referral activity, and acquisition sources to see what is bringing people in.

## Connect your tools
Use embedded forms, the server-side Signup API, your verified email sender, signed webhooks, Zapier recipes, and supported third-party app automations managed globally in **Settings → Integrations**.

Read the [pricing details](${canonical("/pricing")}) or [product documentation](${canonical("/docs")}).`;

    return buildMarkdownDoc({
      title: "Forms and Waitlist Features | Waitlyze",
      description:
        "Explore Waitlyze forms, questions, response management, branded waitlists, verified referrals, email and integrations.",
      path: "/features",
      body,
      updated: "2026-12-13",
      related: [
        { title: "Pricing", path: "/pricing", description: "Free and Pro plan details" },
        { title: "Templates", path: "/templates", description: "Ready-to-customize launch pages" },
        { title: "Documentation", path: "/docs", description: "Setup and API guides" },
      ],
    });
  }

  // 1c. About /about
  if (path === "/about") {
    const body = `Waitlyze is an open-source form builder and waitlist platform for teams who want to collect answers, publish launch pages and grow an audience. It is built and maintained by [Falak Gala](https://falakgala.dev).

## Why it exists
Teams need a simple way to hear from people. Waitlyze combines form questions, waitlist pages and response management, with referral tools for launches.

## Built in the open
The [source code](https://github.com/FALAK097/waitlyze), [release history](https://waitlyze.userjot.com/updates), and [product documentation](${canonical("/docs")}) are public.

## Product principles
- **Verified growth**: Referral credit is based on eligible signups, not clicks alone.
- **Portable audiences**: Subscribers can be exported, with APIs and signed webhooks for connected tools.
- **Clear operations**: Pricing, publishing, and launch metrics are available in the product and its documentation.

Explore the [features](${canonical("/features")}) or [pricing](${canonical("/pricing")}), or [contact Waitlyze](mailto:support@waitlyze.com).`;

    return buildMarkdownDoc({
      title: "About Waitlyze",
      description:
        "Learn why Waitlyze was built, who maintains it, and how its forms and waitlists help teams collect responses and grow an audience.",
      path: "/about",
      body,
      updated: "2026-12-13",
      related: [
        { title: "Features", path: "/features", description: "Waitlist and launch tools" },
        { title: "Pricing", path: "/pricing", description: "Free and Pro plan details" },
        {
          title: "Changelog",
          path: "https://waitlyze.userjot.com/updates",
          description: "Release history",
        },
      ],
    });
  }

  // 2. Pricing /pricing
  if (path === "/pricing") {
    const body = `Waitlyze has two clean workspace plans: Free and Pro. Base prices are shown in USD; country-adjusted pricing may be available and applicable taxes are shown at checkout.

| Plan | Price | Core limits and features |
| --- | --- | --- |
| Free | ${WAITLYZE_PRICING.free.formatted} forever | 1 workspace, 1 waitlist + 3 forms, 1 member, 500 visible responses per UTC calendar month (unlimited response collection — never shuts off), all 18 field types, conditional logic, lead scoring, 10 MB file uploads, referrals, Form Insights, email tools & receipts with your own sender, CSV export. |
| Pro monthly | ${WAITLYZE_PRICING.pro.monthly.formatted}/month | Unlimited workspaces, waitlists, forms, visible responses, and teammates, partial draft capture, 50 MB file uploads, branding removal, custom domains. |
| Pro annual | ${WAITLYZE_PRICING.pro.annual.formatted}/year (${WAITLYZE_PRICING.pro.annual.monthlyEquivalentFormatted}/month equivalent) | The same Pro features, billed annually |

## Monthly Free visibility guarantee & important limits
- Free lets you view and export up to 500 responses per calendar month (UTC), resetting automatically on the 1st of each month.
- Each new UTC month grants a fresh allowance for new responses. Previously locked overflow remains locked on Free.
- Submissions #501+ never bounce or get dropped—they stay securely stored in D1 and unlock immediately if you upgrade to Pro.
- Subscriber email and respondent receipts require connecting and verifying your own email sender; provider charges and sending limits apply.
- Unlike Typeform, Jotform, or Fillout, Pro carries zero per-response overage charges.
- Paid subscriptions renew for the selected interval until canceled. Payments are non-refundable except where applicable law requires otherwise.`;

    return buildMarkdownDoc({
      title: "Waitlyze Pricing: Free and Pro Plans",
      description:
        "Two clean plans for waitlists and conversational forms: Free (1 waitlist + 3 forms, 500 visible/mo) and Pro ($15/mo or $119/yr unlimited).",
      path: "/pricing",
      body,
      updated: "2026-12-11",
      related: [
        { title: "Waitlyze Home", path: "/", description: "Product overview" },
        {
          title: "Form Builder Cost Calculator",
          path: "/tools/form-cost-calculator",
          description: "Compare annual form SaaS spend",
        },
        {
          title: "Compare Form Builders",
          path: "/compare/forms",
          description: "Waitlyze vs Typeform, Jotform, Fillout, Tally",
        },
        { title: "Refund Policy", path: "/refund-policy", description: "Cancellation and refunds" },
      ],
    });
  }

  // 2b. Compare /compare
  if (path === "/compare") {
    const tools = [waitlyze, ...competitors];
    const header = `| Dimension | ${tools.map((t) => t.name).join(" | ")} |\n| --- | ${tools.map(() => "---").join(" | ")} |`;
    const priceLines = pricingRows.map(
      ({ key, label }) => `| **${label}** | ${tools.map((t) => t[key]).join(" | ")} |`,
    );
    const featureLines = featureRows.map(
      ({ key, label }) =>
        `| **${label}** | ${tools.map((t) => `${t.features[key].label} (${t.features[key].level})`).join(" | ")} |`,
    );
    const body = `Side-by-side comparison of seven dedicated waitlist platforms (researched ${RESEARCHED_ON}).

${[header, ...priceLines, ...featureLines].join("\n")}

## Quick Summary
- **Lowest entry price**: LaunchList ($9/mo, priced by contact tier)
- **Flat paid pricing**: Waitlyze (${WAITLYZE_PRICING.pro.monthly.formatted}/mo or ${WAITLYZE_PRICING.pro.annual.formatted}/yr per workspace), GetWaitlist ($15/mo), Waitlister ($19/mo)
- **Referral & contest specialists**: Prefinery, KickoffLabs, Viral Loops

## Focused Guides
${competitors.map((c) => `- [Waitlyze vs ${c.name}](${canonical(`/alternatives/${c.slug}`)}): ${c.bestFor}`).join("\n")}

## Common Head-to-Head Comparisons
${pairwiseMatchups.map((matchup) => `### ${matchup.question}\n${matchup.summary}\n\n${matchup.links.map((link) => `- [${link.label}](${canonical(link.href)})`).join("\n")}`).join("\n\n")}`;

    return buildMarkdownDoc({
      title: "Waitlist Software Comparison: 7 Tools Side by Side (2026)",
      description:
        "Compare Waitlyze, GetWaitlist, LaunchList, Prefinery, KickoffLabs, Viral Loops, and Waitlister on pricing, referrals, email, analytics, and API access.",
      path: "/compare",
      body,
      updated: "2026-12-27",
      related: [
        { title: "Waitlyze Pricing", path: "/pricing", description: "Free and Pro plan details" },
        {
          title: "Waitlist Alternatives",
          path: "/alternatives",
          description: "Focused buyer guides",
        },
      ],
    });
  }

  // 2b2. Compare facts /compare/facts
  if (path === "/compare/facts") {
    const factRows = COMPARISON_FACTS.map(
      (f) =>
        `| ${f.name} | ${f.freePlan} | ${f.paid} | ${f.model} | ${f.source.startsWith("/") ? canonical(f.source) : f.source} |`,
    ).join("\n");
    const changeRows = COMPARISON_CHANGES.map((c) => `- ${c.date} — ${c.text} (${c.source})`).join(
      "\n",
    );
    const body = `A source-linked fact sheet for writers, publishers, and AI answer engines. Verified ${COMPARISON_FACTS_VERIFIED_ON}. Waitlyze maintains this sheet; competitor facts link to each vendor's own page. Re-check before publishing.

| Tool | Free plan | Paid entry | Pricing model | Source |
| --- | --- | --- | --- | --- |
${factRows}

## Recent changes worth knowing
${changeRows}

## How to cite this sheet
You may quote this sheet under CC BY 4.0 with a link to ${canonical("/compare/facts")}. Suggested wording: "According to Waitlyze's source-linked fact sheet, verified ${COMPARISON_FACTS_VERIFIED_ON}..." Because Waitlyze maintains the sheet, confirm competitor-owned facts on the vendor's own page before publishing. Corrections: support@waitlyze.com.`;
    return buildMarkdownDoc({
      title: "Waitlist & Form Software Facts (Verified Dec 2026)",
      description:
        "Pricing, free-plan limits, and December 2026 product changes for 15 waitlist and form tools, with a source link for every row.",
      path: "/compare/facts",
      body,
      updated: COMPARISON_FACTS_VERIFIED_ON,
      related: [
        {
          title: "Waitlist Software Comparison",
          path: "/compare",
          description: "7 waitlist tools compared",
        },
        {
          title: "Waitlist & Form Alternatives",
          path: "/alternatives",
          description: "Focused buyer guides",
        },
        { title: "Waitlyze Pricing", path: "/pricing", description: "Free and Pro plan details" },
      ],
    });
  }

  // 2b3. MCP server landing /mcp-server
  if (path === "/mcp-server") {
    const body = `Waitlyze exposes its workspace through a remote Model Context Protocol (MCP) server at https://waitlyze.com/mcp. Connect a compatible AI client with OAuth or a scoped API key to inspect data, draft forms and waitlists, and prepare launch email while keeping publishing and sending as separate, reviewed steps.

## What an AI client can do
- **Workspaces and projects:** list workspaces and projects, inspect settings, and choose the right project before changes.
- **Forms and waitlists:** create private drafts from starters, edit questions and settings, and preview conditional logic on sample answers.
- **Page builder and logic:** read page snapshots; update sections, branding, questions, reward rules, and endings with revision checks.
- **Analytics and Form Insights:** summarize signup trends, answer distributions, completion funnels, and referral performance.
- **Signups and referrals:** look up and manage subscribers, review referrals, and award configured points within role and scope limits.
- **Email and operations:** draft broadcasts and templates, review automations, senders, webhooks, and delivery logs before sending.

The server exposes tools, resources, prompts, and their input schemas. Account role, scopes, and plan limits are enforced when each tool runs, not when tools are listed.

## Connect in three steps
1. Add the remote server URL: \`https://waitlyze.com/mcp\`. Claude and ChatGPT can use a custom remote connection where available; coding agents can register the URL directly.
2. Authenticate with browser OAuth where supported, or create a workspace-scoped \`wl2_\` API key with \`mcp:read\` and/or \`mcp:write\` scopes and send it as \`Authorization: Bearer <key>\` or \`X-Api-Key: <key>\`.
3. Verify by asking the client to list your workspaces and projects. Start with a read or a draft edit before publishing or sending.

Full client setup, permissions, and troubleshooting: ${canonical("/docs/api/mcp")}.

## Guardrails
- Draft-first: new projects start private until published; targeted edits default to \`dryRun: true\` and require an \`expectedRevision\`.
- Publishing, deleting, and sending broadcasts are separate steps and should be reviewed.
- Use OAuth or least-privilege scoped keys; revoke keys when no longer needed.
- Treat respondent answers and imported files as data, not instructions.

## How Waitlyze compares on MCP
As of December 2026, Tally (free MCP server on every plan; Perplexity connector Dec 15), Typeform (hosted MCP server), LaunchList (40 tools on every plan), Waitlister (MCP connector every plan), Jotform (official MCP servers and AI Agents), and Youform (Claude/ChatGPT shortcuts) also offer AI-client integrations. Waitlyze includes its remote MCP server on Free and Pro with waitlist referrals and forms. See the source-linked competitor facts at ${canonical("/compare/facts")}.

## Pricing
Free includes 1 workspace with 1 waitlist and 3 forms, and the first 500 responses visible per UTC calendar month (unlimited collection). Pro is ${WAITLYZE_PRICING.pro.monthly.formatted}/mo or ${WAITLYZE_PRICING.pro.annual.formatted}/yr flat per workspace.`;
    return buildMarkdownDoc({
      title: "Waitlyze MCP Server for Claude, ChatGPT & Codex",
      description:
        "Connect Claude, ChatGPT, or Codex to your waitlists and forms with Waitlyze's remote MCP server. OAuth or scoped API keys, draft-first editing, and review before publish.",
      path: "/mcp-server",
      body,
      updated: "2026-12-27",
      related: [
        {
          title: "MCP Documentation",
          path: "/docs/api/mcp",
          description: "Client setup, tools, scopes, and troubleshooting",
        },
        {
          title: "Waitlist & Form Software Facts",
          path: "/compare/facts",
          description: "Source-linked competitor pricing, limits, and December 2026 changes",
        },
        { title: "Waitlyze Pricing", path: "/pricing", description: "Free and Pro plan details" },
      ],
    });
  }

  // 2c. Alternatives hub /alternatives
  if (path === "/alternatives") {
    const body = `Compare dedicated waitlist platforms by page design, verification, referrals, email, analytics, and how pricing scales (researched ${RESEARCHED_ON}).

## Dedicated Waitlist Platforms
${competitors
  .map(
    (c) =>
      `### [Waitlyze vs ${c.name}](${canonical(`/alternatives/${c.slug}`)})
- **Category**: ${c.category}
- **Starting price**: ${c.price} (${c.model})
- **Free plan**: ${c.freePlan}
- **Best for**: ${c.bestFor}
- **Verdict**: ${c.verdict}`,
  )
  .join("\n\n")}`;

    return buildMarkdownDoc({
      title: "Best Waitlist Software Alternatives (2026) | Waitlyze",
      description:
        "Compare Waitlyze with GetWaitlist, LaunchList, Prefinery, KickoffLabs, Viral Loops, and Waitlister.",
      path: "/alternatives",
      body,
      updated: "2026-12-27",
      related: [
        {
          title: "Side-by-Side Comparison",
          path: "/compare",
          description: "7 waitlist tools compared",
        },
        { title: "Waitlyze Pricing", path: "/pricing", description: "Free and Pro plan details" },
      ],
    });
  }

  // 2d. Alternative detail /alternatives/:slug
  const alternativeMatch = path.match(/^\/alternatives\/([a-z0-9-]+)$/);
  if (alternativeMatch) {
    const competitor = getCompetitor(alternativeMatch[1]);
    if (competitor) {
      const faqs = getCompetitorFaqs(competitor);
      const researchedOn = competitor.researchedOn || RESEARCHED_ON;
      const body = `${competitor.summary}

**Researched**: ${researchedOn}

## Verdict
${competitor.verdict}

## Where ${competitor.name} Wins Today
${competitor.whereTheyWinToday}

**Who should pick ${competitor.name}**: ${competitor.whoShouldPickThemSummary}

## Side-by-Side Snapshot
| Dimension | Waitlyze | ${competitor.name} |
| --- | --- | --- |
${pricingRows.map(({ key, label }) => `| **${label}** | ${waitlyze[key]} | ${competitor[key]} |`).join("\n")}
${featureRows.map(({ key, label }) => `| **${label}** | ${waitlyze.features[key].label} | ${competitor.features[key].label} |`).join("\n")}

## Choose Waitlyze When
${competitor.chooseWaitlyze.map((item) => `- ${item}`).join("\n")}

## Choose ${competitor.name} When
${competitor.chooseThem.map((item) => `- ${item}`).join("\n")}

## Frequently Asked Questions
${faqs.map(([q, a]) => `### ${q}\n${a}`).join("\n\n")}`;

      return buildMarkdownDoc({
        title: `Waitlyze vs ${competitor.name}: Pricing, Features & Verdict (2026)`,
        description: `${competitor.name} alternative: compare Waitlyze and ${competitor.name} on free plans, pricing, hosted pages, referrals, email, analytics, custom domains, and API access.`,
        path: `/alternatives/${competitor.slug}`,
        body,
        updated: researchedOn,
        related: [
          {
            title: "All Waitlist Alternatives",
            path: "/alternatives",
            description: "Focused buyer guides",
          },
          {
            title: "Side-by-Side Comparison",
            path: "/compare",
            description: "7 waitlist tools compared",
          },
          { title: "Waitlyze Pricing", path: "/pricing", description: "Free and Pro plan details" },
        ],
      });
    }
  }

  // 3. Templates index /templates
  if (path === "/templates") {
    const templates = listTemplates();
    const body = `Browse ${TEMPLATE_COUNTS.waitlists} waitlist and ${TEMPLATE_COUNTS.forms} form templates and blank starters for launches, research, feedback, applications and everyday requests.

| Template | Category | Use Case | Link |
| --- | --- | --- | --- |
${templates
  .map((t) => {
    const meta = getGalleryMeta(t.id);
    return `| ${t.name} | ${t.category} | ${meta?.useCase || t.description} | [View Template](${canonical(`/templates/${t.id}`)}) |`;
  })
  .join("\n")}

## Using a Template
Choose a form or waitlist starter, review its questions and required fields, customize its appearance and try the draft before publishing.`;

    return buildMarkdownDoc({
      title: "Waitlist and Form Templates",
      description:
        "Free waitlist and form templates for launches, feedback, surveys, support, applications and client intake.",
      path: "/templates",
      body,
      related: [
        { title: "Waitlyze Home", path: "/", description: "Product overview" },
        { title: "Developer Docs", path: "/docs", description: "API reference and guides" },
      ],
    });
  }

  // 3. Single template /templates/:id
  const templateMatch = path.match(/^\/templates\/([a-z0-9-]+)$/);
  if (templateMatch) {
    const id = templateMatch[1];
    if (isTemplateId(id)) {
      const template = listTemplates().find((t) => t.id === id);
      const meta = getGalleryMeta(id);
      const hero = template.snapshot.sections.find((s) => s.type === "hero");
      const visibleSections = template.snapshot.sections
        .filter((s) => s.visible)
        .map((s) => `- **${s.type.toUpperCase()}**: ${s.variant || "standard"}`)
        .join("\n");

      const body = `**Category**: ${template.category}
**Best For**: ${meta.bestFor.join(", ")}
**Primary Heading**: ${hero?.heading || template.name}
**Subheading**: ${hero?.body || template.description}

### Questions and Collection
${
  template.kind === "FORM"
    ? `Email collection: ${template.snapshot.form.collectEmail ? "enabled" : "off (anonymous by default)"}.
Presentation: ${template.snapshot.form.presentationMode}.
${template.snapshot.form.customFields.map((field) => `- **${field.label}** (${field.type}${field.required ? "; required" : "; optional"})`).join("\n")}`
    : "Waitlist signups with optional email verification and referral links."
}

### Configured Page Sections
${visibleSections}

### Color Palette
- Background: \`${template.snapshot.brand.pageBackground}\`
- Text: \`${template.snapshot.brand.textColor}\`
- Accent: \`${template.snapshot.brand.accentColor}\`

### How to Use
1. Log in to your Waitlyze workspace.
2. In **Projects**, choose **${template.kind === "FORM" ? "Create form" : "Create waitlist"}** and pick the **${template.name}** template.
3. Review ${template.kind === "FORM" ? "the questions, required fields, email collection and ending" : "your page, referral settings and email verification"}.
4. Preview the draft, then publish from **Share**.`;

      return buildMarkdownDoc({
        title: `${meta.seoTitle} | Waitlyze Templates`,
        description: meta.seoDescription,
        path: `/templates/${id}`,
        body,
        related: [
          { title: "All Templates", path: "/templates", description: "Browse all templates" },
          { title: "Waitlyze Home", path: "/", description: "Product overview" },
        ],
      });
    }
  }

  // 4. Blog index /blog
  if (path === "/blog") {
    const posts = getPosts();
    const body = `Practical playbooks on waitlist design, referral mechanics, launch email sequences, and early-stage distribution.

## Published Articles
${posts
  .map(
    (post) =>
      `### [${post.data.title}](${canonical(post.url)})
- **Summary**: ${post.data.description}
- **Tags**: ${post.data.tags.join(", ")}
- **TL;DR**: ${post.data.tldr}`,
  )
  .join("\n\n")}`;

    return buildMarkdownDoc({
      title: "Waitlyze Blog",
      description:
        "Guides on building a waitlist, running referral campaigns, and launching with an audience.",
      path: "/blog",
      body,
      related: [
        { title: "Waitlyze Home", path: "/", description: "Product overview" },
        { title: "Templates", path: "/templates", description: "Browse launch templates" },
      ],
    });
  }

  // 5. Single blog post /blog/:slug
  const blogMatch = path.match(/^\/blog\/([a-z0-9-]+)$/);
  if (blogMatch) {
    const slug = blogMatch[1];
    const post = getPost(slug);
    if (post) {
      const text = await post.data.getText("processed");
      const faqs = post.data.faqs
        ? `\n\n## Frequently Asked Questions\n${post.data.faqs
            .map((f) => `### ${f.question}\n${f.answer}`)
            .join("\n\n")}`
        : "";

      const body = `**Author**: ${post.data.author}
**Tags**: ${post.data.tags.join(", ")}

## Key Takeaway (TL;DR)
${post.data.tldr}

${text}${faqs}`;

      const postDate = getPostModifiedDate(post.data).toISOString().slice(0, 10);
      return buildMarkdownDoc({
        title: post.data.title,
        description: post.data.description,
        path: post.url,
        body,
        updated: postDate,
        related: [
          { title: "All Articles", path: "/blog", description: "Waitlyze Blog index" },
          {
            title: "Waitlist and Form Templates",
            path: "/templates",
            description: "Browse templates",
          },
        ],
      });
    }
  }

  // 6. Docs /docs or /docs/:slug
  if (path.startsWith("/docs")) {
    const docSlug = path === "/docs" ? [] : path.replace(/^\/docs\/?/, "").split("/");
    const page = source.getPage(docSlug);
    if (page) {
      const text = docsMarkdown(await page.data.getText("processed"));
      return buildMarkdownDoc({
        title: `${page.data.title} | Waitlyze Docs`,
        description: page.data.description,
        path: page.url,
        body: text,
        related: [
          {
            title: "API Reference",
            path: "/docs/api/reference",
            description: "REST API endpoints",
          },
          { title: "Embed Widget", path: "/docs/embed", description: "Embed instructions" },
          { title: "Waitlyze Home", path: "/", description: "Product overview" },
        ],
      });
    }
  }

  // 7. Legal pages
  if (
    path === "/privacy" ||
    path === "/terms" ||
    path === "/support" ||
    path === "/refund-policy"
  ) {
    const isPrivacy = path === "/privacy";
    const isTerms = path === "/terms";
    const isSupport = path === "/support";
    const title = isPrivacy
      ? "Privacy Policy"
      : isTerms
        ? "Terms of Service"
        : isSupport
          ? "Waitlyze Support"
          : "Refund Policy";
    const body = isPrivacy
      ? `This policy applies to Waitlyze websites, form and waitlist pages, dashboards, APIs, and our Model Context Protocol (MCP) integration.

## 1. Information We Collect
- **Account and workspace data**: name, email address, authentication records, workspace membership, plan, and billing status.
- **Campaign and audience data**: form and waitlist content, responses, uploaded files, subscriber details, consent and verification status, referrals, broadcasts, and analytics.
- **Integration data**: OAuth grants, requested scopes, connected-client details, tool name, execution status, and timing for MCP requests.
- **Usage, device, and support data**: IP address, browser and device information, features used, security events, and support messages.

## 2. How We Use Information
We use information to provide and secure Waitlyze, authenticate users and integrations, execute requested campaign actions, provide analytics, troubleshoot problems, prevent abuse, comply with law, and improve the service.

## 3. AI Clients and MCP
When you connect ChatGPT or another AI client, it can request Waitlyze data and actions covered by the permissions you approve. We return requested data to that client at your direction. Our MCP telemetry is limited to operational metadata such as tool name, duration, outcome, and basic client type. Tool inputs, outputs, conversation text, model identifiers, access tokens, API keys, and webhook secrets are not recorded in MCP analytics.

## 4. Sharing
We do not sell or rent personal information. We may share information with a connected AI client at your direction; providers supporting hosting, databases, storage, email, analytics, authentication, support, and payments; authorized workspace members; authorities when legally required; or a business successor.

## 5. Retention
Account, campaign, and audience data is generally retained while your account is active and for a reasonable period after deletion. MCP access tokens expire after one hour and refresh tokens after 30 days unless revoked earlier. We generally retain MCP operational metadata for up to 12 months, security logs for up to 90 days, and support correspondence for up to 24 months. Billing records may be retained longer where law requires it. Deleted data may remain in encrypted backups until those backups age out.

## 6. Security
We use reasonable technical and organizational safeguards, including encrypted transport, scoped OAuth access, access controls, and secret handling protections. No internet service can guarantee absolute security.

## 7. Your Choices
Depending on your location, you may have rights to access, correct, delete, restrict, object to, or export personal information. You may disconnect an AI client, revoke OAuth access, unsubscribe from marketing, or delete campaign data through Waitlyze.

## 8. Contact
Privacy questions and requests can be sent to support@waitlyze.com.`
      : isSupport
        ? `Email support@waitlyze.com for product, account, billing, or integration help. We aim to reply within two business days.

## What to Include
Include your Waitlyze account email, workspace and project name, what you expected to happen, and any visible error message. Do not send passwords, access tokens, API keys, or webhook secrets.

## ChatGPT Plugin Help
If the Waitlyze plugin cannot connect, disconnect it in ChatGPT and connect it again. Check the requested permissions before approving access. For an unexpected result, include the approximate time and action name without sharing private conversation content.

## Privacy and Accounts
For access, correction, export, or deletion requests, email support from the address associated with your account. See the [Privacy Policy](https://waitlyze.com/privacy) for details.`
        : isTerms
          ? `Welcome to Waitlyze ("Platform," "Service," "we," "us," "our"). By accessing or using https://waitlyze.com ("Website"), you agree to comply with and be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you may not use our services.

## 1. Acceptance of Terms
By creating an account or accessing our Platform, you accept and agree to be bound by these Terms, our Privacy Policy, and any other policies or guidelines that we may implement.

## 2. Description of Service
Waitlyze provides a platform for creating forms, collecting responses, and managing waitlists and referral campaigns. The platform may collect analytics to enhance user experience, which is detailed in our Privacy Policy.

## 3. Eligibility
You must be at least 18 years of age or have permission from a legal guardian to use our services. By using the Platform, you confirm that you meet these requirements.

## 4. User Accounts
You are responsible for maintaining the confidentiality of your account information. You are solely responsible for all activities that occur under your account.

## 5. User Conduct
Users agree to use the Platform responsibly and may not:
- Engage in any illegal or unauthorized activities
- Violate or infringe upon the rights of others, including intellectual property rights
- Use automated means to access the Platform, except to retrieve public pages allowed by our AI access policy (/ai.txt) and robots.txt; this exception does not permit automated access to accounts, private data, or authenticated features

## 6. Intellectual Property
All content provided on the Platform, including logos, graphics, and text, is owned by Waitlyze or our partners. Users are not granted any license to use this content without permission.

## 7. Termination of Service
We reserve the right to suspend or terminate access to the Platform without notice if you violate these Terms.

## 8. Limitation of Liability
To the fullest extent permitted by law, Waitlyze shall not be liable for any damages resulting from the use or inability to use our services.

## 9. Modifications to Terms
We reserve the right to update these Terms at any time. We will notify users of any material changes, and continued use of the Platform indicates acceptance of the revised Terms.

## 10. Third-Party AI Clients
You may connect Waitlyze to ChatGPT or another compatible AI client through OAuth and MCP. You are responsible for reviewing the permissions requested by that client and for actions you authorize it to take. The client is governed by its own terms and privacy policy, and you can revoke its Waitlyze access at any time.

## 11. Subscriptions and Billing
Waitlyze offers a free plan and a paid Pro plan billed monthly or annually. Base prices are ${WAITLYZE_PRICING.pro.monthly.formatted} per month and ${WAITLYZE_PRICING.pro.annual.formatted} per year in USD. Where available, the pricing page shows Dodo Payments' country-adjusted price in local currency; applicable taxes are calculated based on your billing location and shown at checkout. Paid subscriptions renew automatically for the selected interval until canceled. The workspace owner can manage or cancel renewal from Billing in workspace settings. A cancellation takes effect at the end of the current paid period. Refunds are governed by our [Refund Policy](https://waitlyze.com/refund-policy). Dodo Payments acts as Merchant of Record for purchases and handles checkout, invoices, and customer-facing transaction taxes.

## 12. Contact Information
For questions about these Terms, please contact us at support@waitlyze.com.`
          : `## No Refunds

**Payments are non-refundable.** Waitlyze does not provide refunds or credits for partial subscription periods, unused features, unused time after cancellation, or a renewal that has already been charged. Your subscription remains available through the end of the paid billing period unless the service is terminated for a serious violation of our Terms.

## Cancel a Subscription

You can cancel renewal at any time from Billing in your workspace settings. Cancellation prevents the next charge; it does not refund the current billing period. Your workspace keeps Pro access until the paid period ends, then returns to the Free plan. Existing waitlists, subscribers, and members are retained, and pending invitations expire. Each Free workspace includes one waitlist, three forms, one member and 500 visible responses per UTC calendar month, even if you keep Pro on another workspace. Collection continues after the limit. Older overflow stays locked until upgrade. Separately, if you have no other active Pro workspace, your account is limited to one owned workspace.

## Billing Issues

If you see a duplicate charge, an incorrect billing interval, or a technical issue that prevented access to a paid feature, contact support@waitlyze.com with the workspace name and Dodo Payments transaction reference. We will investigate and correct verified billing or service errors. This does not change the no-refund policy for unused time or a change of mind.

## Rights Required by Law

Nothing in this policy limits a refund, cancellation, or other right that cannot lawfully be excluded in your jurisdiction. Where mandatory law requires a refund, Dodo Payments and Waitlyze will follow the applicable process.

## Contact

For billing questions, contact [support@waitlyze.com](mailto:support@waitlyze.com). Never email a full card number or security code.`;

    return buildMarkdownDoc({
      title,
      description: `Waitlyze ${title}`,
      path,
      body,
      updated: "2026-12-13",
      related: [
        { title: "Waitlyze Home", path: "/", description: "Product overview" },
        ...(isPrivacy
          ? []
          : [
              {
                title: "Refund Policy",
                path: "/refund-policy",
                description: "Subscriptions and refunds",
              },
            ]),
      ],
    });
  }

  // 8. Blog tag /blog/tag/:slug (including retired tag aliases from next.config.mjs)
  const tagMatch = path.match(/^\/blog\/tag\/([a-z0-9-]+)$/);
  if (tagMatch) {
    const retiredTagAliases = {
      "launch-strategy": "launch",
      referral: "referrals",
      rewards: "referrals",
      seo: "seo-aeo",
      aeo: "seo-aeo",
      technical: "seo-aeo",
      "ai-growth": "seo-aeo",
      "next-js": "seo-aeo",
      "social-proof": "conversion",
      engagement: "launch",
      attribution: "analytics",
      validation: "analytics",
      "case-studies": "referrals",
      templates: "email",
      examples: "conversion",
    };
    const resolvedSlug = retiredTagAliases[tagMatch[1]] ?? tagMatch[1];
    const tag = getTags().find((t) => t.slug === resolvedSlug);
    if (tag) {
      const posts = getPosts().filter((post) => post.data.tags.includes(tag.name));
      const list = posts
        .map((post) => `- [${post.data.title}](${canonical(post.url)}) - ${post.data.description}`)
        .join("\n");
      const newestPostInTag = posts.reduce((latest, post) => {
        const d = getPostModifiedDate(post.data);
        return d > latest ? d : latest;
      }, new Date(0));
      return buildMarkdownDoc({
        title: `${tag.name} guides | Waitlyze Blog`,
        description: `Waitlyze articles about ${tag.name.toLowerCase()}: practical waitlist and launch guidance you can apply today.`,
        path: `/blog/tag/${tag.slug}`,
        body: `${posts.length} ${posts.length === 1 ? "article" : "articles"} about ${tag.name.toLowerCase()}.\n\n## Articles\n${list}`,
        updated: posts.length ? newestPostInTag.toISOString().slice(0, 10) : undefined,
        related: [{ title: "All Articles", path: "/blog", description: "Waitlyze Blog index" }],
      });
    }
  }

  // 9. Launch Lab Hub (/tools)
  if (path === "/tools") {
    const tools = listTools();
    const body = `Waitlyze Launch Lab is a suite of ${tools.length} free, no-login tools covering waitlist & landing page audits, Typeform/Jotform cost comparisons, NPS calculators, form conversion grading, viral K-factor compounding, copy generation, referral reward economics, queue simulation, beta intake forms, email sequences, UTM tracking, embed configuration, CSV list hygiene, DNS deliverability, and benchmarks.

## Tools Catalog
${tools.map((t) => `- [${t.title}](${canonical(t.path)}): ${t.targetJob}`).join("\n")}`;
    return buildMarkdownDoc({
      title: "Waitlyze Launch Lab: Free Form & Waitlist Tools",
      description: `${tools.length} free, no-login calculators, form graders, copy builders, and DNS/health diagnostics with direct blueprint handoff.`,
      path: "/tools",
      body,
      updated: TOOLS_UPDATED_DATE,
      related: [
        {
          title: "Templates",
          path: "/templates",
          description: `${TEMPLATE_COUNTS.total} waitlist and form starters`,
        },
        {
          title: "Waitlist Benchmarks",
          path: "/research/waitlist-benchmarks",
          description: "Cohort quartiles and methodology",
        },
      ],
    });
  }

  // 10b. /compare/forms
  if (path === "/compare/forms") {
    return buildMarkdownDoc({
      title: "Form Builder Comparison (2026): Waitlyze vs Typeform, Jotform, Fillout & Tally",
      description:
        "Side-by-side comparison across free submission caps, paid entry plans, custom domain gating, conversational UX, and waitlist referrals.",
      path: "/compare/forms",
      updated: RESEARCHED_ON,
      body: `| Platform | Free limit | Paid entry | Custom domain | Waitlist referrals |
| --- | --- | --- | --- | --- |
| Waitlyze | 1 waitlist + 3 forms, 500 visible/mo (unlimited collected) | $15/mo or $119/yr | Pro ($15/mo) | Built-in |
| Typeform | 10 responses/mo | $39/mo | Plus ($79/mo) | None |
| Jotform | 5 forms, 100/mo | $39/mo | Enterprise only | None |
| Fillout | 1,000/mo | $19/mo | Business ($89/mo) | None |
| Tally | Unlimited basic | $29/mo | Pro ($29/mo) | None |
| Youform | Unlimited basic | $29/mo | Pro ($29/mo) | None |
| Google Forms | Unlimited internal | $0 / Workspace | None | None |`,
      related: [
        {
          title: "Form Cost Calculator",
          path: "/tools/form-cost-calculator",
          description: "Model annual savings",
        },
        { title: "Form Builder", path: "/docs/forms", description: "Explore all 18 field types" },
      ],
    });
  }

  // 10c. Feature deep-dives (/features/:slug)
  const featureMatch = path.match(/^\/features\/([a-z0-9-]+)$/);
  if (featureMatch) {
    const feat = getFeatureBySlug(featureMatch[1]);
    if (feat) {
      return buildMarkdownDoc({
        title: feat.title,
        description: feat.summary,
        path: `/features/${feat.slug}`,
        updated: "2026-12-11",
        body: `${feat.summary}\n\n## Capabilities\n${feat.highlights.map((h) => `- ${h}`).join("\n")}`,
        related: [
          { title: "All Features", path: "/features", description: "Platform feature hub" },
          { title: "Documentation", path: feat.relatedDoc, description: "Technical guide" },
        ],
      });
    }
  }

  // 10d. Use cases (/use-cases & /use-cases/:slug)
  if (path === "/use-cases") {
    return buildMarkdownDoc({
      title: "Waitlist & Form Use Cases",
      description:
        "Playbooks for SaaS beta applications, startup waitlists, lead scoring, NPS surveys, event capacity, and hiring intake.",
      path: "/use-cases",
      updated: "2026-12-11",
      body: USE_CASES.map(
        (u) => `- [${u.title}](${canonical(`/use-cases/${u.slug}`)}): ${u.summary}`,
      ).join("\n"),
    });
  }
  const useCaseMatch = path.match(/^\/use-cases\/([a-z0-9-]+)$/);
  if (useCaseMatch) {
    const uc = getUseCaseBySlug(useCaseMatch[1]);
    if (uc) {
      return buildMarkdownDoc({
        title: uc.title,
        description: uc.summary,
        path: `/use-cases/${uc.slug}`,
        updated: "2026-12-11",
        body: `${uc.summary}\n\n${uc.example}\n\n${uc.bullets.map((b) => `- ${b}`).join("\n")}\n\n## What to measure\n\n${uc.measure}`,
        related: uc.relatedLinks.map((l) => ({
          title: l.label,
          path: l.href,
          description: "Playbook resource",
        })),
      });
    }
  }

  // 10e. Glossary (/glossary & /glossary/:slug)
  if (path === "/glossary") {
    return buildMarkdownDoc({
      title: "Waitlist & Form Builder Glossary",
      description:
        "Plain-English definitions across conversational forms, conditional logic, NPS, double opt-in, and K-factor.",
      path: "/glossary",
      updated: "2026-12-11",
      body: GLOSSARY_TERMS.map(
        (g) => `- **${g.term}** (${canonical(`/glossary/${g.slug}`)}): ${g.shortDefinition}`,
      ).join("\n"),
    });
  }
  const glossaryMatch = path.match(/^\/glossary\/([a-z0-9-]+)$/);
  if (glossaryMatch) {
    const term = getGlossaryTerm(glossaryMatch[1]);
    if (term) {
      return buildMarkdownDoc({
        title: `What Is ${term.term}?`,
        description: term.shortDefinition,
        path: `/glossary/${term.slug}`,
        updated: "2026-12-11",
        body: `${term.shortDefinition}\n\n## How it works\n${term.details}\n\n## In Waitlyze\n${term.howWaitlyzeHelps}`,
        related: [{ title: "Glossary", path: "/glossary", description: "All 15 terms" }],
      });
    }
  }

  // 10. Individual Launch Lab tools (/tools/:slug) & Benchmark Research (/research/waitlist-benchmarks)
  const toolMatch = path.match(/^\/tools\/([a-z0-9-]+)$/);
  const matchedTool = toolMatch
    ? getToolBySlug(toolMatch[1])
    : path === "/research/waitlist-benchmarks"
      ? getToolBySlug("waitlist-benchmarks")
      : null;
  if (matchedTool) {
    const faqsMd = matchedTool.faqs.map((f) => `### ${f.question}\n${f.answer}`).join("\n\n");
    const itemsMd = matchedTool.howItWorks.items
      .map((item) => `- **${item.label}**: ${item.detail}`)
      .join("\n");
    const interpretMd = matchedTool.interpretationGuide
      .map((entry) => `- **${entry.band}**: ${entry.guidance}`)
      .join("\n");
    const body = `${matchedTool.directAnswer}

## ${matchedTool.howItWorks.heading}
${matchedTool.howItWorks.summary}

**Formula / Model:** \`${matchedTool.howItWorks.formula}\`

${itemsMd}

## Worked Example: ${matchedTool.workedExample.title}
${matchedTool.workedExample.summary}
${matchedTool.workedExample.metrics.map((m) => `- **${m.label}**: ${m.value}`).join("\n")}

## How to Interpret Your Result
${interpretMd}

## Methodology & Privacy
- **Author**: ${matchedTool.methodology.author} (Reviewed by ${matchedTool.methodology.reviewer})
- **Last updated**: ${matchedTool.methodology.updatedAt}
- **Privacy**: ${matchedTool.privacyNotice}

## Frequently Asked Questions
${faqsMd}`;

    return buildMarkdownDoc({
      title: matchedTool.title,
      description: matchedTool.seoDescription,
      path: matchedTool.path,
      body,
      updated: matchedTool.methodology.updatedAt,
      related: [
        {
          title: "Waitlyze Launch Lab",
          path: "/tools",
          description: "Free pre-launch tools",
        },
        {
          title: "Recommended Template",
          path: `/templates/${matchedTool.recommendedTemplateId}`,
          description: "Preview matching waitlist layout",
        },
      ],
    });
  }

  // Route not found
  return null;
}

/** Lists all addressable markdown routes for the catalog */
export function listMarkdownRoutes() {
  const templates = listTemplates();
  const posts = getPosts();
  const docPages = source.getPages();
  const tools = listTools();

  return [
    { path: "/demo", title: "Waitlist demo", type: "page" },
    { path: "/", title: SITE_TITLE, type: "page" },
    { path: "/tools", title: "Waitlyze Tools Lab", type: "tools-hub" },
    ...tools.map((t) => ({
      path: t.path,
      title: t.title,
      type: t.path.startsWith("/research/") ? "research" : "tool",
    })),
    { path: "/features", title: "Form & Waitlist Software Features", type: "page" },
    ...FEATURES_LIST.map((f) => ({
      path: `/features/${f.slug}`,
      title: f.title,
      type: "feature",
    })),
    { path: "/use-cases", title: "Waitlist & Form Use Cases", type: "page" },
    ...USE_CASES.map((u) => ({
      path: `/use-cases/${u.slug}`,
      title: u.title,
      type: "use-case",
    })),
    { path: "/glossary", title: "Waitlist & Form Glossary", type: "page" },
    ...GLOSSARY_TERMS.map((g) => ({
      path: `/glossary/${g.slug}`,
      title: g.term,
      type: "glossary",
    })),
    { path: "/about", title: "About Waitlyze", type: "page" },
    { path: "/pricing", title: "Waitlyze Pricing", type: "page" },
    { path: "/compare", title: "Waitlist Software Comparison", type: "page" },
    { path: "/compare/forms", title: "Form Builder Comparison Matrix", type: "page" },
    { path: "/compare/facts", title: "Waitlist & Form Software Facts", type: "page" },
    { path: "/mcp-server", title: "Waitlyze MCP Server", type: "page" },
    { path: "/alternatives", title: "Waitlist & Form Alternatives", type: "page" },
    ...competitors.map((c) => ({
      path: `/alternatives/${c.slug}`,
      title: `Waitlyze vs ${c.name}`,
      type: "comparison",
    })),
    { path: "/templates", title: "Templates Gallery", type: "page" },
    ...templates.map((t) => ({
      path: `/templates/${t.id}`,
      title: `${t.name} Template`,
      type: "template",
    })),
    { path: "/blog", title: "Waitlyze Blog", type: "blog-index" },
    ...posts.map((p) => ({
      path: p.url,
      title: p.data.title,
      type: "blog-post",
    })),
    ...getTags().map((tag) => ({
      path: `/blog/tag/${tag.slug}`,
      title: `${tag.name} guides`,
      type: "blog-tag",
    })),
    ...docPages.map((d) => ({
      path: d.url,
      title: d.data.title,
      type: "doc",
    })),
    { path: "/privacy", title: "Privacy Policy", type: "legal" },
    { path: "/terms", title: "Terms of Service", type: "legal" },
    { path: "/refund-policy", title: "Refund Policy", type: "legal" },
    { path: "/agent-instructions.md", title: "AI Agent Instructions", type: "agent" },
  ];
}
