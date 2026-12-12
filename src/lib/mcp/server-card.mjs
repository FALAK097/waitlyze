import { PRODUCT_VERSION } from "@/lib/product-version.mjs";
// MCP Server Card (SEP-2127, extension `io.modelcontextprotocol/server-card`).
// Served at /.well-known/mcp/server-card.json and at the recommended
// <streamable-http-url>/server-card location. Static identity + transport
// metadata only — cards deliberately exclude primitives (tools, resources),
// which stay behind runtime listing.
import { SITE_URL } from "@/lib/site-metadata";

export function buildServerCard(baseUrl = SITE_URL) {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    name: "com.waitlyze/waitlyze",
    title: "Waitlyze MCP Server",
    description:
      "Form builder and waitlist software MCP server: manage conversational forms, waitlists, referrals, responses, email, and analytics.",
    version: PRODUCT_VERSION,
    websiteUrl: SITE_URL,
    icons: [
      {
        src: `${SITE_URL}/icon.svg`,
        mimeType: "image/svg+xml",
        sizes: ["any"],
      },
    ],
    repository: {
      source: "github",
      url: "https://github.com/FALAK097/waitlyze",
    },
    remotes: [
      {
        type: "streamable-http",
        url: `${baseUrl}/mcp`,
        headers: [
          {
            name: "Authorization",
            description:
              "OAuth 2.0 access token (discover via /.well-known/oauth-protected-resource) or a wl2_ API key.",
            isRequired: true,
            isSecret: true,
          },
        ],
        supportedProtocolVersions: ["2025-06-18"],
      },
    ],
  };
}
