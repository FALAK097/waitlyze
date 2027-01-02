import { z } from "zod";

import { getWorkspaceEntitlements, requireCapacity } from "../billing/plans.mjs";
import { isUniqueConstraintError } from "../db/sqlite-helpers.mjs";
import { snapshotTemplate } from "../templates/catalog.mjs";
import { TEMPLATE_IDS, templateKind } from "../templates/gallery.mjs";
import { applyBlueprintToSnapshot } from "../tools/blueprint.mjs";
import { campaignScope, createWorkspaceService } from "../workspaces/service.mjs";

export const RESERVED_WAITLIST_SLUGS = new Set([
  "admin",
  "api",
  "app",
  "demo",
  "docs",
  "features",
  "form-builder",
  "forms",
  "glossary",
  "help",
  "login",
  "new",
  "pricing",
  "projects",
  "settings",
  "status",
  "support",
  "templates",
  "tools",
  "use-cases",
  "verify",
  "waitlist-software",
  "waitlists",
]);

const PRESENTATION_MAP = {
  landing: "LANDING_PAGE",
  classic: "CLASSIC_FORM",
  multistep: "MULTI_STEP",
  conversational: "CONVERSATIONAL",
};

const DB_TO_FORM_PRESENTATION = {
  LANDING_PAGE: "landing",
  CLASSIC_FORM: "classic",
  MULTI_STEP: "multistep",
  CONVERSATIONAL: "conversational",
};

const POLICY_MAP = {
  unique_email: "UNIQUE_EMAIL",
  allow_multiple: "ALLOW_MULTIPLE",
  anonymous: "ANONYMOUS_ALLOWED",
};

export const draftInputSchema = z.strictObject({
  name: z.string().trim().min(1, "Give your project a name.").max(120),
  description: z.string().trim().max(600).default(""),
  publicSlug: z
    .string()
    .min(3)
    .max(48)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.")
    .refine((slug) => !RESERVED_WAITLIST_SLUGS.has(slug), "This address is reserved."),
  templateId: z.enum(TEMPLATE_IDS).default("simple"),
  kind: z.enum(["WAITLIST", "FORM"]).optional(),
  presentationMode: z
    .enum(["LANDING_PAGE", "CLASSIC_FORM", "MULTI_STEP", "CONVERSATIONAL"])
    .optional(),
  submissionPolicy: z.enum(["UNIQUE_EMAIL", "ALLOW_MULTIPLE", "ANONYMOUS_ALLOWED"]).optional(),
  showReferrals: z.boolean().optional(),
  sendEmailsToSubscribers: z.boolean().default(true),
  creationKey: z.uuid(),
  id: z.string().min(8).max(64).optional(),
});

export class DraftCreationError extends Error {
  constructor(message, field) {
    super(message);
    this.field = field;
  }
}

function sameRequest(record, input, actorId) {
  return (
    record.userId === actorId &&
    record.name === input.name &&
    record.description === input.description &&
    record.publicSlug === input.publicSlug &&
    record.templateSnapshot?.templateId === input.templateId &&
    (record.kind || "WAITLIST") === input.kind &&
    (record.showReferrals ?? false) === input.showReferrals &&
    (record.sendEmailsToSubscribers ?? false) === input.sendEmailsToSubscribers
  );
}

