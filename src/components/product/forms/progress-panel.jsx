import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { Disclosure } from "@/components/ui/disclosure";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function ProgressPanel({ progress, timeZone, showSummary = true }) {
  const [selected, setSelected] = useState("");
  const [sort, setSort] = useState("order");
  const [display, setDisplay] = useState("flow");
  if (!progress) return null;
  const { versions, waitListId } = progress;
  const current = versions.find((v) => String(v.revision) === selected) || versions[0];
  const largest = current?.pages
    .filter((page) => page.exits > 0)
    .sort((a, b) => b.exits - a.exits)[0];
  const pages = [...(current?.pages || [])];
  if (sort === "exits") pages.sort((a, b) => b.exits - a.exits);
  if (sort === "rate")
    pages.sort(
      (a, b) => (b.reached ? b.exits / b.reached : 0) - (a.reached ? a.exits / a.reached : 0),
    );
  return (
    <section className="grid min-w-0 gap-4 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Step completion</h3>
        <div className="flex flex-wrap items-center gap-2">
          {["flow", "table"].map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={display === mode ? "secondary" : "ghost"}
              aria-pressed={display === mode}
              onClick={() => setDisplay(mode)}
            >
              {mode === "flow" ? "Steps" : "Table"}
            </Button>
          ))}
          <ChoiceSelect
            aria-label="Sort steps"
            value={sort}
            onValueChange={setSort}
            options={[
              { value: "order", label: "Form order" },
              { value: "exits", label: "Most exits" },
              { value: "rate", label: "Highest exit rate" },
            ]}
          />
          {versions.length > 1 && (
            <ChoiceSelect
              aria-label="Published version"
              value={String(current?.revision || versions[0].revision)}
              onValueChange={setSelected}
              options={versions.map((v) => ({
                value: String(v.revision),
                label: "Version " + v.revision,
              }))}
            />
          )}
        </div>
      </header>
      {!current ? (
        <p className="text-product-text-secondary">No tracked starts in this period.</p>
      ) : (
        <>
          {showSummary && (
            <p className="text-caption text-product-text-secondary">
              {"Version " + current.revision} · {current.starts.toLocaleString()}{" "}
              {current.starts === 1 ? "start" : "starts"} · {current.completed.toLocaleString()}{" "}
              completed (
              {current.starts ? Math.round((current.completed / current.starts) * 100) : 0}%) ·{" "}
              {current.drafts.toLocaleString()} {current.drafts === 1 ? "draft" : "drafts"}
            </p>
          )}
          {largest && (
            <div className="rounded-lg bg-product-bg-inset p-4">
              <h4 className="font-semibold">Most exits · {largest.label}</h4>
              <p className="my-2">
                {largest.exits} of {largest.reached} visits stopped here (
                {Math.round((largest.exits * 100) / largest.reached)}%).
              </p>
              {largest.field && (
                <Link
                  className="underline underline-offset-4"
                  href={
                    "/projects/" + waitListId + "?question=" + encodeURIComponent(largest.field)
                  }
                >
                  Review question →
                </Link>
              )}
            </div>
          )}
          {display === "flow" ? (
            <ol className="grid list-none gap-4 p-0">
              {pages.map((page) => (
                <li
                  key={page.id}
                  className="grid gap-4 rounded-xl border border-product-border-subtle p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h4 className="min-w-0 font-medium wrap-anywhere">
                      {page.field ? (
                        <Link
                          className="underline underline-offset-4"
                          href={
                            "/projects/" +
                            waitListId +
                            "?question=" +
                            encodeURIComponent(page.field)
                          }
                        >
                          {page.label}
                        </Link>
                      ) : (
                        page.label
                      )}
                    </h4>
                    <span className="text-product-text-secondary tabular-nums">
                      {page.reached.toLocaleString()} reached
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-product-bg-inset">
                    <div
                      className="h-full w-(--bar-w) rounded-full bg-analytics-blue"
                      style={{
                        "--bar-w":
                          Math.min(100, (100 * page.reached) / Math.max(1, current.starts)) + "%",
                      }}
                    />
                  </div>
                  <dl className="grid grid-cols-2 gap-4">
                    <div>
                      <dt className="text-xs text-product-text-secondary">Submitted later</dt>
                      <dd className="mt-1 text-lg font-medium tabular-nums">
                        {page.completed.toLocaleString()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-product-text-secondary">Left here</dt>
                      <dd className="mt-1 text-lg font-medium tabular-nums">
                        {page.exits.toLocaleString()}{" "}
                        <span className="text-xs font-normal text-product-text-secondary">
                          {page.reached ? Math.round((100 * page.exits) / page.reached) + "%" : "—"}
                        </span>
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ol>
          ) : (
            <Table
              scrollLabel="Step completion"
              className="w-full min-w-120 table-fixed text-right"
            >
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" className="w-2/5 text-left">
                    Step
                  </TableHead>
                  <TableHead scope="col">Reached</TableHead>
                  <TableHead scope="col">Completed</TableHead>
                  <TableHead scope="col">Left here</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pages.map((p) => (
                  <TableRow key={p.id}>
                    <TableHead scope="row" className="text-left wrap-anywhere whitespace-normal">
                      {p.field ? (
                        <Link
                          className="underline underline-offset-4"
                          href={
                            "/projects/" + waitListId + "?question=" + encodeURIComponent(p.field)
                          }
                        >
                          {p.label}
                        </Link>
                      ) : (
                        p.label
                      )}
                    </TableHead>
                    <TableCell>
                      {p.reached.toLocaleString()}
                      <div className="mt-1 h-1.5 rounded-full bg-product-bg-inset">
                        <div
                          className="h-full w-(--bar-w) rounded-full bg-analytics-blue"
                          style={{
                            "--bar-w": (100 * p.reached) / Math.max(1, current.starts) + "%",
                          }}
                        />
                      </div>
                    </TableCell>
                    <TableCell>{p.completed.toLocaleString()}</TableCell>
                    <TableCell>
                      {p.exits.toLocaleString()}
                      <span className="block text-product-text-secondary">
                        {p.reached ? Math.round((p.exits / p.reached) * 100) + "%" : "—"}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Disclosure title={<>About these numbers</>}>
            <p className="mt-2">
              Starts count the first interaction per visit in {timeZone}. Resuming counts once.
              Reached counts visits to each page or question, excluding skipped steps. Finished
              counts those visits that led to a submission. Exits are visits last seen here at least
              30 minutes ago without a completed submission. Saved drafts are included. Exit rate
              divides exits by visits that reached this step.
            </p>
            <p>
              Tracking can miss blocked requests and older visits.{" "}
              {progress.more ? "Only the latest ten versions with activity are shown." : ""}{" "}
              Collection counts include direct submissions and locked responses.
            </p>
          </Disclosure>
        </>
      )}
      <div className="grid gap-1 border-t border-product-border-subtle pt-3 text-caption">
        <strong>Responses in this period</strong>
        <p>
          {progress.collected.toLocaleString()} collected · {progress.visible.toLocaleString()}{" "}
          visible · {progress.locked.toLocaleString()} locked
        </p>
        {progress.plan === "FREE" && (
          <p className="text-product-text-secondary">
            Workspace usage this month, {progress.used.toLocaleString()} of{" "}
            {progress.limit.toLocaleString()}. Collection continues after the limit. The allowance
            resets on {progress.reset} UTC. Earlier locked responses stay locked on Free.
          </p>
        )}
      </div>
    </section>
  );
}
