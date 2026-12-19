import Link from "next/link";

import { ProjectKindIcon } from "@/components/product/project-kind-icon";
import { WaitlistRowActions } from "@/components/product/waitlist-row-actions";
import { SortableHeading } from "@/components/product/waitlists-toolbar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatProductDate } from "@/lib/product-date.mjs";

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
  "flex w-fit max-w-full min-w-0 min-h-11 items-center gap-2 py-1",
  "text-sm text-product-text-primary hover:underline hover:underline-offset-4",
].join(" ");

const waitlistCellLink =
  "inline-flex min-h-11 items-center whitespace-nowrap py-3 text-sm text-product-text-primary";

export function ProjectsTable({ waitlists, query, status, kind, sort }) {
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
            <TableHead scope="col" className="w-36">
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
                    href={`/projects/${waitlist.id}`}
                    aria-label={`Open ${waitlist.name || projectLabel}`}
                    className={waitlistRowLink}
                  >
                    <span className="min-w-0 wrap-anywhere whitespace-normal" dir="auto">
                      {waitlist.name || projectLabel}
                    </span>
                    <ProjectKindIcon kind={waitlist.kind} />
                  </Link>
                  {waitlist.description && (
                    <p
                      className="max-w-prose text-caption wrap-anywhere whitespace-normal"
                      dir="auto"
                    >
                      {waitlist.description}
                    </p>
                  )}
                </TableHead>
                <TableCell data-label="Visitors">{visitors.toLocaleString()}</TableCell>
                <TableCell data-label="Responses">
                  <Link
                    prefetch={false}
                    href={`/projects/${waitlist.id}/subscribers`}
                    aria-label={`View responses of ${waitlist.name || projectLabel}`}
                    className={waitlistCellLink}
                  >
                    {signups.toLocaleString()}
                  </Link>
                </TableCell>
                <TableCell data-label="Conversion">
                  <Link
                    prefetch={false}
                    href={`/projects/${waitlist.id}/analytics`}
                    aria-label={`View insights of ${waitlist.name || projectLabel}`}
                    className={waitlistCellLink}
                  >
                    {conversion}
                  </Link>
                </TableCell>
                <TableCell data-label="Updated">
                  <time dateTime={waitlist.updatedAt.toISOString()}>
                    {formatProductDate(waitlist.updatedAt, { includeTime: false })}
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
