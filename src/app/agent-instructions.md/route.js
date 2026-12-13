import { NextResponse } from "next/server";

import { PRODUCT_VERSION } from "@/lib/product-version.mjs";

const BASE_URL = (process.env.BETTER_AUTH_URL || "https://waitlyze.com").replace(/\/$/, "");

const BODY = `# Waitlyze Agent Instructions

Base URL: ${BASE_URL}
OpenAPI Spec: ${BASE_URL}/openapi.json
MCP Server: ${BASE_URL}/mcp (Streamable HTTP, MCP v${PRODUCT_VERSION})
OAuth Discovery: ${BASE_URL}/.well-known/oauth-protected-resource

## Authentication

1. **API Keys (\`wl2_...\`)**: Pass \`Authorization: Bearer wl2_<keyId>_<secret>\` or \`X-Api-Key: wl2_<keyId>_<secret>\`.
   - Keys may be **waitlist-scoped** or **workspace-scoped** with granular scopes:
     \`waitlist:read\`, \`waitlist:write\`, \`waitlist:manage\`, \`subscribers:read\`, \`subscribers:write\`, \`analytics:read\`, \`emails:read\`, \`emails:write\`, \`webhooks:read\`, \`webhooks:write\`, \`integrations:write\`, \`workspace:read\`, \`workspace:manage\`, \`mcp:read\`, \`mcp:write\`.
2. **OAuth 2.0 / OIDC** (for MCP clients & agent integrations): Discover endpoints via \`/.well-known/oauth-protected-resource\`.

## Site Search for Agents (No Authentication)

Search Waitlyze's public content (marketing, docs, blog, comparisons, templates) instead of crawling individual pages. The endpoint returns the most relevant Markdown chunks, not a generated answer.

- \`GET ${BASE_URL}/.well-known/search?q=<keywords or natural-language question>\`
- \`QUERY ${BASE_URL}/.well-known/search\` with \`Content-Type: text/plain\` (raw query) or \`application/json\` (\`{"q":"..."}\`)

## Agent Onboarding (No Sales Contact)

Everything an agent needs to start using Waitlyze is self-serve and live:

- **Free tier**: 1 workspace, 1 waitlist, 3 forms, and up to 500 visible responses per calendar month (UTC) with unlimited response collection — responses above 500/month stay stored and unlock on upgrade. No credit card required. Create an account at ${BASE_URL}.
- **Self-serve API keys**: after sign-in, generate a scoped \`wl2_\` key at ${BASE_URL}/api-keys. Scopes are listed above and in the OpenAPI spec.
- **Zero-auth access**: published waitlist pages and the hosted signup form accept signups without any key; the \`GET /api/waitlist\` lookup and REST API v1 read a scoped key from the header.
- **Sandbox / test environment**: use a separate local development instance as a scratch environment, or self-host Waitlyze with Docker (\`compose.yaml\` in the open-source repo) and point clients at your instance. The CLI supports \`--base-url\` / \`WAITLYZE_BASE_URL\`.
- **CLI**: \`npx waitlyze@latest --help\` (npm package \`waitlyze\`) wraps the signup, lookup, and points endpoints plus a generic REST v1 passthrough.

## High-Throughput Public Signup & Lookup Endpoints

- \`POST /api/waitlist\`: Idempotently create or replay a signup (\`email\`, \`ref\`/\`referralCode\`, \`phone\`, \`customFields\`, \`marketingConsent\`, UTMs). Returns \`201 Created\` (new) or \`200 OK\` (existing). Free workspaces receive a minimal success response for signups beyond the monthly 500-response allowance; Pro receives live \`position\`, \`points\`, \`referral_link\`, and \`total_signups\`.
- \`GET /api/waitlist?email=...\`: Look up live \`position\`, \`points\`, \`referrals_count\`, \`total_signups\`, \`referral_link\`, \`verified\`, \`custom_fields\`, and \`marketing_consent\`.
- \`POST /api/waitlist/points\`: Award custom event points to a verified subscriber (\`email\`, \`event\`, optional \`idempotencyKey\`).

## Full Platform Control via REST API v1 (\`/api/v1\`)

Every dashboard workflow is available programmatically:

- **Workspaces & Team**: \`GET/POST /api/v1/workspaces\`, \`GET/PATCH /api/v1/workspaces/{workspaceId}\`, \`/members\`, \`/audit\`, \`/suppressions\`, \`/integrations/resend\`
- **API Keys**: \`GET/POST /api/v1/api-keys\`, \`DELETE /api/v1/api-keys/{id}\`
- **Waitlists, Forms & Builder**: \`GET/POST /api/v1/waitlists\`, \`GET/POST /api/v1/forms\`, \`GET/PATCH/DELETE /api/v1/waitlists/{id}\`, \`GET/PUT/PATCH /api/v1/waitlists/{id}/page\`, \`POST /rehearsal\`, \`POST /publish\`, \`POST /pause\`, \`POST /rollback\`
- **Submissions & Uploads**: \`POST /api/v1/sign_up\`, \`POST /api/v1/sign_up/partial\` (Pro partial capture), \`POST /api/forms/upload\` (R2 attachments), \`POST /api/waitlist\`
- **Analytics, Form Insights & Referrals**: \`GET /api/v1/waitlists/{id}/analytics\` (includes \`formInsights\`), \`GET /api/v1/waitlists/{id}/referrals/reviews\`, \`PATCH /api/v1/waitlists/{id}/referrals/reviews/{referralId}\`
- **Responses / Subscribers**: \`GET/POST /api/v1/waitlists/{id}/subscribers\` (single or up to 500 JSON rows), \`GET/PATCH/DELETE /subscribers/{subscriberId}\`, \`POST /subscribers/{subscriberId}/points\`, \`POST /subscribers/batch\`, \`GET/POST /api/wait-lists/{id}/subscribers\` (dynamic \`cf:<fieldId>\` CSV export)
- **Emails (Broadcasts, Templates, Automations)**: \`/broadcasts\`, \`/broadcasts/preview\`, \`/broadcasts/{broadcastId}/(send|schedule|cancel|test)\`, \`/email-templates\`, \`/email-templates/test\`, \`/automations\`, \`/automations/{recipeId}\`, \`/automations/{recipeId}/test\`, \`/email-logs\`
- **Domains, Senders, Alerts & Webhooks**: \`/domain\`, \`/email-sender\`, \`/notifications/{slack|discord}\`, \`/webhooks\`, \`/webhooks/{subscriptionId}/(test|rotate|deliveries)\`

## MCP Capabilities

Connect your agent to \`${BASE_URL}/mcp\` for:
- **70 MCP tools** covering workspaces, forms, waitlists, page builder, conditional logic & reward rules, rehearsal/publish/rollback, analytics & Form Insights, responses/subscribers, bulk import/actions, fraud review, broadcasts, templates, automations, custom domains, senders, webhooks, Slack/Discord alerts, API keys, and Launch Lab calculators.
- **MCP Resources** (\`waitlyze://workspaces\`, \`waitlyze://waitlists\`, \`waitlyze://waitlists/{waitlistId}/*\`, \`waitlyze://guide/workflow\`).
- **MCP Prompts** (\`launch_waitlist\`, \`diagnose_waitlist_growth\`, \`send_waitlist_broadcast\`, \`import_and_onboard_subscribers\`).
`;

export function GET() {
  return new NextResponse(BODY, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=300",
    },
  });
}
