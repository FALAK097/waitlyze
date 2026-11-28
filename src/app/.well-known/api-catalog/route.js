import { SITE_URL } from "@/lib/site-metadata";

// API Catalog (RFC 9727) — application/linkset+json describing where agents
// find the OpenAPI machine-readable spec (service-desc) and the human
// documentation (service-doc).
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function GET() {
  const catalog = {
    linkset: [
      {
        anchor: `${SITE_URL}/api/v1`,
        "service-desc": [
          {
            href: `${SITE_URL}/openapi.json`,
            type: "application/vnd.oai.openapi+version%3D3.1.0%2Bjson",
          },
        ],
        "service-doc": [
          {
            href: `${SITE_URL}/docs/api/reference`,
            type: "text/html",
          },
        ],
      },
      {
        anchor: `${SITE_URL}/api/waitlist`,
        "service-desc": [
          {
            href: `${SITE_URL}/openapi.json`,
            type: "application/vnd.oai.openapi+version%3D3.1.0%2Bjson",
          },
        ],
        "service-doc": [
          {
            href: `${SITE_URL}/docs/api/create-signup`,
            type: "text/html",
          },
        ],
      },
    ],
  };

  return new Response(JSON.stringify(catalog, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/linkset+json",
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