// The browser supplies a starter ID; it cannot supply a raw snapshot, owner or workspace.
// An optional server-loaded ToolBlueprint may safely patch the starter snapshot.
export async function createDraft(db, actorId, workspaceId, rawInput, options = {}) {
  const input = draftInputSchema.parse(rawInput);
  const blueprintPayload = options?.blueprint?.payload || null;
  const resolvedKind = input.kind || templateKind(input.templateId);
  const baseSnapshot = options.copy ?? snapshotTemplate(input.templateId);
  let snapshot = blueprintPayload
    ? applyBlueprintToSnapshot(baseSnapshot, blueprintPayload)
    : baseSnapshot;

  if (
    resolvedKind === "WAITLIST" &&
    input.templateId === "blank" &&
    !options.copy &&
    !blueprintPayload &&
    input.name
  ) {
    snapshot = {
      ...snapshot,
      sections: Array.isArray(snapshot.sections)
        ? snapshot.sections.map((section) =>
            section?.type === "hero" ? { ...section, heading: input.name.slice(0, 140) } : section,
          )
        : snapshot.sections,
    };
  }

  if (options.importedForm && resolvedKind === "FORM") {
    snapshot = { ...snapshot, form: options.importedForm };
    const thanks = options.useImportedThanks && snapshot.form.endingScreens[0];
    if (thanks) {
      snapshot.statusPage = {
        ...snapshot.statusPage,
        heading: thanks.title.slice(0, 120),
        body: thanks.body.slice(0, 500),
      };
      snapshot.form = { ...snapshot.form, endingScreens: [] };
    }
  }
  const presentationMode =
    input.presentationMode ||
    (resolvedKind === "FORM"
      ? PRESENTATION_MAP[snapshot.form?.presentationMode] || "CONVERSATIONAL"
      : "LANDING_PAGE");

  const submissionPolicy =
    input.submissionPolicy || POLICY_MAP[snapshot.form?.submissionPolicy] || "UNIQUE_EMAIL";

  if (resolvedKind === "FORM" && !options.copy) {
    const formPresentation = DB_TO_FORM_PRESENTATION[presentationMode] || "conversational";
    snapshot = {
      ...snapshot,
      form: {
        ...snapshot.form,
        presentationMode: formPresentation,
        layout: "stacked",
        verification: options.importedForm?.verification ?? false,
        doubleOptIn: options.importedForm?.doubleOptIn ?? false,
      },
    };
  }

  const fraudMode =
    (options.copy ? options.copyFraudMode : blueprintPayload?.fraudMode) === "STRICT"
      ? "STRICT"
      : "STANDARD";
  const showReferrals =
    typeof blueprintPayload?.showReferrals === "boolean"
      ? blueprintPayload.showReferrals
      : typeof input.showReferrals === "boolean"
        ? input.showReferrals
        : resolvedKind === "WAITLIST";
  const sendEmailsToSubscribers =
    typeof blueprintPayload?.sendEmailsToSubscribers === "boolean"
      ? blueprintPayload.sendEmailsToSubscribers
      : input.sendEmailsToSubscribers;

  const effectiveInput = {
    ...input,
    kind: resolvedKind,
    showReferrals,
    sendEmailsToSubscribers,
  };
  await createWorkspaceService(db).requireAccess(actorId, workspaceId, "editCampaign");

  const existing = await db.waitList.findFirst({
    where: {
      creationKey: input.creationKey,
      ...campaignScope(actorId, "editCampaign", workspaceId),
    },
  });
  if (existing) {
    if (
      !sameRequest(existing, effectiveInput, actorId) ||
      (options.creationRequestHash && existing.creationRequestHash !== options.creationRequestHash)
    ) {
      throw new DraftCreationError("This creation request has changed. Start a new project.");
    }
    return existing;
  }

  const [entitlements, usedCount] = await Promise.all([
    getWorkspaceEntitlements(db, workspaceId),
    db.waitList.count({ where: { workspaceId, kind: resolvedKind } }),
  ]);
  const feature = resolvedKind === "FORM" ? "forms" : "waitlists";
  const noun = resolvedKind === "FORM" ? "form" : "waitlist";
  const limit = entitlements[feature];
  requireCapacity({
    entitlements,
    feature,
    used: usedCount,
    message: `The Free plan includes ${limit} ${noun}${limit === 1 ? "" : "s"} per workspace (1 waitlist and 3 forms total). Upgrade to Pro for unlimited waitlists and forms.`,
  });

  if (
    await db.waitList.findUnique({
      where: { publicSlug: input.publicSlug },
      select: { id: true },
    })
  ) {
    throw new DraftCreationError("This address is taken. Choose another.", "publicSlug");
  }

  const lifecycle = snapshot.form?.lifecycle || {};
  const opensAt = lifecycle.opensAt ? new Date(lifecycle.opensAt) : null;
  const closesAt = lifecycle.closesAt ? new Date(lifecycle.closesAt) : null;

  try {
    return await db.waitList.create({
      data: {
        ...(input.id ? { id: input.id } : {}),
        name: input.name,
        description: input.description,
        publicSlug: input.publicSlug,
        creationKey: input.creationKey,
        creationRequestHash: options.creationRequestHash ?? null,
        kind: resolvedKind,
        presentationMode,
        submissionPolicy,
        maxSubmissions: lifecycle.maxSubmissions ?? null,
        opensAt: opensAt && !Number.isNaN(opensAt.valueOf()) ? opensAt : null,
        closesAt: closesAt && !Number.isNaN(closesAt.valueOf()) ? closesAt : null,
        overflowMode: lifecycle.overflowMode === "waitlist" ? "WAITLIST" : "CLOSE",
        templateSnapshot: snapshot,
        showReferrals,
        sendEmailsToSubscribers,
        fraudMode,
        userId: actorId,
        workspaceId,
        status: "DRAFT",
        showSocialProof: false,
        showLogo: false,
        buttonColor: blueprintPayload?.brandPatch?.buttonColor || "#C6FE1E",
        buttonBorder: blueprintPayload?.brandPatch?.buttonColor || "#C6FE1E",
        buttonTextColor: blueprintPayload?.brandPatch?.buttonTextColor || "#00160D",
      },
    });
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    const raced = await db.waitList.findFirst({
      where: {
        creationKey: input.creationKey,
        ...campaignScope(actorId, "editCampaign", workspaceId),
      },
    });
    if (raced) {
      if (
        !sameRequest(raced, effectiveInput, actorId) ||
        (options.creationRequestHash && raced.creationRequestHash !== options.creationRequestHash)
      ) {
        throw new DraftCreationError("This creation request has changed. Start a new project.");
      }
      return raced;
    }
    throw new DraftCreationError("This address was just claimed. Choose another.", "publicSlug");
  }
}
