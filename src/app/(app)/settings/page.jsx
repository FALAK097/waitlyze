import { Suspense } from "react";

import { ApiKeysClient } from "@/components/api-keys-client";
import { AuditLog } from "@/components/product/audit-log";
import { DeleteWorkspace } from "@/components/product/delete-workspace";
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
import { CUSTOMER_EMAIL_PROVIDER_META } from "@/lib/integrations/customer-email-sender.mjs";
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
  initialApiKeysTab,
}) {
  const canManage = ["OWNER", "ADMIN"].includes(role);
  if (section === "api-keys")
    return (
      <section className="min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <header className="mb-8">
          <h2 id="settings-panel-heading" className="mb-1.5!">
            API keys & MCP
          </h2>
          <p className="text-product-text-secondary">
            Use API keys for your backend, or connect an AI assistant via MCP.
          </p>
        </header>
        <ApiKeysClient
          key={workspace.id}
          workspaceId={workspace.id}
          initialTab={canManage ? initialApiKeysTab : "mcp"}
          canManageKeys={canManage}
        />
      </section>
    );
  if (section === "profile")
    return (
      <section className="min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <header className="mb-9 max-md:mb-6">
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
      <section className="min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <header className="mb-9 max-md:mb-6">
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
      <section className="min-w-0 flex-1" aria-labelledby="settings-panel-heading">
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
      <section className="min-w-0 flex-1" aria-labelledby="settings-panel-heading">
        <header className="mb-9 max-md:mb-6">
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
    const [subscription, waitlistCount, formCount, workspaceRow, memberCount, entitlements] =
      await Promise.all([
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
        prisma.waitList.count({ where: { workspaceId: workspace.id, kind: "WAITLIST" } }),
        prisma.waitList.count({ where: { workspaceId: workspace.id, kind: "FORM" } }),
        prisma.workspace.findUnique({
          where: { id: workspace.id },
          select: {
            signupUsageCount: true,
            monthlySignupUsageCount: true,
            signupUsageMonth: true,
          },
        }),
        prisma.workspaceMember.count({ where: { workspaceId: workspace.id } }),
        getWorkspaceEntitlements(prisma, workspace.id),
      ]);
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthlyVisibleCount =
      workspaceRow?.signupUsageMonth === currentMonth
        ? workspaceRow.monthlySignupUsageCount || 0
        : 0;
    const signupCount = workspaceRow?.signupUsageCount || 0;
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
        formCount={formCount}
        monthlyVisibleCount={monthlyVisibleCount}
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

  const [waitlistsResult, webhookCountResult, emailSenderResult] = await Promise.allSettled([
    prisma.waitList.findMany({
      where: { workspaceId: workspace.id },
      select: { id: true, name: true, kind: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.webhookSubscription.count({
      where: { waitList: { workspaceId: workspace.id } },
    }),
    prisma.workspaceIntegration.findMany({
      where: { workspaceId: workspace.id, provider: { in: ["EMAIL_SENDER", "RESEND"] } },
      select: {
        id: true,
        provider: true,
        status: true,
        fromEmail: true,
        providerConfig: true,
        lastTestedAt: true,
        lastErrorCode: true,
        updatedAt: true,
      },
    }),
  ]);

  let emailSenderSummary = null;
  if (emailSenderResult.status === "fulfilled") {
    const senderRow = emailSenderResult.value.find((row) => row.provider === "EMAIL_SENDER");
    const legacyRow = emailSenderResult.value.find((row) => row.provider === "RESEND");
    const senderConfig =
      senderRow?.providerConfig && typeof senderRow.providerConfig === "object"
        ? senderRow.providerConfig
        : {};
    const toolkitSlug =
      typeof senderConfig.toolkitSlug === "string" ? senderConfig.toolkitSlug : null;
    emailSenderSummary = {
      sender: senderRow
        ? {
            id: senderRow.id,
            status: senderRow.status,
            fromEmail: senderRow.fromEmail,
            lastTestedAt: senderRow.lastTestedAt?.toISOString() || null,
            updatedAt: senderRow.updatedAt?.toISOString() || null,
            lastErrorCode: senderRow.lastErrorCode,
            connectionId:
              typeof senderConfig.connectionId === "string" ? senderConfig.connectionId : null,
            toolkitSlug,
            providerName:
              (toolkitSlug && CUSTOMER_EMAIL_PROVIDER_META[toolkitSlug]?.name) ||
              toolkitSlug ||
              "Email sender",
            transactionalId:
              typeof senderConfig.transactionalId === "string" ? senderConfig.transactionalId : "",
            transactionalStream:
              typeof senderConfig.transactionalStream === "string"
                ? senderConfig.transactionalStream
                : "",
            broadcastStream:
              typeof senderConfig.broadcastStream === "string" ? senderConfig.broadcastStream : "",
          }
        : null,
      legacyResend: legacyRow
        ? {
            id: legacyRow.id,
            status: legacyRow.status,
            fromEmail: legacyRow.fromEmail,
            lastTestedAt: legacyRow.lastTestedAt?.toISOString() || null,
            lastErrorCode: legacyRow.lastErrorCode,
          }
        : null,
    };
  }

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
        emailSenderSummary={emailSenderSummary}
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
    <div className="w-full min-w-0">
      <div className="flex items-start gap-8 max-md:flex-col max-md:items-stretch max-md:gap-8 lg:gap-12 xl:gap-18">
        <aside className="sticky top-6 w-52.5 min-w-0 shrink-0 max-md:static max-md:w-full">
          <h1 className="mt-0! mb-7.5! text-xl! max-md:mb-4!">Settings</h1>
          <SettingsSectionNavigation section={section} workspaceId={context.workspace.id} />
        </aside>
        <Suspense key={`${context.workspace.id}:${section}`} fallback={<SettingsPanelSkeleton />}>
          <SelectedSettings
            section={section}
            {...context}
            role={context.workspace.members[0]?.role}
            checkoutReturn={query.checkout === "return"}
            workspaceIsSelected={context.workspace.id === currentContext.workspace.id}
            initialApiKeysTab={query.tab === "mcp" ? "mcp" : "keys"}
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
