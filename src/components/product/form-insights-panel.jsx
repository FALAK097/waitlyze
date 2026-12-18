"use client";

import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { ChoiceSelect } from "@/components/ui/choice-select";

import { ProgressPanel } from "./forms/progress-panel";
import { EvilAreaChart } from "./waitlist-analytics-visualizations";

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
        {sorted.length === 0 ? (
          <p className="m-0 text-xs text-product-text-secondary">No answers yet.</p>
        ) : (
          <div className="grid gap-2.5">
            {sorted.map((opt) => (
              <div key={opt.label} className="grid gap-1">
                <div className="flex min-w-0 items-start justify-between gap-2 text-xs">
                  <span className="min-w-0 font-medium wrap-anywhere text-product-text-primary">
                    {opt.label}
                  </span>
                  <span className="shrink-0 text-product-text-secondary tabular-nums">
                    {opt.count.toLocaleString()} · {opt.percent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-product-bg-inset">
                  <div
                    className="h-full w-(--bar-w) rounded-full bg-product-success-text"
                    style={{ "--bar-w": `${Math.min(100, Math.max(0, opt.percent))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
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

        <div className="grid gap-1.5">
          {question.buckets.map((bucket) => (
            <div key={bucket.score} className="grid grid-cols-12 items-center gap-2 text-xs">
              <span className="col-span-2 font-medium text-product-text-secondary tabular-nums">
                {bucket.score}
              </span>
              <div className="col-span-8 h-2 overflow-hidden rounded-full bg-product-bg-inset">
                <div
                  className="h-full w-(--bar-w) rounded-full bg-product-success-text"
                  style={{ "--bar-w": `${Math.min(100, Math.max(0, bucket.percent))}%` }}
                />
              </div>
              <span className="col-span-2 text-right text-product-text-secondary tabular-nums">
                {bucket.count.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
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
                      className="h-full w-(--bar-w) rounded-full bg-product-success-text"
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
export function FormInsightsPanel({ insights, series = [], formatDate, waitListId, timeZone }) {
  const [question, setQuestion] = useState("all");
  if (!insights) return <p role="status">No responses in this period.</p>;
  const { funnel = {}, progress, tags = [], questions = [] } = insights;
  const versions = progress?.versions || [];
  const trackedStarts = versions.reduce((total, version) => total + version.starts, 0);
  const trackedCompleted = versions.reduce((total, version) => total + version.completed, 0);
  const starts = trackedStarts || funnel.started || 0;
  const completion = trackedStarts ? Math.round((100 * trackedCompleted) / trackedStarts) : null;
  const metrics = [
    ["Visitors", funnel.views || 0],
    ["Form starts", starts],
    ["Responses", funnel.completed || 0],
    ["Completion rate", completion == null ? "—" : `${completion}%`],
    ["In progress", funnel.partial || 0],
  ];
  const selected = question === "all" ? questions : questions.filter((q) => q.id === question);
  const choiceQuestions = selected.filter(
    (q) => Array.isArray(q.options) || Array.isArray(q.buckets) || Array.isArray(q.rankings),
  );
  const textQuestions = selected.filter(
    (q) => !Array.isArray(q.options) && !Array.isArray(q.buckets) && !Array.isArray(q.rankings),
  );
  const active = series.some((day) => day.visitors || day.signups);
  return (
    <div className="grid min-w-0 gap-6">
      <section
        className="@container min-w-0 overflow-hidden rounded-xl border border-product-border-subtle bg-product-bg-surface"
        aria-label="Form performance"
      >
        <dl className="grid grid-cols-1 divide-product-border-subtle border-b border-product-border-subtle @xs:grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-5">
          {metrics.map(([label, value]) => (
            <div
              key={label}
              className="grid min-w-0 gap-2 border-r border-b border-product-border-subtle p-4 last:border-r-0 @4xl:border-b-0"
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
          <span className="text-xs text-product-text-secondary">
            Visitors and responses over time
          </span>
        </header>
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
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-2">
        <ProgressPanel progress={progress} timeZone={timeZone} showSummary={false} />
        <section
          className="grid gap-4 rounded-xl border border-product-border-subtle p-4"
          aria-label="Response quality"
        >
          <h3 className="text-sm font-medium">Response quality</h3>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1">
              <dt className="text-caption text-product-text-secondary">Qualified</dt>
              <dd className="text-xl tabular-nums">{(funnel.qualified || 0).toLocaleString()}</dd>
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
          ) : (
            <p className="text-caption text-product-text-secondary">
              Use logic rules to score or tag answers when you need to qualify responses.
            </p>
          )}
          <Link
            href={`/projects/${waitListId}/subscribers`}
            className="w-fit text-sm underline underline-offset-4"
          >
            View responses
          </Link>
        </section>
      </div>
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
                  {q.responseCount.toLocaleString()} {q.responseCount === 1 ? "answer" : "answers"}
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
    </div>
  );
}
