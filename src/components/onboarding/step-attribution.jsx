"use client";

import { AlertCircleIcon, ArrowRight02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { saveOnboardingAttribution } from "@/app/actions/onboarding";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { ACQUISITION_SOURCES } from "@/lib/onboarding/constants.mjs";
import { setClientPersonProperties, trackClientEvent } from "@/lib/posthog/client";
import { POSTHOG_EVENTS } from "@/lib/posthog/events.mjs";
import { cn } from "@/lib/utils";

export function StepAttribution({ workspaceId, initialAttribution, onComplete }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [source, setSource] = useState(initialAttribution?.source || null);
  const [detail, setDetail] = useState(initialAttribution?.detail || "");
  const [submittingMode, setSubmittingMode] = useState(null);
  const [error, setError] = useState("");

  async function submitAttribution(mode) {
    if (submittingMode) return;
    const nextSource = mode === "skip" ? null : source;
    const nextDetail = nextSource === "other" ? detail.trim() : "";

    setSubmittingMode(mode);
    setError("");
    try {
      const result = await saveOnboardingAttribution({
        source: nextSource,
        detail: nextDetail,
        expectedWorkspaceId: workspaceId,
      });
      if (!result?.ok) {
        if (result?.code === "ALREADY_COMPLETED") {
          toast.info("Setup is already complete.");
          router.push("/projects");
          return;
        }
        setError(result?.message || "Could not save your answer. Try again.");
        setSubmittingMode(null);
        return;
      }

      if (nextSource) {
        setClientPersonProperties(
          { acquisition_source: nextSource },
          { acquisition_source: nextSource },
        );
      }
      trackClientEvent(POSTHOG_EVENTS.ONBOARDING_STEP_COMPLETED, {
        step_id: "attribution",
        step_number: 3,
        skipped: !nextSource,
      });
      onComplete({ source: nextSource, detail: nextDetail });
    } catch {
      setError("Could not save your answer. Try again.");
      setSubmittingMode(null);
    }
  }

  return (
    <div className="grid gap-7">
      <div className="grid gap-2">
        <h1
          tabIndex={-1}
          className="m-0 font-product-display text-display leading-tight font-semibold tracking-tight text-product-text-primary outline-none"
        >
          Where did you hear about Waitlyze?
        </h1>
        <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
          Helps us focus on the communities where founders discover us.
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="Acquisition source"
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3"
      >
        {ACQUISITION_SOURCES.map((option) => {
          const selected = source === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={Boolean(submittingMode)}
              onClick={() => {
                setSource(option.id);
                setError("");
              }}
              className={cn(
                "flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-caption leading-snug font-medium transition-all outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-product-focus disabled:cursor-not-allowed disabled:opacity-60",
                selected
                  ? "border-product-text-primary bg-product-bg-inset/70 text-product-text-primary shadow-pressed ring-1 ring-product-text-primary"
                  : "border-product-border-subtle bg-product-bg-surface text-product-text-secondary hover:border-product-text-secondary/50 hover:bg-product-bg-inset/40 hover:text-product-text-primary",
              )}
            >
              <span>{option.label}</span>
              {selected ? (
                <span className="inline-flex size-4.5 shrink-0 items-center justify-center rounded-full bg-product-text-primary text-product-bg-surface">
                  <HugeiconsIcon icon={Tick02Icon} className="size-3" aria-hidden="true" />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <AnimatePresence initial={false}>
        {source === "other" ? (
          <motion.div
            key="other-detail"
            initial={reduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="grid gap-2 pt-1">
              <Label htmlFor="onboarding-attribution-detail" className="text-product-text-primary">
                Tell us more (optional)
              </Label>
              <Input
                id="onboarding-attribution-detail"
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                maxLength={120}
                placeholder="Podcast, newsletter, blog post..."
                className="h-11 bg-product-bg-surface px-3.5 text-sm"
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {error ? (
        <Alert
          variant="destructive"
          className="border-product-danger-text/25 bg-product-danger-bg text-product-danger-text"
        >
          <HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" />
          <AlertDescription className="text-product-danger-text">{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col-reverse gap-3 border-t border-product-border-subtle pt-6 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="product-ghost"
          size="md"
          disabled={Boolean(submittingMode)}
          onClick={() => submitAttribution("skip")}
          className="h-11 gap-2 px-4 text-sm"
        >
          {submittingMode === "skip" ? <Spinner className="size-4" /> : null}
          Skip question
        </Button>

        <Button
          type="button"
          variant="product-accent"
          size="md"
          disabled={!source || Boolean(submittingMode)}
          onClick={() => submitAttribution("continue")}
          className="h-11 gap-2 px-6 text-sm font-semibold"
        >
          {submittingMode === "continue" ? (
            <>
              <Spinner className="size-4" />
              Saving…
            </>
          ) : (
            <>
              Continue
              <HugeiconsIcon icon={ArrowRight02Icon} className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
