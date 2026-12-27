"use client";

import {
  Calendar01Icon,
  CheckListIcon,
  CheckmarkSquare02Icon,
  FileUploadIcon,
  GridViewIcon,
  Link01Icon,
  Mail01Icon,
  RadioButtonIcon,
  RankingIcon,
  SlidersHorizontalIcon,
  SmartPhone01Icon,
  StarIcon,
  TextAlignLeftIcon,
  TextIcon,
  ToggleOnIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";

const FIELD_ICONS = {
  email: Mail01Icon,
  phone: SmartPhone01Icon,
  text: TextIcon,
  textarea: TextAlignLeftIcon,
  select: RadioButtonIcon,
  multiselect: CheckListIcon,
  checkbox: CheckmarkSquare02Icon,
  consent: ToggleOnIcon,
  rating: StarIcon,
  nps: SlidersHorizontalIcon,
  scale: SlidersHorizontalIcon,
  ranking: RankingIcon,
  matrix: GridViewIcon,
  date: Calendar01Icon,
  url: Link01Icon,
  file: FileUploadIcon,
};

export function ProgressPanel({ progress }) {
  const [selected, setSelected] = useState("");
  const [sortBy, setSortBy] = useState("order");
  if (!progress) return null;

  const { versions = [], waitListId } = progress;
  const current = versions.find((v) => String(v.revision) === selected) || versions[0];
  const formViews = Number(progress.formViews ?? progress.summary?.starts ?? 0);
  const startedAnswering = Number(progress.startedAnswering ?? progress.summary?.starts ?? 0);
  const completions = Number(progress.completions ?? progress.summary?.completed ?? 0);
  const preStartDropOffs = Number(
    progress.preStartDropOffs ?? Math.max(0, formViews - startedAnswering),
  );
  const preStartDropOffRate = Number(
    progress.preStartDropOffRate ??
      (formViews > 0 ? Math.round((preStartDropOffs / formViews) * 100) : 0),
  );

  const startedOfViewsPct =
    formViews > 0 ? Math.min(100, Math.round((startedAnswering / formViews) * 100)) : 0;
  const completedOfViewsPct =
    formViews > 0 ? Math.min(100, Math.round((completions / formViews) * 100)) : 0;
  const completedOfStartedPct =
    startedAnswering > 0 ? Math.min(100, Math.round((completions / startedAnswering) * 100)) : 0;

  const rawSteps = (current?.steps || []).map((step, index) => ({
    ...step,
    order: index + 1,
  }));

  const maxViews = Math.max(1, formViews, ...rawSteps.map((step) => Number(step.views || 0)));

  const leakingSteps = rawSteps.filter((step) => Number(step.dropOffs || 0) > 0);
  const worstStep = leakingSteps.length
    ? [...leakingSteps].sort(
        (a, b) =>
          Number(b.dropOffs || 0) - Number(a.dropOffs || 0) ||
          Number(b.dropOffRate || 0) - Number(a.dropOffRate || 0) ||
          a.order - b.order,
      )[0]
    : null;

  const steps =
    sortBy === "dropoffs"
      ? [...rawSteps].sort(
          (a, b) =>
            Number(b.dropOffs || 0) - Number(a.dropOffs || 0) ||
            Number(b.dropOffRate || 0) - Number(a.dropOffRate || 0) ||
            a.order - b.order,
        )
      : rawSteps;

  if (formViews === 0 && startedAnswering === 0 && !rawSteps.length) {
    return (
      <section className="grid min-w-0 gap-4 pt-2 text-sm" aria-label="Drop-offs flow">
        <p className="py-10 text-center text-sm text-product-text-secondary">
          No tracked visits in this period.
        </p>
      </section>
    );
  }

  return (
    <section className="grid min-w-0 gap-7 text-sm" aria-label="Drop-offs flow">
      <p className="text-xs text-product-text-secondary">All versions in the selected period</p>
      {/* Horizontal 3-stage entry waterfall */}
      <div
        className="grid grid-cols-1 gap-5 border-y border-product-border-subtle py-5 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-product-border-subtle"
        aria-label="Entry waterfall"
      >
        <div className="grid content-start gap-2.5 sm:pr-6">
          <span className="text-xs font-medium text-product-text-secondary">Viewed form</span>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <strong className="font-product-display text-xl font-semibold text-product-text-primary tabular-nums">
              {formViews.toLocaleString()}
            </strong>
            <span className="text-xs text-product-text-muted tabular-nums">
              {formViews > 0 ? "100% baseline" : "No views yet"}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-product-bg-inset">
            <div
              className="h-full w-(--seg-w) rounded-full bg-analytics-blue"
              style={{ "--seg-w": formViews > 0 ? "100%" : "0%" }}
            />
          </div>
          <span className="text-xs text-product-text-secondary">All recorded form views</span>
        </div>

        <div className="grid content-start gap-2.5 sm:px-6">
          <span className="text-xs font-medium text-product-text-secondary">Started answering</span>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <strong className="font-product-display text-xl font-semibold text-product-text-primary tabular-nums">
              {startedAnswering.toLocaleString()}
            </strong>
            <span className="text-xs text-product-text-secondary tabular-nums">
              {startedOfViewsPct}% of viewers
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-product-bg-inset">
            <div
              className="h-full w-(--seg-w) rounded-full bg-analytics-blue"
              style={{ "--seg-w": `${startedOfViewsPct}%` }}
            />
          </div>
          {preStartDropOffs > 0 ? (
            <span className="w-fit rounded-md bg-product-danger-bg px-2 py-0.5 text-xs font-medium text-product-danger-text tabular-nums">
              {preStartDropOffs.toLocaleString()} left before starting ({preStartDropOffRate}%)
            </span>
          ) : (
            <span className="text-xs text-product-text-secondary">
              {formViews > 0 ? "All viewers started" : "No viewers yet"}
            </span>
          )}
        </div>

        <div className="grid content-start gap-2.5 sm:pl-6">
          <span className="text-xs font-medium text-product-text-secondary">Completed form</span>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <strong className="font-product-display text-xl font-semibold text-product-text-primary tabular-nums">
              {completions.toLocaleString()}
            </strong>
            <span className="text-xs text-product-text-secondary tabular-nums">
              {completedOfStartedPct}% of starters
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-product-bg-inset">
            <div
              className="h-full w-(--seg-w) rounded-full bg-analytics-blue"
              style={{ "--seg-w": `${completedOfViewsPct}%` }}
            />
          </div>
          <span className="text-xs text-product-text-secondary tabular-nums">
            {completedOfViewsPct}% of all viewers
          </span>
        </div>
      </div>

      {/* Question flow ledger */}
      <div className="grid min-w-0 gap-2">
        <header className="flex flex-wrap items-center justify-between gap-3 pb-2">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <h3 className="text-sm font-semibold text-product-text-primary">Question flow</h3>
            <div
              className="flex flex-wrap items-center gap-3 text-xs text-product-text-secondary"
              aria-hidden="true"
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-analytics-blue" />
                Answered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-analytics-blue-soft" />
                Viewed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-rose-500/80 dark:bg-rose-400/80" />
                Dropped off
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {rawSteps.length > 1 && (
              <div
                className="inline-flex items-center gap-0.5 rounded-lg border border-product-border-subtle bg-product-bg-surface p-0.5"
                role="group"
                aria-label="Sort questions"
              >
                <Button
                  type="button"
                  size="sm"
                  variant={sortBy === "order" ? "secondary" : "ghost"}
                  aria-pressed={sortBy === "order"}
                  onClick={() => setSortBy("order")}
                >
                  Form order
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={sortBy === "dropoffs" ? "secondary" : "ghost"}
                  aria-pressed={sortBy === "dropoffs"}
                  onClick={() => setSortBy("dropoffs")}
                >
                  Most drop-offs
                </Button>
              </div>
            )}
            {versions.length > 1 && (
              <div className="w-32">
                <ChoiceSelect
                  aria-label="Published version"
                  value={String(current?.revision || versions[0].revision)}
                  onValueChange={setSelected}
                  options={versions.map((v) => ({
                    value: String(v.revision),
                    label: "Version " + v.revision,
                  }))}
                />
              </div>
            )}
          </div>
        </header>

        <div className="form-progress-columns hidden items-center gap-4 border-b border-product-border-subtle pb-2 text-xs font-medium text-product-text-secondary md:grid">
          <span>Question</span>
          <span>Retention</span>
          <span className="text-right">Views</span>
          <span className="text-right">Answered</span>
          <span className="text-right">Drop-off</span>
        </div>

        <p className="text-xs text-product-text-secondary">
          Bars share the same scale. A visit can include both an answer and a drop-off.
        </p>
        <ul className="m-0 list-none divide-y divide-product-border-subtle p-0">
          {steps.map((step) => {
            const Icon = FIELD_ICONS[step.type] || TextIcon;
            const views = Number(step.views || 0);
            const answers = Number(step.answers || 0);
            const dropOffs = Number(step.dropOffs || 0);
            const dropOffRate = Number(step.dropOffRate || 0);

            const viewsPct = Math.min(100, Math.max(0, (views / maxViews) * 100));
            const answeredPct = Math.min(viewsPct, Math.max(0, (answers / maxViews) * 100));
            const dropPct = Math.min(viewsPct, Math.max(0, (dropOffs / maxViews) * 100));
            const answerRate =
              views > 0 ? Math.min(100, Math.round((answers / views) * 100)) : null;
            const isWorst = Boolean(worstStep && step.id === worstStep.id);

            const labelContent = (
              <span className="inline-flex min-w-0 items-center gap-2 text-sm font-medium wrap-anywhere text-product-text-primary">
                <HugeiconsIcon
                  icon={Icon}
                  size={15}
                  aria-hidden="true"
                  className="shrink-0 text-product-text-secondary"
                />
                <span>
                  {step.label}
                  {step.required ? "*" : ""}
                </span>
              </span>
            );

            return (
              <li
                key={step.id}
                className="form-progress-columns grid grid-cols-1 gap-2.5 py-3.5 md:items-center md:gap-4"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
                  <span className="w-5 shrink-0 text-xs text-product-text-muted tabular-nums">
                    {step.order}
                  </span>
                  {step.field && waitListId ? (
                    <Link
                      href={
                        "/projects/" + waitListId + "?question=" + encodeURIComponent(step.field)
                      }
                      className="min-w-0 underline-offset-4 hover:underline"
                    >
                      {labelContent}
                    </Link>
                  ) : (
                    labelContent
                  )}
                  {isWorst && (
                    <span className="shrink-0 rounded-full bg-product-danger-bg px-2 py-0.5 text-micro font-medium text-product-danger-text">
                      Biggest drop-off
                    </span>
                  )}
                </div>

                <div
                  role="img"
                  aria-label={`${step.label}: ${views.toLocaleString()} views, ${answers.toLocaleString()} answered, ${dropOffs.toLocaleString()} dropped off`}
                  className="grid w-full gap-1"
                >
                  {[
                    { value: answeredPct, color: "bg-analytics-blue" },
                    { value: dropPct, color: "bg-rose-500/80 dark:bg-rose-400/80" },
                  ].map(({ value, color }, index) => (
                    <div
                      key={index}
                      className="h-1.5 w-(--seg-w) overflow-hidden rounded-full bg-analytics-blue-soft"
                      style={{ "--seg-w": `${viewsPct}%` }}
                    >
                      <div
                        className={`h-full w-(--seg-w) rounded-full ${color}`}
                        style={{ "--seg-w": `${viewsPct > 0 ? (value / viewsPct) * 100 : 0}%` }}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs tabular-nums md:block md:text-right">
                  <span className="text-product-text-secondary md:hidden">Views</span>
                  <span className="font-medium text-product-text-primary">
                    {views.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs tabular-nums md:block md:text-right">
                  <span className="text-product-text-secondary md:hidden">Answered</span>
                  <span className="text-product-text-primary">
                    <span className="font-medium">{answers.toLocaleString()}</span>
                    {answerRate !== null && (
                      <span className="ml-1 text-product-text-muted">({answerRate}%)</span>
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs tabular-nums md:justify-end">
                  <span className="text-product-text-secondary md:hidden">Drop-off</span>
                  {dropOffs > 0 ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="rounded-md bg-product-danger-bg px-1.5 py-0.5 text-xs font-semibold text-product-danger-text">
                        {dropOffRate}%
                      </span>
                      <span className="text-product-text-secondary">
                        {dropOffs.toLocaleString()} left
                      </span>
                    </span>
                  ) : (
                    <span className="text-product-text-muted">{views > 0 ? "0%" : "—"}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
