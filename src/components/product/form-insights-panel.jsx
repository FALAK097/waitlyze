"use client";

import Link from "next/link";
import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { EChartsComposedChart } from "@/components/evilcharts/charts/echarts-composed-chart";
import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";

import { PIE_COLORS } from "./analytics-palette";
import { ProgressPanel } from "./forms/progress-panel";
import { ActivitySeriesLegend, EvilAreaChart } from "./waitlist-analytics-visualizations";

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
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="grid min-w-0 gap-2 rounded-xl border border-product-border-subtle bg-product-bg-surface p-5"
        >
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
  view = "Answers",
  insights,
  series = [],
  formatDate,
  waitListId,
}) {
  const [question, setQuestion] = useState("all");
  const [selectedSeries, setSelectedSeries] = useState(null);
  if (!insights) return <p role="status">No data in this period.</p>;
  const { funnel = {}, progress, questions = [] } = insights;
  const startedAnswering = progress?.startedAnswering ?? progress?.summary?.starts ?? 0;
  const completions = progress?.completions ?? progress?.summary?.completed ?? 0;
  const submissions = progress?.submissions ?? progress?.collected ?? funnel.completed ?? 0;
  const formViews = progress?.formViews ?? funnel.views ?? 0;
  const durationLabel =
    progress?.timing?.medianSeconds == null ? "—" : formatDuration(progress.timing.medianSeconds);
  const selected = question === "all" ? questions : questions.filter((q) => q.id === question);
  const choiceQuestions = selected.filter((q) => q.options || q.buckets || q.rankings);
  const textQuestions = selected.filter((q) => !q.options && !q.buckets && !q.rankings);
  if (view === "Drop-offs")
    return (
      <div className="grid min-w-0 gap-6">
        <Metrics
          items={[
            ["Started answering", startedAnswering],
            ["Completions", completions],
            [
              "Completion rate",
              startedAnswering ? Math.round((100 * completions) / startedAnswering) + "%" : "—",
            ],
            ["Completion duration", durationLabel],
          ]}
        />
        <ProgressPanel progress={progress} />
      </div>
    );
  if (view === "Visits")
    return (
      <div className="grid min-w-0 gap-6">
        <Metrics
          items={[
            ["Visits", formViews],
            ["Submissions", submissions],
            ["Unique respondents", progress?.uniqueRespondents ?? submissions],
            ["Completion duration", durationLabel],
          ]}
        />
        <section className="min-w-0 overflow-hidden rounded-xl border border-product-border-subtle bg-product-bg-surface">
          <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-1">
            <h3 className="text-sm font-medium">Activity</h3>
            <ActivitySeriesLegend
              selectedKey={selectedSeries}
              onToggle={setSelectedSeries}
              responseLabel="Submissions"
            />
          </header>
          <div className="relative">
            <EvilAreaChart
              series={series}
              formatDate={formatDate}
              responseLabel="Submissions"
              hideLegend
              selectedDataKey={selectedSeries}
              onSelectionChange={setSelectedSeries}
            />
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
        items={
          insights.hasQualificationRules ||
          (funnel.qualified || 0) > 0 ||
          (funnel.disqualified || 0) > 0
            ? [
                ["Visible responses", progress?.visible ?? funnel.completed ?? 0],
                ["Questions", insights.questionCount ?? questions.length],
                ["Qualified", funnel.qualified || 0],
                ["Not qualified", funnel.disqualified || 0],
              ]
            : [
                ["Visible responses", progress?.visible ?? funnel.completed ?? 0],
                ["Questions", insights.questionCount ?? questions.length],
                [
                  "Completion rate",
                  startedAnswering ? Math.round((100 * completions) / startedAnswering) + "%" : "—",
                ],
                ["Completion duration", durationLabel],
              ]
        }
      />
      <section className="grid min-w-0 gap-4" aria-labelledby="answer-breakdowns">
        <header className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="grid gap-1">
            <h3 id="answer-breakdowns" className="text-sm font-medium">
              Answer breakdowns
            </h3>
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
