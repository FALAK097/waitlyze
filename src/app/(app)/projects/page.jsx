import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ProjectChoices } from "@/components/onboarding/product-tour";
import { ResumeOnboardingBanner } from "@/components/onboarding/resume-onboarding-banner";
import { ProductContentSkeleton } from "@/components/product/content-skeleton";
import { CreateWaitlistDialog } from "@/components/product/create-waitlist-dialog";
import { ProjectsTable } from "@/components/product/projects-table";
import {
  StatusTabs,
  WaitlistSearch,
  WaitlistSearchProvider,
} from "@/components/product/waitlists-toolbar";
import { getWorkspaceUsageSummary } from "@/lib/billing/audience-visibility.mjs";
import { isConnectOnboardingStep } from "@/lib/onboarding/constants.mjs";
import prisma from "@/lib/prisma";
import {
  BLUEPRINT_COOKIE_NAME,
  getActiveToolBlueprint,
  verifyBlueprintCookieValue,
} from "@/lib/tools/blueprint.mjs";
import {
  normalizeWaitlistKind,
  normalizeWaitlistSearch,
  normalizeWaitlistSort,
  normalizeWaitlistStatus,
  waitlistKindWhere,
  waitlistSearchWhere,
  waitlistSortOrderBy,
  waitlistsHref,
  waitlistStatusWhere,
  WAITLIST_STATUS_FILTERS,
} from "@/lib/waitlist-search.mjs";
import { currentWorkspace } from "@/lib/workspaces/current";
import { campaignScope } from "@/lib/workspaces/service.mjs";

export const metadata = { title: "Projects" };

const PAGE_SIZE = 25;

const waitlistEmpty = [
  "mx-auto grid w-full max-w-2xl justify-items-center border-0 bg-transparent px-5 py-16 text-center",
  "[&_p]:max-w-100 [&_p]:text-balance [&_p]:text-sm [&_p]:text-product-text-secondary",
].join(" ");
function WaitlistsEmptyState({ query, status, kind, sort, hasFilters }) {
  if (!hasFilters) {
    return (
      <div className={waitlistEmpty}>
        <h2 className="mb-2! text-xl">What would you like to create?</h2>
        <p className="mb-5!">Preview your draft and publish when you’re ready.</p>
        <ProjectChoices />
      </div>
    );
  }

  const selectedFilter =
    WAITLIST_STATUS_FILTERS.find((filter) => filter.value === status) || WAITLIST_STATUS_FILTERS[0];
  const typeWord = kind === "FORM" ? "forms" : kind === "WAITLIST" ? "waitlists" : "projects";
  const title = query
    ? `No ${typeWord} found`
    : `No ${selectedFilter.label.toLowerCase()} ${typeWord}`;
  const description = query
    ? status
      ? `Try another name, or clear your search to see all ${selectedFilter.label.toLowerCase()} ${typeWord}.`
      : "Try another name or clear your search."
    : `There aren't any ${selectedFilter.label.toLowerCase()} ${typeWord} in this workspace yet.`;
  const clearHref = query
    ? waitlistsHref({ query, status, kind, sort, includeQuery: false })
    : waitlistsHref({ query, status: null, kind: null, sort });
  const clearLabel = query ? "Clear search" : "View all projects";

  return (
    <div className={waitlistEmpty}>
      <h2 className="mb-2! text-xl">{title}</h2>
      <p>{description}</p>
      <Link prefetch={false} href={clearHref} className="mt-5 inline-block">
        {clearLabel}
      </Link>
    </div>
  );
}

async function WaitlistsResults({ results }) {
  return await results;
}

