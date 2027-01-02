"use client";

import {
  AlertCircleIcon,
  ArrowRight02Icon,
  Task01Icon,
  Tick02Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { saveOnboardingWorkspaceStep } from "@/app/actions/onboarding";
import { checkWaitlistSlug } from "@/app/actions/waitLists";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { normalizeSlugInput, slugify } from "@/lib/onboarding/constants.mjs";
import { trackClientEvent } from "@/lib/posthog/client";
import { POSTHOG_EVENTS } from "@/lib/posthog/events.mjs";
import { cn } from "@/lib/utils";

const GOAL_OPTIONS = [
  {
    id: "WAITLIST",
    title: "Waitlist",
    prefix: "/w/",
    description: "Early-access signups, queue position, and viral referrals.",
    icon: UserGroupIcon,
  },
  {
    id: "FORM",
    title: "Form",
    prefix: "/f/",
    description: "Conversational, multi-step, or classic forms with logic.",
    icon: Task01Icon,
  },
];

function normalizeAvailabilityMessage(available, message) {
  if (typeof message === "string") {
    if (available && message === "This address is available.") return "This URL is available.";
    if (!available && message === "This address is already taken.") {
      return "This URL is already taken.";
    }
    if (!available && message === "Choose another page address.") {
      return "Choose another URL.";
    }
    if (message.trim()) return message;
  }
  return available ? "This URL is available." : "This URL is already taken.";
}

export function StepWorkspaceProject({
  workspaceId,
  workspaceName,
  onWorkspaceNameChange,
  canManageWorkspace,
  goal,
  onGoalChange,
  projectName,
  onProjectNameChange,
  publicSlug,
  onPublicSlugChange,
  slugTouched,
  onSlugTouchedChange,
  verifiedSlug,
  onVerifiedSlugChange,
  focusSlugNonce = 0,
  onComplete,
}) {
  const router = useRouter();
  const cleanedSlug = slugify(publicSlug);
  const [slugStatus, setSlugStatus] = useState(() =>
    verifiedSlug && verifiedSlug === cleanedSlug
      ? { state: "available", message: "This URL is available." }
      : { state: "idle", message: "" },
  );
  const [retryNonce, setRetryNonce] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const slugRequestIdRef = useRef(0);
  const slugInputRef = useRef(null);

  useEffect(() => {
    if (focusSlugNonce <= 0) return;
    slugInputRef.current?.focus();
    slugInputRef.current?.select();
    if (cleanedSlug.length >= 3) {
      setSlugStatus({ state: "checking", message: "Checking availability…" });
      setRetryNonce((current) => current + 1);
    }
    // Only focus/recheck when the parent explicitly bumps focusSlugNonce.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSlugNonce]);

  useEffect(() => {
    if (cleanedSlug.length < 3) {
      return undefined;
    }
    if (verifiedSlug && verifiedSlug === cleanedSlug) {
      return undefined;
    }

    const requestId = slugRequestIdRef.current + 1;
    slugRequestIdRef.current = requestId;
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      try {
        const result = await checkWaitlistSlug(cleanedSlug);
        if (cancelled || slugRequestIdRef.current !== requestId) return;
        if (result?.available) {
          setSlugStatus({
            state: "available",
            message: normalizeAvailabilityMessage(true, result.message),
          });
          onVerifiedSlugChange(cleanedSlug);
        } else {
          setSlugStatus({
            state: "taken",
            message: normalizeAvailabilityMessage(false, result?.message),
          });
        }
      } catch {
        if (cancelled || slugRequestIdRef.current !== requestId) return;
        setSlugStatus({
          state: "error",
          message: "Availability could not be checked.",
        });
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cleanedSlug, verifiedSlug, retryNonce, onVerifiedSlugChange]);

  function syncSlugStatus(nextSlug) {
    const normalized = slugify(nextSlug);
    if (normalized.length < 3) {
      slugRequestIdRef.current += 1;
      setSlugStatus({ state: "idle", message: "" });
      return;
    }
    if (verifiedSlug && verifiedSlug === normalized) {
      setSlugStatus({ state: "available", message: "This URL is available." });
      return;
    }
    if (normalized === cleanedSlug) {
      if (slugStatus.state === "error") {
        setSlugStatus({ state: "checking", message: "Checking availability…" });
        setRetryNonce((current) => current + 1);
      }
      return;
    }
    setSlugStatus({ state: "checking", message: "Checking availability…" });
  }

  function handleRetrySlugCheck() {
    if (cleanedSlug.length < 3) return;
    setSlugStatus({ state: "checking", message: "Checking availability…" });
    setRetryNonce((current) => current + 1);
  }

  function handleProjectNameChange(event) {
    const nextName = event.target.value;
    onProjectNameChange(nextName);
    setError("");
    if (!slugTouched) {
      const nextSlug = slugify(nextName);
      onPublicSlugChange(nextSlug);
      syncSlugStatus(nextSlug);
    }
  }

  function handleSlugChange(event) {
    const nextSlug = normalizeSlugInput(event.target.value);
    onSlugTouchedChange(true);
    onPublicSlugChange(nextSlug);
    setError("");
    syncSlugStatus(nextSlug);
  }

  const canSubmit =
    !submitting &&
    (!canManageWorkspace || workspaceName.trim().length > 0) &&
    projectName.trim().length > 0 &&
    cleanedSlug.length >= 3 &&
    slugStatus.state === "available";

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      const result = await saveOnboardingWorkspaceStep({
        workspaceName: workspaceName.trim(),
        goal,
        expectedWorkspaceId: workspaceId,
      });
      if (!result?.ok) {
        if (result?.code === "ALREADY_COMPLETED") {
          toast.info("Setup is already complete.");
          router.push("/projects");
          return;
        }
        setError(result?.message || "Could not save your workspace details.");
        setSubmitting(false);
        return;
      }
      trackClientEvent(POSTHOG_EVENTS.ONBOARDING_STEP_COMPLETED, {
        step_id: "workspace",
        step_number: 1,
        kind: goal,
        workspace_renamed: Boolean(result.renamed),
      });
      onComplete(result.workspaceName ?? workspaceName.trim());
    } catch {
      setError("Could not save your workspace details. Try again.");
      setSubmitting(false);
    }
  }

  const slugPrefix = goal === "FORM" ? "waitlyze.com/f/" : "waitlyze.com/w/";
  const showShortHint =
    (projectName.trim().length > 0 || publicSlug.length > 0) && cleanedSlug.length < 3;

  return (
    <form onSubmit={handleSubmit} className="grid gap-7" noValidate>
      <div className="grid gap-2">
        <h1
          tabIndex={-1}
          className="m-0 font-product-display text-display leading-tight font-semibold tracking-tight text-product-text-primary outline-none"
        >
          Set up your workspace
        </h1>
        <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
          Name your workspace, pick what you want to launch first, and claim its URL.
        </p>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="onboarding-workspace-name" className="text-product-text-primary">
          Workspace name
        </Label>
        <Input
          id="onboarding-workspace-name"
          name="workspaceName"
          value={workspaceName}
          onChange={(event) => {
            onWorkspaceNameChange(event.target.value);
            setError("");
          }}
          disabled={!canManageWorkspace}
          maxLength={80}
          placeholder="Acme Inc."
          className="h-11 bg-product-bg-surface px-3.5 text-sm"
          autoComplete="organization"
        />
        {!canManageWorkspace ? (
          <p className="m-0 text-caption text-product-text-muted">
            Only workspace owners and admins can rename.
          </p>
        ) : null}
      </div>

      <fieldset className="m-0 grid gap-3 border-0 p-0">
        <legend className="mb-2 text-sm font-medium text-product-text-primary">
          What do you want to build?
        </legend>
        <div
          role="radiogroup"
          aria-label="What do you want to build?"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {GOAL_OPTIONS.map((option) => {
            const selected = goal === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-labelledby={`goal-title-${option.id}`}
                aria-describedby={`goal-desc-${option.id}`}
                aria-checked={selected}
                onClick={() => {
                  onGoalChange(option.id);
                  setError("");
                }}
                className={cn(
                  "group relative flex cursor-pointer flex-col items-start gap-3 rounded-xl border p-4 text-left transition-all outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-product-focus",
                  selected
                    ? "border-product-text-primary bg-product-bg-surface shadow-pressed ring-1 ring-product-text-primary"
                    : "border-product-border-subtle bg-product-bg-surface hover:border-product-text-secondary/50 hover:bg-product-bg-inset/50",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex size-9 items-center justify-center rounded-lg border transition-colors",
                      selected
                        ? "border-product-text-primary bg-product-accent-solid text-product-text-primary"
                        : "border-product-border-subtle bg-product-bg-inset text-product-text-secondary group-hover:text-product-text-primary",
                    )}
                  >
                    <HugeiconsIcon icon={option.icon} className="size-4.5" aria-hidden="true" />
                  </span>
                  <Badge
                    variant="secondary"
                    className="rounded-md bg-product-bg-inset font-mono text-micro text-product-text-secondary"
                  >
                    {option.prefix}
                  </Badge>
                </div>
                <div className="grid gap-1">
                  <span
                    id={`goal-title-${option.id}`}
                    className="text-sm font-semibold text-product-text-primary"
                  >
                    {option.title}
                  </span>
                  <span
                    id={`goal-desc-${option.id}`}
                    className="text-caption leading-snug text-product-text-secondary"
                  >
                    {option.description}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        <p className="m-0 text-caption text-product-text-secondary">
          Importing from Typeform, Google Forms, or Tally?{" "}
          <Link
            href="/projects/new?kind=FORM&import=1"
            onClick={() =>
              trackClientEvent(POSTHOG_EVENTS.ONBOARDING_IMPORT_CLICKED, {
                source: "onboarding_step1",
              })
            }
            className="font-medium text-product-text-primary underline underline-offset-4 transition-colors hover:text-product-text-secondary"
          >
            Import a form →
          </Link>
        </p>
      </fieldset>

      <div className="grid gap-5 border-t border-product-border-subtle pt-6">
        <div className="grid gap-2">
          <Label htmlFor="onboarding-project-name" className="text-product-text-primary">
            Project name
          </Label>
          <Input
            id="onboarding-project-name"
            name="projectName"
            value={projectName}
            onChange={handleProjectNameChange}
            maxLength={120}
            placeholder={goal === "FORM" ? "Beta Application" : "Acme Early Access"}
            className="h-11 bg-product-bg-surface px-3.5 text-sm"
            autoComplete="off"
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="onboarding-public-slug" className="text-product-text-primary">
            Public URL
          </Label>
          <InputGroup className="h-11 rounded-lg border-input bg-product-bg-surface shadow-none has-[[data-slot=input-group-control]:focus-visible]:border-product-text-primary has-[[data-slot=input-group-control]:focus-visible]:ring-3 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50">
            <InputGroupAddon
              align="inline-start"
              className="h-full border-r border-product-border-subtle bg-product-bg-inset/70 px-3 font-mono text-caption text-product-text-secondary"
            >
              {slugPrefix}
            </InputGroupAddon>
            <InputGroupInput
              ref={slugInputRef}
              id="onboarding-public-slug"
              name="publicSlug"
              value={publicSlug}
              onChange={handleSlugChange}
              maxLength={48}
              placeholder={goal === "FORM" ? "beta-application" : "acme-early-access"}
              className="h-full px-3 font-mono text-sm text-product-text-primary"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={slugStatus.state === "taken" || undefined}
              aria-describedby="onboarding-slug-status"
            />
          </InputGroup>

          <div
            id="onboarding-slug-status"
            aria-live="polite"
            className="flex min-h-5 items-center gap-1.5 text-caption"
          >
            {showShortHint ? (
              <span className="text-product-text-muted">Use at least 3 letters or numbers.</span>
            ) : slugStatus.state === "checking" ? (
              <>
                <Spinner className="size-3.5 text-product-text-muted" />
                <span className="text-product-text-muted">Checking availability…</span>
              </>
            ) : slugStatus.state === "available" ? (
              <>
                <HugeiconsIcon
                  icon={Tick02Icon}
                  className="size-3.5 shrink-0 text-product-success-text"
                  aria-hidden="true"
                />
                <span className="text-product-success-text">{slugStatus.message}</span>
              </>
            ) : slugStatus.state === "taken" || slugStatus.state === "error" ? (
              <>
                <HugeiconsIcon
                  icon={AlertCircleIcon}
                  className="size-3.5 shrink-0 text-product-danger-text"
                  aria-hidden="true"
                />
                <span className="text-product-danger-text">{slugStatus.message}</span>
                {slugStatus.state === "error" ? (
                  <button
                    type="button"
                    onClick={handleRetrySlugCheck}
                    className="ml-1 cursor-pointer font-medium text-product-text-primary underline underline-offset-4 hover:text-product-text-secondary"
                  >
                    Retry
                  </button>
                ) : null}
              </>
            ) : (
              <span className="text-product-text-muted">
                You can change this or connect a custom domain later.
              </span>
            )}
          </div>
        </div>
      </div>

      {error ? (
        <Alert
          variant="destructive"
          className="border-product-danger-text/25 bg-product-danger-bg text-product-danger-text"
        >
          <HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" />
          <AlertDescription className="text-product-danger-text">{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex justify-end pt-1">
        <Button
          type="submit"
          variant="product-accent"
          size="md"
          disabled={!canSubmit}
          className="h-11 w-full gap-2 px-6 text-sm font-semibold sm:w-auto"
        >
          {submitting ? (
            <>
              <Spinner className="size-4" />
              Saving…
            </>
          ) : (
            <>
              Continue to templates
              <HugeiconsIcon icon={ArrowRight02Icon} className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
