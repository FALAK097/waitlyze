import Link from "next/link";
import { useState } from "react";

import { ChoiceSelect } from "@/components/ui/choice-select";
import { Disclosure } from "@/components/ui/disclosure";

export function ProgressPanel({ progress, timeZone, showSummary = true }) {
  const [selected, setSelected] = useState("");
  if (!progress) return null;
  const { versions, waitListId } = progress;
  const current = versions.find((v) => String(v.revision) === selected) || versions[0];
  return (
    <section className="grid min-w-0 gap-4 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Step completion</h3>
        <div className="flex items-center gap-2">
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
              {"Version " + current.revision} · {current.starts}{" "}
              {current.starts === 1 ? "start" : "starts"} · {current.completed} completed (
              {current.starts ? Math.round((current.completed / current.starts) * 100) : 0}%) ·{" "}
              {current.drafts} {current.drafts === 1 ? "draft" : "drafts"}
            </p>
          )}
          <table className="w-full table-fixed text-right text-caption tabular-nums">
            <thead>
              <tr>
                <th className="w-2/5 text-left">Step</th>
                <th>Reached</th>
                <th>Completed</th>
                <th>Left here</th>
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
                          "/projects/" + waitListId + "?question=" + encodeURIComponent(p.field)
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
          <Disclosure title={<>How counts work</>}>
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
          </Disclosure>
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
