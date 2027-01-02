"use server";

import { cookies } from "next/headers";
import { ZodError } from "zod";

import { WorkspacePlanError } from "@/lib/billing/plans.mjs";
import {
  createDraft,
  DraftCreationError,
  RESERVED_WAITLIST_SLUGS,
} from "@/lib/campaigns/create-draft.mjs";
import { inspectImport } from "@/lib/forms/portable.mjs";
import { captureServerException } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma";
import { templateSnapshotSchema } from "@/lib/templates/catalog.mjs";
import { isTemplateId } from "@/lib/templates/gallery.mjs";
import {
  BLUEPRINT_COOKIE_NAME,
  claimToolBlueprint,
  getActiveToolBlueprint,
} from "@/lib/tools/blueprint.mjs";
import { AUDIT_ACTIONS, recordAuditEvent } from "@/lib/workspaces/audit.mjs";
import { requireAuth } from "@/lib/workspaces/authorize";
import { currentWorkspace } from "@/lib/workspaces/current";
import { campaignScope } from "@/lib/workspaces/service.mjs";

export async function cloneProject(id) {
  await requireAuth();
  const { user, workspace } = await currentWorkspace();
  if (!user?.id || !workspace?.id || typeof id !== "string")
    return { ok: false, message: "Project unavailable." };
  const source = await prisma.waitList.findFirst({
    where: { id, ...campaignScope(user.id, "editCampaign", workspace.id) },
    select: {
      name: true,
      kind: true,
      description: true,
      publicSlug: true,
      templateSnapshot: true,
      showReferrals: true,
      sendEmailsToSubscribers: true,
      fraudMode: true,
    },
  });
  const parsed = templateSnapshotSchema.safeParse(source?.templateSnapshot);
  if (!parsed.success)
    return { ok: false, message: "Open and save the project before cloning it." };
  const snapshot = parsed.data;
  snapshot.form.notifyEmails = [];
  const creationKey = crypto.randomUUID();
  const slug = (source.publicSlug || "project").slice(0, 34).replace(/-+$/, "");
  return saveNewDraft(
    {
      name: ("Copy of " + source.name).slice(0, 120),
      description: source.description || "",
      kind: source.kind,
      showReferrals: source.showReferrals,
      templateId: snapshot.templateId,
      publicSlug: slug + "-copy-" + creationKey.slice(0, 8),
      creationKey,
    },
    {
      snapshot,
      workspaceId: workspace.id,
      fraudMode: source.fraudMode,
      sendEmailsToSubscribers: source.sendEmailsToSubscribers,
    },
  );
}

export async function createWaitlistDraft(input) {
  return saveNewDraft(input);
}

