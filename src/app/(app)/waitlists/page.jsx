import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ProductContentSkeleton } from "@/components/product/content-skeleton";
import { CreateWaitlistDialog } from "@/components/product/create-waitlist-dialog";
import { WaitlistRowActions } from "@/components/product/waitlist-row-actions";
import {
  KindTabs,
  MobileWaitlistSort,
  SortableHeading,
  StatusTabs,
  WaitlistSearch,
  WaitlistSearchProvider,
} from "@/components/product/waitlists-toolbar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getWorkspaceUsageSummary } from "@/lib/billing/audience-visibility.mjs";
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

const waitlistTableWrap = [
  "relative w-full min-w-0 max-w-full overflow-hidden rounded-none border-0 bg-product-bg-surface",
  "[&_[data-slot=table-container]]:max-w-full [&_[data-slot=table-container]]:overflow-x-auto",
  "[&_[data-slot=table-container]]:no-scrollbar",
  "[&_table]:w-full [&_table]:min-w-[760px] [&_table]:border-collapse [&_table]:text-sm [&_table]:table-fixed",
  "[&_th]:text-left [&_th]:border-b [&_th]:border-product-border-subtle",
  "[&_thead_th]:px-3 [&_thead_th]:pt-0 [&_thead_th]:pb-2",
  "[&_thead_th]:font-medium [&_thead_th]:text-product-text-secondary",
  "[&_tbody_th]:px-3 [&_tbody_th]:py-4 [&_tbody_th]:font-medium",
  "[&_tbody_td]:px-3 [&_tbody_td]:py-4",
  "[&_tbody_td]:text-product-text-secondary [&_tbody_td]:tabular-nums",
  "[&_tbody_td:nth-child(2)]:text-product-text-primary",
  "[&_tbody_tr:hover]:bg-neutral-50",
  "[&_th:first-child]:w-7/25 [&_th:nth-child(2)]:w-11/100 [&_th:nth-child(3)]:w-9/50",
  "[&_th:nth-child(4)]:w-7/50 [&_th:nth-child(5)]:w-4/25 [&_th:nth-child(6)]:w-16",
].join(" ");

const waitlistRowLink = [
  "flex w-fit min-h-11 flex-wrap items-center gap-2 py-1",
  "text-sm text-product-text-primary hover:underline hover:underline-offset-4",
].join(" ");

const waitlistCellLink =
  "inline-flex min-h-11 items-center whitespace-nowrap py-3 text-sm text-product-text-primary";

const waitlistEmpty = [
  "mx-auto grid w-full max-w-2xl justify-items-center border-0 bg-transparent px-5 py-16 text-center",
  "[&_p]:max-w-100 [&_p]:text-balance [&_p]:text-sm [&_p]:text-product-text-secondary",
].join(" ");
const WAITLIST_DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function ProjectTypeBadge({ kind }) {
  const isForm = kind === "FORM";
  return (
    <span
      className={
        isForm
          ? "inline-flex items-center rounded-full border border-product-border-subtle bg-product-bg-inset px-2 py-0.5 text-[11px] font-medium text-product-text-secondary"
          : "inline-flex items-center rounded-full border border-product-border-subtle bg-white px-2 py-0.5 text-[11px] font-medium text-product-text-primary"
      }
    >
      {isForm ? "Form" : "Waitlist"}
    </span>
  );
}

function FreeUsageStrip({ usage, workspaceId }) {
  if (!usage || usage.plan !== "FREE") return null;
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface px-4 py-2.5 text-xs text-product-text-secondary">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
        <span>
          <strong className="font-semibold text-product-text-primary">Free plan</strong>
        </span>
        <span>
          Waitlists:{" "}
          <strong className="font-medium text-product-text-primary">
            {usage.waitlistsUsed}/{usage.waitlistsLimit}
          </strong>
        </span>
        <span>
          Forms:{" "}
          <strong className="font-medium text-product-text-primary">
            {usage.formsUsed}/{usage.formsLimit}
          </strong>
        </span>
        <span>
          Visible this month:{" "}
          <strong className="font-medium text-product-text-primary">
            {usage.monthlyVisibleUsed.toLocaleString()}/{usage.monthlyVisibleLimit.toLocaleString()}
          </strong>{" "}
          (keeps collecting after limit)
        </span>
      </div>
      <Link
        href={`/settings?section=billing&workspaceId=${encodeURIComponent(workspaceId)}`}
        className="font-semibold text-product-text-primary underline underline-offset-4 hover:text-product-success-text"
      >
        Upgrade to Pro
      </Link>
    </div>
  );
}

