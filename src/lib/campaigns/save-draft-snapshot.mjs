import { getWorkspaceEntitlements } from "../billing/plans.mjs";
import { templateSnapshotSchema } from "../templates/catalog.mjs";
import { AccessError, campaignScope } from "../workspaces/service.mjs";

export class DraftRevisionConflict extends Error {
  constructor(current) {
    super("A newer page version was saved in another session.");
    this.current = current;
  }
}

const canonical = (value) =>
  Array.isArray(value)
    ? value.map(canonical)
    : value && typeof value === "object"
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, canonical(value[key])]),
        )
      : value;
const sameSnapshot = (left, right) =>
  JSON.stringify(canonical(left)) === JSON.stringify(canonical(right));

const scopedPage = (actorId, waitListId, workspaceId) => ({
  id: waitListId,
  status: { in: ["DRAFT", "PUBLISHED", "PAUSED"] },
  ...campaignScope(actorId, "editCampaign", workspaceId),
});

export async function saveDraftSnapshot(...args) {
  return persistSnapshot(false, ...args);
}

// Only an explicit replacement action may overwrite an unreadable stored record.
export async function replaceInvalidDraftSnapshot(...args) {
  return persistSnapshot(true, ...args);
}

import { isUniqueConstraintError } from "../db/sqlite-helpers.mjs";

async function persistSnapshot(
  replaceInvalid,
  db,
  actorId,
  workspaceId,
  waitListId,
  expectedRevision,
  rawSnapshot,
) {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1)
    throw new Error("Invalid page version.");
  let snapshot = templateSnapshotSchema.parse(rawSnapshot);

  const where = scopedPage(actorId, waitListId, workspaceId);
  const current = await db.waitList.findFirst({
    where,
    select: { id: true, templateRevision: true, templateSnapshot: true },
  });
  if (!current) throw new AccessError();
  const entitlements = await getWorkspaceEntitlements(db, workspaceId);
  if (!entitlements.removeBranding && snapshot.brand.showPoweredBy === false) {
    snapshot = { ...snapshot, brand: { ...snapshot.brand, showPoweredBy: true } };
  }
  // A missing snapshot means the page was never authored, not that it is unreadable.
  const stored =
    current.templateSnapshot == null
      ? null
      : templateSnapshotSchema.safeParse(current.templateSnapshot);
  if (replaceInvalid) {
    if (!stored || stored.success)
      throw new Error("This page no longer needs replacing. Reload before editing it.");
  } else if (stored && !stored.success) {
    throw stored.error;
  }
  if (current.templateRevision !== expectedRevision) throw new DraftRevisionConflict(current);
  if (sameSnapshot(current.templateSnapshot, snapshot)) {
    return {
      revision: current.templateRevision,
      snapshot: current.templateSnapshot,
      unchanged: true,
    };
  }
  const PRESENTATION_MAP = {
    landing: "LANDING_PAGE",
    classic: "CLASSIC_FORM",
    multistep: "MULTI_STEP",
    conversational: "CONVERSATIONAL",
  };
  const POLICY_MAP = {
    unique_email: "UNIQUE_EMAIL",
    allow_multiple: "ALLOW_MULTIPLE",
    anonymous: "ANONYMOUS_ALLOWED",
  };
  const formPresentation = PRESENTATION_MAP[snapshot.form?.presentationMode];
  const formPolicy = POLICY_MAP[snapshot.form?.submissionPolicy];
  const lifecycle = snapshot.form?.lifecycle || {};
  const opensAt = lifecycle.opensAt ? new Date(lifecycle.opensAt) : null;
  const closesAt = lifecycle.closesAt ? new Date(lifecycle.closesAt) : null;

  const updated = await db.waitList.updateMany({
    where: { ...where, templateRevision: expectedRevision },
    data: {
      templateSnapshot: snapshot,
      templateRevision: { increment: 1 },
      ...(formPresentation ? { presentationMode: formPresentation } : {}),
      ...(formPolicy ? { submissionPolicy: formPolicy } : {}),
      maxSubmissions: lifecycle.maxSubmissions ?? null,
      opensAt: opensAt && !Number.isNaN(opensAt.valueOf()) ? opensAt : null,
      closesAt: closesAt && !Number.isNaN(closesAt.valueOf()) ? closesAt : null,
      overflowMode: lifecycle.overflowMode === "waitlist" ? "WAITLIST" : "CLOSE",
    },
  });
  if (updated.count !== 1) {
    const latest = await db.waitList.findFirst({
      where,
      select: { id: true, templateRevision: true, templateSnapshot: true },
    });
    if (!latest) throw new AccessError();
    throw new DraftRevisionConflict(latest);
  }
  if (stored) {
    try {
      await db.waitListRevision.create({
        data: { waitListId, revision: expectedRevision, snapshot: current.templateSnapshot },
      });
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;
    }
  }
  await db.waitListRevision.deleteMany({
    where: { waitListId, revision: { lt: Math.max(1, expectedRevision - 48) } },
  });
  return { revision: expectedRevision + 1, snapshot, unchanged: false };
}
