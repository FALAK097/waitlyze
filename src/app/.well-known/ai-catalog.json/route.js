import { buildAiCatalog } from "@/lib/ard-manifest.mjs";

// AI Catalog v0.9 (https://ai-catalog.io) — the catalog container that MCP's
// SEP-2127 server cards and ARD entries are published through. Shares the same
// manifest as /.well-known/ard.json; extra top-level members are
// transport-defined and ignored by ARD conformance.

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function GET() {
  return new Response(JSON.stringify(buildAiCatalog(), null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=86400",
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
