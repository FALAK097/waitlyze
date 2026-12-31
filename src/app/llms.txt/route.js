import { NextResponse } from "next/server";

import { WAITLYZE_PRICING } from "@/lib/billing/pricing.mjs";
import { getPosts } from "@/lib/blog-source";
import { competitors } from "@/lib/comparison-data";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site-metadata";
import { docsLlms } from "@/lib/source";
import { listTemplates } from "@/lib/templates/catalog.mjs";
import { getGalleryMeta, TEMPLATE_COUNTS } from "@/lib/templates/gallery.mjs";
import { listTools } from "@/lib/tools/registry.mjs";
import { USE_CASES } from "@/lib/use-cases-data";

export const revalidate = 3600;

export async function GET() {
  const docsIndex = await docsLlms.index();
  // Demote the generated docs title so the file keeps a single H1.
  const docsBody = docsIndex.replace(/^# .*\n+/, "");
  const posts = getPosts()
    .map((post) => `- [${post.data.title}](${SITE_URL}${post.url}): ${post.data.description}`)
    .join("\n");
  const tools = listTools()
    .map((tool) => `- [${tool.title}](${SITE_URL}${tool.path}): ${tool.targetJob}`)
    .join("\n");
  const templates = listTemplates()
    .map((template) => {
      const meta = getGalleryMeta(template.id);
      return `- [${meta?.seoTitle || template.name}](${SITE_URL}/templates/${template.id}): ${meta?.seoDescription || template.description}`;
    })
    .join("\n");
  const comparisons = competitors
    .map(
      (competitor) =>
        `- [${competitor.name} Alternative & Pricing (Waitlyze vs ${competitor.name})](${SITE_URL}/alternatives/${competitor.slug}): ${competitor.name} starts at ${competitor.price} (${competitor.freePlan.toLowerCase()}). ${competitor.summary}`,
    )
    .join("\n");
  const useCasesList = USE_CASES.map(
    (u) => `- [${u.title}](${SITE_URL}/use-cases/${u.slug}): ${u.summary}`,
  ).join("\n");

  const body = `# Waitlyze

> ${SITE_DESCRIPTION}

Waitlyze is the open-source form builder and waitlist software platform for modern teams. Manage both viral waitlists (/w/[slug]) and conversational/multi-step forms (/f/[slug]) in one workspace, collect unlimited responses cleanly, trigger verified referrals or conditional scoring, send consent-aware email through your own sender, and connect apps via webhooks, Composio integrations, or our MCP server. Free includes 1 workspace, 1 waitlist, 3 forms, and 500 visible responses per UTC calendar month (unlimited collection—never cuts off). Pro is ${WAITLYZE_PRICING.pro.monthly.formatted}/month or ${WAITLYZE_PRICING.pro.annual.formatted}/year flat per workspace.

## What Waitlyze Does

- [Interactive waitlist demo](${SITE_URL}/demo): Simulate a signup, email confirmation, verified referrals and inspect embed, API and MCP examples.

- [Conversational Form Builder](${SITE_URL}/docs/forms): Typeform-style 1-by-1, multi-step, classic, and landing forms with 18 field types, conditional logic, lead scoring, file uploads, and Form Insights
- [Form Imports](${SITE_URL}/docs/forms-import): Import Google Forms, Typeform, Tally, Jotform, Youform and Fillout; preview supported questions and review conversion warnings before creating a draft
- [Form Logic](${SITE_URL}/docs/form-logic): Conditional questions, scoring and endings
- [Form Responses](${SITE_URL}/docs/form-responses): Responses, reviews, exports, notifications and delivery logs
- [Waitlist Software](${SITE_URL}/docs/waitlists): Branded /w/slug pages, double opt-in verification, personal referral links, points, queue position, and reward tiers
- [Launch & Respondent Email](${SITE_URL}/features): Confirmation links, respondent receipts, cohort broadcasts, and automated sequences on Free with your verified Resend sender
- [Integrations](${SITE_URL}/docs/integrations/overview): Signed webhooks, Composio app automations, Slack/Discord alerts, and Zapier recipes
- [Templates (${listTemplates().length} layouts)](${SITE_URL}/templates): ${TEMPLATE_COUNTS.waitlists} waitlists and ${TEMPLATE_COUNTS.forms} form templates and blank starters
- [Pricing](${SITE_URL}/pricing): Two clean plans — Free ($0 forever, 1 waitlist + 3 forms, 500 visible responses/mo with unlimited collection) and Pro (${WAITLYZE_PRICING.pro.monthly.formatted}/mo or ${WAITLYZE_PRICING.pro.annual.formatted}/yr flat per workspace)

## Product, Templates & Playbooks

- [Home](${SITE_URL}): Features, how it works, pricing, and FAQ
- [Form Builder](${SITE_URL}/docs/forms): Conversational & multi-step forms without response caps
- [Waitlist Software](${SITE_URL}/docs/waitlists): Referral waitlists, fraud protection, and rollout waves
- [Features](${SITE_URL}/features): Full platform capabilities and 14 feature deep-dives (/features/*)
- [Pricing](${SITE_URL}/pricing): Two clean tiers and cost comparison anchor
- [About](${SITE_URL}/about): Open-source story, product principles, and builder details
- [Templates Gallery](${SITE_URL}/templates): ${listTemplates().length} free waitlist and form templates
${templates}
- [Use Cases (${USE_CASES.length} Playbooks)](${SITE_URL}/use-cases): Workflow guides across beta intake, NPS, events, hiring, and waitlists
${useCasesList}
- [Glossary](${SITE_URL}/glossary): 15 definitions across conversational forms, logic, NPS, and referrals
- [Changelog](${SITE_URL}/docs/changelog): Release notes and product updates

## Comparisons & Alternatives

- [Form Builder Comparison Matrix](${SITE_URL}/compare/forms): Waitlyze vs Typeform, Jotform, Fillout, Tally, Youform, and Google Forms
- [Waitlist Software Comparison](${SITE_URL}/compare): Compare Waitlyze vs dedicated waitlist platforms
- [Source-Linked Facts Sheet](${SITE_URL}/compare/facts): Pricing, free-plan limits, and December 2026 changes for 15 waitlist and form tools with a source link per row (verified 2026-12-27; CC BY 4.0)
- [Waitlyze MCP Server Landing](${SITE_URL}/mcp-server): How Claude, ChatGPT, and Codex use the Waitlyze MCP server — capabilities, setup, guardrails, and comparison
- [All Alternatives (${competitors.length})](${SITE_URL}/alternatives): Side-by-side waitlist and form alternative guides
${comparisons}

## Playbooks & Guides

${posts}

## Waitlyze Tools Lab (${listTools().length} Free Calculators, Graders & Research)

- [Tools Hub](${SITE_URL}/tools): ${listTools().length} free, no-login calculators (Form Cost, NPS, K-factor, Reward tiers), graders (Landing page, Form conversion, Health), copy builders, and DNS diagnostics
${tools}

## AI Agents & Developers

- [MCP Server](${SITE_URL}/mcp): Streamable HTTP Model Context Protocol (MCP) server (available tools depend on permissions; OAuth 2.0 via \`/.well-known/oauth-protected-resource\` or \`wl2_\` API key)
- [MCP Server Overview](${SITE_URL}/mcp-server): Human-readable guide to Waitlyze's MCP capabilities, setup, example prompts, and guardrails
- [MCP Documentation](${SITE_URL}/docs/api/mcp): Complete agent connection instructions, tool references, and schemas
- [API Overview & Reference](${SITE_URL}/docs/api/reference): Full REST API v1 (/api/v1/forms, /api/v1/waitlists, /api/v1/sign_up, /api/v1/sign_up/partial, /api/forms/upload) and public signup/lookup endpoints
- [API Keys & Scopes](${SITE_URL}/docs/api-keys): Workspace-scoped and waitlist-scoped \`wl2_\` API keys
- [OpenAPI 3.1 Specification](${SITE_URL}/openapi.json): OpenAPI 3.1.0 schema for public and v1 endpoints
- [Agent Integration Instructions](${SITE_URL}/agent-instructions.md): How to connect Cursor, Claude Code, Codex, ChatGPT, and AI assistants to Waitlyze
- [CLI](https://www.npmjs.com/package/waitlyze): Official \`waitlyze\` CLI on npm — signup, status, points, and REST API v1 passthrough from scripts and agents (\`npx waitlyze@latest --help\`)
- [ARD Manifest](${SITE_URL}/.well-known/ard.json): Agentic Resource Discovery entries for the MCP server and the Waitlyze agent skill
- [AI Catalog](${SITE_URL}/.well-known/ai-catalog.json): AI Catalog v0.9 container for the same entries
- [MCP Server Card](${SITE_URL}/.well-known/mcp/server-card.json): SEP-2127 discovery card for the Waitlyze MCP server (also at ${SITE_URL}/mcp/server-card)
- [Agent Skills Index](${SITE_URL}/.well-known/agent-skills/index.json): Agent Skills Discovery index with SHA-256 digests
- [API Catalog](${SITE_URL}/.well-known/api-catalog): RFC 9727 linkset pointing at the OpenAPI spec and API docs
- [Full LLMs Context](${SITE_URL}/llms-full.txt): Complete product knowledge base in one file
- [Markdown Route Catalog](${SITE_URL}/api/md/_catalog): Machine-readable index of all markdown routes
- [AI Policy (ai.txt)](${SITE_URL}/ai.txt): Permissions and crawler policy
- [Site Search for Agents](${SITE_URL}/.well-known/search?q={query}): Retrieval endpoint for AI agents. \`GET\` with \`?q=\` or HTTP \`QUERY\` with a text/plain or JSON body; returns the most relevant Markdown chunks (docs, blog, comparisons, templates) instead of whole pages

## Community

- [Feedback](https://waitlyze.userjot.com/feedback): Request features and report bugs
- [Roadmap](https://waitlyze.userjot.com/roadmap): Planned and recently shipped improvements
- [Changelog](https://waitlyze.userjot.com/updates): Product updates and releases

## Key Endpoints

- Hosted Public Signup: \`POST ${SITE_URL}/api/waitlist\` & \`GET ${SITE_URL}/api/waitlist?email=...\`
- Custom Event Points: \`POST ${SITE_URL}/api/waitlist/points\`
- Full Platform REST API v1: \`${SITE_URL}/api/v1/*\`
- MCP Streamable HTTP Endpoint: \`${SITE_URL}/mcp\`
- Agent Site Search: \`GET ${SITE_URL}/.well-known/search?q=...\` or \`QUERY ${SITE_URL}/.well-known/search\` (plain text or \`{"q":"..."}\` body)

## Documentation

${docsBody}`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
