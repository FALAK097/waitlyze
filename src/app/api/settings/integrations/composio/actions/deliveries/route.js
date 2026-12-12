import { NextResponse } from "next/server";

import { audienceVisibility } from "@/lib/billing/audience-visibility.mjs";
import { integrationAccess } from "@/lib/integrations/access";
import prisma from "@/lib/prisma";

const json = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

async function scope(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access;
  const id = new URL(request.url).searchParams.get("actionId");
  const action =
    id &&
    (await prisma.waitlistComposioAction.findFirst({
      where: { id, workspaceId: access.workspace.id },
      select: { id: true, enabled: true, waitListId: true, trigger: true },
    }));
  if (!action) return { response: json({ error: "Automation not found." }, 404) };
  return {
    action,
    workspaceId: access.workspace.id,
    where: {
      type: "COMPOSIO_ACTION_REQUESTED",
      eventKey: { startsWith: `composio:${action.id}:` },
      ...(action.waitListId ? { waitListId: action.waitListId } : {}),
    },
  };
}

function canRetry(event, action) {
  return (
    action.enabled &&
    event.status === "FAILED" &&
    event.payload?.actionId === action.id &&
    event.payload.trigger === action.trigger &&
    Boolean(event.payload.source?.signUpId) &&
    !["DELIVERY_UNCERTAIN", "FREE_AUDIENCE_HIDDEN", "RESPONSE_UNAVAILABLE"].includes(
      event.lastErrorCode,
    )
  );
}

export async function GET(request) {
  const { response, action, where, workspaceId } = await scope(request);
  if (response) return response;
  const events = await prisma.outboxEvent.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      status: true,
      waitListId: true,
      createdAt: true,
      attempts: true,
      lastErrorCode: true,
      payload: true,
    },
  });
  const ids = events
    .filter((e) => e.status === "FAILED")
    .map((e) => e.payload?.source?.signUpId)
    .filter((id) => typeof id === "string" && id);
  const lastSuccess = await prisma.outboxEvent.findFirst({
    where: { ...where, status: "DELIVERED", lastErrorCode: null },
    select: { processedAt: true },
    orderBy: { processedAt: "desc" },
  });
  const visible = ids.length
    ? await prisma.signUp.findMany({
        where: {
          id: { in: ids },
          waitList: { workspaceId },
          ...(await audienceVisibility(prisma, workspaceId)).where,
        },
        select: { id: true, waitListId: true },
      })
    : [];
  return json({
    lastSuccess: lastSuccess?.processedAt ?? null,
    events: events.map((event) => ({
      id: event.id,
      createdAt: event.createdAt,
      status: event.status,
      attempts: event.attempts,
      error: event.lastErrorCode,
      canRetry:
        canRetry(event, action) &&
        visible.some(
          (row) =>
            row.id === event.payload?.source?.signUpId && row.waitListId === event.waitListId,
        ),
      responseUrl: visible.some(
        (row) => row.id === event.payload?.source?.signUpId && row.waitListId === event.waitListId,
      )
        ? `/waitlists/${encodeURIComponent(event.waitListId)}/subscribers?response=${encodeURIComponent(event.payload.source.signUpId)}`
        : null,
    })),
  });
}

export async function POST(request) {
  const { response, action, where } = await scope(request);
  if (response) return response;
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string") return json({ error: "Select a delivery." }, 400);
  const event = await prisma.outboxEvent.findFirst({ where: { ...where, id: body.id } });
  if (!event || !canRetry(event, action))
    return json({ error: "This delivery cannot be retried." }, 409);
  const { count } = await prisma.outboxEvent.updateMany({
    where: { ...where, id: event.id, status: "FAILED", attempts: event.attempts },
    data: {
      status: "PENDING",
      availableAt: new Date(),
      processedAt: null,
      lockedAt: null,
      lastErrorCode: null,
    },
  });
  return count
    ? json({ queued: true })
    : json({ error: "Delivery already updated. Refresh the log." }, 409);
}
