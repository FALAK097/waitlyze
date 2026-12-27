"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  extractSessionIdFromUrl,
  reconcileCheckoutSession,
} from "@/lib/billing/checkout-reconciliation.mjs";
import { WorkspacePlanError } from "@/lib/billing/plans.mjs";
import { captureServerException } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma";
import { AUDIT_ACTIONS, recordAuditEvent } from "@/lib/workspaces/audit.mjs";
import { requireAuth, requireCampaign } from "@/lib/workspaces/authorize";
import { rememberWorkspace } from "@/lib/workspaces/current";
import { AccessError, createWorkspaceService } from "@/lib/workspaces/service.mjs";

export async function saveProfile(previous, form) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) return { error: "Sign in again to save your profile." };
  const name = form.get("name");
  if (typeof name !== "string" || !name.trim() || name.trim().length > 80)
    return { error: "Enter a name between 1 and 80 characters." };
  try {
    await prisma.user.update({ where: { id: session.user.id }, data: { name: name.trim() } });
    revalidatePath("/settings");
    return { success: "Profile saved.", savedName: name.trim() };
  } catch {
    return { error: "Could not save your profile. Try again." };
  }
}

export async function saveWorkspaceName(previous, form) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) return { error: "Sign in again to save workspace settings." };
  const workspaceId = form.get("workspaceId");
  const name = form.get("name");
  if (typeof workspaceId !== "string" || !workspaceId)
    return { error: "Choose a workspace to update." };
  if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
    return { error: "Enter a workspace name between 1 and 80 characters." };
  }
  try {
    await createWorkspaceService(prisma).renameWorkspace(session.user.id, workspaceId, name);
    await recordAuditEvent(prisma, {
      workspaceId,
      userId: session.user.id,
      action: AUDIT_ACTIONS.WORKSPACE_RENAMED,
      resourceType: "workspace",
      resourceId: workspaceId,
      resourceName: name.trim(),
    });
    revalidatePath("/settings");
    revalidatePath("/(app)", "layout");
    return { success: "Workspace name saved.", savedName: name.trim() };
  } catch (error) {
    if (error instanceof AccessError)
      return { error: "You don’t have permission to rename this workspace." };
    await captureServerException(error, { service: "actions", source: "settings" });
    return { error: "Could not save the workspace name. Try again." };
  }
}

export async function setWaitlistReferrals(waitListId, enabled) {
  await requireAuth();
  if (typeof enabled !== "boolean") return { error: "Choose whether referral sharing is enabled." };
  try {
    const { campaign, scope } = await requireCampaign(waitListId, "editCampaign");
    await prisma.waitList.update({
      where: { id: waitListId, ...scope },
      data: { showReferrals: enabled },
    });
    revalidatePath(`/projects/${waitListId}/settings`);
    if (campaign.publicSlug) {
      revalidatePath(`/w/${campaign.publicSlug}`);
      revalidatePath(`/f/${campaign.publicSlug}`);
    }
    return { success: true };
  } catch {
    return { error: "Could not update referral settings. Try again." };
  }
}

export async function selectWorkspace(form) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/");
  const id = form.get("workspaceId");
  await createWorkspaceService(prisma).requireAccess(session.user.id, id, "viewCampaign");
  await rememberWorkspace(session.user.id, id);
  (await cookies()).set("waitlyze-workspace", id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/projects");
}

export async function createWorkspace(previous, form) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/");
  const name = form?.get("name");
  if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
    return { error: "Enter a workspace name between 1 and 80 characters." };
  }
  try {
    const workspace = await createWorkspaceService(prisma).createWorkspace(session.user.id, name);
    await recordAuditEvent(prisma, {
      workspaceId: workspace.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.WORKSPACE_CREATED,
      resourceType: "workspace",
      resourceId: workspace.id,
      resourceName: workspace.name,
      detail: "Workspace created and selected",
    });
    await rememberWorkspace(session.user.id, workspace.id);
    (await cookies()).set("waitlyze-workspace", workspace.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    try {
      const [{ trackServerEvent }, { POSTHOG_EVENTS }] = await Promise.all([
        import("@/lib/posthog/server.mjs"),
        import("@/lib/posthog/events.mjs"),
      ]);
      await trackServerEvent({
        distinctId: session.user.id,
        event: POSTHOG_EVENTS.WORKSPACE_CREATED,
        properties: {
          workspace_id: workspace.id,
          creation_method: "dialog",
          member_count: 1,
        },
        groups: {
          company: workspace.id,
        },
      });
    } catch {
      // Best-effort
    }
  } catch (error) {
    if (error instanceof WorkspacePlanError)
      return { error: error.message, code: error.code, feature: error.feature };
    await captureServerException(error, { service: "actions", source: "settings" });
    return { error: "Could not create the workspace. Try again." };
  }
  redirect("/projects");
}

