import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request) {
  const start = Date.now();
  const component = new URL(request.url).searchParams.get("component") || "database";
  if (!["database", "outbox"].includes(component)) {
    return NextResponse.json(
      { status: "unknown component" },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  try {
    // Lightweight keep-alive query that exercises the database connection
    await prisma.$queryRaw`SELECT 1`;
    if (component === "outbox") {
      // A 15-minute dispatcher gets two full cycles before reporting a backlog.
      const cutoff = new Date(Date.now() - 45 * 60 * 1000);
      const stale = {
        OR: [
          { status: "PENDING", availableAt: { lt: cutoff } },
          { status: "PROCESSING", lockedAt: { lt: cutoff } },
        ],
      };
      const [email, webhooks] = await Promise.all([
        prisma.outboxEvent.findFirst({ where: stale, select: { id: true } }),
        prisma.webhookDelivery.findFirst({ where: stale, select: { id: true } }),
      ]);
      const healthy = !email && !webhooks;
      return NextResponse.json(
        { status: healthy ? "ok" : "degraded", component, timestamp: new Date().toISOString() },
        {
          status: healthy ? 200 : 503,
          headers: { "cache-control": "no-store, no-cache, must-revalidate" },
        },
      );
    }
    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        latencyMs: Date.now() - start,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          "cache-control": "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error) {
    const latencyMs = Date.now() - start;
    console.error("Database health check failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
      latencyMs,
    });
    return NextResponse.json(
      {
        status: "degraded",
        database: "disconnected",
        latencyMs,
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: {
          "cache-control": "no-store, no-cache, must-revalidate",
        },
      },
    );
  }
}
