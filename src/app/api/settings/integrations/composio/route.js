import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import { composioApiErrorResponse, getComposio } from "@/lib/integrations/composio.mjs";
import prisma from "@/lib/prisma";

const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request) {
  const access = await integrationAccess(request);
  if (access.response) return access.response;

  const data = await prisma.workspaceComposioConnection.findMany({
    where: { workspaceId: access.workspace.id },
    select: {
      id: true,
      toolkitSlug: true,
      connectedAccountId: true,
      accountLabel: true,
      status: true,
      updatedAt: true,
    },
    orderBy: [{ toolkitSlug: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ data }, { headers: noStore });
}

export async function DELETE(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const connectionId = typeof body?.connectionId === "string" ? body.connectionId : "";
  const connection = connectionId
    ? await prisma.workspaceComposioConnection.findFirst({
        where: { id: connectionId, workspaceId: access.workspace.id },
        select: { id: true, connectedAccountId: true, toolkitSlug: true },
      })
    : null;
  if (!connection) return NextResponse.json({ error: "Connection not found." }, { status: 404 });

  try {
    const composio = getComposio();
    const accounts = await composio.connectedAccounts.list({
      userIds: [access.workspace.id],
      toolkitSlugs: [connection.toolkitSlug],
      connectedAccountIds: [connection.connectedAccountId],
      limit: 1,
    });
    if (!accounts.items.some((account) => account.id === connection.connectedAccountId)) {
      return NextResponse.json(
        { error: "Connection ownership could not be verified." },
        { status: 409 },
      );
    }
    await composio.connectedAccounts.delete(connection.connectedAccountId);
    await prisma.workspaceComposioConnection.delete({ where: { id: connection.id } });
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) {
    const result = composioApiErrorResponse(error);
    return NextResponse.json({ error: result.error }, { status: result.status, headers: noStore });
  }
}