function WaitlistsTable({ waitlists, query, status, kind, sort }) {
  return (
    <div className={waitlistTableWrap}>
      <Table scrollLabel="Projects table">
        <caption className="sr-only">Your waitlists and forms</caption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Project</TableHead>
            <TableHead scope="col">Visitors</TableHead>
            <SortableHeading
              column="subscribers"
              label="Responses"
              query={query}
              status={status}
              kind={kind}
              sort={sort}
            />
            <TableHead scope="col">Conversion</TableHead>
            <TableHead scope="col">Updated</TableHead>
            <TableHead scope="col">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {waitlists.map((waitlist) => {
            const visitors = waitlist._count.impressions;
            const signups = waitlist._count.signUps;
            const conversion = visitors > 0 ? `${((signups / visitors) * 100).toFixed(1)}%` : "-";
            const projectLabel = waitlist.kind === "FORM" ? "Untitled form" : "Untitled waitlist";
            return (
              <TableRow key={waitlist.id}>
                <TableHead scope="row">
                  <Link
                    prefetch={false}
                    href={`/waitlists/${waitlist.id}`}
                    aria-label={`Open ${waitlist.name || projectLabel}`}
                    className={waitlistRowLink}
                  >
                    <span>{waitlist.name || projectLabel}</span>
                    <ProjectTypeBadge kind={waitlist.kind} />
                  </Link>
                  {waitlist.description && (
                    <p className="max-w-prose text-caption">{waitlist.description}</p>
                  )}
                </TableHead>
                <TableCell data-label="Visitors">{visitors.toLocaleString()}</TableCell>
                <TableCell data-label="Responses">
                  <Link
                    prefetch={false}
                    href={`/waitlists/${waitlist.id}/subscribers`}
                    aria-label={`View responses of ${waitlist.name || projectLabel}`}
                    className={waitlistCellLink}
                  >
                    {signups.toLocaleString()}
                  </Link>
                </TableCell>
                <TableCell data-label="Conversion">
                  <Link
                    prefetch={false}
                    href={`/waitlists/${waitlist.id}/analytics`}
                    aria-label={`View insights of ${waitlist.name || projectLabel}`}
                    className={waitlistCellLink}
                  >
                    {conversion}
                  </Link>
                </TableCell>
                <TableCell data-label="Updated">
                  <time dateTime={waitlist.updatedAt.toISOString()}>
                    {WAITLIST_DATE_FORMAT.format(waitlist.updatedAt)}
                  </time>
                </TableCell>
                <TableCell data-label="Actions">
                  <WaitlistRowActions kind={waitlist.kind} id={waitlist.id} name={waitlist.name} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

function WaitlistsEmptyState({
  query,
  status,
  kind,
  sort,
  hasFilters,
  workspaceId,
  canManageBilling,
}) {
  if (!hasFilters) {
    return (
      <div className={waitlistEmpty}>
        <h2 className="mb-2! text-xl">Build a waitlist or an interactive form.</h2>
        <p>
          Launch a viral waitlist with referral queues, or publish a conversational form in minutes.
        </p>
        <div className="mt-5">
          <CreateWaitlistDialog
            initialKind={kind}
            key={kind}
            first
            workspaceId={workspaceId}
            canManageBilling={canManageBilling}
          />
        </div>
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
  canManageBilling,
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
      <WaitlistsTable waitlists={waitlists} query={query} status={status} kind={kind} sort={sort} />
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
      workspaceId={workspaceId}
      canManageBilling={canManageBilling}
    />
  );
}

export default async function WaitlistsPage({ searchParams }) {
  const [{ user, workspace }, params, cookieStore] = await Promise.all([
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
      redirect(`/waitlists/new?blueprint=${encodeURIComponent(activeBlueprint.id)}`);
    }
  }
  const query = normalizeWaitlistSearch(params?.q);
  const status = normalizeWaitlistStatus(params?.status);
  const kind = normalizeWaitlistKind(params?.kind);
  const sort = normalizeWaitlistSort(params?.sort);
  const requestedPage =
    typeof params?.page === "string" && /^\d+$/.test(params.page) ? Number(params.page) : 1;
  const canManageBilling = workspace.members?.[0]?.role === "OWNER";
  const [usage, results] = await Promise.all([
    getWorkspaceUsageSummary(prisma, workspace.id).catch(() => null),
    Promise.resolve(
      renderWaitlistsResults({
        userId: user.id,
        workspaceId: workspace.id,
        canManageBilling,
        query,
        status,
        kind,
        sort,
        requestedPage,
      }),
    ),
  ]);
  return (
    <WaitlistSearchProvider query={query}>
      <section aria-label="Projects">
        <FreeUsageStrip usage={usage} workspaceId={workspace.id} />
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <KindTabs query={query} status={status} kind={kind} sort={sort} />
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
        <div className="mb-4">
          <MobileWaitlistSort query={query} status={status} kind={kind} sort={sort} />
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
