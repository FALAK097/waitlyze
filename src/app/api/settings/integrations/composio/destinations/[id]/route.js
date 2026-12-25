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

export async function PATCH(request, { params }) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;
  const resolvedParams = await params;
  const id = typeof resolvedParams?.id === "string" ? resolvedParams.id : "";
  const body = await request.json().catch(() => null);
  const data = {};

  if (body?.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 120)
      return json({ error: "Enter a valid destination name." }, 400);
    data.name = body.name.trim();
  }
  if (body?.status !== undefined) {
    if (!["ACTIVE", "PAUSED"].includes(body.status))
      return json({ error: "Choose ACTIVE or PAUSED." }, 400);
    data.status = body.status;
  }
  if (body?.eventTypes !== undefined) {
    if (
      !Array.isArray(body.eventTypes) ||
      body.eventTypes.length === 0 ||
      body.eventTypes.some((item) => !DESTINATION_EVENTS.includes(item))
    )
      return json({ error: "Choose only supported destination events." }, 400);
    data.eventTypes = body.eventTypes;
  }
  for (const key of ["fieldMapping", "settings"]) {
    if (body?.[key] !== undefined) {
      if (!isObject(body[key]) || JSON.stringify(body[key]).length > 16_000)
        return json({ error: `${key} must be a JSON object under 16 KB.` }, 400);
      data[key] = body[key];
    }
  }
  if (!Object.keys(data).length) return json({ error: "No destination changes supplied." }, 400);

  try {
    const destination = await prisma.integrationDestination.updateMany({
      where: { id, workspaceId: access.workspace.id },
      data,
    });
    if (destination.count !== 1) return json({ error: "Destination not found." }, 404);
    await recordAuditEvent(prisma, {
      workspaceId: access.workspace.id,
      userId: access.user.id,
      action: AUDIT_ACTIONS.COMPOSIO_DESTINATION_UPDATED,
      resourceType: "integration_destination",
      resourceId: id,
      detail: JSON.stringify({ changed: Object.keys(data) }),
    });
    return json({ ok: true });
  } catch (error) {
    if (error?.code === "P2002" || error?.code === "SQLITE_CONSTRAINT_UNIQUE")
      return json({ error: "A destination with this name already exists." }, 409);
    throw error;
  }
}

export async function DELETE(request, { params }) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;
  const resolvedParams = await params;
  const id = typeof resolvedParams?.id === "string" ? resolvedParams.id : "";
  const result = await prisma.integrationDestination.deleteMany({
    where: { id, workspaceId: access.workspace.id },
  });
  if (!result.count) return json({ error: "Destination not found." }, 404);
  await recordAuditEvent(prisma, {
    workspaceId: access.workspace.id,
    userId: access.user.id,
    action: AUDIT_ACTIONS.COMPOSIO_DESTINATION_DELETED,
    resourceType: "integration_destination",
    resourceId: id,
  });
  return json({ ok: true });
}
