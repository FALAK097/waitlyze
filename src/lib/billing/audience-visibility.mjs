import { maybeNotifyFreeAudienceLimit } from "../emails/founder-notifications.mjs";
import { FREE_VISIBLE_SIGNUPS, getWorkspaceEntitlements } from "./plans.mjs";

export async function audienceVisibility(db, workspaceId) {
  if (!workspaceId) return { unrestricted: true, where: {} };
  const entitlements = await getWorkspaceEntitlements(db, workspaceId);
  return {
    unrestricted: entitlements.plan === "PRO",
    where: entitlements.plan === "PRO" ? {} : { freeAudienceVisible: true },
  };
}

export async function canExposeSignup(db, waitListId, signupId) {
  if (typeof signupId !== "string" || !signupId) return true;
  const signup = await db.signUp.findFirst({
    where: { id: signupId, waitListId },
    select: { freeAudienceVisible: true, waitList: { select: { workspaceId: true } } },
  });
  if (!signup) return false;
  if (signup.freeAudienceVisible) return true;
  const visibility = await audienceVisibility(db, signup.waitList.workspaceId);
  return visibility.unrestricted;
}

// Reserve lifetime signup slots after persistence. The workspace counter is
// incremented atomically, so concurrent signups cannot both claim slot 500.
export async function recordSignupVisibility(db, workspaceId, signupIds) {
  if (!signupIds.length) return;
  if (!workspaceId) {
    await db.signUp.updateMany({
      where: { id: { in: signupIds } },
      data: { freeAudienceVisible: true },
    });
    return;
  }
  const workspace = await db.workspace.update({
    where: { id: workspaceId },
    data: { signupUsageCount: { increment: signupIds.length } },
    select: { signupUsageCount: true },
  });
  const available = Math.max(
    0,
    FREE_VISIBLE_SIGNUPS - (workspace.signupUsageCount - signupIds.length),
  );
  const visibleIds = signupIds.slice(0, available);
  for (let index = 0; index < visibleIds.length; index += 100) {
    await db.signUp.updateMany({
      where: { id: { in: visibleIds.slice(index, index + 100) } },
      data: { freeAudienceVisible: true },
    });
  }
  const reminderAt = Math.floor(FREE_VISIBLE_SIGNUPS * 0.9);
  if (
    workspace.signupUsageCount - signupIds.length < FREE_VISIBLE_SIGNUPS &&
    workspace.signupUsageCount >= reminderAt
  ) {
    await maybeNotifyFreeAudienceLimit(db, workspaceId, workspace.signupUsageCount);
  }
}
