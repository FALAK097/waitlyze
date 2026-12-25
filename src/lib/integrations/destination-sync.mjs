import { syncLoopsDestination } from "./destination-adapters/loops.mjs";
import {
  syncAttioDestination,
  syncAirtableDestination,
  syncGoogleSheetsDestination,
  syncHubSpotDestination,
  syncKitDestination,
  syncNotionDestination,
  syncResendDestination,
} from "./destination-adapters/providers.mjs";
import { DestinationSyncError } from "./destination-errors.mjs";

export { DestinationSyncError } from "./destination-errors.mjs";

/**
 * Provider-neutral destination sync primitives.
 *
 * Composio connections authenticate the provider, but adapters own the
 * provider-specific action and response shape. This module owns the durable
 * event contract and idempotency boundary so a provider outage never blocks a
 * public signup or form submission.
 */

export const DESTINATION_SYNC_EVENT = "DESTINATION_SYNC_REQUESTED";
export const DESTINATION_RECONCILE_EVENT = "DESTINATION_SYNC_RECONCILE_REQUESTED";

export const DESTINATION_EVENTS = Object.freeze([
  "signup.created",
  "signup.verified",
  "signup.updated",
  "signup.unsubscribed",
  "form.response.created",
  "form.response.updated",
  "referral.completed",
  "reward.unlocked",
  "waitlist.milestone.reached",
]);

const adapters = new Map();
const MAX_EVENT_KEY_LENGTH = 180;
const MAX_PAYLOAD_BYTES = 64 * 1024;

export function registerDestinationAdapter(provider, adapter) {
  if (typeof provider !== "string" || !/^[a-z0-9_-]{2,80}$/.test(provider)) {
    throw new TypeError("Destination provider must be a normalized slug.");
  }
  if (!adapter || typeof adapter.sync !== "function") {
    throw new TypeError("Destination adapters must implement sync().");
  }
  adapters.set(provider, Object.freeze({ ...adapter, provider }));
  return adapters.get(provider);
}

export function getDestinationAdapter(provider) {
  return adapters.get(provider) || null;
}

