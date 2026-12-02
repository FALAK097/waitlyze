import { COMPOSIO_ALLOWED_TOKEN_SET } from "./composio-presets.mjs";
import { getComposio, isSafeComposioTool } from "./composio.mjs";
import { CHAT_TRIGGERS } from "./integration-triggers.mjs";

const MAX_SOURCE_EVENT_KEY_LENGTH = 180;
const TOKEN_PATTERN = /\{\{\s*([^}]+?)\s*\}\}/g;

function extractSubscriberName(customFields) {
  if (!customFields || typeof customFields !== "object" || Array.isArray(customFields)) return "";
  for (const key of ["name", "fullName", "full_name", "firstName", "first_name"]) {
    if (typeof customFields[key] === "string" && customFields[key].trim()) {
      return customFields[key].trim().slice(0, 160);
    }
  }
  return "";
}

export async function queueComposioActions(db, { waitListId, trigger, eventKey, payload = {} }) {
  if (!CHAT_TRIGGERS.includes(trigger) || typeof eventKey !== "string" || !waitListId) return false;
  const waitList = await db.waitList.findUnique({
    where: { id: waitListId },
    select: { workspaceId: true, status: true },
  });
  if (!waitList || waitList.status !== "PUBLISHED") return false;

  const actions = await db.waitlistComposioAction.findMany({
    where: {
      workspaceId: waitList.workspaceId,
      OR: [{ waitListId }, { waitListId: null }],
      trigger,
      enabled: true,
      connection: { status: "ACTIVE" },
    },
    select: { id: true },
  });
  const source = {
    signUpId: typeof payload.signUpId === "string" ? payload.signUpId : null,
    count: Number.isInteger(payload.count) ? payload.count : null,
    reward: typeof payload.reward === "string" ? payload.reward.slice(0, 120) : null,
  };
  const results = await Promise.all(
    actions.map(async ({ id }) => {
      try {
        await db.outboxEvent.create({
          data: {
            eventKey: `composio:${id}:${eventKey.slice(0, MAX_SOURCE_EVENT_KEY_LENGTH)}`,
            type: "COMPOSIO_ACTION_REQUESTED",
            waitListId,
            payload: { actionId: id, trigger, source },
          },
        });
        return true;
      } catch (error) {
        if (error?.code === "P2002" || error?.code === "SQLITE_CONSTRAINT_UNIQUE") return false;
        throw error;
      }
    }),
  );
  return results.some(Boolean);
}

function resolveTemplate(value, context) {
  if (typeof value === "string") {
    return value.replace(TOKEN_PATTERN, (_match, rawToken) => {
      const token = rawToken.trim();
      if (!COMPOSIO_ALLOWED_TOKEN_SET.has(token)) throw new Error("ACTION_TEMPLATE_INVALID");
      const [group, key] = token.split(".");
      if (token === "subscriber.email" && !context.subscriber?.email) {
        throw new Error("ACTION_TEMPLATE_VALUE_MISSING");
      }
      const resolved = context[group]?.[key];
      if (resolved === undefined || resolved === null) return "";
      return String(resolved);
    });
  }
  if (Array.isArray(value)) return value.map((item) => resolveTemplate(item, context));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, resolveTemplate(item, context)]),
    );
  }
  return value;
}

function cleanErrorCode(value) {
  return (
    String(value || "COMPOSIO_ACTION_FAILED")
      .replace(/[^A-Za-z0-9_.-]/g, "")
      .slice(0, 80) || "COMPOSIO_ACTION_FAILED"
  );
}