async function renderWaitlistsResults({
  userId,
  workspaceId,
  query,
  status,
  kind,
  sort,
  requestedPage,
}) {
  let total;
  let page;
  let pageCount;
  let waitlists;
  try {
    const where = {
      ...campaignScope(userId, "viewCampaign", workspaceId),
      ...waitlistSearchWhere(query),
      ...waitlistStatusWhere(status),
      ...waitlistKindWhere(kind),
    };
    const initialPage =
      Number.isSafeInteger(requestedPage) && requestedPage <= 1000 ? Math.max(1, requestedPage) : 1;
    const findPage = (pageNumber) =>
      prisma.waitList.findMany({
        where,
        select: {
          id: true,
          name: true,
          description: true,
          status: true,
          kind: true,
          presentationMode: true,
          updatedAt: true,
          _count: {
            select: {
              signUps: { where: { submissionStatus: { not: "PARTIAL" } } },
              impressions: true,
            },
          },
        },
        orderBy: waitlistSortOrderBy(sort),
        skip: (pageNumber - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      });
    const [count, initialWaitlists] = await Promise.all([
      prisma.waitList.count({ where }),
      findPage(initialPage),
    ]);
    total = count;
    pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    page = Math.min(Math.max(1, requestedPage), pageCount);
    waitlists = page === initialPage ? initialWaitlists : await findPage(page);
  } catch (error) {
    console.error("Error loading projects:", error);
    return (
      <div
        className="rounded-xl border border-product-border-subtle bg-product-bg-surface px-6 py-16 text-center"
        role="alert"
      >
        <h2 className="mb-2! text-xl">Projects couldn’t load</h2>
        <p className="text-sm text-product-text-secondary">
          Your workspace is safe. Try loading this page again.
        </p>
        <a href={waitlistsHref({ query, status, kind, sort })} className="mt-5 inline-block">
          Try again
        </a>
      </div>
    );
  }
  const hasFilters = !!query || !!status || !!kind;
  const resultsAnnouncement = `${total} ${total === 1 ? "project" : "projects"}${query ? ` matching “${query}”` : ""}`;
  return waitlists.length ? (
    <>
      <p className="sr-only" aria-live="polite">
        {resultsAnnouncement}
      </p>
      <ProjectsTable waitlists={waitlists} query={query} status={status} kind={kind} sort={sort} />
      {pageCount > 1 && (
        <nav
          className="flex items-center justify-end gap-4 py-5 text-caption text-product-text-secondary"
          aria-label="Project pages"
        >
          {page === 1 ? (
            <span aria-disabled="true" className="inline-flex min-h-11 items-center p-2">
              Previous
            </span>
          ) : (
            <Link
              prefetch={false}
              href={waitlistsHref({ query, status, kind, sort, page: page - 1 })}
              className="inline-flex min-h-11 items-center p-2 text-product-text-primary no-underline"
            >
              Previous
            </Link>
          )}
          <span>
            Page {page} of {pageCount}
          </span>
          {page === pageCount ? (
            <span aria-disabled="true" className="inline-flex min-h-11 items-center p-2">
              Next
            </span>
          ) : (
            <Link
              prefetch={false}
              href={waitlistsHref({ query, status, kind, sort, page: page + 1 })}
              className="inline-flex min-h-11 items-center p-2 text-product-text-primary no-underline"
            >
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  ) : (
    <WaitlistsEmptyState
      query={query}
      status={status}
      kind={kind}
      sort={sort}
      hasFilters={hasFilters}
    />
  );
}

export default async function WaitlistsPage({ searchParams }) {
  const [{ user, workspace, workspaces }, params, cookieStore] = await Promise.all([
    currentWorkspace(),
    searchParams,
    cookies(),
  ]);
  const pendingBlueprint =
    params?.dismissBlueprint === "1"
      ? null
      : verifyBlueprintCookieValue(cookieStore.get(BLUEPRINT_COOKIE_NAME)?.value);
  if (pendingBlueprint?.id) {
    const activeBlueprint = await getActiveToolBlueprint(prisma, pendingBlueprint.id, user.id);
    if (activeBlueprint) {
      redirect(`/projects/new?blueprint=${encodeURIComponent(activeBlueprint.id)}`);
    }
  }
  const query = normalizeWaitlistSearch(params?.q);
  const status = normalizeWaitlistStatus(params?.status);
  const kind = normalizeWaitlistKind(params?.kind);
  const sort = normalizeWaitlistSort(params?.sort);
  const requestedPage =
    typeof params?.page === "string" && /^\d+$/.test(params.page) ? Number(params.page) : 1;
  const canManageBilling = workspace.members?.[0]?.role === "OWNER";
  const [usage, onboardingRow, results] = await Promise.all([
    getWorkspaceUsageSummary(prisma, workspace.id).catch(() => null),
    prisma.user
      .findUnique({
        where: { id: user.id },
        select: { onboardingCompletedAt: true, onboardingStep: true },
      })
      .catch(() => null),
    Promise.resolve(
      renderWaitlistsResults({
        userId: user.id,
        workspaceId: workspace.id,
        query,
        status,
        kind,
        sort,
        requestedPage,
      }),
    ),
  ]);
  const onboardingStep = onboardingRow?.onboardingStep || null;
  if (
    onboardingRow?.onboardingCompletedAt === null &&
    workspaces.length === 1 &&
    usage?.waitlistsUsed === 0 &&
    usage.formsUsed === 0 &&
    !query &&
    !kind &&
    !status &&
    (!onboardingStep || ["workspace", "template"].includes(onboardingStep))
  ) {
    redirect("/onboarding");
  }
  const resumeStepId = isConnectOnboardingStep(onboardingStep)
    ? "connect"
    : onboardingStep === "attribution" ||
        (onboardingStep === "template" && (usage?.waitlistsUsed > 0 || usage?.formsUsed > 0))
      ? "attribution"
      : null;
  const showResumeBanner = onboardingRow?.onboardingCompletedAt === null && Boolean(resumeStepId);
  if (usage?.waitlistsUsed === 0 && usage.formsUsed === 0 && !query && !kind && !status)
    return (
      <section aria-label="Projects">
        {showResumeBanner ? (
          <ResumeOnboardingBanner workspaceId={workspace.id} stepId={resumeStepId} />
        ) : null}
        {results}
      </section>
    );
  return (
    <WaitlistSearchProvider query={query}>
      <section aria-label="Projects">
        {showResumeBanner ? (
          <ResumeOnboardingBanner workspaceId={workspace.id} stepId={resumeStepId} />
        ) : null}
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <StatusTabs query={query} status={status} kind={kind} sort={sort} />
          </div>
          <div className="flex w-full min-w-0 items-center gap-3 lg:w-auto lg:justify-end">
            <WaitlistSearch status={status} kind={kind} sort={sort} />
            <div className="shrink-0">
              <CreateWaitlistDialog
                initialKind={kind}
                key={kind}
                workspaceId={workspace.id}
                canManageBilling={canManageBilling}
              />
            </div>
          </div>
        </div>
        <Suspense
          fallback={<ProductContentSkeleton label="Loading projects" variant="table" rows={5} />}
        >
          <WaitlistsResults results={results} />
        </Suspense>
      </section>
    </WaitlistSearchProvider>
  );
}