function registerBuiltInAdapters() {
  // Lazy registration keeps the provider adapter isolated from the queue
  // contract and makes adding a new provider a self-contained change.
  if (!adapters.has("loops_so")) {
    registerDestinationAdapter("loops_so", { sync: syncLoopsDestination });
  }
  const builtIns = {
    resend: syncResendDestination,
    hubspot: syncHubSpotDestination,
    kit: syncKitDestination,
    attio: syncAttioDestination,
    googlesheets: syncGoogleSheetsDestination,
    airtable: syncAirtableDestination,
    notion: syncNotionDestination,
  };
  for (const [provider, sync] of Object.entries(builtIns)) {
    if (!adapters.has(provider)) registerDestinationAdapter(provider, { sync });
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function assertEvent(eventType, eventKey, workspaceId) {
  if (!workspaceId || typeof workspaceId !== "string") {
    throw new DestinationSyncError("WORKSPACE_REQUIRED");
  }
  if (!DESTINATION_EVENTS.includes(eventType)) {
    throw new DestinationSyncError("DESTINATION_EVENT_UNSUPPORTED");
  }
  if (
    typeof eventKey !== "string" ||
    eventKey.length === 0 ||
    eventKey.length > MAX_EVENT_KEY_LENGTH ||
    /[\r\n]/.test(eventKey)
  ) {
    throw new DestinationSyncError("DESTINATION_EVENT_KEY_INVALID");
  }
}

function validatePayload(payload) {
  if (payload === undefined) return {};
  if (!isPlainObject(payload)) throw new DestinationSyncError("DESTINATION_PAYLOAD_INVALID");
  let serialized;
  try {
    serialized = JSON.stringify(payload);
  } catch {
    throw new DestinationSyncError("DESTINATION_PAYLOAD_INVALID");
  }
  if (serialized.length > MAX_PAYLOAD_BYTES) {
    throw new DestinationSyncError("DESTINATION_PAYLOAD_TOO_LARGE");
  }
  return payload;
}

function configuredForEvent(destination, eventType) {
  const eventTypes = Array.isArray(destination.eventTypes) ? destination.eventTypes : [];
  return eventTypes.includes(eventType);
}

/**
 * Queue one outbox event per active destination. The unique destination/event
 * key makes this safe to call from retrying request paths and background jobs.
 */
export async function queueDestinationSync(
  db,
  { workspaceId, eventType, eventKey, sourceId = null, payload = {} },
) {
  assertEvent(eventType, eventKey, workspaceId);
  const safePayload = validatePayload(payload);
  const destinations = await db.integrationDestination.findMany({
    where: {
      workspaceId,
      status: "ACTIVE",
      connection: { status: "ACTIVE" },
    },
    select: { id: true, eventTypes: true },
  });
  const eligible = destinations.filter((destination) => configuredForEvent(destination, eventType));
  let queued = 0;

  for (const destination of eligible) {
    const scopedEventKey = `destination:${destination.id}:${eventKey}`.slice(
      0,
      `destination:${destination.id}:`.length + MAX_EVENT_KEY_LENGTH,
    );
    try {
      await db.$transaction([
        db.integrationDelivery.create({
          data: {
            destinationId: destination.id,
            eventKey,
            eventType,
            sourceId,
          },
        }),
        db.outboxEvent.create({
          data: {
            eventKey: scopedEventKey,
            type: DESTINATION_SYNC_EVENT,
            payload: {
              destinationId: destination.id,
              eventKey,
              eventType,
              sourceId,
              data: safePayload,
            },
          },
        }),
      ]);
      queued += 1;
    } catch (error) {
      // A duplicate is the expected result when the caller retries after the
      // first transaction committed. Other database errors must surface.
      if (error?.code === "P2002" || error?.code === "SQLITE_CONSTRAINT_UNIQUE") continue;
      throw error;
    }
  }
  return { queued, eligible: eligible.length };
}

/**
 * Persist a small, retryable intent before any best-effort destination fan-out.
 * The worker can replay the normalized event after a transient database or
 * connection failure without requiring the user to verify twice.
 */
export async function queueDestinationReconciliation(
  db,
  { waitListId, signupId, now = new Date() },
) {
  if (!waitListId || !signupId) return;
  await db.outboxEvent
    .create({
      data: {
        eventKey: `destination.reconcile:${signupId}`,
        type: DESTINATION_RECONCILE_EVENT,
        waitListId,
        availableAt: now,
        payload: { waitListId, signupId },
      },
    })
    .catch((error) => {
      if (error?.code !== "P2002" && error?.code !== "SQLITE_CONSTRAINT_UNIQUE") throw error;
    });
}

export async function deliverDestinationSync(db, event, now = new Date()) {
  const payload = isPlainObject(event?.payload) ? event.payload : {};
  const destinationId = typeof payload.destinationId === "string" ? payload.destinationId : "";
  if (!destinationId) return { ok: false, errorCode: "DESTINATION_NOT_AVAILABLE" };

  let destination;
  try {
    destination = await db.integrationDestination.findFirst({
      where: {
        id: destinationId,
        status: "ACTIVE",
        connection: { status: "ACTIVE" },
      },
      include: { connection: true },
    });
  } catch {
    return { ok: false, errorCode: "DESTINATION_PREFLIGHT_FAILED", retryable: true };
  }
  if (!destination) {
    return { ok: false, errorCode: "DESTINATION_NOT_AVAILABLE" };
  }

  const adapter = getDestinationAdapter(destination.provider);
  if (!adapter) registerBuiltInAdapters();
  const resolvedAdapter = getDestinationAdapter(destination.provider);
  if (!resolvedAdapter) {
    return { ok: false, errorCode: "DESTINATION_ADAPTER_NOT_CONFIGURED" };
  }

  try {
    const result = await resolvedAdapter.sync({
      db,
      destination,
      connection: destination.connection,
      event: {
        key: payload.eventKey,
        type: payload.eventType,
        sourceId: payload.sourceId || null,
        data: payload.data || {},
      },
      now,
    });
    return {
      ok: result?.skipped !== true,
      skipped: result?.skipped === true,
      providerRecordId:
        typeof result?.providerRecordId === "string" ? result.providerRecordId : null,
      errorCode:
        result?.skipped === true
          ? result.reason === "FREE_AUDIENCE_HIDDEN"
            ? "FREE_AUDIENCE_HIDDEN"
            : result.reason === "REFERRER_UNVERIFIED"
              ? "REFERRER_UNVERIFIED"
              : "SKIPPED_NO_MARKETING_CONSENT"
          : null,
    };
  } catch (error) {
    return {
      ok: false,
      errorCode: error?.code || "DESTINATION_SYNC_FAILED",
      retryable: error?.retryable === true,
    };
  }
}
