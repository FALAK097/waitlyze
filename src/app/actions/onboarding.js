"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { parseJsonStringArray } from "@/lib/db/sqlite-helpers.mjs";
import {
  ACQUISITION_SOURCE_IDS,
  PROVISIONING_CLAIM_PREFIX,
  PROVISIONING_CLAIM_TTL_MS,
  parseProvisioningClaimTimestamp,
} from "@/lib/onboarding/constants.mjs";
import { POSTHOG_EVENTS } from "@/lib/posthog/events.mjs";
import { captureServerException, setServerGroup, trackServerEvent } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma";
import { isTemplateId } from "@/lib/templates/gallery.mjs";
import { AUDIT_ACTIONS, recordAuditEvent } from "@/lib/workspaces/audit.mjs";
import { requireAuth } from "@/lib/workspaces/authorize";
import { currentWorkspace } from "@/lib/workspaces/current";
import {
  AccessError,
  createWorkspaceService,
  workspaceRoleCan,
} from "@/lib/workspaces/service.mjs";
import { createApiKey } from "@/services/api-key";

const workspaceStepSchema = z.object({
  workspaceName: z.string(),
  goal: z.enum(["WAITLIST", "FORM"]),
  expectedWorkspaceId: z.string().min(1).max(64),
});

const attributionSchema = z.object({
  source: z
    .string()
    .refine((value) => ACQUISITION_SOURCE_IDS.has(value), "Choose how you heard about us.")
    .nullable()
    .optional(),
  detail: z.string().nullable().optional(),
  expectedWorkspaceId: z.string().min(1).max(64),
});

const finishSchema = z.object({
  destination: z.enum(["builder", "dashboard", "settings_api_keys"]).default("builder"),
  createdProjectId: z.string().max(64).nullable().optional(),
  projectKind: z.enum(["WAITLIST", "FORM"]).nullable().optional(),
  templateId: z.string().max(64).nullable().optional(),
  copiedApiKey: z.boolean().optional(),
  copiedMcp: z.boolean().optional(),
  copiedPrompt: z.boolean().optional(),
  totalDurationMs: z.number().int().min(0).max(86400000).nullable().optional(),
  expectedWorkspaceId: z.string().min(1).max(64),
});

const skipSchema = z.object({
  stepId: z.enum(["workspace", "template", "attribution", "connect"]).default("workspace"),
  stepNumber: z.number().int().min(1).max(4).default(1),
  createdProjectId: z.string().max(64).nullable().optional(),
  expectedWorkspaceId: z.string().min(1).max(64),
});

const provisionSchema = z.object({
  expectedWorkspaceId: z.string().min(1).max(64),
});

function isUnsafeControlChar(code) {
  return (
    code < 0x20 ||
    (code >= 0x7f && code <= 0x9f) ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2066 && code <= 0x2069) ||
    code === 0xfeff
  );
}

function stripControlChars(value) {
  let out = "";
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (!isUnsafeControlChar(code)) out += value[i];
  }
  return out.trim();
}

function checkWorkspaceMatch(expectedWorkspaceId, currentWorkspaceId) {
  if (expectedWorkspaceId && expectedWorkspaceId !== currentWorkspaceId) {
    return {
      ok: false,
      code: "WORKSPACE_CHANGED",
      message: "Your active workspace changed in another tab. Refresh this page to continue.",
    };
  }
  return null;
}

function formatKeyResponse(existing) {
  return {
    ok: true,
    created: false,
    id: existing.id,
    name: existing.name,
    keyPreview: keyPreview(existing.keyId),
    scopes: parseJsonStringArray(existing.scopes),
    expiresAt: existing.expiresAt ? existing.expiresAt.toISOString() : null,
  };
}

function keyPreview(keyId) {
  return keyId ? `wl2_${keyId.slice(0, 6)}••••••••` : "wl2_••••••••";
}

async function requireOnboardingContext() {
  try {
    await requireAuth();
  } catch (error) {
    if (error instanceof AccessError) {
      return { error: { ok: false, code: "UNAUTHORIZED", message: "Sign in to continue." } };
    }
    throw error;
  }
  const { user, workspace } = await currentWorkspace();
  if (!user?.id || !workspace?.id) {
    return { error: { ok: false, code: "UNAUTHORIZED", message: "Sign in to continue." } };
  }
  return { user, workspace };
}

export async function completeOnboarding() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { ok: false, message: "Sign in again to save your tour progress." };
  }

  try {
    await prisma.user.updateMany({
      where: { id: session.user.id, isOnboarded: false },
      data: { isOnboarded: true },
    });
    revalidatePath("/(app)", "layout");
    return { ok: true };
  } catch {
    return { ok: false, message: "Could not save your tour progress." };
  }
}

