import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import { env } from "@/lib/env.mjs";
import { integrationAccess } from "@/lib/integrations/access";
import {
  composioApiErrorResponse,
  getComposio,
  normalizeComposioToolkitSlug,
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

  const toolkitSlug = normalizeComposioToolkitSlug(body?.toolkitSlug);
  if (!toolkitSlug)
    return NextResponse.json({ error: "Choose a valid integration." }, { status: 400 });
  const returnWaitlistId =
    typeof body?.returnWaitlistId === "string" ? body.returnWaitlistId : null;
  if (!env.BETTER_AUTH_URL)
    return NextResponse.json({ error: "The application URL is not configured." }, { status: 503 });

  let composio;
  let toolkit;
  try {
    composio = getComposio();
    toolkit = await composio.toolkits.get(toolkitSlug);
  } catch (error) {
    const result = composioApiErrorResponse(error);
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  if (toolkit.noAuth || !(toolkit.authSchemes || []).length) {
    return NextResponse.json(
      { error: "This integration does not require an account connection." },
      { status: 400 },
    );
  }
  if (returnWaitlistId) {
    const waitlist = await prisma.waitList.findFirst({
      where: { id: returnWaitlistId, workspaceId: access.workspace.id },
      select: { id: true },
    });
    if (!waitlist)
      return NextResponse.json({ error: "Waitlist not found in this workspace." }, { status: 404 });
  }

  const attemptId = randomUUID();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await prisma.composioConnectionAttempt.deleteMany({
    where: { workspaceId: access.workspace.id, expiresAt: { lte: new Date() } },
  });
  await prisma.composioConnectionAttempt.create({
    data: {
      id: attemptId,
      workspaceId: access.workspace.id,
      userId: access.user.id,
      toolkitSlug,
      returnWaitlistId,
      expiresAt,
    },
  });

  const callbackUrl = new URL("/settings", env.BETTER_AUTH_URL);
  callbackUrl.searchParams.set("section", "integrations");
  callbackUrl.searchParams.set("workspaceId", access.workspace.id);
  callbackUrl.searchParams.set("composioAttempt", attemptId);
  callbackUrl.searchParams.set("composioToolkit", toolkitSlug);

  try {
    const session = await composio.sessions.create(access.workspace.id, {
      manageConnections: false,
    });
    const connectionRequest = await session.authorize(toolkitSlug, {
      callbackUrl: callbackUrl.toString(),
    });
    const redirectUrl = new URL(connectionRequest.redirectUrl);
    if (
      redirectUrl.protocol !== "https:" ||
      !(redirectUrl.hostname === "composio.dev" || redirectUrl.hostname.endsWith(".composio.dev"))
    ) {
      throw new Error("COMPOSIO_CONNECT_URL_INVALID");
    }
    await prisma.composioConnectionAttempt.update({
      where: { id: attemptId },
      data: { expectedAccountId: connectionRequest.id },
    });
    return NextResponse.json(
      { redirectUrl: redirectUrl.toString(), attemptId },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    await prisma.composioConnectionAttempt.deleteMany({ where: { id: attemptId } });
    const result = composioApiErrorResponse(error);
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
}
