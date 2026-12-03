import { Suspense } from "react";

import { ApiKeysClient } from "@/components/api-keys-client";
import { AuditLog } from "@/components/product/audit-log";
import { DeleteWorkspace } from "@/components/product/delete-workspace";
import { EmailSenderPanel } from "@/components/product/email-sender-panel";
import { IntegrationsPanel } from "@/components/product/integrations-panel";
import { LeaveWorkspace } from "@/components/product/leave-workspace";
import { ProfileForm, WorkspaceNameForm } from "@/components/product/settings-forms";
import { SettingsLoadError } from "@/components/product/settings-load-error";
import { SettingsPanelSkeleton } from "@/components/product/settings-panel-skeleton";
import { SettingsSectionNavigation } from "@/components/product/settings-section-nav";
import { TeamAccessSettings } from "@/components/product/team-access-settings";
import { WorkspaceBillingSettings } from "@/components/product/workspace-billing-settings";
import {
  effectiveWorkspacePlan,
  getWorkspaceEntitlements,
  isDetachedCustomerId,
} from "@/lib/billing/plans.mjs";
import { env } from "@/lib/env.mjs";
import prisma from "@/lib/prisma";
import { currentWorkspace } from "@/lib/workspaces/current";

export const metadata = { title: "Settings" };

