import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import {
  composioApiErrorResponse,
  findWorkspaceComposioAccount,
  getComposio,
} from "@/lib/integrations/composio.mjs";
import prisma from "@/lib/prisma";
import { AUDIT_ACTIONS, recordAuditEvent } from "@/lib/workspaces/audit.mjs";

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
  if (!connection) return NextResponse.json({ error: "Integration not found." }, { status: 404 });

  try {
    const composio = getComposio();
    const { account, exhausted } = await findWorkspaceComposioAccount(composio, {
      workspaceId: access.workspace.id,
      toolkitSlug: connection.toolkitSlug,
      connectedAccountId: connection.connectedAccountId,
    });
    if (account) {
      await composio.connectedAccounts.delete(connection.connectedAccountId);
    } else if (!exhausted) {
      return NextResponse.json(
        { error: "Integration ownership could not be verified." },
        { status: 409 },
      );
    }
    await prisma.workspaceComposioConnection.delete({ where: { id: connection.id } });
    const emailSender = await prisma.workspaceIntegration.findUnique({
      where: {
        workspaceId_provider: { workspaceId: access.workspace.id, provider: "EMAIL_SENDER" },
      },
      select: { id: true, providerConfig: true },
    });
    if (emailSender?.providerConfig?.connectionId === connection.id) {
      await prisma.workspaceIntegration.update({
        where: { id: emailSender.id },
        data: { status: "NEEDS_ATTENTION", lastErrorCode: "CONNECTION_DISCONNECTED" },
      });
    }
    await recordAuditEvent(prisma, {
      workspaceId: access.workspace.id,
      userId: access.user.id,
      action: AUDIT_ACTIONS.COMPOSIO_DISCONNECTED,
      resourceType: "integration",
      resourceId: connection.id,
      resourceName: connection.toolkitSlug,
    });
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) {
    const result = composioApiErrorResponse(error);
    return NextResponse.json({ error: result.error }, { status: result.status, headers: noStore });
  }
}
