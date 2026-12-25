/**
 * Provider-neutral destination sync primitives.
 *
 * Composio connections authenticate the provider, but adapters own the
 * provider-specific action and response shape. This module owns the durable
 * event contract and idempotency boundary so a provider outage never blocks a
 * public signup or form submission.
 */

export const DESTINATION_SYNC_EVENT = "DESTINATION_SYNC_REQUESTED";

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

export class DestinationSyncError extends Error {
  constructor(code, message = code, { retryable = false } = {}) {
    super(message);
    this.name = "DestinationSyncError";
    this.code = code;
    this.retryable = retryable;
  }
}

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

export async function deliverDestinationSync(db, event, now = new Date()) {
  const payload = isPlainObject(event?.payload) ? event.payload : {};
  const destinationId = typeof payload.destinationId === "string" ? payload.destinationId : "";
  if (!destinationId) return { ok: false, errorCode: "DESTINATION_NOT_AVAILABLE" };

  const destination = await db.integrationDestination.findFirst({
    where: {
      id: destinationId,
      status: "ACTIVE",
      connection: { status: "ACTIVE" },
    },
    include: { connection: true },
  });
  if (!destination) {
    return { ok: false, errorCode: "DESTINATION_NOT_AVAILABLE" };
  }

  const adapter = getDestinationAdapter(destination.provider);
  if (!adapter) {
    return { ok: false, errorCode: "DESTINATION_ADAPTER_NOT_CONFIGURED" };
  }

  try {
    const result = await adapter.sync({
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
      ok: true,
      providerRecordId:
        typeof result?.providerRecordId === "string" ? result.providerRecordId : null,
    };
  } catch (error) {
    return {
      ok: false,
      errorCode: error?.code || "DESTINATION_SYNC_FAILED",
      retryable: error?.retryable === true,
    };
  }
}
