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

// Reserve lifetime signup slots before persistence so each SignUp row is
// created with its final freeAudienceVisible flag in a single insert.
// The workspace counter is incremented atomically, so concurrent signups
// cannot both claim slot 500.
export async function reserveSignupVisibilitySlots(db, workspaceId, count = 1) {
  if (!count || count <= 0) return 0;
  if (!workspaceId) return count;
  const workspace = await db.workspace.update({
    where: { id: workspaceId },
    data: { signupUsageCount: { increment: count } },
    select: { signupUsageCount: true },
  });
  const after = workspace.signupUsageCount;
  const before = after - count;
  const reminderAt = Math.floor(FREE_VISIBLE_SIGNUPS * 0.9);
  if (before < FREE_VISIBLE_SIGNUPS && after >= FREE_VISIBLE_SIGNUPS) {
    await maybeNotifyFreeAudienceLimit(db, workspaceId, after, FREE_VISIBLE_SIGNUPS);
  } else if (before < reminderAt && after >= reminderAt) {
    await maybeNotifyFreeAudienceLimit(db, workspaceId, after, reminderAt);
  }
  return Math.max(0, Math.min(count, FREE_VISIBLE_SIGNUPS - before));
}