export async function saveOnboardingWorkspaceStep(input) {
  const parsed = workspaceStepSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message: "Enter a workspace name and choose what you want to build.",
    };
  }
  const cleanedName = stripControlChars(parsed.data.workspaceName);
  if (!cleanedName || cleanedName.length > 80) {
    return {
      ok: false,
      code: "INVALID_NAME",
      message: "Enter a workspace name between 1 and 80 characters.",
    };
  }

  const context = await requireOnboardingContext();
  if (context.error) return context.error;
  const { user, workspace } = context;

  const mismatch = checkWorkspaceMatch(parsed.data.expectedWorkspaceId, workspace.id);
  if (mismatch) return mismatch;

  try {
    const updated = await prisma.user.updateMany({
      where: { id: user.id, onboardingCompletedAt: null },
      data: { onboardingGoal: parsed.data.goal },
    });
    if (updated.count === 0) {
      return { ok: false, code: "ALREADY_COMPLETED", message: "Setup is already complete." };
    }
    await prisma.user.updateMany({
      where: {
        id: user.id,
        onboardingCompletedAt: null,
        OR: [{ onboardingStep: null }, { onboardingStep: "workspace" }],
      },
      data: { onboardingStep: "template" },
    });

    const role = workspace.members?.[0]?.role;
    let effectiveName = workspace.name;
    let renamed = false;
    if (workspaceRoleCan("manageWorkspace", role) && cleanedName !== workspace.name) {
      await createWorkspaceService(prisma).renameWorkspace(user.id, workspace.id, cleanedName);
      effectiveName = cleanedName;
      renamed = true;
      await recordAuditEvent(prisma, {
        workspaceId: workspace.id,
        userId: user.id,
        action: AUDIT_ACTIONS.WORKSPACE_RENAMED,
        resourceType: "workspace",
        resourceId: workspace.id,
        resourceName: cleanedName,
      });
      await trackServerEvent({
        distinctId: user.id,
        event: POSTHOG_EVENTS.WORKSPACE_UPDATED,
        properties: { is_onboarding: true },
        groups: { company: workspace.id },
      });
    }

    if (renamed) {
      revalidatePath("/(app)", "layout");
    }
    return { ok: true, workspaceName: effectiveName, renamed };
  } catch (error) {
    if (error instanceof AccessError) {
      return { ok: false, code: "FORBIDDEN", message: "You don’t have access to this workspace." };
    }
    await captureServerException(error, { service: "actions", source: "onboarding" });
    return { ok: false, message: "Could not save your workspace setup. Try again." };
  }
}

export async function saveOnboardingAttribution(input) {
  const parsed = attributionSchema.safeParse(input ?? {});
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message: parsed.error.issues[0]?.message || "Choose how you heard about us.",
    };
  }
  const source = parsed.data.source ?? null;
  const cleanDetail =
    source === "other" && typeof parsed.data.detail === "string"
      ? stripControlChars(parsed.data.detail).slice(0, 120) || null
      : null;

  const context = await requireOnboardingContext();
  if (context.error) return context.error;
  const { user, workspace } = context;

  const mismatch = checkWorkspaceMatch(parsed.data.expectedWorkspaceId, workspace.id);
  if (mismatch) return mismatch;

  try {
    const userRow = await prisma.user.findUnique({
      where: { id: user.id },
      select: { onboardingCompletedAt: true },
    });
    if (!userRow) {
      return { ok: false, code: "NOT_FOUND", message: "Account not found." };
    }
    if (userRow.onboardingCompletedAt !== null) {
      return { ok: false, code: "ALREADY_COMPLETED", message: "Setup is already complete." };
    }

    const updated = await prisma.user.updateMany({
      where: { id: user.id, onboardingCompletedAt: null },
      data: {
        acquisitionSource: source,
        acquisitionDetail: cleanDetail,
      },
    });
    if (updated.count === 0) {
      return { ok: false, code: "ALREADY_COMPLETED", message: "Setup is already complete." };
    }
    await prisma.user.updateMany({
      where: {
        id: user.id,
        onboardingCompletedAt: null,
        OR: [
          { onboardingStep: null },
          { onboardingStep: { in: ["workspace", "template", "attribution"] } },
        ],
      },
      data: { onboardingStep: "connect" },
    });

    if (source) {
      await trackServerEvent({
        distinctId: user.id,
        event: POSTHOG_EVENTS.ONBOARDING_ATTRIBUTION_SUBMITTED,
        properties: {
          acquisition_source: source,
          has_detail: Boolean(cleanDetail),
          $set: { acquisition_source: source },
          $set_once: { acquisition_source: source },
        },
        groups: { company: workspace.id },
      });
    }

    return { ok: true };
  } catch (error) {
    await captureServerException(error, { service: "actions", source: "onboarding" });
    return { ok: false, message: "Could not save your answer. Try again." };
  }
}

