import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import { DESTINATION_EVENTS } from "@/lib/integrations/destination-sync.mjs";
import prisma from "@/lib/prisma";
import { AUDIT_ACTIONS, recordAuditEvent } from "@/lib/workspaces/audit.mjs";

const noStore = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers: noStore });

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateEventTypes(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > DESTINATION_EVENTS.length) {
    return "Choose at least one destination event.";
  }
  if (value.some((item) => typeof item !== "string" || !DESTINATION_EVENTS.includes(item))) {
    return "Choose only supported destination events.";
  }
  return null;
}

function validateObject(value, label) {
  if (!isObject(value) || JSON.stringify(value).length > 16_000) {
    return `${label} must be a JSON object under 16 KB.`;
  }
  return null;
}

export async function GET(request) {
  const access = await integrationAccess(request);
  if (access.response) return access.response;

  const destinations = await prisma.integrationDestination.findMany({
    where: { workspaceId: access.workspace.id },
    select: {
      id: true,
      name: true,
      provider: true,
      status: true,
      eventTypes: true,
      fieldMapping: true,
      settings: true,
      connectionId: true,
      lastTestedAt: true,
      lastErrorCode: true,
      updatedAt: true,
      connection: { select: { toolkitSlug: true, accountLabel: true, status: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
  return json({ data: destinations });
}

export async function POST(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const connectionId = typeof body?.connectionId === "string" ? body.connectionId : "";
  const provider = typeof body?.provider === "string" ? body.provider.trim().toLowerCase() : "";
  const eventTypesError = validateEventTypes(body?.eventTypes);
  const mappingError = validateObject(body?.fieldMapping || {}, "Field mapping");
  const settingsError = validateObject(body?.settings || {}, "Settings");
  if (!name || name.length > 120) return json({ error: "Enter a destination name." }, 400);
  if (!/^[a-z0-9][a-z0-9_-]{1,79}$/.test(provider))
    return json({ error: "Choose a valid provider." }, 400);
  if (eventTypesError) return json({ error: eventTypesError }, 400);
  if (mappingError) return json({ error: mappingError }, 400);
  if (settingsError) return json({ error: settingsError }, 400);

  const connection = await prisma.workspaceComposioConnection.findFirst({
    where: { id: connectionId, workspaceId: access.workspace.id, status: "ACTIVE" },
    select: { id: true, toolkitSlug: true },
  });
  if (!connection) return json({ error: "Active Composio connection not found." }, 404);
  if (connection.toolkitSlug !== provider) {
    return json({ error: "The destination provider must match the connected toolkit." }, 400);
  }

  try {
    const destination = await prisma.integrationDestination.create({
      data: {
        workspaceId: access.workspace.id,
        connectionId: connection.id,
        provider,
        name,
        status: body?.status === "ACTIVE" ? "ACTIVE" : "PAUSED",
        eventTypes: body.eventTypes,
        fieldMapping: body.fieldMapping || {},
        settings: body.settings || {},
        createdByUserId: access.user.id,
      },
      select: { id: true, name: true, provider: true, status: true, eventTypes: true },
    });
    await recordAuditEvent(prisma, {
      workspaceId: access.workspace.id,
      userId: access.user.id,
      action: AUDIT_ACTIONS.COMPOSIO_DESTINATION_CREATED,
      resourceType: "integration_destination",
      resourceId: destination.id,
      resourceName: destination.name,
      detail: JSON.stringify({
        provider: destination.provider,
        eventTypes: destination.eventTypes,
      }),
    });
    return json({ data: destination }, 201);
  } catch (error) {
    if (error?.code === "P2002" || error?.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return json({ error: "A destination with this name already exists." }, 409);
    }
    throw error;
  }
}
