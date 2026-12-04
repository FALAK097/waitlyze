import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Public, read-only API readiness. Authenticated workflows are monitored separately.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json(
      { status: "ok", component: "api" },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return Response.json(
      { status: "degraded", component: "api" },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
