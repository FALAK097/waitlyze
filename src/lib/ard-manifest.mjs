import { PRODUCT_VERSION } from "@/lib/product-version.mjs";
// Agentic Resource Discovery / AI Catalog manifest (ARD v0.91, AI Catalog v0.9).
// Shared by /.well-known/ard.json and /.well-known/ai-catalog.json.
import { SITE_URL } from "@/lib/site-metadata";

const UPDATED_AT = "2026-12-11T00:00:00.000Z";

export function buildArdManifest() {
  return {
    entries: [
      {
        identifier: "urn:air:waitlyze.com:mcp:waitlyze",
        displayName: "Waitlyze MCP Server",
        type: "application/mcp-server-card+json",
        url: `${SITE_URL}/mcp`,
        description:
          "Form builder & waitlist software MCP server with 70 tools for managing conversational forms, waitlists, referrals, responses, broadcasts, and insights. Streamable HTTP with OAuth 2.0 or API key auth.",
        capabilities: [
          "list-workspaces",
          "create-waitlist",
          "create-form",
          "list-subscribers",
          "get-analytics",
          "get-form-insights",
          "send-broadcast",
        ],
        tags: [
          "form-builder",
          "conversational-forms",
          "waitlist",
          "waitlist-software",
          "referrals",
          "analytics",
          "mcp",
        ],
        version: PRODUCT_VERSION,
        updatedAt: UPDATED_AT,
        representativeQueries: [
          "connect an MCP server to manage my forms and waitlists",
          "check form insights, NPS score, and referral analytics",
          "create a conversational intake form or waitlist with logic rules",
          "send a launch email broadcast to subscribers",
          "export form responses and waitlist signups",
        ],
        trustManifest: {
          identity: SITE_URL,
          identityType: "https",
        },
      },
      {
        identifier: "urn:air:waitlyze.com:skills:waitlyze",
        displayName: "Waitlyze Agent Skill",
        type: "application/agent-skills+md",
        url: "https://github.com/FALAK097/waitlyze/blob/main/SKILL.md",
        description:
          "Agent skill for connecting AI coding agents to Waitlyze: manage forms, waitlists, referrals, responses, and insights through its remote MCP server.",
        tags: ["forms", "waitlist", "mcp", "agent-skill", "launch", "email"],
        version: PRODUCT_VERSION,
        updatedAt: UPDATED_AT,
        representativeQueries: [
          "connect Claude Code or Cursor to my Waitlyze workspace",
          "inspect my waitlist subscribers from an AI coding agent",
        ],
        trustManifest: {
          identity: SITE_URL,
          identityType: "https",
        },
      },
    ],
  };
}

// Transport-defined members for the AI Catalog v0.9 container shape. ARD
// conformance ignores unknown top-level members, so both formats share one
// manifest.
export function buildAiCatalog() {
  return {
    specVersion: "0.9",
    host: {
      domain: "waitlyze.com",
      name: "Waitlyze",
      url: "https://waitlyze.com",
    },
    ...buildArdManifest(),
  };
}
