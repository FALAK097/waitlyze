import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import prisma from "@/lib/prisma";
import { AUDIT_ACTIONS, recordAuditEvent } from "@/lib/workspaces/audit.mjs";

const noStore = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers: noStore });

async function getDestination(request, params, manage = false) {
  const access = await integrationAccess(request, { manage });
  if (access.response) return { response: access.response };
  const resolvedParams = await params;
  const id = typeof resolvedParams?.id === "string" ? resolvedParams.id : "";
  const destination = await prisma.integrationDestination.findFirst({
    where: { id, workspaceId: access.workspace.id },
    select: { id: true },
  });
  if (!destination) return { response: json({ error: "Destination not found." }, 404) };
  return { access, destination };
}

export async function GET(request, { params }) {
  const scoped = await getDestination(request, params);
  if (scoped.response) return scoped.response;
  const events = await prisma.integrationDelivery.findMany({
    where: { destinationId: scoped.destination.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      eventKey: true,
      eventType: true,
      sourceId: true,
      status: true,
      attempts: true,
      availableAt: true,
      processedAt: true,
      providerRecordId: true,
      lastErrorCode: true,
      createdAt: true,
    },
  });
  return json({ data: events });
}

export async function POST(request, { params }) {
  const scoped = await getDestination(request, params, true);
  if (scoped.response) return scoped.response;
  const body = await request.json().catch(() => null);
  const deliveryId = typeof body?.deliveryId === "string" ? body.deliveryId : "";
  if (!deliveryId) return json({ error: "Select a delivery." }, 400);
  const delivery = await prisma.integrationDelivery.findFirst({
    where: {
      id: deliveryId,
      destinationId: scoped.destination.id,
      status: "FAILED",
      lastErrorCode: {
        notIn: ["DELIVERY_UNCERTAIN", "SKIPPED_NO_MARKETING_CONSENT", "FREE_AUDIENCE_HIDDEN"],
      },
    },
    select: { id: true, eventKey: true, attempts: true, lastErrorCode: true },
  });
  if (!delivery) return json({ error: "This delivery cannot be retried." }, 409);
  const outboxEventKey = `destination:${scoped.destination.id}:${delivery.eventKey}`;
  const now = new Date();
  try {
    await prisma.$transaction(async (tx) => {
      const deliveryReset = await tx.integrationDelivery.updateMany({
        where: {
          id: delivery.id,
          status: "FAILED",
          attempts: delivery.attempts,
          lastErrorCode: {
            notIn: ["DELIVERY_UNCERTAIN", "SKIPPED_NO_MARKETING_CONSENT", "FREE_AUDIENCE_HIDDEN"],
          },
        },
        data: {
          status: "PENDING",
          availableAt: now,
          processedAt: null,
          lockedAt: null,
          lastErrorCode: null,
        },
      });
      if (deliveryReset.count !== 1) throw new Error("DELIVERY_ALREADY_UPDATED");
      const outboxReset = await tx.outboxEvent.updateMany({
        where: {
          eventKey: outboxEventKey,
          status: "FAILED",
          attempts: delivery.attempts,
          lastErrorCode: {
            notIn: ["DELIVERY_UNCERTAIN", "SKIPPED_NO_MARKETING_CONSENT", "FREE_AUDIENCE_HIDDEN"],
          },
        },
        data: {
          status: "PENDING",
          availableAt: now,
          processedAt: null,
          lockedAt: null,
          lastErrorCode: null,
        },
      });
      if (outboxReset.count !== 1) throw new Error("DELIVERY_ALREADY_UPDATED");
    });
  } catch (error) {
    if (error?.message === "DELIVERY_ALREADY_UPDATED")
      return json({ error: "Delivery already updated. Refresh the log." }, 409);
    throw error;
  }
  await recordAuditEvent(prisma, {
    workspaceId: scoped.access.workspace.id,
    userId: scoped.access.user.id,
    action: AUDIT_ACTIONS.COMPOSIO_DESTINATION_RETRIED,
    resourceType: "integration_delivery",
    resourceId: delivery.id,
    resourceName: scoped.destination.id,
  });
  return json({ queued: true });
}
