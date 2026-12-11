"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

function QuestionBreakdownCard({ question }) {
  const [textFilter, setTextFilter] = useState("");

  if (Array.isArray(question.options)) {
    const sorted = [...question.options].sort((a, b) => b.count - a.count);
    return (
      <article className="grid gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 shadow-xs">
        <header className="flex items-start justify-between gap-3">
          <h4 className="m-0 text-sm font-semibold text-product-text-primary">{question.label}</h4>
          <span className="shrink-0 text-xs text-product-text-secondary tabular-nums">
            {question.responseCount} {question.responseCount === 1 ? "reply" : "replies"}
          </span>
        </header>
        {sorted.length === 0 ? (
          <p className="m-0 text-xs text-product-text-secondary">No answers yet.</p>
        ) : (
          <div className="grid gap-2.5">
            {sorted.map((opt) => (
              <div key={opt.label} className="grid gap-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-product-text-primary">
                    {opt.label}
                  </span>
                  <span className="shrink-0 text-product-text-secondary tabular-nums">
                    {opt.count} · {opt.percent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-product-bg-inset">
                  <div
                    className="h-full w-(--bar-w) rounded-full bg-product-text-primary"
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
      <article className="grid gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 shadow-xs">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h4 className="m-0 text-sm font-semibold text-product-text-primary">
              {question.label}
            </h4>
            <p className="mt-0.5 mb-0 text-xs text-product-text-secondary">
              {question.average != null ? `Average: ${question.average}` : "No ratings yet"}
              {nps ? ` · NPS: ${nps.score >= 0 ? `+${nps.score}` : nps.score}` : ""}
            </p>
          </div>
          <span className="shrink-0 text-xs text-product-text-secondary tabular-nums">
            {question.responseCount} {question.responseCount === 1 ? "reply" : "replies"}
          </span>
        </header>

        {nps && totalNps > 0 ? (
          <div className="grid gap-1.5 rounded-lg bg-product-bg-inset p-3 text-xs">
            <div className="flex justify-between font-medium">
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
                  className="h-full w-(--bar-w) rounded-full bg-product-text-primary"
                  style={{ "--bar-w": `${Math.min(100, Math.max(0, bucket.percent))}%` }}
                />
              </div>
              <span className="col-span-2 text-right text-product-text-secondary tabular-nums">
                {bucket.count}
              </span>
            </div>
          ))}
        </div>
      </article>
    );
  }

  const recent = Array.isArray(question.recentResponses) ? question.recentResponses : [];
  const needle = textFilter.trim().toLowerCase();
  const filtered = needle
    ? recent.filter(
        (item) =>
          item.value.toLowerCase().includes(needle) || item.email.toLowerCase().includes(needle),
      )
    : recent;

  return (
    <article className="grid gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 shadow-xs">
      <header className="flex items-start justify-between gap-3">
        <h4 className="m-0 text-sm font-semibold text-product-text-primary">{question.label}</h4>
        <span className="shrink-0 text-xs text-product-text-secondary tabular-nums">
          {question.responseCount} {question.responseCount === 1 ? "reply" : "replies"}
        </span>
      </header>
      {recent.length > 3 && (
        <Input
          type="search"
          placeholder="Search answers…"
          value={textFilter}
          onChange={(event) => setTextFilter(event.target.value)}
        />
      )}
      {filtered.length === 0 ? (
        <p className="m-0 text-xs text-product-text-secondary">No matching responses.</p>
      ) : (
        <ul className="m-0 grid max-h-56 list-none gap-2 overflow-y-auto p-0">
          {filtered.map((item, idx) => (
            <li
              key={`${item.email}-${idx}`}
              className="rounded-lg border border-product-border-subtle bg-product-bg-inset/50 px-3 py-2 text-xs"
            >
              <p className="m-0 font-medium break-words text-product-text-primary">{item.value}</p>
              <p className="mt-1 mb-0 text-product-text-secondary">{item.email}</p>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

/**
 * Renders form completion funnel, lead qualification tags, and per-question charts
 * inside the Insights analytics view.
 */
export function FormInsightsPanel({ insights }) {
  if (!insights) return null;
  const funnel = insights.funnel || {};
  const tags = Array.isArray(insights.tags) ? insights.tags : [];
  const questions = Array.isArray(insights.questions) ? insights.questions : [];

  if (
    questions.length === 0 &&
    tags.length === 0 &&
    (funnel.completed ?? 0) === 0 &&
    (funnel.partial ?? 0) === 0
  ) {
    return null;
  }

  return (
    <section
      className="min-w-0 overflow-hidden rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 shadow-xs"
      aria-labelledby="form-insights-title"
    >
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="form-insights-title" className="m-0 text-sm font-semibold">
            Form & Survey Insights
          </h3>
          <p className="mt-0.5 mb-0 text-xs text-product-text-secondary">
            Question breakdown, NPS score, completion funnel, and lead tags.
          </p>
        </div>
        {funnel.completionRate != null ? (
          <Badge variant="secondary">{funnel.completionRate}% completion rate</Badge>
        ) : null}
      </header>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-lg border border-product-border-subtle bg-product-bg-inset/40 px-3 py-2.5">
          <p className="m-0 text-xs text-product-text-secondary">Views</p>
          <p className="mt-0.5 mb-0 text-lg font-semibold tabular-nums">
            {(funnel.views ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border border-product-border-subtle bg-product-bg-inset/40 px-3 py-2.5">
          <p className="m-0 text-xs text-product-text-secondary">Started</p>
          <p className="mt-0.5 mb-0 text-lg font-semibold tabular-nums">
            {(funnel.started ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border border-product-border-subtle bg-product-bg-inset/40 px-3 py-2.5">
          <p className="m-0 text-xs text-product-text-secondary">Completed</p>
          <p className="mt-0.5 mb-0 text-lg font-semibold tabular-nums">
            {(funnel.completed ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border border-product-border-subtle bg-product-bg-inset/40 px-3 py-2.5">
          <p className="m-0 text-xs text-product-text-secondary">Partial drafts</p>
          <p className="mt-0.5 mb-0 text-lg font-semibold tabular-nums">
            {(funnel.partial ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border border-product-border-subtle bg-product-bg-inset/40 px-3 py-2.5">
          <p className="m-0 text-xs text-product-text-secondary">Qualified</p>
          <p className="mt-0.5 mb-0 text-lg font-semibold tabular-nums">
            {(funnel.qualified ?? 0).toLocaleString()}
          </p>
        </div>
      </div>

      {tags.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-product-text-secondary">Lead tags:</span>
          {tags.map((item) => (
            <Badge key={item.tag} variant="outline">
              #{item.tag} · {item.count}
            </Badge>
          ))}
        </div>
      )}

      {questions.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {questions.map((question) => (
            <QuestionBreakdownCard key={question.id} question={question} />
          ))}
        </div>
      )}
    </section>
  );
}
