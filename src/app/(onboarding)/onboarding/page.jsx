import { redirect } from "next/navigation";

import { SetupOnboarding } from "@/components/onboarding/setup-onboarding";
import { getWorkspaceEntitlements } from "@/lib/billing/plans.mjs";
import { parseJsonStringArray } from "@/lib/db/sqlite-helpers.mjs";
import { isConnectOnboardingStep } from "@/lib/onboarding/constants.mjs";
import prisma from "@/lib/prisma";
import { currentWorkspace } from "@/lib/workspaces/current";

export const metadata = {
  title: "Get started",
  robots: { index: false, follow: false },
};

export default async function OnboardingPage() {
  const { user, workspace } = await currentWorkspace();

  const role = workspace.members?.[0]?.role || "MEMBER";
  const canManageWorkspace = ["OWNER", "ADMIN"].includes(role);
  const canManageBilling = role === "OWNER";

  const now = new Date();
  const [userRow, latestProject, activeKey, entitlements] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        onboardingCompletedAt: true,
        onboardingStep: true,
        onboardingGoal: true,
        acquisitionSource: true,
        acquisitionDetail: true,
      },
    }),
    prisma.waitList.findFirst({
      where: { workspaceId: workspace.id, userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, publicSlug: true, kind: true },
    }),
    canManageWorkspace
      ? prisma.apiKey.findFirst({
          where: {
            workspaceId: workspace.id,
            waitlistId: null,
            revokedAt: null,
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          },
          orderBy: { createdAt: "desc" },
          select: { id: true, keyId: true, name: true, scopes: true, expiresAt: true },
        })
      : Promise.resolve(null),
    getWorkspaceEntitlements(prisma, workspace.id),
  ]);

  if (userRow?.onboardingCompletedAt != null) {
    redirect("/projects");
  }
  if (latestProject && !userRow?.onboardingStep) {
    redirect("/projects");
  }

  const canResumeAfterProject = Boolean(latestProject);
  const initialStep = canResumeAfterProject
    ? isConnectOnboardingStep(userRow?.onboardingStep) || Boolean(userRow?.acquisitionSource)
      ? "connect"
      : "attribution"
    : "workspace";

  const existingApiKey =
    canManageWorkspace && activeKey
      ? {
          id: activeKey.id,
          name: activeKey.name,
          keyPreview: activeKey.keyId
            ? `wl2_${activeKey.keyId.slice(0, 6)}••••••••`
            : "wl2_••••••••",
          scopes: parseJsonStringArray(activeKey.scopes),
          expiresAt: activeKey.expiresAt ? activeKey.expiresAt.toISOString() : null,
        }
      : null;

  return (
    <SetupOnboarding
      workspace={{ id: workspace.id, name: workspace.name }}
      plan={entitlements.plan}
      canManageWorkspace={canManageWorkspace}
      canManageBilling={canManageBilling}
      initialStep={initialStep}
      initialGoal={userRow?.onboardingGoal === "FORM" ? "FORM" : "WAITLIST"}
      initialCreatedProject={latestProject}
      initialAttribution={{
        source: userRow?.acquisitionSource || null,
        detail: userRow?.acquisitionDetail || "",
      }}
      existingApiKey={existingApiKey}
    />
  );
}
