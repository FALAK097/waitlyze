import { buildArdManifest } from "@/lib/ard-manifest.mjs";

// Agentic Resource Discovery (ARD) manifest — https://agenticresourcediscovery.org/spec/
// Lets AI agents and registries discover Waitlyze's agent-facing artifacts.
// Entries use only ARD-standard media types and carry 2-5 representative
// queries each, so conformance validators score the manifest without warnings.

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function GET() {
  return new Response(JSON.stringify(buildArdManifest(), null, 2), {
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
