import { getWorkspaceEntitlements } from "../billing/plans.mjs";
import { resolveEmailSender } from "../email/sender-resolution.mjs";
import { publicationSnapshot } from "../forms/publication-snapshot.mjs";
import { isTurnstileConfigured } from "../security/turnstile.mjs";
import { sanitizeLegacySnapshotForRead, templateSnapshotSchema } from "../templates/catalog.mjs";
import { AccessError, campaignScope } from "../workspaces/service.mjs";
import { requiresDoubleOptIn } from "./form-rules.mjs";
import { reviewLogic } from "./logic-review.mjs";

export class PublicationConflict extends Error {
  constructor(message = "The page changed before this action completed.") {
    super(message);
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

// Turnstile configuration is deployment-scoped. The public site key is
// injected into each hosted form at render time; drafts must not duplicate or
// freeze an environment-specific key.
const assertTurnstileConfigured = (snapshot) => {
  const parsed =
    snapshot && typeof snapshot === "object" && "form" in snapshot
      ? snapshot
      : templateSnapshotSchema.safeParse(snapshot);
  const form = parsed?.success === true ? parsed.data.form : parsed?.form;
  if (!form || form.requireTurnstile !== true) return;
  if (!isTurnstileConfigured()) {
    throw new PublicationConflict(
      "Bot protection is on, but Turnstile isn't set up on this server yet. Turn it off, or ask your admin to configure Turnstile first.",
    );
  }
};

const adminScope = (actorId, waitListId, workspaceId) => ({
  id: waitListId,
  ...campaignScope(actorId, "publishCampaign", workspaceId),
});

import { isUniqueConstraintError } from "../db/sqlite-helpers.mjs";

export async function publishCampaign(db, actorId, workspaceId, waitListId, expectedRevision) {
  const where = adminScope(actorId, waitListId, workspaceId);
  const page = await db.waitList.findFirst({
    where,
    select: {
      id: true,
      workspaceId: true,
      status: true,
      templateSnapshot: true,
      templateRevision: true,
      publishedRevision: true,
    },
  });
  if (!page) throw new AccessError();
  if (page.templateSnapshot == null)
    throw new PublicationConflict("Save the page once before publishing it.");
  if (page.templateRevision !== expectedRevision) throw new PublicationConflict();
  let snapshot = templateSnapshotSchema.parse(page.templateSnapshot);
  const entitlements = await getWorkspaceEntitlements(db, page.workspaceId);
  if (!entitlements.removeBranding && snapshot.brand.showPoweredBy === false)
    snapshot = { ...snapshot, brand: { ...snapshot.brand, showPoweredBy: true } };
  const issue = reviewLogic(snapshot.form).find((issue) => issue.blocking);
  if (issue) throw new PublicationConflict(issue.message);
  assertTurnstileConfigured(snapshot);
  if (requiresDoubleOptIn(snapshot.form)) {
    await resolveEmailSender(db, { workspaceId: page.workspaceId, waitListId });
  }
  if (page.status === "PUBLISHED" && page.publishedRevision) {
    const current = await db.waitListPublicationRevision.findUnique({
      where: { waitListId_revision: { waitListId, revision: page.publishedRevision } },
      select: { templateRevision: true, snapshot: true },
    });
    if (current?.templateRevision === page.templateRevision)
      return { revision: page.publishedRevision, unchanged: true };
  }
  const latest = await db.waitListPublicationRevision.findFirst({
    where: { waitListId },
    orderBy: { revision: "desc" },
    select: { revision: true },
  });
  const revision = (latest?.revision || 0) + 1;
  let created;
  try {
    created = await db.waitListPublicationRevision.create({
      data: {
        waitListId,
        revision,
        templateRevision: page.templateRevision,
        snapshot: publicationSnapshot(snapshot),
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) throw new PublicationConflict();
    throw error;
  }
  const changed = await db.waitList.updateMany({
    where: {
      ...where,
      templateRevision: expectedRevision,
      status: page.status,
      publishedRevision: page.publishedRevision,
    },
    data: {
      status: "PUBLISHED",
      publishedRevision: revision,
      publishedTemplateRevision: page.templateRevision,
    },
  });
  if (changed.count !== 1) {
    await db.waitListPublicationRevision.delete({ where: { id: created.id } }).catch(() => {});
    throw new PublicationConflict();
  }
  return { revision: created.revision, unchanged: false };
}

export async function pauseCampaign(db, actorId, workspaceId, waitListId) {
  const where = {
    ...adminScope(actorId, waitListId, workspaceId),
    status: "PUBLISHED",
    publishedRevision: { not: null },
  };
  const changed = await db.waitList.updateMany({ where, data: { status: "PAUSED" } });
  if (changed.count !== 1)
    throw new PublicationConflict("This waitlist is not currently published.");
  return { paused: true };
}

export async function rollbackCampaign(db, actorId, workspaceId, waitListId) {
  const where = adminScope(actorId, waitListId, workspaceId);
  const page = await db.waitList.findFirst({
    where,
    select: {
      id: true,
      workspaceId: true,
      status: true,
      publishedRevision: true,
      templateRevision: true,
      templateSnapshot: true,
    },
  });
  if (!page || !page.publishedRevision) throw new AccessError();
  const previous = await db.waitListPublicationRevision.findFirst({
    where: { waitListId, revision: { lt: page.publishedRevision } },
    orderBy: { revision: "desc" },
    select: { revision: true, templateRevision: true, snapshot: true },
  });
  if (!previous) throw new PublicationConflict("There is no earlier published version to restore.");
  let restoredSnapshot = templateSnapshotSchema.parse(
    sanitizeLegacySnapshotForRead(previous.snapshot),
  );
  const entitlements = await getWorkspaceEntitlements(db, page.workspaceId);
  if (!entitlements.removeBranding && restoredSnapshot.brand.showPoweredBy === false)
    restoredSnapshot = {
      ...restoredSnapshot,
      brand: { ...restoredSnapshot.brand, showPoweredBy: true },
    };
  assertTurnstileConfigured(restoredSnapshot);
  if (requiresDoubleOptIn(restoredSnapshot.form))
    await resolveEmailSender(db, { workspaceId: page.workspaceId, waitListId });
  const restoreDraft = !sameSnapshot(page.templateSnapshot, restoredSnapshot);
  const nextTemplateRevision = page.templateRevision + (restoreDraft ? 1 : 0);
  if (restoreDraft) {
    try {
      await db.waitListRevision.create({
        data: { waitListId, revision: page.templateRevision, snapshot: page.templateSnapshot },
      });
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;
    }
  }
  const latest = await db.waitListPublicationRevision.findFirst({
    where: { waitListId },
    orderBy: { revision: "desc" },
    select: { revision: true },
  });
  let restoredPublication;
  try {
    restoredPublication = await db.waitListPublicationRevision.create({
      data: {
        waitListId,
        revision: (latest?.revision || 0) + 1,
        templateRevision: nextTemplateRevision,
        snapshot: publicationSnapshot(restoredSnapshot),
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) throw new PublicationConflict();
    throw error;
  }
  const updated = await db.waitList.updateMany({
    where: {
      ...where,
      status: page.status,
      publishedRevision: page.publishedRevision,
      templateRevision: page.templateRevision,
    },
    data: {
      status: page.status === "PAUSED" ? "PAUSED" : "PUBLISHED",
      publishedRevision: restoredPublication.revision,
      publishedTemplateRevision: nextTemplateRevision,
      ...(restoreDraft
        ? { templateSnapshot: restoredSnapshot, templateRevision: nextTemplateRevision }
        : {}),
    },
  });
  if (updated.count !== 1) {
    await db.waitListPublicationRevision
      .delete({ where: { id: restoredPublication.id } })
      .catch(() => {});
    throw new PublicationConflict();
  }
  return {
    revision: restoredPublication.revision,
    templateRevision: nextTemplateRevision,
    snapshot: restoredSnapshot,
  };
}
