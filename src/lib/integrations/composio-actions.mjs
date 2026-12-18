import { audienceVisibility, canExposeSignup } from "../billing/audience-visibility.mjs";
import { isComposioToken } from "./composio-presets.mjs";
import { getComposio, isSafeComposioTool } from "./composio.mjs";
import { CHAT_TRIGGERS } from "./integration-triggers.mjs";

const MAX_SOURCE_EVENT_KEY_LENGTH = 180;
const TOKEN_PATTERN = /\{\{\s*([^}]+?)\s*\}\}/g;

const NAME_FIELD_KEYS = ["name", "fullname", "full_name", "firstname", "first_name"];
const NAME_FIELD_LABELS = ["name", "full name", "fullname", "first name", "firstname"];

function extractSubscriberName(customFields) {
  if (!customFields || typeof customFields !== "object") return "";
  if (Array.isArray(customFields)) {
    const entries = customFields.filter(
      (item) => item && typeof item === "object" && typeof item.value === "string",
    );
    for (const targetKey of NAME_FIELD_KEYS) {
      const match = entries.find(
        (item) =>
          typeof item.id === "string" &&
          item.id.trim().toLowerCase() === targetKey &&
          item.value.trim(),
      );
      if (match) return match.value.trim().slice(0, 160);
    }
    for (const targetLabel of NAME_FIELD_LABELS) {
      const match = entries.find(
        (item) =>
          typeof item.label === "string" &&
          item.label.trim().toLowerCase() === targetLabel &&
          item.value.trim(),
      );
      if (match) return match.value.trim().slice(0, 160);
    }
    return "";
  }
  const lowered = Object.fromEntries(
    Object.entries(customFields).map(([key, value]) => [key.toLowerCase(), value]),
  );
  for (const key of NAME_FIELD_KEYS) {
    if (typeof lowered[key] === "string" && lowered[key].trim()) {
      return lowered[key].trim().slice(0, 160);
    }
  }
  return "";
}

