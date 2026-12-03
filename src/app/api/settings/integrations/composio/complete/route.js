import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import {
  composioApiErrorResponse,
  findWorkspaceComposioAccount,
  getComposio,
  normalizeComposioToolkitSlug,
  safeComposioAccountLabel,
} from "@/lib/integrations/composio.mjs";
import prisma from "@/lib/prisma";
import { AUDIT_ACTIONS, recordAuditEvent } from "@/lib/workspaces/audit.mjs";

export async function POST(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const attemptId = typeof body?.attemptId === "string" ? body.attemptId : "";
  const connectedAccountId =
    typeof body?.connectedAccountId === "string" ? body.connectedAccountId : "";
  const toolkitSlug = normalizeComposioToolkitSlug(body?.toolkitSlug);
  if (!attemptId || !toolkitSlug) {
    return NextResponse.json({ error: "The connection return is incomplete." }, { status: 400 });
  }

  const attempt = await prisma.composioConnectionAttempt.findFirst({
    where: {
      id: attemptId,
      workspaceId: access.workspace.id,
      userId: access.user.id,
      toolkitSlug,
      expiresAt: { gt: new Date() },
    },
  });
  if (!attempt || attempt.expectedAccountId !== connectedAccountId) {
    if (body?.status === "failed" && attempt) {
      await prisma.composioConnectionAttempt.deleteMany({ where: { id: attemptId } });
      return NextResponse.json({ data: null }, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json(
      { error: "This connection link is invalid or has expired." },
      { status: 400 },
    );
  }

  try {
    const composio = getComposio();
    const { account } = await findWorkspaceComposioAccount(composio, {
      workspaceId: access.workspace.id,
      toolkitSlug,
      connectedAccountId,
    });
    if (!account || account.toolkit?.slug !== toolkitSlug || account.status !== "ACTIVE") {
      return NextResponse.json(
        {
          error:
            "The provider did not confirm an active connection yet. Retry verification shortly.",
        },
        { status: 409 },
      );
    }

    const connection = await prisma.workspaceComposioConnection.upsert({
      where: { connectedAccountId },
      create: {
        workspaceId: access.workspace.id,
        toolkitSlug,
        connectedAccountId,
        accountLabel: safeComposioAccountLabel(account),
        status: account.status,
        createdByUserId: access.user.id,
      },
      update: {
        workspaceId: access.workspace.id,
        toolkitSlug,
        accountLabel: safeComposioAccountLabel(account),
        status: account.status,
      },
      select: {
        id: true,
        toolkitSlug: true,
        connectedAccountId: true,
        accountLabel: true,
        status: true,
      },
    });
    const { count } = await prisma.composioConnectionAttempt.deleteMany({
      where: { id: attemptId },
    });
    if (count > 0) {
      await recordAuditEvent(prisma, {
        workspaceId: access.workspace.id,
        userId: access.user.id,
        action: AUDIT_ACTIONS.COMPOSIO_CONNECTED,
        resourceType: "integration",
        resourceId: connection.id,
        resourceName: connection.accountLabel
          ? `${toolkitSlug} · ${connection.accountLabel}`
          : toolkitSlug,
      });
    }

    return NextResponse.json({ data: connection }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const result = composioApiErrorResponse(error);
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
}
