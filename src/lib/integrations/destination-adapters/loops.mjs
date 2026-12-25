import { getComposio, isSafeComposioTool } from "../composio.mjs";
import { DestinationSyncError } from "../destination-errors.mjs";

const TOOLKIT = "loops_so";
const UPDATE_CONTACT = "LOOPS_SO_UPDATE_CONTACT";

function text(value, max = 160) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function splitName(value) {
  const name = text(value);
  if (!name) return { firstName: "", lastName: "" };
  const [firstName, ...rest] = name.split(/\s+/);
  return { firstName, lastName: rest.join(" ") };
}

function customFieldValue(fields, keys) {
  if (!Array.isArray(fields)) return "";
  const wanted = new Set(keys.map((key) => key.toLowerCase()));
  const field = fields.find((item) => {
    const id = typeof item?.id === "string" ? item.id.toLowerCase() : "";
    const label = typeof item?.label === "string" ? item.label.toLowerCase() : "";
    return wanted.has(id) || wanted.has(label);
  });
  if (!field) return "";
  if (Array.isArray(field.value)) return field.value.map((value) => text(value)).join(", ");
  return text(field.value);
}

async function executeLoopsTool(connection, workspaceId, arguments_) {
  if (connection.toolkitSlug !== TOOLKIT || !connection.connectedAccountId) {
    throw new DestinationSyncError("CONNECTION_INVALID");
  }
  const composio = getComposio();
  const tool = await composio.tools.getRawComposioToolBySlug(UPDATE_CONTACT);
  if (!tool || tool.slug !== UPDATE_CONTACT || !isSafeComposioTool(tool)) {
    throw new DestinationSyncError("ACTION_NOT_ALLOWED");
  }
  const session = await composio.sessions.create(workspaceId, {
    toolkits: [TOOLKIT],
    connectedAccounts: { [TOOLKIT]: connection.connectedAccountId },
    tools: { [TOOLKIT]: { enable: [UPDATE_CONTACT] } },
    tags: { disable: ["destructiveHint"] },
    manageConnections: false,
    sandbox: { enable: false },
  });
  let result;
  try {
    result = await session.execute(UPDATE_CONTACT, arguments_);
  } catch (error) {
    if ([401, 403].includes(error?.status ?? error?.statusCode))
      throw new DestinationSyncError("CONNECTION_INVALID");
    if (error?.status === 429 || error?.statusCode === 429)
      throw new DestinationSyncError("RATE_LIMITED", "Loops rate limit", { retryable: true });
    throw new DestinationSyncError("DELIVERY_UNCERTAIN", "Loops delivery outcome is uncertain");
  }
  if (result?.resultType === "failed") {
    const status = result.data?.statusCode ?? result.data?.status_code;
    if (status === 429)
      throw new DestinationSyncError("RATE_LIMITED", "Loops rate limit", { retryable: true });
    if ([401, 403].includes(status)) throw new DestinationSyncError("CONNECTION_INVALID");
    throw new DestinationSyncError("LOOPS_ACTION_FAILED");
  }
  if (result?.resultType !== "completed") throw new DestinationSyncError("ACTION_NOT_COMPLETED");
  return result;
}

export async function syncLoopsDestination({ db, destination, connection, event }) {
  if (event.type !== "signup.verified") {
    throw new DestinationSyncError("LOOPS_EVENT_UNSUPPORTED");
  }
  if (!event.sourceId) throw new DestinationSyncError("SOURCE_RECORD_REQUIRED");

  const signup = await db.signUp.findFirst({
    where: { id: event.sourceId, waitList: { workspaceId: destination.workspaceId } },
    select: {
      email: true,
      phone: true,
      customFields: true,
      marketingConsentAt: true,
      marketingUnsubscribedAt: true,
      utmSource: true,
      referralCode: true,
      points: true,
      rank: true,
      waitList: { select: { name: true, publicSlug: true } },
    },
  });
  if (!signup?.email) throw new DestinationSyncError("CONTACT_EMAIL_REQUIRED");

  const subscribed = Boolean(signup.marketingConsentAt && !signup.marketingUnsubscribedAt);
  if (!subscribed) return { skipped: true };

  const name = customFieldValue(signup.customFields, ["name", "full name", "first name"]);
  const { firstName, lastName } = splitName(name);
  const settings =
    destination.settings && typeof destination.settings === "object" ? destination.settings : {};
  const arguments_ = {
    email: text(signup.email, 320),
    ...(firstName ? { firstName } : {}),
    ...(lastName ? { lastName } : {}),
    ...(text(signup.phone) ? { phone: text(signup.phone, 40) } : {}),
    source: text(settings.source) || text(signup.waitList?.publicSlug) || "Waitlyze",
    subscribed: true,
    ...(text(settings.userGroup) || text(signup.waitList?.name)
      ? { userGroup: text(settings.userGroup) || text(signup.waitList?.name) }
      : {}),
    ...(settings.mailingLists && typeof settings.mailingLists === "object"
      ? { mailingLists: settings.mailingLists }
      : {}),
  };
  const result = await executeLoopsTool(connection, destination.workspaceId, arguments_);
  return {
    providerRecordId: result?.data?.id || result?.data?.userId || result?.data?.contactId || null,
  };
}
