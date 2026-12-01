import { NextResponse } from "next/server";

import { CHAT_TRIGGERS } from "@/lib/integrations/chat-notifiers.mjs";
import { COMPOSIO_ALLOWED_TOKEN_SET } from "@/lib/integrations/composio-presets.mjs";
import { getComposio, normalizeComposioToolkitSlug } from "@/lib/integrations/composio.mjs";
import prisma from "@/lib/prisma";
import { webhookAccess } from "@/lib/webhooks/access";

const noStore = { "Cache-Control": "private, no-store" };
const blockedToolPattern =
  /(?:^|_)(?:DELETE|REMOVE|REVOKE|ARCHIVE|DESTROY|PURGE|UNSUBSCRIBE)(?:_|$)/i;

function isSafeAction(tool) {
  const text = `${tool.slug} ${tool.name || ""} ${tool.description || ""}`;
  return (
    !blockedToolPattern.test(tool.slug) &&
    !/\b(delete|remove|revoke|archive|destroy|purge|unsubscribe)\b/i.test(text)
  );
}

function validArguments(value, depth = 0) {
  if (depth > 8) return false;
  if (typeof value === "string") {
    if (value.length > 2000) return false;
    for (const match of value.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)) {
      if (!COMPOSIO_ALLOWED_TOKEN_SET.has(match[1].trim())) return false;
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

export async function GET(request, { params }) {
  const { id } = await params;
  const access = await webhookAccess(request, id, "viewCampaign");
  if (access.response) return access.response;

  const [connections, actions] = await Promise.all([
    prisma.workspaceComposioConnection.findMany({
      where: { workspaceId: access.waitList.workspaceId, status: "ACTIVE" },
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
      where: { waitListId: id, workspaceId: access.waitList.workspaceId },
      select: {
        id: true,
        connectionId: true,
        trigger: true,
        toolSlug: true,
        arguments: true,
        enabled: true,
        lastRunAt: true,
        lastErrorCode: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);
  const membership = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId: access.waitList.workspaceId,
        userId: access.user.id,
      },
    },
    select: { role: true },
  });
  const canManage = ["OWNER", "ADMIN"].includes(membership?.role);
  return NextResponse.json(
    {
      data: {
        connections,
        actions: actions.map((action) =>
          canManage ? action : { ...action, arguments: undefined },
        ),
      },
    },
    { headers: noStore },
  );
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const access = await webhookAccess(request, id);
  if (access.response) return access.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter valid integration settings." }, { status: 400 });
  }
  const connectionId = typeof body?.connectionId === "string" ? body.connectionId : "";
  const toolSlug = typeof body?.toolSlug === "string" ? body.toolSlug.trim().toUpperCase() : "";
  const trigger = typeof body?.trigger === "string" ? body.trigger : "";
  const args = body?.arguments;
  if (!connectionId || !CHAT_TRIGGERS.includes(trigger))
    return NextResponse.json(
      { error: "Choose an account and a valid waitlist event." },
      { status: 400 },
    );
  if (!/^[A-Z0-9_]{3,180}$/.test(toolSlug))
    return NextResponse.json({ error: "Choose a valid action." }, { status: 400 });
  if (!args || typeof args !== "object" || Array.isArray(args) || !validArguments(args))
    return NextResponse.json(
      { error: "Check the action inputs. Use only the listed Waitlyze fields." },
      { status: 400 },
    );
  if (JSON.stringify(args).length > 16000)
    return NextResponse.json({ error: "Action inputs are too large." }, { status: 400 });

  const connection = await prisma.workspaceComposioConnection.findFirst({
    where: { id: connectionId, workspaceId: access.waitList.workspaceId, status: "ACTIVE" },
    select: { id: true, toolkitSlug: true },
  });
  if (!connection)
    return NextResponse.json({ error: "Active workspace connection not found." }, { status: 404 });

  const toolkitSlug = normalizeComposioToolkitSlug(connection.toolkitSlug);
  if (!toolkitSlug || !toolSlug.startsWith(`${toolkitSlug.toUpperCase()}_`))
    return NextResponse.json(
      { error: "The selected action does not belong to this app." },
      { status: 400 },
    );

  try {
    const tool = await getComposio().tools.getRawComposioToolBySlug(toolSlug);
    if (!tool || tool.slug !== toolSlug || !isSafeAction(tool))
      return NextResponse.json(
        { error: "This action is unavailable for automatic waitlist events." },
        { status: 400 },
      );
    const requiredInputs = tool.inputParameters?.required || [];
    const missingInputs = requiredInputs.filter((field) => !Object.hasOwn(args, field));
    if (missingInputs.length) {
      return NextResponse.json(
        { error: `Enter values for required fields: ${missingInputs.join(", ")}.` },
        { status: 400 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: "The selected action could not be verified." },
      { status: 400 },
    );
  }

  try {
    const data = await prisma.waitlistComposioAction.upsert({
      where: {
        waitListId_connectionId_trigger_toolSlug: {
          waitListId: id,
          connectionId,
          trigger,
          toolSlug,
        },
      },
      create: {
        waitListId: id,
        workspaceId: access.waitList.workspaceId,
        connectionId,
        trigger,
        toolSlug,
        arguments: args,
        enabled: body?.enabled === true,
      },
      update: {
        arguments: args,
        enabled: body?.enabled === true,
        lastErrorCode: null,
      },
      select: {
        id: true,
        connectionId: true,
        trigger: true,
        toolSlug: true,
        arguments: true,
        enabled: true,
        lastRunAt: true,
        lastErrorCode: true,
        updatedAt: true,
      },
    });
    return NextResponse.json({ data }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Could not save this waitlist action." }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const { id } = await params;
  const access = await webhookAccess(request, id);
  if (access.response) return access.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (typeof body?.enabled !== "boolean" || typeof body?.actionId !== "string")
    return NextResponse.json({ error: "Invalid action settings." }, { status: 400 });

  const updated = await prisma.waitlistComposioAction.updateMany({
    where: { id: body.actionId, waitListId: id, workspaceId: access.waitList.workspaceId },
    data: { enabled: body.enabled },
  });
  if (!updated.count) return NextResponse.json({ error: "Action not found." }, { status: 404 });
  return NextResponse.json({ ok: true }, { headers: noStore });
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  const access = await webhookAccess(request, id);
  if (access.response) return access.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (typeof body?.actionId !== "string")
    return NextResponse.json({ error: "Choose an action to remove." }, { status: 400 });

  const deleted = await prisma.waitlistComposioAction.deleteMany({
    where: { id: body.actionId, waitListId: id, workspaceId: access.waitList.workspaceId },
  });
  if (!deleted.count) return NextResponse.json({ error: "Action not found." }, { status: 404 });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
