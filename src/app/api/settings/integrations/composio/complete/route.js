import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import {
  composioApiErrorResponse,
  getComposio,
  normalizeComposioToolkitSlug,
  safeComposioAccountLabel,
} from "@/lib/integrations/composio.mjs";
import prisma from "@/lib/prisma";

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
    const accounts = await composio.connectedAccounts.list({
      userIds: [access.workspace.id],
      toolkitSlugs: [toolkitSlug],
      connectedAccountIds: [connectedAccountId],
      limit: 1,
    });
    const account = accounts.items.find((item) => item.id === connectedAccountId);
    if (!account || account.toolkit.slug !== toolkitSlug || account.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "The provider did not confirm an active connection. Please try again." },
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
    await prisma.composioConnectionAttempt.deleteMany({ where: { id: attemptId } });

    const returnWaitlist = attempt.returnWaitlistId
      ? await prisma.waitList.findFirst({
          where: {
            id: attempt.returnWaitlistId,
            workspaceId: access.workspace.id,
          },
          select: { id: true },
        })
      : null;
    return NextResponse.json(
      { data: { ...connection, returnWaitlistId: returnWaitlist?.id || null } },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const result = composioApiErrorResponse(error);
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
}