async function SelectedSettings({
  section,
  user,
  workspace,
  workspaces,
  role,
  checkoutReturn,
  workspaceIsSelected,
  composioReturnContext,
}) {
  const canManage = ["OWNER", "ADMIN"].includes(role);
  if (section === "api-keys")
    return (
      <section className="max-w-190 min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <header className="mb-8">
          <h2 id="settings-panel-heading" className="mb-1.5!">
            API keys
          </h2>
          <p className="text-product-text-secondary">
            Connect your server to a waitlist. Each key is shown only when you create it.
          </p>
        </header>
        {canManage ? (
          <ApiKeysClient key={workspace.id} workspaceId={workspace.id} />
        ) : (
          <p className="text-product-text-secondary">
            Only workspace owners and admins can manage API keys.
          </p>
        )}
      </section>
    );
  if (section === "profile")
    return (
      <section className="max-w-190 min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <header className="mb-9 max-[760px]:mb-6">
          <h2 id="settings-panel-heading" className="mb-1.5!">
            Profile
          </h2>
          <p className="text-product-text-secondary">Your personal details.</p>
        </header>
        <ProfileForm key={user.id} name={user.name} />
        <div className="my-9">
          <h3 className="mb-2! text-sm! font-medium!">Email address</h3>
          <p className="mb-1.5! wrap-anywhere">{user.email}</p>
          <p className="mb-1.5! text-sm leading-relaxed wrap-anywhere text-product-text-secondary">
            Managed by your sign-in provider.
          </p>
        </div>
      </section>
    );
  if (section === "team") {
    const [results, entitlements] = await Promise.all([
      Promise.allSettled([
        prisma.workspaceMember.findMany({
          where: { workspaceId: workspace.id },
          orderBy: [{ role: "asc" }, { createdAt: "asc" }],
          select: {
            userId: true,
            role: true,
            createdAt: true,
            user: { select: { name: true, email: true, image: true, imageUrl: true } },
          },
        }),
        canManage
          ? prisma.workspaceInvitation.findMany({
              where: {
                workspaceId: workspace.id,
                status: { in: ["PENDING", "SEND_FAILED"] },
                expiresAt: { gt: new Date() },
              },
              orderBy: { createdAt: "desc" },
              take: 50,
              select: {
                id: true,
                emailNormalized: true,
                role: true,
                status: true,
                createdAt: true,
                expiresAt: true,
              },
            })
          : Promise.resolve([]),
      ]),
      getWorkspaceEntitlements(prisma, workspace.id),
    ]);
    return (
      <section className="max-w-190 min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <header className="mb-9 max-[760px]:mb-6">
          <h2 id="settings-panel-heading" className="mb-1.5!">
            Members
          </h2>
          <p className="text-product-text-secondary">People with access to {workspace.name}.</p>
        </header>
        {results.every((result) => result.status === "fulfilled") ? (
          <TeamAccessSettings
            workspaceId={workspace.id}
            members={results[0].value}
            invitations={results[1].value}
            canManage={canManage}
            canInviteAdmins={role === "OWNER"}
            canManageBilling={role === "OWNER"}
            plan={entitlements.plan}
            memberLimit={entitlements.members}
            secureInvitesConfigured={Boolean(process.env.WEBHOOK_SECRET_ENCRYPTION_KEY)}
            currentUserId={user.id}
          />
        ) : (
          <SettingsLoadError
            title="Members couldn’t load"
            message="Try again to see your workspace members and invitations."
          />
        )}
      </section>
    );
  }
  if (section === "audit") {
    let events = [];
    try {
      events = await prisma.workspaceAuditEvent.findMany({
        where: { workspaceId: workspace.id },
        orderBy: [{ createdAt: "desc" }],
        take: 200,
        select: {
          id: true,
          action: true,
          resourceType: true,
          resourceId: true,
          resourceName: true,
          detail: true,
          createdAt: true,
          user: { select: { name: true, email: true } },
        },
      });
    } catch {
      return (
        <SettingsLoadError
          title="Audit couldn’t load"
          message="Try again to see recent workspace activity."
        />
      );
    }
    return (
      <section className="max-w-190 min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <AuditLog
          events={events.map((event) => ({
            ...event,
            createdAt: event.createdAt.toISOString(),
            userName: event.user?.name || null,
            userEmail: event.user?.email || null,
          }))}
        />
      </section>
    );
  }
  if (section === "workspace") {
    const isOwner = role === "OWNER";
    return (
      <section className="max-w-190 min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <header className="mb-9 max-[760px]:mb-6">
          <h2 id="settings-panel-heading" className="mb-1.5!">
            Workspace
          </h2>
          <p className="text-product-text-secondary">
            Rename or {isOwner ? "delete" : "leave"} {workspace.name}.
          </p>
        </header>
        <WorkspaceNameForm
          key={`workspace-name:${workspace.id}`}
          workspaceId={workspace.id}
          name={workspace.name}
          canManage={canManage}
        />
        {isOwner ? (
          <DeleteWorkspace
            workspaceId={workspace.id}
            workspaceName={workspace.name}
            isPersonal={Boolean(workspace.personalOwnerId)}
          />
        ) : (
          <LeaveWorkspace workspaceId={workspace.id} workspaceName={workspace.name} />
        )}
      </section>
    );
  }
  if (section === "billing") {
    const [subscription, waitlistCount, signupCount, memberCount, entitlements] = await Promise.all(
      [
        prisma.workspaceSubscription.findUnique({
          where: { workspaceId: workspace.id },
          select: {
            interval: true,
            status: true,
            currentPeriodEnd: true,
            cancelAtPeriodEnd: true,
            dodoCustomerId: true,
          },
        }),
        prisma.waitList.count({ where: { workspaceId: workspace.id } }),
        prisma.workspace
          .findUnique({
            where: { id: workspace.id },
            select: { signupUsageCount: true },
          })
          .then((record) => record?.signupUsageCount || 0),
        prisma.workspaceMember.count({ where: { workspaceId: workspace.id } }),
        getWorkspaceEntitlements(prisma, workspace.id),
      ],
    );
    const otherOwnedIds = workspaces
      .filter((item) => item.id !== workspace.id && item.members?.[0]?.role === "OWNER")
      .map((item) => item.id);
    const otherSubscriptions = otherOwnedIds.length
      ? await prisma.workspaceSubscription.findMany({
          where: { workspaceId: { in: otherOwnedIds } },
          select: {
            plan: true,
            status: true,
            currentPeriodEnd: true,
            pastDueEndsAt: true,
            cancelAtPeriodEnd: true,
            lastEventAt: true,
            workspace: { select: { id: true, name: true } },
          },
        })
      : [];
    const otherProWorkspace =
      otherSubscriptions.find((row) => effectiveWorkspacePlan(row) === "PRO")?.workspace ?? null;
    return (
      <WorkspaceBillingSettings
        workspaceId={workspace.id}
        workspaceName={workspace.name}
        plan={entitlements.plan}
        interval={subscription?.interval || null}
        status={subscription?.status || "FREE"}
        currentPeriodEnd={subscription?.currentPeriodEnd?.toISOString() || null}
        cancelAtPeriodEnd={subscription?.cancelAtPeriodEnd === true}
        canManageBilling={role === "OWNER"}
        waitlistCount={waitlistCount}
        signupCount={signupCount}
        memberCount={memberCount}
        hasBillingCustomer={Boolean(
          subscription?.dodoCustomerId && !isDetachedCustomerId(subscription.dodoCustomerId),
        )}
        checkoutReturn={checkoutReturn}
        workspaceIsSelected={workspaceIsSelected}
        otherProWorkspace={otherProWorkspace}
      />
    );
  }

  if (section === "email-sender") {
    const [resendResult, cloudflareEmailResult] = await Promise.allSettled([
      prisma.workspaceIntegration.findUnique({
        where: { workspaceId_provider: { workspaceId: workspace.id, provider: "RESEND" } },
        select: {
          id: true,
          workspaceId: true,
          status: true,
          fromEmail: true,
          lastTestedAt: true,
          lastErrorCode: true,
          webhookSecretCiphertext: true,
        },
      }),
      prisma.workspaceIntegration.findUnique({
        where: {
          workspaceId_provider: { workspaceId: workspace.id, provider: "CLOUDFLARE_EMAIL" },
        },
        select: {
          id: true,
          workspaceId: true,
          status: true,
          fromEmail: true,
          providerConfig: true,
          lastTestedAt: true,
          lastErrorCode: true,
        },
      }),
    ]);
    const resendConnection = resendResult.status === "fulfilled" ? resendResult.value : null;
    const cloudflareEmailConnection =
      cloudflareEmailResult.status === "fulfilled" ? cloudflareEmailResult.value : null;

    return (
      <section className="max-w-190 min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <EmailSenderPanel
          key={workspace.id}
          workspaceId={workspace.id}
          initialResendConnection={
            resendConnection && {
              id: resendConnection.id,
              workspaceId: resendConnection.workspaceId,
              status: resendConnection.status,
              fromEmail: resendConnection.fromEmail,
              lastTestedAt: resendConnection.lastTestedAt,
              lastErrorCode: resendConnection.lastErrorCode,
              webhookConfigured: Boolean(resendConnection.webhookSecretCiphertext),
            }
          }
          resendLoadError={resendResult.status !== "fulfilled"}
          initialCloudflareEmailConnection={
            cloudflareEmailConnection && {
              id: cloudflareEmailConnection.id,
              workspaceId: cloudflareEmailConnection.workspaceId,
              status: cloudflareEmailConnection.status,
              fromEmail: cloudflareEmailConnection.fromEmail,
              accountId:
                typeof cloudflareEmailConnection.providerConfig?.accountId === "string"
                  ? cloudflareEmailConnection.providerConfig.accountId
                  : null,
              lastTestedAt: cloudflareEmailConnection.lastTestedAt,
              lastErrorCode: cloudflareEmailConnection.lastErrorCode,
            }
          }
          cloudflareEmailLoadError={cloudflareEmailResult.status !== "fulfilled"}
          accountEmail={user.email}
          appOrigin={env.BETTER_AUTH_URL}
          canManage={canManage}
        />
      </section>
    );
  }

  const [waitlistsResult, webhookCountResult] = await Promise.allSettled([
    prisma.waitList.findMany({
      where: { workspaceId: workspace.id },
      select: { id: true, name: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.webhookSubscription.count({
      where: { waitList: { workspaceId: workspace.id } },
    }),
  ]);

  return (
    <section className="min-w-0 flex-1" aria-labelledby="settings-panel-heading">
      <IntegrationsPanel
        key={workspace.id}
        workspaceId={workspace.id}
        accountEmail={user.email}
        waitlists={waitlistsResult.status === "fulfilled" ? waitlistsResult.value : []}
        waitlistsLoadError={waitlistsResult.status !== "fulfilled"}
        webhookCount={webhookCountResult.status === "fulfilled" ? webhookCountResult.value : 0}
        webhookCountError={webhookCountResult.status !== "fulfilled"}
        canManage={canManage}
        composioReturnContext={composioReturnContext}
      />
    </section>
  );
}

export default async function SettingsPage({ searchParams }) {
  const [currentContext, query] = await Promise.all([currentWorkspace(), searchParams]);
  const section = [
    "profile",
    "workspace",
    "team",
    "email-sender",
    "integrations",
    "api-keys",
    "audit",
    "billing",
  ].includes(query.section)
    ? query.section
    : "profile";
  const requestedWorkspace =
    typeof query.workspaceId === "string"
      ? currentContext.workspaces.find((workspace) => workspace.id === query.workspaceId)
      : null;
  const context = requestedWorkspace
    ? { ...currentContext, workspace: requestedWorkspace }
    : currentContext;
  return (
    <div className="mx-auto w-full max-w-280">
      <div className="flex items-start gap-8 max-[760px]:flex-col max-[760px]:gap-8 lg:gap-12 xl:gap-18">
        <aside className="sticky top-6 w-52.5 min-w-0 shrink-0 max-[760px]:static max-[760px]:w-full">
          <h1 className="mt-0! mb-7.5! text-xl! max-[760px]:mb-4!">Settings</h1>
          <SettingsSectionNavigation section={section} workspaceId={context.workspace.id} />
        </aside>
        <Suspense key={`${context.workspace.id}:${section}`} fallback={<SettingsPanelSkeleton />}>
          <SelectedSettings
            section={section}
            {...context}
            role={context.workspace.members[0]?.role}
            checkoutReturn={query.checkout === "return"}
            workspaceIsSelected={context.workspace.id === currentContext.workspace.id}
            composioReturnContext={
              query.composioAttempt
                ? {
                    attemptId: query.composioAttempt,
                    toolkitSlug: query.composioToolkit,
                    accountId: query.connected_account_id,
                    status: query.status,
                  }
                : null
            }
          />
        </Suspense>
      </div>
    </div>
  );
}