export async function provisionOnboardingApiKey(input) {
  const parsed = provisionSchema.safeParse(input ?? {});
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message: "Invalid workspace context.",
    };
  }
  const context = await requireOnboardingContext();
  if (context.error) return context.error;
  const { user, workspace } = context;

  const mismatch = checkWorkspaceMatch(parsed.data.expectedWorkspaceId, workspace.id);
  if (mismatch) return mismatch;

  const role = workspace.members?.[0]?.role;
  if (!workspaceRoleCan("manageConnections", role)) {
    return {
      ok: false,
      code: "FORBIDDEN",
      message: "Only workspace owners and admins can create API keys.",
    };
  }

  try {
    const now = new Date();
    const userRow = await prisma.user.findUnique({
      where: { id: user.id },
      select: { onboardingCompletedAt: true, onboardingStep: true },
    });
    if (!userRow) {
      return { ok: false, code: "NOT_FOUND", message: "Account not found." };
    }
    if (userRow.onboardingCompletedAt !== null) {
      return {
        ok: false,
        code: "ALREADY_COMPLETED",
        message: "Setup is already complete. Manage keys in Settings.",
      };
    }

    const activeKeyWhere = {
      workspaceId: workspace.id,
      waitlistId: null,
      revokedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    };

    const existing = await prisma.apiKey.findFirst({
      where: activeKeyWhere,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, keyId: true, scopes: true, expiresAt: true },
    });
    if (existing) {
      return formatKeyResponse(existing);
    }

    const activeClaimTs = parseProvisioningClaimTimestamp(userRow.onboardingStep);
    if (activeClaimTs !== null && now.getTime() - activeClaimTs < PROVISIONING_CLAIM_TTL_MS) {
      return {
        ok: false,
        code: "PROVISION_IN_PROGRESS",
        message: "Your default API key is already being created. Try again in a moment.",
      };
    }

    // Timestamped CAS claim prevents concurrent duplicates while allowing
    // recovery of abandoned claims or revoked default keys.
    const claimToken = `${PROVISIONING_CLAIM_PREFIX}${now.getTime()}`;
    const claimed = await prisma.user.updateMany({
      where: {
        id: user.id,
        onboardingCompletedAt: null,
        onboardingStep: userRow.onboardingStep,
      },
      data: { onboardingStep: claimToken },
    });

    if (claimed.count === 0) {
      const concurrent = await prisma.apiKey.findFirst({
        where: activeKeyWhere,
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true, keyId: true, scopes: true, expiresAt: true },
      });
      if (concurrent) return formatKeyResponse(concurrent);
      return {
        ok: false,
        code: "PROVISION_IN_PROGRESS",
        message: "Your default API key is already being created. Refresh in a moment.",
      };
    }

    let created;
    try {
      created = await createApiKey({
        name: "Default MCP & API key",
        userId: user.id,
        workspaceId: workspace.id,
        waitlistId: null,
        expiresAt: null,
        scopes: ["mcp:read"],
      });
    } catch (createError) {
      await prisma.user
        .updateMany({
          where: {
            id: user.id,
            onboardingCompletedAt: null,
            onboardingStep: claimToken,
          },
          data: { onboardingStep: "connect" },
        })
        .catch(() => {});
      throw createError;
    }

    await prisma.user
      .updateMany({
        where: {
          id: user.id,
          onboardingCompletedAt: null,
          onboardingStep: claimToken,
        },
        data: { onboardingStep: "connect_provisioned" },
      })
      .catch(() => {});

    await recordAuditEvent(prisma, {
      workspaceId: workspace.id,
      userId: user.id,
      action: AUDIT_ACTIONS.API_KEY_CREATED,
      resourceType: "api_key",
      resourceId: created.id,
      resourceName: created.name,
      detail: "Read-only workspace API key",
    });

    await trackServerEvent({
      distinctId: user.id,
      event: POSTHOG_EVENTS.ONBOARDING_API_KEY_PROVISIONED,
      properties: { scope: "mcp:read", expires_in_days: null },
      groups: { company: workspace.id },
    });

    return {
      ok: true,
      created: true,
      id: created.id,
      name: created.name,
      apiKey: created.apiKey,
      keyPreview: keyPreview(created.keyId),
      scopes: ["mcp:read"],
      expiresAt: null,
    };
  } catch (error) {
    await captureServerException(error, { service: "actions", source: "onboarding" });
    return { ok: false, message: "Could not create your API key. Try again." };
  }
}