export async function deleteWorkspace(previous, form) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/");
  const workspaceId = form.get("workspaceId");
  const confirmation =
    typeof form.get("confirmation") === "string" ? form.get("confirmation").trim() : "";
  if (typeof workspaceId !== "string" || !workspaceId)
    return { error: "Choose a workspace to delete." };
  try {
    const service = createWorkspaceService(prisma);
    const workspace = await service.requireAccess(session.user.id, workspaceId, "manageWorkspace");
    const membership = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: session.user.id } },
      select: { role: true },
    });
    if (membership?.role !== "OWNER")
      return { error: "Only the workspace owner can delete this workspace." };
    if (!confirmation || confirmation !== workspace.name) {
      return { error: `Type “${workspace.name}” to confirm deletion.` };
    }
    const subscription = await prisma.workspaceSubscription.findUnique({
      where: { workspaceId },
      select: {
        checkoutIntentId: true,
        checkoutSessionId: true,
        checkoutUrl: true,
        checkoutPendingUntil: true,
        checkoutCreationStartedAt: true,
      },
    });
    const sessionId =
      subscription?.checkoutSessionId || extractSessionIdFromUrl(subscription?.checkoutUrl);
    if (sessionId && subscription?.checkoutIntentId) {
      let reconciliation;
      try {
        reconciliation = await reconcileCheckoutSession(prisma, {
          workspaceId,
          intentId: subscription.checkoutIntentId,
          sessionId,
        });
      } catch {
        return {
          error: "Could not verify this checkout with Dodo Payments. Try again before deleting.",
        };
      }
      if (reconciliation.state === "active")
        return {
          error: "A paid subscription is connected. Cancel it before deleting this workspace.",
        };
      if (reconciliation.state !== "safe_to_retry" && reconciliation.state !== "terminal")
        return { error: "A checkout or payment is still processing. Refresh and try again later." };
    } else if (
      subscription?.checkoutIntentId &&
      subscription?.checkoutPendingUntil &&
      subscription.checkoutPendingUntil > new Date() &&
      (subscription.checkoutUrl || subscription.checkoutCreationStartedAt)
    ) {
      return { error: "A checkout or payment is still processing. Refresh and try again later." };
    }
    await service.deleteWorkspace(session.user.id, workspaceId);
  } catch (error) {
    if (error instanceof TypeError) return { error: error.message };
    if (error instanceof AccessError)
      return { error: "Only a workspace owner can delete this workspace." };
    await captureServerException(error, { service: "actions", source: "settings" });
    return { error: "Could not delete this workspace. Try again." };
  }
  const store = await cookies();
  if (store.get("waitlyze-workspace")?.value === workspaceId) store.delete("waitlyze-workspace");
  redirect("/projects");
}

export async function leaveWorkspace(previous, form) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/");
  const workspaceId = form.get("workspaceId");
  if (typeof workspaceId !== "string" || !workspaceId)
    return { error: "Choose a workspace to leave." };
  try {
    await createWorkspaceService(prisma).leaveWorkspace(session.user.id, workspaceId);
    await recordAuditEvent(prisma, {
      workspaceId,
      userId: session.user.id,
      action: AUDIT_ACTIONS.MEMBER_LEFT,
      resourceType: "member",
      resourceId: session.user.id,
      resourceName: session.user.email || session.user.name,
    });
  } catch (error) {
    if (error instanceof TypeError) return { error: error.message };
    await captureServerException(error, { service: "actions", source: "settings" });
    return { error: "Could not leave this workspace. Try again." };
  }
  const store = await cookies();
  if (store.get("waitlyze-workspace")?.value === workspaceId) store.delete("waitlyze-workspace");
  redirect("/projects");
}
