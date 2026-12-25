import { canExposeSignup } from "../../billing/audience-visibility.mjs";
import { getComposio, isSafeComposioTool } from "../composio.mjs";
import { DestinationSyncError } from "../destination-errors.mjs";

export async function executeComposioDestinationTool({
  connection,
  workspaceId,
  toolSlug,
  arguments_,
}) {
  if (!connection?.toolkitSlug || !connection.connectedAccountId) {
    throw new DestinationSyncError("CONNECTION_INVALID");
  }
  const toolkit = connection.toolkitSlug;
  if (!toolSlug.startsWith(`${toolkit.toUpperCase()}_`)) {
    throw new DestinationSyncError("ACTION_TOOLKIT_MISMATCH");
  }
  const composio = getComposio();
  const tool = await composio.tools.getRawComposioToolBySlug(toolSlug);
  if (!tool || tool.slug !== toolSlug || !isSafeComposioTool(tool)) {
    throw new DestinationSyncError("ACTION_NOT_ALLOWED");
  }
  const session = await composio.sessions.create(workspaceId, {
    toolkits: [toolkit],
    connectedAccounts: { [toolkit]: connection.connectedAccountId },
    tools: { [toolkit]: { enable: [toolSlug] } },
    tags: { disable: ["destructiveHint"] },
    manageConnections: false,
    sandbox: { enable: false },
  });
  let result;
  try {
    result = await session.execute(toolSlug, arguments_);
  } catch (error) {
    if ([401, 403].includes(error?.status ?? error?.statusCode))
      throw new DestinationSyncError("CONNECTION_INVALID");
    if (error?.status === 429 || error?.statusCode === 429)
      throw new DestinationSyncError("RATE_LIMITED", "Provider rate limit", { retryable: true });
    throw new DestinationSyncError("DELIVERY_UNCERTAIN");
  }
  const status = result?.data?.statusCode ?? result?.data?.status_code;
  if (status === 429)
    throw new DestinationSyncError("RATE_LIMITED", "Provider rate limit", { retryable: true });
  if ([401, 403].includes(status)) throw new DestinationSyncError("CONNECTION_INVALID");
  if (result?.blockReason?.type === "response_blocked")
    throw new DestinationSyncError("DELIVERY_UNCERTAIN");
  if (result?.resultType !== "completed") throw new DestinationSyncError("ACTION_NOT_COMPLETED");
  return result;
}

export function providerRecordId(result) {
  return (
    result?.data?.id ||
    result?.data?.contactId ||
    result?.data?.userId ||
    result?.data?.subscriberId ||
    result?.data?.data?.id ||
    null
  );
}

export function contactParts(signup) {
  const fields = Array.isArray(signup?.customFields) ? signup.customFields : [];
  const item = fields.find((field) => {
    const id = String(field?.id || "").toLowerCase();
    const label = String(field?.label || "").toLowerCase();
    return (
      ["name", "full name", "first name", "firstname"].includes(id) ||
      ["name", "full name", "first name", "firstname"].includes(label)
    );
  });
  const fullName = typeof item?.value === "string" ? item.value.trim() : "";
  const [firstName, ...rest] = fullName.split(/\s+/).filter(Boolean);
  return { firstName: firstName || "", lastName: rest.join(" ") };
}

export async function loadConsentedSignup(
  db,
  destination,
  sourceId,
  eventType = "signup.verified",
) {
  if (!sourceId) throw new DestinationSyncError("SOURCE_RECORD_REQUIRED");
  const signup = await db.signUp.findFirst({
    where: { id: sourceId, waitList: { workspaceId: destination.workspaceId } },
    select: {
      email: true,
      phone: true,
      customFields: true,
      marketingConsentAt: true,
      marketingUnsubscribedAt: true,
      verifiedAt: true,
      freeAudienceVisible: true,
      waitList: { select: { id: true, name: true, publicSlug: true } },
    },
  });
  if (!signup?.email) throw new DestinationSyncError("CONTACT_EMAIL_REQUIRED");
  if (!(await canExposeSignup(db, signup.waitList.id, sourceId))) {
    return { skipped: true, reason: "FREE_AUDIENCE_HIDDEN" };
  }
  if (eventType === "referral.completed" && !signup.verifiedAt) {
    return { skipped: true, reason: "REFERRER_UNVERIFIED" };
  }
  if (!signup.marketingConsentAt || signup.marketingUnsubscribedAt) return { skipped: true };
  return signup;
}
