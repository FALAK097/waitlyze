import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import { isComposioToken } from "@/lib/integrations/composio-presets.mjs";
import {
  composioApiErrorResponse,
  getComposio,
  isSafeComposioTool,
  normalizeComposioToolkitSlug,
} from "@/lib/integrations/composio.mjs";
import { CHAT_TRIGGERS } from "@/lib/integrations/integration-triggers.mjs";
import prisma from "@/lib/prisma";
import { AUDIT_ACTIONS, recordAuditEvent } from "@/lib/workspaces/audit.mjs";

const noStore = { "Cache-Control": "private, no-store" };

const ACTION_SELECT = {
  id: true,
  waitListId: true,
  scopeKey: true,
  connectionId: true,
  trigger: true,
  toolSlug: true,
  arguments: true,
  enabled: true,
  requiresMarketingConsent: true,
  lastRunAt: true,
  lastErrorCode: true,
  updatedAt: true,
};

function validArguments(value, depth = 0) {
  if (depth > 8) return false;
  if (typeof value === "string") {
    if (value.length > 2000) return false;
    for (const match of value.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)) {
      if (!isComposioToken(match[1].trim())) return false;
    }
    return true;
  }
  if (value === null || typeof value === "number" || typeof value === "boolean") return true;
  if (Array.isArray(value))
    return value.length <= 100 && value.every((item) => validArguments(item, depth + 1));
  if (typeof value === "object") {
    const entries = Object.entries(value);
    return (
      entries.length <= 100 &&
      entries.every(([key, item]) => key.length <= 120 && validArguments(item, depth + 1))
    );
  }
  return false;
}

async function validateActionPayload(body, workspaceId, toolkitSlug) {
  const trigger = typeof body?.trigger === "string" ? body.trigger : "";
  const toolSlug = typeof body?.toolSlug === "string" ? body.toolSlug.trim().toUpperCase() : "";
  const args = body?.arguments;
  let waitListId = null;
  if (body?.waitListId !== undefined && body?.waitListId !== null) {
    if (typeof body.waitListId !== "string") {
      return { status: 400, error: "Choose All waitlists or a valid waitlist." };
    }
    waitListId = body.waitListId.trim() || null;
  }

  if (!CHAT_TRIGGERS.includes(trigger)) {
    return { status: 400, error: "Choose a valid waitlist trigger." };
  }
  if (
    body?.requiresMarketingConsent !== undefined &&
    typeof body.requiresMarketingConsent !== "boolean"
  ) {
    return { status: 400, error: "Marketing-consent gate must be true or false." };
  }
  if (body?.requiresMarketingConsent === true && trigger === "MILESTONE_COUNTS") {
    return { status: 400, error: "Marketing consent is not available for milestone events." };
  }
  if (!/^[A-Z0-9_]{3,180}$/.test(toolSlug)) {
    return { status: 400, error: "Choose a valid action." };
  }
  if (!args || typeof args !== "object" || Array.isArray(args) || !validArguments(args)) {
    return {
      status: 400,
      error: "Check the action inputs. Use only the listed Waitlyze fields.",
    };
  }
  if (JSON.stringify(args).length > 16000) {
    return { status: 400, error: "Action inputs are too large." };
  }

  const normalizedToolkit = normalizeComposioToolkitSlug(toolkitSlug);
  if (!normalizedToolkit || !toolSlug.startsWith(`${normalizedToolkit.toUpperCase()}_`)) {
    return { status: 400, error: "The selected action does not belong to this integration." };
  }

  if (waitListId) {
    const waitlist = await prisma.waitList.findFirst({
      where: { id: waitListId, workspaceId },
      select: { id: true, kind: true },
    });
    if (waitlist?.kind === "FORM" && trigger !== "VERIFIED_SIGNUP")
      return { status: 400, error: "Choose a response trigger for forms." };
    if (!waitlist) {
      return { status: 404, error: "Project not found in this workspace." };
    }
  }

  let tool;
  try {
    tool = await getComposio().tools.getRawComposioToolBySlug(toolSlug);
  } catch (error) {
    const mapped = composioApiErrorResponse(error);
    return {
      status: error?.code === "COMPOSIO_NOT_CONFIGURED" ? mapped.status : 400,
      error:
        error?.code === "COMPOSIO_NOT_CONFIGURED"
          ? mapped.error
          : "The selected action could not be verified.",
    };
  }

  if (!tool || tool.slug !== toolSlug || !isSafeComposioTool(tool)) {
    return { status: 400, error: "This action is unavailable for automatic waitlist events." };
  }
  const requiredInputs = Array.isArray(tool.inputParameters?.required)
    ? tool.inputParameters.required
    : [];
  const missingInputs = requiredInputs.filter((field) => !Object.hasOwn(args, field));
  if (missingInputs.length) {
    return {
      status: 400,
      error: `Enter values for required fields: ${missingInputs.join(", ")}.`,
    };
  }

  return {
    trigger,
    toolSlug,
    arguments: args,
    requiresMarketingConsent: body?.requiresMarketingConsent === true,
    waitListId,
    scopeKey: waitListId || "*",
  };
}

