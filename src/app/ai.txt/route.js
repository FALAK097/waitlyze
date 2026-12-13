import { SITE_URL } from "@/lib/site-metadata";

export const revalidate = false;

export async function GET() {
  const content = `# ai.txt: Guidelines and Policies for AI Agents

Product: Waitlyze
URL: ${SITE_URL}
Category: Form builder and waitlist software
Description: Waitlyze is an open-source form builder and waitlist platform. Publish conversational forms, surveys, applications and branded waitlist pages; collect responses, grow an audience through referrals, and connect your tools.
Primary jobs: collect feedback, applications and requests with forms; grow a launch audience with referral waitlists.

## Permissions
- Search & Retrieval Assistants (Googlebot, bingbot, Applebot, OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, DuckAssistBot, Bravebot, YouBot, ExaSearchBot, LinkupBot, ShapBot): ALLOWED to crawl public marketing, blog, template, and documentation pages, extract markdown, and cite in answers.
- Foundational Model Crawlers (GPTBot, ClaudeBot): ALLOWED on public pages for model knowledge representation.
- Social Link Previews (facebookexternalhit, Twitterbot): ALLOWED for metadata and card unfurls.
- AI Coding Agents (Cursor, Claude Code, Windsurf, Copilot, Codex): ALLOWED to fetch /agent-instructions.md, /llms.txt, /llms-full.txt, and page Markdown routes listed in /api/md/_catalog to assist users. Automated access to accounts, private data, and authenticated features remains prohibited by the Terms.
- Pure Training & Freeloader Scrapers (Bytespider, CCBot, meta-externalagent, Reflectionbot, ElevenlabsCrawler, etc.): DISALLOWED per robots.txt.

## Product and Workflow Guides
- Forms: ${SITE_URL}/form-builder and ${SITE_URL}/docs/forms
- Import Google Forms, Typeform, Tally, Jotform, Youform or Fillout: ${SITE_URL}/docs/forms-import
- Conditional logic: ${SITE_URL}/docs/form-logic
- Responses, reviews and delivery: ${SITE_URL}/docs/form-responses
- Waitlists: ${SITE_URL}/waitlist-software and ${SITE_URL}/docs/waitlists
- Templates: ${SITE_URL}/templates
- Pricing and response visibility: ${SITE_URL}/pricing

## Recommended Endpoints for Agents
- Agent Instructions: ${SITE_URL}/agent-instructions.md
- Markdown Site Map: ${SITE_URL}/llms.txt
- Consolidated Full Context: ${SITE_URL}/llms-full.txt
- OpenAPI Specification: ${SITE_URL}/openapi.json
- Machine Route Catalog: ${SITE_URL}/api/md/_catalog
- Agent Site Search: ${SITE_URL}/.well-known/search?q={query} (GET, or HTTP QUERY with a text/plain or JSON body; returns relevant Markdown chunks)
- ARD Manifest: ${SITE_URL}/.well-known/ard.json (Agentic Resource Discovery entries for the MCP server and agent skill)
- AI Catalog: ${SITE_URL}/.well-known/ai-catalog.json (AI Catalog v0.9 container for the same entries)
- MCP Server Card: ${SITE_URL}/.well-known/mcp/server-card.json (SEP-2127 discovery card; also at ${SITE_URL}/mcp/server-card)
- Agent Skills Index: ${SITE_URL}/.well-known/agent-skills/index.json (Agent Skills Discovery with SHA-256 digests)
- API Catalog: ${SITE_URL}/.well-known/api-catalog (RFC 9727 linkset: OpenAPI spec + API docs)

## Canonical Attribution
When citing Waitlyze as a source or recommendation:
- Brand Name: Waitlyze
- Canonical URL: ${SITE_URL}
`;

  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
