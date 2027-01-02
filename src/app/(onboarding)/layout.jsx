import { Suspense } from "react";

import { ProductContentSkeleton } from "@/components/product/content-skeleton";
import { getWorkspaceEntitlements } from "@/lib/billing/plans.mjs";
import { PostHogUserSync } from "@/lib/posthog/user-sync";
import prisma from "@/lib/prisma";
import { publicFontClasses } from "@/lib/public-fonts";
import { cn } from "@/lib/utils";
import { currentWorkspace } from "@/lib/workspaces/current";
import { ReactQueryProvider } from "@/providers/query";

export const metadata = {
  robots: { index: false, follow: false },
  title: { template: "%s | Waitlyze", default: "Get started | Waitlyze" },
};

async function OnboardingLayoutData({ children }) {
  const { user, workspace } = await currentWorkspace();
  const [entitlements, memberCount] = await Promise.all([
    getWorkspaceEntitlements(prisma, workspace.id),
    prisma.workspaceMember.count({ where: { workspaceId: workspace.id } }),
  ]);
  const role = workspace.members?.[0]?.role || "MEMBER";

  return (
    <div className={cn("product-ui min-h-dvh bg-product-bg-page", publicFontClasses)}>
      <PostHogUserSync
        userId={user.id}
        plan={entitlements.plan}
        role={role}
        workspaceId={workspace.id}
        memberCount={memberCount}
      />
      <ReactQueryProvider>
        <Suspense
          fallback={
            <main className="mx-auto w-full max-w-2xl px-5 py-14">
              <ProductContentSkeleton label="Loading setup" variant="page" />
            </main>
          }
        >
          {children}
        </Suspense>
      </ReactQueryProvider>
    </div>
  );
}

function OnboardingLayoutFallback() {
  return (
    <div className={cn("product-ui min-h-dvh bg-product-bg-page", publicFontClasses)}>
      <main className="mx-auto w-full max-w-2xl px-5 py-14">
        <ProductContentSkeleton label="Loading your workspace" variant="page" />
      </main>
    </div>
  );
}

export default function OnboardingLayout({ children }) {
  return (
    <Suspense fallback={<OnboardingLayoutFallback />}>
      <OnboardingLayoutData>{children}</OnboardingLayoutData>
    </Suspense>
  );
}
