"use client";

import Link from "next/link";
import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { EChartsComposedChart } from "@/components/evilcharts/charts/echarts-composed-chart";
import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { Disclosure } from "@/components/ui/disclosure";

import { PIE_COLORS } from "./analytics-palette";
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
          {["chart", "donut", "table"].map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={display === mode ? "secondary" : "ghost"}
              aria-pressed={display === mode}
              onClick={() => setDisplay(mode)}
            >
              {mode === "chart" ? "Bars" : mode === "donut" ? "Donut" : "Table"}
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
      ) : display === "donut" ? (
        <div className="grid items-center gap-3 sm:grid-cols-2">
          <div
            className="h-60 w-full"
            role="img"
            aria-label={`Answer distribution for ${question.label}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={rows}
                  dataKey="count"
                  nameKey="label"
                  innerRadius="55%"
                  outerRadius="85%"
                  paddingAngle={2}
                  isAnimationActive={false}
                >
                  {rows.map((row, i) => (
                    <Cell key={row.label} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="grid max-h-60 content-start gap-2 overflow-y-auto text-xs">
            {rows.map((row, i) => (
              <li key={row.label} className="flex items-start justify-between gap-3">
                <span className="min-w-0 wrap-anywhere">
                  <span
                    style={{ "--legend-color": PIE_COLORS[i % PIE_COLORS.length] }}
                    className="mr-2 inline-block size-2 rounded-full bg-(--legend-color)"
                  />
                  {row.label}
                </span>
                <strong className="tabular-nums">{row.count}</strong>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="h-60 overflow-auto">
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

function Metrics({ items }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-product-border-subtle bg-product-border-subtle lg:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="grid min-w-0 gap-2 bg-product-bg-surface p-5">
          <dt className="text-sm text-product-text-secondary">{label}</dt>
          <dd className="text-2xl font-medium tabular-nums">
            {typeof value === "number" ? value.toLocaleString() : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function FormInsightsPanel({
  view = "Audience",
  insights,
  series = [],
  formatDate,
  waitListId,
  timeZone,
}) {
  const [question, setQuestion] = useState("all");
  if (!insights) return <p role="status">No data in this period.</p>;
  const { funnel = {}, progress, questions = [] } = insights;
  const versions = progress?.versions || [];
  const starts = progress?.summary?.starts ?? versions.reduce((n, v) => n + v.starts, 0);
  const completed = progress?.summary?.completed ?? versions.reduce((n, v) => n + v.completed, 0);
  const selected = question === "all" ? questions : questions.filter((q) => q.id === question);
  const choiceQuestions = selected.filter((q) => q.options || q.buckets || q.rankings);
  const textQuestions = selected.filter((q) => !q.options && !q.buckets && !q.rankings);
  if (view === "Completion")
    return (
      <div className="grid min-w-0 gap-6">
        <Metrics
          items={[
            ["Started", starts],
            ["Submitted", completed],
            ["Completion rate", starts ? Math.round((100 * completed) / starts) + "%" : "—"],
            [
              "Median completion",
              progress?.timing?.medianSeconds == null
                ? "—"
                : formatDuration(progress.timing.medianSeconds),
            ],
          ]}
        />
        <ProgressPanel progress={progress} timeZone={timeZone} />
        <Disclosure title="About completion">
          <p className="mt-2 text-sm text-product-text-secondary">
            Visits started in the selected period across all versions. Median time includes time
            away and uses only new timed submissions. Older responses are excluded.
          </p>
        </Disclosure>
      </div>
    );
  if (view === "Audience")
    return (
      <div className="grid min-w-0 gap-6">
        <Metrics
          items={[
            ["Visitors", funnel.views || 0],
            ["Responses", progress?.collected ?? funnel.completed ?? 0],
            ["Started", starts],
            ["Saved drafts", progress?.summary?.drafts ?? funnel.partial ?? 0],
          ]}
        />
        <section className="min-w-0 overflow-hidden rounded-xl border border-product-border-subtle bg-product-bg-surface">
          <h3 className="px-5 pt-5 text-sm font-medium">Activity</h3>
          <div className="relative">
            <EvilAreaChart series={series} formatDate={formatDate} responseLabel="Responses" />
            {!series.some((d) => d.visitors || d.signups) && (
              <p className="pointer-events-none absolute inset-0 grid place-content-center text-sm text-product-text-secondary">
                No activity in this period.
              </p>
            )}
          </div>
        </section>
      </div>
    );
  return (
    <div className="grid min-w-0 gap-6">
      {insights.answerSample?.sampled && (
        <p
          role="status"
          className="rounded-lg border border-product-border-subtle p-3 text-sm text-product-text-secondary"
        >
          Answer breakdowns use the latest {insights.answerSample.rows.toLocaleString()} of{" "}
          {insights.answerSample.totalRows.toLocaleString()} saved responses. Overall totals include
          all eligible responses.
        </p>
      )}

      <Metrics
        items={[
          ["Visible responses", progress?.visible ?? funnel.completed ?? 0],
          ["Questions", questions.length],
          ["Qualified", funnel.qualified || 0],
          ["Not qualified", funnel.disqualified || 0],
        ]}
      />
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
          <div className="grid min-w-0 gap-4 lg:grid-cols-2 [&>article]:content-start lg:[&>article:last-child:nth-child(odd)]:col-span-2">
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
                  {q.responseCount.toLocaleString()} {q.responseCount === 1 ? "answer" : "answers"}
                </Link>
              </div>
            ))}
          </div>
        )}
        {!questions.length && (
          <div className="grid justify-items-center gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface px-5 py-12 text-center">
            <h4 className="text-sm font-medium">No questions to analyze</h4>
            <Link href={`/projects/${waitListId}`} className="text-sm underline underline-offset-4">
              Add questions →
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