export async function finishSetupOnboarding(input) {
  const parsed = finishSchema.safeParse(input ?? {});
  if (!parsed.success) {
    return { ok: false, code: "INVALID_INPUT", message: "Review your setup details." };
  }
  const data = parsed.data;

  const context = await requireOnboardingContext();
  if (context.error) return context.error;
  const { user, workspace } = context;

  const mismatch = checkWorkspaceMatch(data.expectedWorkspaceId, workspace.id);
  if (mismatch) return mismatch;

  try {
    const verifiedProject = data.createdProjectId
      ? await prisma.waitList.findFirst({
          where: { id: data.createdProjectId, workspaceId: workspace.id },
          select: { id: true, kind: true },
        })
      : null;

    const now = new Date();
    const updated = await prisma.user.updateMany({
      where: { id: user.id, onboardingCompletedAt: null },
      data: { onboardingCompletedAt: now, onboardingStep: "completed", isOnboarded: true },
    });

    if (updated.count > 0) {
      const resolvedKind = verifiedProject?.kind || undefined;
      const templateId =
        data.templateId && isTemplateId(data.templateId) ? data.templateId : undefined;
      await Promise.all([
        trackServerEvent({
          distinctId: user.id,
          event: POSTHOG_EVENTS.ONBOARDING_COMPLETED,
          properties: {
            destination: data.destination,
            ...(resolvedKind ? { project_kind: resolvedKind } : {}),
            ...(templateId ? { template_id: templateId } : {}),
            copied_api_key: Boolean(data.copiedApiKey),
            copied_mcp: Boolean(data.copiedMcp),
            copied_prompt: Boolean(data.copiedPrompt),
            ...(typeof data.totalDurationMs === "number"
              ? { total_duration_ms: data.totalDurationMs }
              : {}),
            $set: { onboarding_status: "completed" },
            $set_once: {
              onboarding_completed_at: now.toISOString(),
              ...(resolvedKind ? { first_project_kind: resolvedKind } : {}),
              ...(templateId ? { first_template_id: templateId } : {}),
            },
          },
          groups: { company: workspace.id },
        }),
        setServerGroup({
          groupKey: workspace.id,
          properties: {
            onboarding_completed: true,
            ...(resolvedKind ? { initial_project_kind: resolvedKind } : {}),
          },
        }),
      ]);
    }

    revalidatePath("/(app)", "layout");
    revalidatePath("/onboarding");

    const redirectTo =
      data.destination === "settings_api_keys"
        ? "/settings?section=api-keys"
        : data.destination === "builder" && verifiedProject
          ? `/projects/${verifiedProject.id}`
          : "/projects";

    return { ok: true, redirectTo };
  } catch (error) {
    await captureServerException(error, { service: "actions", source: "onboarding" });
    return { ok: false, message: "Could not finish setup. Try again." };
  }
}

export async function skipSetupOnboarding(input) {
  const parsed = skipSchema.safeParse(input ?? {});
  if (!parsed.success) {
    return { ok: false, code: "INVALID_INPUT", message: "Could not skip setup." };
  }
  const data = parsed.data;

  const context = await requireOnboardingContext();
  if (context.error) return context.error;
  const { user, workspace } = context;

  const mismatch = checkWorkspaceMatch(data.expectedWorkspaceId, workspace.id);
  if (mismatch) return mismatch;

  try {
    const verifiedProject = data.createdProjectId
      ? await prisma.waitList.findFirst({
          where: { id: data.createdProjectId, workspaceId: workspace.id },
          select: { id: true },
        })
      : null;

    const now = new Date();
    const updated = await prisma.user.updateMany({
      where: { id: user.id, onboardingCompletedAt: null },
      data: { onboardingCompletedAt: now, onboardingStep: "skipped", isOnboarded: true },
    });

    if (updated.count > 0) {
      await trackServerEvent({
        distinctId: user.id,
        event: POSTHOG_EVENTS.ONBOARDING_SKIPPED,
        properties: {
          step_id: data.stepId,
          step_number: data.stepNumber,
          created_project: Boolean(verifiedProject),
          $set: { onboarding_status: "skipped" },
        },
        groups: { company: workspace.id },
      });
    }

    revalidatePath("/(app)", "layout");
    revalidatePath("/onboarding");

    return {
      ok: true,
      redirectTo: "/projects",
    };
  } catch (error) {
    await captureServerException(error, { service: "actions", source: "onboarding" });
    return { ok: false, message: "Could not skip setup. Try again." };
  }
}
