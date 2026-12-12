import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";

const sample = {
  starts: 100,
  completed: 68,
  drafts: 5,
  pages: [
    { id: "intro", label: "About you", reached: 100, completed: 68, exits: 14 },
    { id: "company", label: "Company", reached: 55, completed: 45, exits: 6 },
    { id: "contact", label: "Contact details", reached: 77, completed: 68, exits: 7 },
  ],
};
export function ProgressPanel({ progress, timeZone }) {
  const [selected, setSelected] = useState("");
  if (!progress) return null;
  const { versions, waitListId } = progress;
  const current =
    selected === "sample"
      ? sample
      : versions.find((v) => String(v.revision) === selected) || versions[0];
  return (
    <section className="mb-5 grid min-w-0 gap-4 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Form progress</h3>
        <div className="flex items-center gap-2">
          {versions.length > 1 && (
            <select
              className="rounded-md border border-product-border-subtle bg-product-bg-surface p-2"
              aria-label="Published version"
              value={current?.revision || versions[0].revision}
              onChange={(e) => setSelected(e.target.value)}
            >
              {versions.map((v) => (
                <option key={v.revision} value={v.revision}>
                  Version {v.revision}
                </option>
              ))}
            </select>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSelected(selected === "sample" ? "" : "sample")}
          >
            {selected === "sample" ? "Close example" : "See example"}
          </Button>
        </div>
      </header>
      {!current ? (
        <p className="text-product-text-secondary">No tracked starts in this period.</p>
      ) : (
        <>
          <p className="text-caption text-product-text-secondary">
            {current === sample ? "Example data" : "Version " + current.revision} · {current.starts}{" "}
            {current.starts === 1 ? "start" : "starts"} · {current.completed} completed (
            {Math.round((current.completed / current.starts) * 100)}%) · {current.drafts}{" "}
            {current.drafts === 1 ? "draft" : "drafts"}
          </p>
          <table className="w-full table-fixed text-right text-caption tabular-nums">
            <thead>
              <tr>
                <th className="w-2/5 text-left">Step</th>
                <th>Reached</th>
                <th>Finished</th>
                <th>Exits</th>
              </tr>
            </thead>
            <tbody>
              {current.pages.map((p) => (
                <tr key={p.id} className="border-t border-product-border-subtle">
                  <th className="py-3 pr-2 text-left font-medium wrap-anywhere">
                    {p.field ? (
                      <Link
                        className="underline underline-offset-4"
                        href={
                          "/waitlists/" + waitListId + "?question=" + encodeURIComponent(p.field)
                        }
                      >
                        {p.label}
                      </Link>
                    ) : (
                      p.label
                    )}
                  </th>
                  <td>{p.reached}</td>
                  <td>{p.completed}</td>
                  <td>
                    {p.exits}
                    <span className="block text-product-text-secondary">
                      {p.reached ? Math.round((p.exits / p.reached) * 100) + "%" : "—"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <details className="text-caption text-product-text-secondary">
            <summary className="cursor-pointer">How counts work</summary>
            <p className="mt-2">
              Starts count the first interaction per visit in {timeZone}. Resuming counts once.
              Reached counts visits to each page or question, excluding skipped steps. Finished
              counts those visits that led to a submission. Exits are visits last seen here at least
              30 minutes ago without a draft or submission, divided by visits that reached this
              step.
            </p>
            <p>
              Tracking can miss blocked requests and older visits.{" "}
              {progress.more ? "Only the latest ten versions with activity are shown." : ""}{" "}
              Collection counts include direct submissions and locked responses.
            </p>
          </details>
        </>
      )}
      <div className="grid gap-1 border-t border-product-border-subtle pt-3 text-caption">
        <strong>Responses in this period</strong>
        <p>
          {progress.collected} collected · {progress.visible} visible · {progress.locked} locked
        </p>
        {progress.plan === "FREE" && (
          <p className="text-product-text-secondary">
            Workspace usage this month, {progress.used} of {progress.limit}. Collection continues
            after the limit. The allowance resets on {progress.reset} UTC. Earlier locked responses
            stay locked on Free.
          </p>
        )}
      </div>
    </section>
  );
}
