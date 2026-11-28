import { getMcpBaseUrl } from "@/lib/mcp/config.mjs";
import { buildServerCard } from "@/lib/mcp/server-card.mjs";

// MCP Server Card at the SEP-2127 recommended location:
// GET <streamable-http-url>/server-card.
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function GET() {
  return new Response(JSON.stringify(buildServerCard(getMcpBaseUrl()), null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
      ...CORS_HEADERS,
    },
  });
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}