export async function GET(request) {
  const access = await integrationAccess(request);
  if (access.response) return access.response;

  const [connections, actions] = await Promise.all([
    prisma.workspaceComposioConnection.findMany({
      where: { workspaceId: access.workspace.id, status: "ACTIVE" },
      select: {
        id: true,
        toolkitSlug: true,
        connectedAccountId: true,
        accountLabel: true,
        status: true,
      },
      orderBy: [{ toolkitSlug: "asc" }, { createdAt: "desc" }],
    }),
    prisma.waitlistComposioAction.findMany({
      where: { workspaceId: access.workspace.id },
      select: ACTION_SELECT,
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return NextResponse.json(
    {
      data: {
        connections,
        actions: access.canManage
          ? actions
          : actions.map((action) => ({ ...action, arguments: undefined })),
      },
    },
    { headers: noStore },
  );
}

export async function POST(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter valid automation settings." }, { status: 400 });
  }

  const connectionId = typeof body?.connectionId === "string" ? body.connectionId : "";
  const connection = connectionId
    ? await prisma.workspaceComposioConnection.findFirst({
        where: { id: connectionId, workspaceId: access.workspace.id, status: "ACTIVE" },
        select: { id: true, toolkitSlug: true },
      })
    : null;
  if (!connection) {
    return NextResponse.json({ error: "Active integration account not found." }, { status: 404 });
  }

  const validated = await validateActionPayload(body, access.workspace.id, connection.toolkitSlug);
  if (validated.error) {
    return NextResponse.json({ error: validated.error }, { status: validated.status });
  }

  try {
    const data = await prisma.waitlistComposioAction.create({
      data: {
        workspaceId: access.workspace.id,
        connectionId: connection.id,
        waitListId: validated.waitListId,
        scopeKey: validated.scopeKey,
        trigger: validated.trigger,
        toolSlug: validated.toolSlug,
        arguments: validated.arguments,
        requiresMarketingConsent: validated.requiresMarketingConsent,
        enabled: false,
      },
      select: ACTION_SELECT,
    });
    await recordAuditEvent(prisma, {
      workspaceId: access.workspace.id,
      userId: access.user.id,
      action: AUDIT_ACTIONS.COMPOSIO_ACTION_CREATED,
      resourceType: "integration",
      resourceId: data.id,
      resourceName: data.toolSlug,
    });
    return NextResponse.json({ data }, { status: 201, headers: noStore });
  } catch (error) {
    if (error?.code === "P2002" || error?.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return NextResponse.json(
        {
          error:
            "An automation for this account, trigger, waitlist scope, and action already exists.",
        },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Could not save this automation." }, { status: 500 });
  }
}

export async function PUT(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter valid automation settings." }, { status: 400 });
  }

  const actionId = typeof body?.actionId === "string" ? body.actionId : "";
  if (!actionId) {
    return NextResponse.json({ error: "Choose an automation to update." }, { status: 400 });
  }

  const existing = await prisma.waitlistComposioAction.findFirst({
    where: { id: actionId, workspaceId: access.workspace.id },
    select: {
      id: true,
      connection: { select: { id: true, toolkitSlug: true, status: true } },
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "Automation not found." }, { status: 404 });
  }

  const requestedConnectionId =
    typeof body?.connectionId === "string" ? body.connectionId : existing.connection.id;
  if (requestedConnectionId !== existing.connection.id) {
    return NextResponse.json(
      { error: "Account cannot be changed on an existing automation." },
      { status: 400 },
    );
  }
  if (existing.connection.status !== "ACTIVE") {
    return NextResponse.json({ error: "Active integration account not found." }, { status: 404 });
  }

  const validated = await validateActionPayload(
    body,
    access.workspace.id,
    existing.connection.toolkitSlug,
  );
  if (validated.error) {
    return NextResponse.json({ error: validated.error }, { status: validated.status });
  }

  try {
    const data = await prisma.waitlistComposioAction.update({
      where: { id: existing.id },
      data: {
        waitListId: validated.waitListId,
        scopeKey: validated.scopeKey,
        trigger: validated.trigger,
        toolSlug: validated.toolSlug,
        arguments: validated.arguments,
        requiresMarketingConsent: validated.requiresMarketingConsent,
        lastErrorCode: null,
      },
      select: ACTION_SELECT,
    });
    await recordAuditEvent(prisma, {
      workspaceId: access.workspace.id,
      userId: access.user.id,
      action: AUDIT_ACTIONS.COMPOSIO_ACTION_UPDATED,
      resourceType: "integration",
      resourceId: data.id,
      resourceName: data.toolSlug,
    });
    return NextResponse.json({ data }, { headers: noStore });
  } catch (error) {
    if (error?.code === "P2002" || error?.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return NextResponse.json(
        {
          error:
            "Another automation with this account, trigger, waitlist scope, and action already exists.",
        },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Could not update this automation." }, { status: 500 });
  }
}

export async function PATCH(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (typeof body?.enabled !== "boolean" || typeof body?.actionId !== "string") {
    return NextResponse.json({ error: "Invalid automation settings." }, { status: 400 });
  }

  const existing = await prisma.waitlistComposioAction.findFirst({
    where: { id: body.actionId, workspaceId: access.workspace.id },
    select: { id: true, toolSlug: true },
  });
  if (!existing) return NextResponse.json({ error: "Automation not found." }, { status: 404 });

  const updated = await prisma.waitlistComposioAction.updateMany({
    where: { id: existing.id, workspaceId: access.workspace.id },
    data: { enabled: body.enabled },
  });
  if (!updated.count) return NextResponse.json({ error: "Automation not found." }, { status: 404 });
  await recordAuditEvent(prisma, {
    workspaceId: access.workspace.id,
    userId: access.user.id,
    action: AUDIT_ACTIONS.COMPOSIO_ACTION_UPDATED,
    resourceType: "integration",
    resourceId: existing.id,
    resourceName: existing.toolSlug,
    detail: body.enabled ? "Enabled automation" : "Paused automation",
  });
  return NextResponse.json({ ok: true }, { headers: noStore });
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
  if (typeof body?.actionId !== "string") {
    return NextResponse.json({ error: "Choose an automation to remove." }, { status: 400 });
  }

  const existing = await prisma.waitlistComposioAction.findFirst({
    where: { id: body.actionId, workspaceId: access.workspace.id },
    select: { id: true, toolSlug: true },
  });
  if (!existing) return NextResponse.json({ error: "Automation not found." }, { status: 404 });

  const deleted = await prisma.waitlistComposioAction.deleteMany({
    where: { id: existing.id, workspaceId: access.workspace.id },
  });
  if (!deleted.count) return NextResponse.json({ error: "Automation not found." }, { status: 404 });
  await recordAuditEvent(prisma, {
    workspaceId: access.workspace.id,
    userId: access.user.id,
    action: AUDIT_ACTIONS.COMPOSIO_ACTION_DELETED,
    resourceType: "integration",
    resourceId: existing.id,
    resourceName: existing.toolSlug,
  });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