async function saveNewDraft(
  {
    name,
    description = "",
    publicSlug,
    creationKey,
    templateId,
    blueprintId = null,
    showReferrals,
    kind,
    presentationMode,
    importSource,
    source = "dialog",
    expectedWorkspaceId,
  },
  copy,
) {
  try {
    const creationSource = source === "onboarding" ? "onboarding" : "dialog";
    await requireAuth();
    const { user, workspace } = await currentWorkspace();
    if (!user?.id || !workspace?.id) {
      return { ok: false, message: "Sign in to continue." };
    }
    if (
      (creationSource === "onboarding" || expectedWorkspaceId !== undefined) &&
      expectedWorkspaceId !== workspace.id
    ) {
      return {
        ok: false,
        code: "WORKSPACE_CHANGED",
        message: "Your active workspace changed in another tab. Refresh this page to continue.",
      };
    }
    if (copy && copy.workspaceId !== workspace.id)
      return { ok: false, message: "Workspace changed. Try again." };
    const imported = importSource ? inspectImport(importSource.format, importSource.source) : null;
    if (
      imported &&
      (!imported.valid || kind !== "FORM" || blueprintId || templateId !== "form-blank")
    )
      return { ok: false, message: imported.errors[0] || "Choose a blank form to import." };
    const existingDraft = creationKey
      ? await prisma.waitList.findFirst({
          where: { creationKey, workspaceId: workspace.id },
          select: { id: true },
        })
      : null;

    let blueprint = blueprintId ? await getActiveToolBlueprint(prisma, blueprintId, user.id) : null;
    let blueprintClaimed = Boolean(
      blueprint?.claimedByUserId === user.id &&
      blueprint.claimedCreationKey === creationKey &&
      blueprint.claimedWaitlistId,
    );
    let claimedWaitListId = blueprintClaimed ? blueprint.claimedWaitlistId : null;
    if (blueprintId && !blueprint) {
      let existingBlueprint = await prisma.toolBlueprint.findUnique({ where: { id: blueprintId } });
      let claimMatchesDraft = Boolean(
        existingDraft &&
        existingBlueprint?.claimedByUserId === user.id &&
        existingBlueprint.claimedWaitlistId === existingDraft.id,
      );
      if (
        existingDraft &&
        existingBlueprint?.claimedByUserId === user.id &&
        existingBlueprint.claimedWaitlistId &&
        existingBlueprint.claimedWaitlistId !== existingDraft.id &&
        existingBlueprint.claimedCreationKey === creationKey
      ) {
        const reservedDraft = await prisma.waitList.findUnique({
          where: { id: existingBlueprint.claimedWaitlistId },
          select: { id: true },
        });
        if (!reservedDraft) {
          const reassigned = await prisma.toolBlueprint.updateMany({
            where: {
              id: blueprintId,
              claimedByUserId: user.id,
              claimedWaitlistId: existingBlueprint.claimedWaitlistId,
              claimedCreationKey: creationKey,
            },
            data: { claimedWaitlistId: existingDraft.id },
          });
          existingBlueprint = await prisma.toolBlueprint.findUnique({ where: { id: blueprintId } });
          claimMatchesDraft =
            reassigned.count > 0 ||
            (existingBlueprint?.claimedByUserId === user.id &&
              existingBlueprint.claimedWaitlistId === existingDraft.id);
        }
      }
      if (
        !existingDraft &&
        existingBlueprint?.claimedByUserId === user.id &&
        existingBlueprint.claimedWaitlistId &&
        existingBlueprint.claimedCreationKey === creationKey
      ) {
        const reservedDraft = await prisma.waitList.findUnique({
          where: { id: existingBlueprint.claimedWaitlistId },
          select: { id: true },
        });
        if (!reservedDraft) {
          claimedWaitListId = existingBlueprint.claimedWaitlistId;
          claimMatchesDraft = true;
        }
      }
      if (!claimMatchesDraft) {
        return {
          ok: false,
          code: "BLUEPRINT_UNAVAILABLE",
          message:
            "This Launch Lab blueprint has expired or was already used. Continue with a fresh draft or run the tool again.",
        };
      }
      blueprint = existingBlueprint;
      blueprintClaimed = true;
    }

    if (blueprint) {
      claimedWaitListId =
        existingDraft?.id ||
        claimedWaitListId ||
        blueprint.claimedWaitlistId ||
        crypto.randomUUID();
      if (!blueprintClaimed) {
        const claimResult = await claimToolBlueprint(prisma, {
          id: blueprint.id,
          userId: user.id,
          waitListId: claimedWaitListId,
          creationKey,
        });
        blueprintClaimed = Boolean(claimResult?.claimed || claimResult?.alreadyClaimedForDraft);
      }
      if (!blueprintClaimed) {
        return {
          ok: false,
          code: "BLUEPRINT_CLAIM_FAILED",
          message: "We couldn't reserve this Launch Lab setup. Please try again.",
        };
      }
    }

    const effectiveTemplateId = isTemplateId(templateId)
      ? templateId
      : isTemplateId(blueprint?.payload?.templateId)
        ? blueprint.payload.templateId
        : "simple";
    const effectiveShowReferrals =
      typeof showReferrals === "boolean"
        ? showReferrals
        : typeof blueprint?.payload?.showReferrals === "boolean"
          ? blueprint.payload.showReferrals
          : undefined;

    // Keep the reservation on errors so a same-key retry can reuse the same
    // draft ID. Releasing here can race another request already using it.
    const draft = await createDraft(
      prisma,
      user.id,
      workspace.id,
      {
        name,
        description: description?.trim() || "",
        publicSlug,
        templateId: effectiveTemplateId,
        ...(kind ? { kind } : {}),
        ...(!imported && presentationMode ? { presentationMode } : {}),
        creationKey,
        ...(copy ? { sendEmailsToSubscribers: copy.sendEmailsToSubscribers } : {}),
        ...(claimedWaitListId && !existingDraft ? { id: claimedWaitListId } : {}),
        ...(typeof effectiveShowReferrals === "boolean"
          ? { showReferrals: effectiveShowReferrals }
          : {}),
      },
      {
        blueprint,
        copy: copy?.snapshot,
        copyFraudMode: copy?.fraudMode,
        importedForm: imported?.form,
        useImportedThanks: importSource?.format === "typeform",
      },
    );

    if (blueprint && claimedWaitListId && draft.id !== claimedWaitListId) {
      const reassigned = await prisma.toolBlueprint.updateMany({
        where: {
          id: blueprint.id,
          claimedByUserId: user.id,
          claimedWaitlistId: claimedWaitListId,
          claimedCreationKey: creationKey,
        },
        data: { claimedWaitlistId: draft.id },
      });
      if (reassigned.count === 0) {
        return {
          ok: false,
          code: "BLUEPRINT_CLAIM_FAILED",
          message: "We couldn't reserve this Launch Lab setup. Please try again.",
        };
      }
    }

    if (blueprintClaimed) {
      try {
        const cookieStore = await cookies();
        cookieStore.set(BLUEPRINT_COOKIE_NAME, "", { path: "/", maxAge: 0 });
      } catch {
        // Best-effort cookie cleanup
      }
    }

    if (creationSource !== "onboarding") {
      await prisma.user.updateMany({
        where: { id: user.id, onboardingCompletedAt: null },
        data: {
          onboardingCompletedAt: new Date(),
          onboardingStep: blueprint && blueprintClaimed ? "blueprint" : "direct_project",
          isOnboarded: true,
        },
      });
    } else {
      await prisma.user.updateMany({
        where: {
          id: user.id,
          onboardingCompletedAt: null,
          OR: [{ onboardingStep: null }, { onboardingStep: { in: ["workspace", "template"] } }],
        },
        data: {
          onboardingStep: "attribution",
          onboardingGoal: draft.kind,
        },
      });
    }

    if (!existingDraft) {
      await recordAuditEvent(prisma, {
        workspaceId: workspace.id,
        userId: user.id,
        action: AUDIT_ACTIONS.WAITLIST_CREATED,
        resourceType: "waitlist",
        resourceId: draft.id,
        resourceName: draft.name,
        detail:
          blueprint && blueprintClaimed
            ? `Created from Launch Lab (${blueprint.toolSlug})`
            : "Created as a private draft",
      });

      const [{ trackServerEvent }, { POSTHOG_EVENTS }] = await Promise.all([
        import("@/lib/posthog/server.mjs"),
        import("@/lib/posthog/events.mjs"),
      ]);
      await trackServerEvent({
        distinctId: user.id,
        event: POSTHOG_EVENTS.WAITLIST_CREATED,
        properties: {
          waitlist_id: draft.id,
          kind: draft.kind,
          template_id: effectiveTemplateId,
          creation_method:
            blueprint && blueprintClaimed
              ? "tool_blueprint"
              : creationSource === "onboarding"
                ? "onboarding"
                : "dialog",
          ...(blueprint && blueprintClaimed ? { tool_slug: blueprint.toolSlug } : {}),
        },
        groups: {
          company: workspace.id,
        },
      });
      if (blueprint && blueprintClaimed) {
        await trackServerEvent({
          distinctId: user.id,
          event: POSTHOG_EVENTS.TOOL_BLUEPRINT_APPLIED,
          properties: {
            tool_slug: blueprint.toolSlug,
            template_id: effectiveTemplateId,
            blueprint_id: blueprint.id,
          },
          groups: {
            company: workspace.id,
          },
        });
      }
    }

    return {
      ok: true,
      id: draft.id,
      publicSlug: draft.publicSlug,
      name: draft.name,
      kind: draft.kind,
      templateId: effectiveTemplateId,
      blueprintClaimed: blueprint ? blueprintClaimed : undefined,
    };
  } catch (error) {
    if (error instanceof WorkspacePlanError)
      return { ok: false, code: error.code, feature: error.feature, message: error.message };
    if (error instanceof DraftCreationError)
      return { ok: false, field: error.field, message: error.message };
    if (error instanceof ZodError) {
      const issue = error.issues[0];
      return {
        ok: false,
        field: issue?.path?.[0],
        message: issue?.message || "Review the waitlist details.",
      };
    }
    console.error("Waitlist creation failed", error?.code || error?.name);
    await captureServerException(error, { service: "actions", source: "waitLists" });
    return { ok: false, message: "We couldn't create the waitlist. Try again." };
  }
}

export async function checkWaitlistSlug(publicSlug) {
  await currentWorkspace();
  if (
    typeof publicSlug !== "string" ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(publicSlug) ||
    publicSlug.length < 3 ||
    publicSlug.length > 48 ||
    RESERVED_WAITLIST_SLUGS.has(publicSlug)
  )
    return { available: false, message: "Choose another page address." };
  const existing = await prisma.waitList.findUnique({
    where: { publicSlug },
    select: { id: true },
  });
  return existing
    ? { available: false, message: "This address is already taken." }
    : { available: true, message: "This address is available." };
}
