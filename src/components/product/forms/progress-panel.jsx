"use client";

import {
  Calendar01Icon,
  ChartDecreaseIcon,
  CheckListIcon,
  CheckmarkSquare02Icon,
  CursorInWindowIcon,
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
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useState } from "react";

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

function Connector() {
  return <div aria-hidden="true" className="mx-auto h-6 w-px bg-product-border-subtle" />;
}

export function ProgressPanel({ progress }) {
  const [selected, setSelected] = useState("");
  if (!progress) return null;

  const { versions = [], waitListId } = progress;
  const current = versions.find((v) => String(v.revision) === selected) || versions[0];
  const formViews = Number(progress.formViews ?? progress.summary?.starts ?? 0);
  const startedAnswering = Number(progress.startedAnswering ?? progress.summary?.starts ?? 0);
  const preStartDropOffs = Number(
    progress.preStartDropOffs ?? Math.max(0, formViews - startedAnswering),
  );
  const preStartDropOffRate = Number(
    progress.preStartDropOffRate ??
      (formViews > 0 ? Math.round((preStartDropOffs / formViews) * 100) : 0),
  );
  const steps = current?.steps || [];

  return (
    <section className="grid min-w-0 gap-4 pt-2 text-sm" aria-label="Drop-offs funnel">
      {versions.length > 1 && (
        <div className="flex justify-end">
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

      {formViews === 0 && startedAnswering === 0 && !steps.length ? (
        <p className="py-10 text-center text-sm text-product-text-secondary">
          No tracked visits in this period.
        </p>
      ) : (
        <div className="flex flex-col items-center py-4">
          {/* Top node: Form views */}
          <div className="flex flex-col items-center gap-1.5 text-center">
            <span className="grid size-8 place-items-center rounded-full bg-product-bg-inset text-product-text-secondary">
              <HugeiconsIcon icon={ViewIcon} size={16} aria-hidden="true" />
            </span>
            <strong className="text-sm font-semibold text-product-text-primary tabular-nums">
              {formViews.toLocaleString()}
            </strong>
            <span className="text-xs text-product-text-secondary">Form views</span>
          </div>

          <Connector />

          {/* Pre-start drop-offs */}
          <div className="flex flex-col items-center gap-1 text-center">
            <span className="grid size-8 place-items-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              <HugeiconsIcon icon={ChartDecreaseIcon} size={16} aria-hidden="true" />
            </span>
            <strong className="text-sm font-semibold text-rose-600 tabular-nums dark:text-rose-400">
              {preStartDropOffRate}%
            </strong>
            <span className="text-xs text-product-text-secondary tabular-nums">
              {preStartDropOffs.toLocaleString()}{" "}
              {preStartDropOffs === 1 ? "drop-off" : "drop-offs"}
            </span>
          </div>

          <Connector />

          {/* Started answering node */}
          <div className="flex flex-col items-center gap-1 text-center">
            <span className="grid size-8 place-items-center rounded-full bg-analytics-blue-soft text-analytics-blue-ink">
              <HugeiconsIcon icon={CursorInWindowIcon} size={16} aria-hidden="true" />
            </span>
            <strong className="text-sm font-semibold text-analytics-blue-ink tabular-nums">
              {startedAnswering.toLocaleString()}
            </strong>
            <span className="text-xs text-product-text-secondary">
              Respondents started answering
            </span>
          </div>

          {/* Per-question funnel rows */}
          {steps.map((step) => {
            const Icon = FIELD_ICONS[step.type] || TextIcon;
            const fillPct =
              step.views > 0
                ? Math.min(100, Math.max(0, Math.round((step.answers / step.views) * 100)))
                : 0;
            const title = (
              <span className="inline-flex max-w-2xl items-center gap-1.5 text-center text-sm font-medium wrap-anywhere text-product-text-primary">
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
              <div key={step.id} className="flex w-full flex-col items-center">
                <Connector />
                <div className="mb-2.5 flex justify-center px-2">
                  {step.field && waitListId ? (
                    <Link
                      href={
                        "/projects/" + waitListId + "?question=" + encodeURIComponent(step.field)
                      }
                      className="underline-offset-4 hover:underline"
                    >
                      {title}
                    </Link>
                  ) : (
                    title
                  )}
                </div>

                <div className="flex w-full max-w-4xl flex-col items-center gap-2 sm:flex-row sm:items-center sm:justify-center sm:gap-4">
                  {/* Left: question views */}
                  <div className="flex items-center justify-center gap-2 text-xs text-product-text-secondary tabular-nums sm:w-44 sm:shrink-0 sm:justify-end">
                    <span>
                      {step.views.toLocaleString()} {step.views === 1 ? "view" : "views"}
                    </span>
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-product-bg-inset text-product-text-secondary">
                      <HugeiconsIcon icon={ViewIcon} size={13} aria-hidden="true" />
                    </span>
                  </div>

                  {/* Center: proportional bar + answer count */}
                  <div className="relative w-full max-w-md overflow-hidden rounded-lg border border-product-border-subtle bg-product-bg-surface py-3 text-center">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-(--bar-w) bg-analytics-blue-soft transition-all duration-300"
                      style={{ "--bar-w": `${fillPct}%` }}
                    />
                    <div className="relative z-10 flex flex-col items-center">
                      <strong className="text-base leading-tight font-semibold text-analytics-blue-ink tabular-nums">
                        {step.answers.toLocaleString()}
                      </strong>
                      <span className="text-xs text-product-text-secondary">
                        {step.answers === 1 ? "Answer" : "Answers"}
                      </span>
                    </div>
                  </div>

                  {/* Right: question drop-offs */}
                  <div className="flex items-center justify-center gap-1.5 text-xs tabular-nums sm:w-44 sm:shrink-0 sm:justify-start">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                      <HugeiconsIcon icon={ChartDecreaseIcon} size={13} aria-hidden="true" />
                    </span>
                    <strong className="font-semibold text-rose-600 dark:text-rose-400">
                      {step.dropOffRate}%
                    </strong>
                    <span className="text-product-text-secondary">
                      · {step.dropOffs.toLocaleString()}{" "}
                      {step.dropOffs === 1 ? "drop-off" : "drop-offs"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
