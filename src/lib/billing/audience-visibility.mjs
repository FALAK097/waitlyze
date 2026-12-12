import { maybeNotifyFreeAudienceLimit } from "../emails/founder-notifications.mjs";
import { FREE_VISIBLE_SIGNUPS, getWorkspaceEntitlements } from "./plans.mjs";

export function currentUsageMonth(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(date.valueOf())) return new Date().toISOString().slice(0, 7);
  return date.toISOString().slice(0, 7);
}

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

// Reserve monthly visibility slots before persistence so each SignUp row is
// created with its final freeAudienceVisible flag atomically.
// The monthly counter rolls over automatically on UTC YYYY-MM boundaries while
// preserving signupUsageCount as historical lifetime telemetry.
export async function reserveSignupVisibilitySlots(db, workspaceId, count = 1, now = new Date()) {
  if (!count || count <= 0) return 0;
  if (!workspaceId) return count;

  const month = currentUsageMonth(now);
  let before = 0;
  let after = count;

  const rolledOver = await db.workspace.updateMany({
    where: {
      id: workspaceId,
      OR: [{ signupUsageMonth: null }, { signupUsageMonth: { not: month } }],
    },
    data: {
      signupUsageMonth: month,
      monthlySignupUsageCount: count,
      signupUsageCount: { increment: count },
    },
  });

  if (rolledOver.count === 1) {
    before = 0;
    after = count;
  } else {
    const workspace = await db.workspace.update({
      where: { id: workspaceId },
      data: {
        monthlySignupUsageCount: { increment: count },
        signupUsageCount: { increment: count },
      },
      select: { monthlySignupUsageCount: true },
    });
    after = workspace.monthlySignupUsageCount;
    before = after - count;
  }

  const reminderAt = Math.floor(FREE_VISIBLE_SIGNUPS * 0.9);
  if (before < FREE_VISIBLE_SIGNUPS && after >= FREE_VISIBLE_SIGNUPS) {
    await maybeNotifyFreeAudienceLimit(db, workspaceId, after, FREE_VISIBLE_SIGNUPS, month);
  } else if (before < reminderAt && after >= reminderAt) {
    await maybeNotifyFreeAudienceLimit(db, workspaceId, after, reminderAt, month);
  }
  return Math.max(0, Math.min(count, FREE_VISIBLE_SIGNUPS - before));
}

export async function getWorkspaceUsageSummary(db, workspaceId, now = new Date()) {
  const month = currentUsageMonth(now);
  const [entitlements, workspace, waitlistsUsed, formsUsed] = await Promise.all([
    getWorkspaceEntitlements(db, workspaceId, now),
    db.workspace.findUnique({
      where: { id: workspaceId },
      select: {
        monthlySignupUsageCount: true,
        signupUsageMonth: true,
        signupUsageCount: true,
      },
    }),
    db.waitList.count({ where: { workspaceId, kind: "WAITLIST" } }),
    db.waitList.count({ where: { workspaceId, kind: "FORM" } }),
  ]);

  const monthlyVisibleUsed =
    workspace?.signupUsageMonth === month ? workspace.monthlySignupUsageCount || 0 : 0;

  return {
    plan: entitlements.plan,
    month,
    waitlistsUsed,
    waitlistsLimit: entitlements.waitlists,
    formsUsed,
    formsLimit: entitlements.forms,
    monthlyVisibleUsed,
    monthlyVisibleLimit: entitlements.visibleSubscribersPerMonth,
    lifetimeSignups: workspace?.signupUsageCount || 0,
  };
}
