"use client";

import Link from "next/link";
import { useState } from "react";

import { EChartsComposedChart } from "@/components/evilcharts/charts/echarts-composed-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { Disclosure } from "@/components/ui/disclosure";

import { ProgressPanel } from "./forms/progress-panel";
import { EvilAreaChart } from "./waitlist-analytics-visualizations";

function formatDuration(seconds) {
  const rounded = Math.round(seconds);
  if (rounded < 60) return rounded + "s";
  if (rounded < 3600) return Math.floor(rounded / 60) + "m " + (rounded % 60) + "s";
  return Math.floor(rounded / 3600) + "h " + Math.floor((rounded % 3600) / 60) + "m";
}

function AnswerChart({ question }) {
  const [display, setDisplay] = useState("chart");
  const rows =
    question.options || question.buckets?.map((b) => ({ ...b, label: String(b.score) })) || [];
  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-product-text-secondary">Distribution of answers</span>
        <div className="flex gap-1">
          {["chart", "table"].map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={display === mode ? "secondary" : "ghost"}
              aria-pressed={display === mode}
              onClick={() => setDisplay(mode)}
            >
              {mode === "chart" ? "Chart" : "Table"}
            </Button>
          ))}
        </div>
      </div>
      {display === "chart" ? (
        <EChartsComposedChart
          className="h-60 w-full"
          data={rows}
          xDataKey="label"
          config={{
            count: { label: "Answers", colors: { light: ["#5379a5"], dark: ["#9fb9d1"] } },
          }}
        >
          <EChartsComposedChart.Grid />
          <EChartsComposedChart.XAxis
            dataKey="label"
            tickFormatter={(label) => (label.length > 18 ? label.slice(0, 17) + "…" : label)}
          />
          <EChartsComposedChart.YAxis minInterval={1} />
          <EChartsComposedChart.Tooltip />
          <EChartsComposedChart.Bar dataKey="count" radius={4} />
        </EChartsComposedChart>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Answer counts for {question.label}</caption>
            <thead>
              <tr>
                <th className="py-2">Answer</th>
                <th>Count</th>
                <th>Respondents</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-t border-product-border-subtle">
                  <td className="py-2 pr-3 wrap-anywhere">{r.label}</td>
                  <td className="pr-3 tabular-nums">{r.count}</td>
                  <td className="tabular-nums">{r.percent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function QuestionBreakdownCard({ question, waitListId }) {
  if (Array.isArray(question.options)) {
    const sorted = [...question.options].sort((a, b) => b.count - a.count);
    return (
      <article className="grid min-w-0 gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4">
        <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <h4 className="m-0 text-sm font-medium wrap-anywhere text-product-text-primary">
            {question.label}
          </h4>
          <span className="shrink-0 text-xs text-product-text-secondary tabular-nums">
            {question.responseCount.toLocaleString()}{" "}
            {question.responseCount === 1 ? "reply" : "replies"}
          </span>
        </header>
        {sorted.length ? (
          <AnswerChart question={question} />
        ) : (
          <p className="text-sm">No answers yet.</p>
        )}
        <Disclosure title="About percentages">
          <p className="mt-2 text-sm text-product-text-secondary">
            Percentages use respondents who answered this question. Multiple selections can total
            more than 100%.
          </p>
        </Disclosure>
      </article>
    );
  }

  if (Array.isArray(question.buckets)) {
    const nps = question.nps;
    const totalNps = nps ? nps.promoters + nps.passives + nps.detractors : 0;
    return (
      <article className="grid min-w-0 gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4">
        <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div>
            <h4 className="m-0 text-sm font-medium wrap-anywhere text-product-text-primary">
              {question.label}
            </h4>
            <p className="mt-0.5 mb-0 text-xs text-product-text-secondary">
              {question.average != null ? `Average: ${question.average}` : "No ratings yet"}
              {question.csat != null ? ` · CSAT: ${question.csat}% satisfied` : ""}
              {nps ? ` · NPS: ${nps.score >= 0 ? `+${nps.score}` : nps.score}` : ""}
            </p>
            {(question.lowLabel || question.highLabel) && (
              <p className="mt-0.5 mb-0 text-xs text-product-text-secondary">
                {[question.lowLabel, question.highLabel].filter(Boolean).join(" → ")}
              </p>
            )}
          </div>
          <span className="shrink-0 text-xs text-product-text-secondary tabular-nums">
            {question.responseCount.toLocaleString()}{" "}
            {question.responseCount === 1 ? "reply" : "replies"}
          </span>
        </header>

        {nps && totalNps > 0 ? (
          <div className="grid gap-1.5 rounded-lg bg-product-bg-inset p-3 text-xs">
            <div className="flex flex-wrap justify-between gap-2 font-medium">
              <span>Promoters (9–10): {nps.promoters}</span>
              <span>Passives (7–8): {nps.passives}</span>
              <span>Detractors (0–6): {nps.detractors}</span>
            </div>
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-white">
              <div
                className="min-w-0 grow-(--seg) basis-0 bg-emerald-600"
                style={{ "--seg": `${Math.max(0, nps.promoters)}` }}
              />
              <div
                className="min-w-0 grow-(--seg) basis-0 bg-amber-400"
                style={{ "--seg": `${Math.max(0, nps.passives)}` }}
              />
              <div
                className="min-w-0 grow-(--seg) basis-0 bg-rose-500"
                style={{ "--seg": `${Math.max(0, nps.detractors)}` }}
              />
            </div>
          </div>
        ) : null}

        <AnswerChart question={question} />
      </article>
    );
  }

  if (Array.isArray(question.rankings)) {
    const maxRank = Math.max(1, question.rankings.length);
    return (
      <article className="grid min-w-0 gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4">
        <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <h4 className="m-0 text-sm font-medium wrap-anywhere text-product-text-primary">
            {question.label}
          </h4>
          <span className="shrink-0 text-xs text-product-text-secondary tabular-nums">
            {question.responseCount.toLocaleString()}{" "}
            {question.responseCount === 1 ? "reply" : "replies"}
          </span>
        </header>
        {question.rankings.length === 0 ? (
          <p className="m-0 text-xs text-product-text-secondary">No answers yet.</p>
        ) : (
          <div className="grid gap-2.5">
            {question.rankings.map((item, idx) => {
              const strength =
                item.avgRank != null
                  ? Math.round(((maxRank + 1 - item.avgRank) / maxRank) * 100)
                  : 0;
              return (
                <div key={item.label} className="grid gap-1">
                  <div className="flex min-w-0 items-start justify-between gap-2 text-xs">
                    <span className="min-w-0 font-medium wrap-anywhere text-product-text-primary">
                      #{idx + 1} · {item.label}
                    </span>
                    <span className="shrink-0 text-product-text-secondary tabular-nums">
                      {item.avgRank != null
                        ? `Avg rank ${item.avgRank} · ${item.firstPlaceCount} #1 (${item.percentFirst}%)`
                        : "Unranked"}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-product-bg-inset">
                    <div
                      className="h-full w-(--bar-w) rounded-full bg-analytics-blue"
                      style={{ "--bar-w": `${Math.min(100, Math.max(0, strength))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </article>
    );
  }

  return (
    <article className="grid min-w-0 gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4">
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <h4 className="m-0 text-sm font-medium wrap-anywhere text-product-text-primary">
          {question.label}
        </h4>
        <span className="shrink-0 text-xs text-product-text-secondary tabular-nums">
          {question.responseCount.toLocaleString()}{" "}
          {question.responseCount === 1 ? "reply" : "replies"}
        </span>
      </header>
      {waitListId && question.responseCount > 0 && (
        <Link
          className="w-fit text-sm underline underline-offset-4"
          href={`/projects/${waitListId}/subscribers?question=${encodeURIComponent(question.id)}`}
        >
          View responses
        </Link>
      )}
    </article>
  );
}

/** A form dashboard: activity first, then completion and the answers behind it. */
export function FormInsightsPanel({
  view = "Overview",
  insights,
  series = [],
  formatDate,
  waitListId,
  timeZone,
  onViewChange,
}) {
  const [question, setQuestion] = useState("all");
  if (!insights) return <p role="status">No responses in this period.</p>;
  const { funnel = {}, progress, tags = [], questions = [] } = insights;
  const versions = progress?.versions || [];
  const starts =
    progress?.summary?.starts ?? versions.reduce((total, version) => total + version.starts, 0);
  const trackedCompleted =
    progress?.summary?.completed ??
    versions.reduce((total, version) => total + version.completed, 0);

  const completion = starts ? Math.round((100 * trackedCompleted) / starts) : null;
  const metrics = [
    ["Visitors", funnel.views || 0, "Distinct browsers"],
    ["Tracked starts", starts || "—", "First interaction per visit"],
    ["Responses", progress?.collected ?? funnel.completed ?? 0, "Submitted in this period"],
    [
      "Completion",
      completion == null ? "—" : completion + "%",
      starts ? trackedCompleted + " of " + starts + " tracked starts" : "No tracked starts",
    ],
  ];
  const selected = question === "all" ? questions : questions.filter((q) => q.id === question);
  const choiceQuestions = selected.filter(
    (q) => Array.isArray(q.options) || Array.isArray(q.buckets) || Array.isArray(q.rankings),
  );
  const textQuestions = selected.filter(
    (q) => !Array.isArray(q.options) && !Array.isArray(q.buckets) && !Array.isArray(q.rankings),
  );
  if (view === "Drop-off") return <ProgressPanel progress={progress} timeZone={timeZone} />;
  const active = series.some((day) => day.visitors || day.signups);
  return (
    <div className="grid min-w-0 gap-6">
      {view === "Overview" ? (
        <>
          <section
            className="@container min-w-0 overflow-hidden rounded-xl border border-product-border-subtle bg-product-bg-surface"
            aria-label="Form performance"
          >
            <dl className="grid grid-cols-2 gap-px border-b border-product-border-subtle bg-product-border-subtle @2xl:grid-cols-4">
              {metrics.map(([label, value]) => (
                <div
                  key={label}
                  className="grid min-w-0 content-start gap-2 bg-product-bg-surface p-5"
                >
                  <dt className="text-caption text-product-text-secondary">{label}</dt>
                  <dd className="text-xl font-medium tracking-tight tabular-nums sm:text-2xl">
                    {typeof value === "number" ? value.toLocaleString() : value}
                  </dd>
                </div>
              ))}
            </dl>
            <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
              <h3 className="text-sm font-medium">Response activity</h3>
            </header>
            {!funnel.views && (starts > 0 || progress?.collected > 0) && (
              <p className="px-5 pt-2 text-xs text-product-text-secondary">
                No browser visits were recorded. A response can still be counted when visitor
                tracking is blocked.
              </p>
            )}
            {active ? (
              <EvilAreaChart series={series} formatDate={formatDate} responseLabel="Responses" />
            ) : (
              <div className="grid min-h-56 place-content-center gap-3 px-5 text-center">
                <p className="text-sm text-product-text-secondary">
                  Share your form to see how people respond.
                </p>
                <Link
                  href={`/projects/${waitListId}?tab=publish`}
                  className="text-sm underline underline-offset-4"
                >
                  Open sharing options
                </Link>
              </div>
            )}
          </section>
          <section
            className="grid min-w-0 gap-5 rounded-xl border border-product-border-subtle bg-product-bg-surface p-5"
            aria-label="Completion details"
          >
            <header className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold">Completion details</h3>
              {onViewChange && (
                <Button variant="secondary" size="sm" onClick={() => onViewChange("Drop-off")}>
                  Explore drop-off
                </Button>
              )}
            </header>
            <dl className="grid gap-6 sm:grid-cols-2">
              <div className="grid gap-2">
                <dt className="text-sm text-product-text-secondary">Median completion time</dt>
                <dd className="text-2xl font-medium tabular-nums">
                  {progress?.timing?.medianSeconds == null
                    ? "—"
                    : formatDuration(progress.timing.medianSeconds)}
                </dd>
                <dd className="text-xs text-product-text-secondary">
                  {(progress?.timing?.samples || 0).toLocaleString()} timed responses
                </dd>
              </div>
              <div className="grid gap-2">
                <dt className="text-sm text-product-text-secondary">Not submitted yet</dt>
                <dd className="text-2xl font-medium tabular-nums">
                  {starts ? Math.max(0, starts - trackedCompleted).toLocaleString() : "—"}
                </dd>
              </div>
            </dl>
            <Disclosure title="About these numbers">
              <p className="mt-2 text-sm text-product-text-secondary">
                Completion uses visits started in the selected period across all published versions.
                Unsubmitted visits include active visits and saved drafts.
              </p>
              <p className="mt-2 text-sm text-product-text-secondary">
                Median time runs from first interaction to submission, including time away. Only new
                submissions with timing are included. Older responses are excluded.
              </p>
            </Disclosure>
          </section>
          <div className="grid min-w-0 items-start gap-6 xl:grid-cols-2">
            <section className="grid gap-4 rounded-xl border border-product-border-subtle p-5">
              <h3 className="font-semibold">Tracked visits</h3>
              {starts ? (
                <>
                  {[
                    ["Started", versions.reduce((n, v) => n + v.starts, 0)],
                    ["Submitted", versions.reduce((n, v) => n + v.completed, 0)],
                    ["Saved drafts", versions.reduce((n, v) => n + v.drafts, 0)],
                  ].map(([label, count]) => (
                    <div key={label}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span>{label}</span>
                        <strong className="tabular-nums">{count.toLocaleString()}</strong>
                      </div>
                      <div className="h-2 rounded-full bg-product-bg-inset">
                        <div
                          className="h-full w-(--bar-w) rounded-full bg-analytics-blue"
                          style={{
                            "--bar-w":
                              Math.min(
                                100,
                                (100 * count) /
                                  Math.max(
                                    1,
                                    versions.reduce((n, v) => n + v.starts, 0),
                                  ),
                              ) + "%",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  {progress.more && (
                    <p className="text-xs text-product-text-secondary">Latest 10 versions</p>
                  )}
                </>
              ) : (
                <p className="text-sm text-product-text-secondary">
                  Start tracking when someone interacts with the published form. Previews are
                  excluded.
                </p>
              )}
            </section>
            <section
              className="grid gap-4 rounded-xl border border-product-border-subtle p-4"
              aria-label="Response quality"
            >
              <h3 className="font-semibold">Response review</h3>
              <Disclosure title="About response review">
                <p className="mt-2 text-sm text-product-text-secondary">
                  Based on up to 2,500 visible records. {progress?.visible ?? funnel.completed}{" "}
                  visible submissions and {funnel.partial} saved drafts in this period.
                </p>
              </Disclosure>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-1">
                  <dt className="text-caption text-product-text-secondary">Qualified</dt>
                  <dd className="text-xl tabular-nums">
                    {(funnel.qualified || 0).toLocaleString()}
                  </dd>
                </div>
                <div className="grid gap-1">
                  <dt className="text-caption text-product-text-secondary">Not qualified</dt>
                  <dd className="text-xl tabular-nums">
                    {(funnel.disqualified || 0).toLocaleString()}
                  </dd>
                </div>
              </dl>
              {tags.length ? (
                <div className="flex flex-wrap gap-2">
                  {tags.map((t) => (
                    <Badge key={t.tag} variant="tag">
                      <span className="min-w-0 wrap-anywhere">{t.tag}</span>
                      <span className="shrink-0 text-product-text-secondary tabular-nums">
                        {t.count.toLocaleString()}
                      </span>
                    </Badge>
                  ))}
                </div>
              ) : null}
              <Link
                href={`/projects/${waitListId}/subscribers`}
                className="w-fit text-sm underline underline-offset-4"
              >
                View responses
              </Link>
            </section>
          </div>
        </>
      ) : (
        <section className="grid min-w-0 gap-4" aria-labelledby="answer-breakdowns">
          <header className="flex min-w-0 flex-wrap items-center justify-between gap-3">
            <div className="grid gap-1">
              <h3 id="answer-breakdowns" className="text-sm font-medium">
                Answer breakdowns
              </h3>
              <p className="text-caption text-product-text-secondary">
                Based on up to 2,500 visible responses.
              </p>
            </div>
            {questions.length > 1 && (
              <ChoiceSelect
                aria-label="Question results"
                className="w-64 max-w-full"
                value={questions.some((q) => q.id === question) ? question : "all"}
                onValueChange={setQuestion}
                options={[
                  { value: "all", label: "All questions" },
                  ...questions.map((q, i) => ({ value: q.id, label: `${i + 1}. ${q.label}` })),
                ]}
              />
            )}
          </header>
          {!!choiceQuestions.length && (
            <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
              {choiceQuestions.map((q) => (
                <QuestionBreakdownCard key={q.id} question={q} waitListId={waitListId} />
              ))}
            </div>
          )}
          {!!textQuestions.length && (
            <div className="overflow-hidden rounded-xl border border-product-border-subtle">
              {textQuestions.map((q) => (
                <div
                  key={q.id}
                  className="flex min-w-0 flex-wrap items-center justify-between gap-4 border-b border-product-border-subtle p-4 last:border-0"
                >
                  <span className="min-w-0 text-sm wrap-anywhere">{q.label}</span>
                  <Link
                    href={`/projects/${waitListId}/subscribers?question=${encodeURIComponent(q.id)}`}
                    className="shrink-0 text-caption underline underline-offset-4"
                  >
                    {q.responseCount.toLocaleString()}{" "}
                    {q.responseCount === 1 ? "answer" : "answers"}
                  </Link>
                </div>
              ))}
            </div>
          )}
          {!questions.length && (
            <p className="py-4 text-caption text-product-text-secondary">
              Question results appear after the first response.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
