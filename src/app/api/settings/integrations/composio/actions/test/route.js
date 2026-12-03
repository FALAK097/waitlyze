import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import { testComposioAction } from "@/lib/integrations/composio-actions.mjs";
import prisma from "@/lib/prisma";

const noStore = { "Cache-Control": "private, no-store" };

export async function POST(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: noStore });
  }

  const actionId = typeof body?.actionId === "string" ? body.actionId.trim() : "";
  if (!actionId) {
    return NextResponse.json(
      { error: "Choose an automation to test." },
      { status: 400, headers: noStore },
    );
  }

  const result = await testComposioAction(prisma, {
    workspaceId: access.workspace.id,
    actionId,
    actorEmail: access.user?.email || "",
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, errorCode: result.errorCode || null },
      { status: result.status || 502, headers: noStore },
    );
  }

  return NextResponse.json(
    {
      data: {
        ok: true,
        testedAt: result.testedAt,
        metadataWarning: Boolean(result.metadataWarning),
      },
    },
    { status: 200, headers: noStore },
  );
}