export async function deliverComposioAction(db, event, now = new Date()) {
  const payload = event.payload && typeof event.payload === "object" ? event.payload : {};
  const actionId = typeof payload.actionId === "string" ? payload.actionId : "";
  if (!actionId || !event.waitListId) return { ok: false, errorCode: "ACTION_NOT_AVAILABLE" };

  const [waitList, action] = await Promise.all([
    db.waitList.findUnique({
      where: { id: event.waitListId },
      select: { id: true, workspaceId: true, name: true, publicSlug: true, status: true },
    }),
    db.waitlistComposioAction.findFirst({
      where: {
        id: actionId,
        enabled: true,
        connection: { status: "ACTIVE" },
      },
      include: { connection: true },
    }),
  ]);

  if (
    !waitList ||
    waitList.status !== "PUBLISHED" ||
    !action ||
    action.workspaceId !== waitList.workspaceId ||
    (action.waitListId !== null && action.waitListId !== waitList.id)
  ) {
    return { ok: false, errorCode: "ACTION_NOT_AVAILABLE" };
  }
  if (action.connection.workspaceId !== action.workspaceId) {
    return { ok: false, errorCode: "CONNECTION_SCOPE_MISMATCH" };
  }
  if (!CHAT_TRIGGERS.includes(action.trigger) || action.trigger !== payload.trigger) {
    return { ok: false, errorCode: "ACTION_TRIGGER_MISMATCH" };
  }

  try {
    if (
      !action.connection.connectedAccountId ||
      action.connection.toolkitSlug !== action.connection.toolkitSlug.toLowerCase()
    ) {
      throw new Error("CONNECTION_INVALID");
    }
    let subscriber = null;
    if (payload.source?.signUpId) {
      subscriber = await db.signUp.findFirst({
        where: { id: payload.source.signUpId, waitListId: event.waitListId },
        select: {
          email: true,
          phone: true,
          referralCode: true,
          points: true,
          rank: true,
          verifiedAt: true,
          utmSource: true,
          utmMedium: true,
          utmCampaign: true,
          referrer: true,
          customFields: true,
        },
      });
    }
    const context = {
      subscriber: subscriber
        ? {
            email: subscriber.email,
            name: extractSubscriberName(subscriber.customFields),
            phone: subscriber.phone || "",
            referralCode: subscriber.referralCode,
            points: subscriber.points,
            rank: subscriber.rank ?? "",
            verifiedAt: subscriber.verifiedAt ? subscriber.verifiedAt.toISOString() : "",
            utmSource: subscriber.utmSource || "",
            utmMedium: subscriber.utmMedium || "",
            utmCampaign: subscriber.utmCampaign || "",
            referrer: subscriber.referrer || "",
          }
        : {},
      waitlist: {
        name: waitList.name || "Your waitlist",
        slug: waitList.publicSlug || "",
      },
      event: {
        count: Number.isInteger(payload.source?.count) ? payload.source.count : "",
        reward: typeof payload.source?.reward === "string" ? payload.source.reward : "",
      },
    };
    const arguments_ = resolveTemplate(action.arguments, context);
    const composio = getComposio();
    const toolkit = action.connection.toolkitSlug;
    if (!action.toolSlug.startsWith(`${toolkit.toUpperCase()}_`)) {
      throw new Error("ACTION_TOOLKIT_MISMATCH");
    }
    const tool = await composio.tools.getRawComposioToolBySlug(action.toolSlug);
    if (!tool || tool.slug !== action.toolSlug || !isSafeComposioTool(tool)) {
      throw new Error("ACTION_NOT_ALLOWED");
    }
    const session = await composio.sessions.create(action.workspaceId, {
      toolkits: [toolkit],
      connectedAccounts: { [toolkit]: action.connection.connectedAccountId },
      tools: { [toolkit]: { enable: [action.toolSlug] } },
      tags: { disable: ["destructiveHint"] },
      manageConnections: false,
      sandbox: { enable: false },
    });
    const result = await session.execute(action.toolSlug, arguments_);
    if (result?.resultType !== "completed") throw new Error("ACTION_EXECUTION_NOT_COMPLETED");

    await db.waitlistComposioAction.update({
      where: { id: action.id },
      data: { lastRunAt: now, lastErrorCode: null },
    });
    return { ok: true };
  } catch (error) {
    const errorCode = cleanErrorCode(error?.code || error?.name);
    await db.waitlistComposioAction.updateMany({
      where: { id: action.id },
      data: { lastRunAt: now, lastErrorCode: errorCode },
    });
    return { ok: false, errorCode };
  }
}
