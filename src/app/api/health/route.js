import { NextResponse } from "next/server";

import { toSqliteIso } from "@/lib/db/sqlite-helpers.mjs";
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
    if (component === "outbox") {
      // A 15-minute dispatcher gets two full cycles before reporting a backlog.
      const cutoffIso = toSqliteIso(new Date(Date.now() - 45 * 60 * 1000));
      // One query exercises the connection and checks both queues for stale rows.
      const rows = await prisma.$queryRaw`
        SELECT
          EXISTS(
            SELECT 1 FROM "outbox_events"
            WHERE ("status" = 'PENDING' AND julianday("availableAt") < julianday(${cutoffIso}))
               OR ("status" = 'PROCESSING' AND julianday("lockedAt") < julianday(${cutoffIso}))
          ) AS "email",
          EXISTS(
            SELECT 1 FROM "webhook_deliveries"
            WHERE ("status" = 'PENDING' AND julianday("availableAt") < julianday(${cutoffIso}))
               OR ("status" = 'PROCESSING' AND julianday("lockedAt") < julianday(${cutoffIso}))
          ) AS "webhooks"
      `;
      const row = rows?.[0] || {};
      const healthy = Number(row.email) === 0 && Number(row.webhooks) === 0;
      return NextResponse.json(
        { status: healthy ? "ok" : "degraded", component, timestamp: new Date().toISOString() },
        {
          status: healthy ? 200 : 503,
          headers: { "cache-control": "no-store, no-cache, must-revalidate" },
        },
      );
    }
    const isD1Runtime = Boolean(globalThis[Symbol.for("__cloudflare-context__")]?.env?.DB);
    const expectedMigration = process.env.WAITLYZE_EXPECTED_MIGRATION || "";
    if (isD1Runtime && expectedMigration) {
      let rows;
      try {
        rows = await prisma.$queryRaw`
          SELECT 1 AS "ok" FROM "d1_migrations" WHERE "name" = ${expectedMigration} LIMIT 1
        `;
      } catch (migrationError) {
        const message =
          migrationError instanceof Error ? migrationError.message : String(migrationError || "");
        if (/no such table:\s*["'`]?d1_migrations["'`]?/i.test(message)) {
          rows = [];
        } else {
          throw migrationError;
        }
      }
      if (!rows?.length) {
        console.error("Database migration drift detected", { expectedMigration });
        return NextResponse.json(
          {
            status: "degraded",
            database: "migration_pending",
            latencyMs: Date.now() - start,
            timestamp: new Date().toISOString(),
          },
          {
            status: 503,
            headers: { "cache-control": "no-store, no-cache, must-revalidate" },
          },
        );
      }
    } else {
      // Lightweight keep-alive query that exercises the database connection
      await prisma.$queryRaw`SELECT 1`;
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