export async function queueComposioActions(db, { waitListId, trigger, eventKey, payload = {} }) {
  if (!CHAT_TRIGGERS.includes(trigger) || typeof eventKey !== "string" || !waitListId) return false;
  if (payload.signUpId && !(await canExposeSignup(db, waitListId, payload.signUpId))) return false;
  const waitList = await db.waitList.findUnique({
    where: { id: waitListId },
    select: { workspaceId: true, status: true, kind: true },
  });
  if (
    !waitList ||
    waitList.status !== "PUBLISHED" ||
    (waitList.kind === "FORM" && trigger !== "VERIFIED_SIGNUP")
  )
    return false;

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

function domainError(code) {
  return Object.assign(new Error(code), { code });
}

function resolveTemplate(value, context) {
  if (typeof value === "string") {
    return value.replace(TOKEN_PATTERN, (_match, rawToken) => {
      const token = rawToken.trim();
      if (!isComposioToken(token)) throw domainError("ACTION_TEMPLATE_INVALID");
      const [group, key] = token.split(".");
      if (token === "subscriber.email" && !context.subscriber?.email) {
        throw domainError("ACTION_TEMPLATE_VALUE_MISSING");
      }
      if (group === "answer") return context.answer.get(key) ?? "";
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

async function executeComposioToolForAction({ action, context }) {
  if (
    !action.connection.connectedAccountId ||
    action.connection.toolkitSlug !== action.connection.toolkitSlug.toLowerCase()
  ) {
    throw domainError("CONNECTION_INVALID");
  }
  const arguments_ = resolveTemplate(action.arguments, context);
  const composio = getComposio();
  const toolkit = action.connection.toolkitSlug;
  if (!action.toolSlug.startsWith(`${toolkit.toUpperCase()}_`)) {
    throw domainError("ACTION_TOOLKIT_MISMATCH");
  }
  const tool = await composio.tools.getRawComposioToolBySlug(action.toolSlug);
  if (!tool || tool.slug !== action.toolSlug || !isSafeComposioTool(tool)) {
    throw domainError("ACTION_NOT_ALLOWED");
  }
  const session = await composio.sessions.create(action.workspaceId, {
    toolkits: [toolkit],
    connectedAccounts: { [toolkit]: action.connection.connectedAccountId },
    tools: { [toolkit]: { enable: [action.toolSlug] } },
    tags: { disable: ["destructiveHint"] },
    manageConnections: false,
    sandbox: { enable: false },
  });
  let result;
  try {
    result = await session.execute(action.toolSlug, arguments_);
  } catch (error) {
    if ([401, 403].includes(error?.status ?? error?.statusCode))
      throw domainError("CONNECTION_INVALID");
    // A timed-out append may already have reached the spreadsheet.
    if (error?.status === 429 || error?.statusCode === 429) throw domainError("RATE_LIMITED");
    throw domainError("DELIVERY_UNCERTAIN");
  }
  if (
    result?.resultType === "failed" &&
    (result.data?.statusCode === 429 || result.data?.status_code === 429)
  ) {
    throw domainError("RATE_LIMITED");
  }
  if (
    result?.resultType === "failed" &&
    [401, 403].includes(result.data?.statusCode ?? result.data?.status_code)
  )
    throw domainError("CONNECTION_INVALID");
  if (result?.blockReason?.type === "response_blocked") throw domainError("DELIVERY_UNCERTAIN");
  if (result?.resultType !== "completed") throw domainError("ACTION_EXECUTION_NOT_COMPLETED");
  return result;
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
  if (
    payload.source?.signUpId &&
    !(await canExposeSignup(db, event.waitListId, payload.source.signUpId))
  )
    return { ok: false, errorCode: "FREE_AUDIENCE_HIDDEN" };

  try {
    let subscriber = null;
    if (payload.source?.signUpId) {
      const visibility = await audienceVisibility(db, waitList.workspaceId);
      subscriber = await db.signUp.findFirst({
        where: { id: payload.source.signUpId, waitListId: event.waitListId, ...visibility.where },
        select: {
          email: true,
          phone: true,
          marketingConsentAt: true,
          marketingUnsubscribedAt: true,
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
    if (action.trigger === "VERIFIED_SIGNUP" && !subscriber) {
      return { ok: false, errorCode: "RESPONSE_UNAVAILABLE" };
    }
    const answer = new Map();
    for (const field of Array.isArray(subscriber?.customFields) ? subscriber.customFields : []) {
      if (!field?.id || field.type === "file" || field.type === "hidden") continue;
      answer.set(
        field.id,
        field.type === "group"
          ? JSON.stringify(field.value)
          : Array.isArray(field.value)
            ? field.value.join(", ")
            : String(field.value ?? ""),
      );
    }
    const context = {
      answer,
      response: { id: payload.source?.signUpId || "", email: subscriber?.email || "" },
      subscriber: subscriber
        ? {
            email: subscriber.email,
            name: extractSubscriberName(subscriber.customFields),
            phone: subscriber.phone || "",
            marketingConsent: Boolean(
              subscriber.marketingConsentAt && !subscriber.marketingUnsubscribedAt,
            ),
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
    if (action.requiresMarketingConsent && context.subscriber.marketingConsent !== true) {
      const skipped = await db.waitlistComposioAction.updateMany({
        where: {
          id: action.id,
          OR: [{ lastErrorCode: null }, { lastErrorCode: "SKIPPED_NO_MARKETING_CONSENT" }],
        },
        data: { lastRunAt: now, lastErrorCode: "SKIPPED_NO_MARKETING_CONSENT" },
      });
      if (!skipped.count) {
        await db.waitlistComposioAction.update({
          where: { id: action.id },
          data: { lastRunAt: now },
        });
      }
      return { ok: true, skipped: true, reason: "NO_MARKETING_CONSENT" };
    }
    await executeComposioToolForAction({ action, context });
  } catch (error) {
    const errorCode =
      error?.status === 429 || error?.statusCode === 429
        ? "RATE_LIMITED"
        : cleanErrorCode(error?.code || error?.name);
    await db.waitlistComposioAction
      .updateMany({
        where: { id: action.id },
        data: { lastRunAt: now, lastErrorCode: errorCode },
      })
      .catch(() => null);
    return { ok: false, errorCode };
  }

  try {
    await db.waitlistComposioAction.update({
      where: { id: action.id },
      data: { lastRunAt: now, lastErrorCode: null },
    });
  } catch (metadataError) {
    console.error("Integration action metadata update failed after delivery.", metadataError);
  }
  return { ok: true };
}

export async function testComposioAction(db, { workspaceId, actionId, now = new Date() }) {
  const action = await db.waitlistComposioAction.findFirst({
    where: { id: actionId, workspaceId },
    include: {
      connection: true,
      waitList: { select: { id: true, name: true, publicSlug: true } },
    },
  });
  if (!action) {
    return { ok: false, status: 404, error: "Automation not found." };
  }
  if (
    action.connection?.status !== "ACTIVE" ||
    action.connection.workspaceId !== workspaceId ||
    !action.connection.connectedAccountId
  ) {
    return {
      ok: false,
      status: 409,
      error: "Connect an active account before testing this automation.",
    };
  }
  if (
    !action.connection.toolkitSlug ||
    action.connection.toolkitSlug !== action.connection.toolkitSlug.toLowerCase()
  ) {
    return { ok: false, status: 400, error: "This automation connection is invalid." };
  }

  const sampleEmail = "sample@example.com";
  const answer = new Map();
  for (const [, key] of JSON.stringify(action.arguments).matchAll(
    /\{\{\s*answer\.([\w-]+)\s*\}\}/g,
  )) {
    answer.set(key, "Sample " + key);
  }
  const context = {
    answer,
    response: { id: "sample-" + crypto.randomUUID(), email: sampleEmail },
    subscriber: {
      email: sampleEmail,
      name: "Alex Rivera (Test)",
      phone: "+15550100123",
      marketingConsent: true,
      referralCode: "WAITLYZE-TEST",
      points: 25,
      rank: 4,
      verifiedAt: now.toISOString(),
      utmSource: "waitlyze_test",
      utmMedium: "settings",
      utmCampaign: "integration_test",
      referrer: "https://waitlyze.com",
    },
    waitlist: {
      name: action.waitList?.name || "Sample Waitlist",
      slug: action.waitList?.publicSlug || "sample-waitlist",
    },
    event: {
      count: 10,
      reward: "Early Access",
    },
  };

  try {
    await executeComposioToolForAction({ action, context });
  } catch (error) {
    const errorCode = cleanErrorCode(error?.code || error?.name);
    await db.waitlistComposioAction
      .updateMany({
        where: { id: action.id },
        data: { lastRunAt: now, lastErrorCode: errorCode },
      })
      .catch(() => null);
    if (error?.code === "COMPOSIO_NOT_CONFIGURED") {
      return {
        ok: false,
        status: 503,
        errorCode,
        error: "App integrations are not configured yet. Ask a workspace owner to finish setup.",
      };
    }
    if (
      errorCode === "ACTION_TEMPLATE_INVALID" ||
      errorCode === "ACTION_TEMPLATE_VALUE_MISSING" ||
      errorCode === "ACTION_TOOLKIT_MISMATCH" ||
      errorCode === "ACTION_NOT_ALLOWED" ||
      errorCode === "CONNECTION_INVALID"
    ) {
      return {
        ok: false,
        status: 400,
        errorCode,
        error: "This automation configuration is invalid or blocked for safety.",
      };
    }
    return {
      ok: false,
      status: 502,
      errorCode,
      error: "The test run failed. Check your action inputs and connected account permissions.",
    };
  }

  try {
    await db.waitlistComposioAction.update({
      where: { id: action.id },
      data: { lastRunAt: now, lastErrorCode: null },
    });
  } catch (metadataError) {
    console.error("Integration action metadata update failed after test run.", metadataError);
    return { ok: true, testedAt: now.toISOString(), metadataWarning: true };
  }
  return { ok: true, testedAt: now.toISOString() };
}
