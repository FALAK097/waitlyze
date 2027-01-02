"use client";

import {
  AlertCircleIcon,
  ArrowLeft01Icon,
  ArrowRight02Icon,
  Globe02Icon,
  MonitorIcon,
  SmartphoneIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { SignupForm } from "@/app/(forms)/w/[slug]/signup-form";
import { createWaitlistDraft } from "@/app/actions/waitLists";
import {
  WaitlistPageContent,
  WaitlistSignupPreview,
} from "@/components/product/waitlist-page-content";
import { UpgradeButton } from "@/components/shared/upgrade-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { formPageSnapshot } from "@/lib/forms/page-snapshot.mjs";
import { slugify } from "@/lib/onboarding/constants.mjs";
import { trackClientEvent } from "@/lib/posthog/client";
import { POSTHOG_EVENTS } from "@/lib/posthog/events.mjs";
import { cn } from "@/lib/utils";

function resolvePresentationMode(template, kind) {
  if (kind !== "FORM") return "LANDING_PAGE";
  if (template?.presentationMode === "Multi-step") return "MULTI_STEP";
  if (template?.presentationMode === "Classic") return "CLASSIC_FORM";
  return "CONVERSATIONAL";
}

function compactModeLabel(mode) {
  if (!mode) return null;
  if (mode.startsWith("Conversational")) return "Conversational";
  return mode;
}

function templateSwatchColor(template) {
  const candidate =
    template?.snapshot?.brand?.buttonColor || template?.snapshot?.brand?.accentColor || "";
  return /^#[0-9a-f]{6}$/i.test(candidate) ? candidate : "#00160d";
}

export function StepTemplatePicker({
  goal,
  projectName,
  publicSlug,
  templates,
  loadingTemplates = false,
  templatesLoadError = false,
  selectedTemplateId,
  onSelectTemplate,
  onBack,
  onBackToSlug,
  onCreated,
  canManageBilling,
  workspaceId,
}) {
  const isForm = goal === "FORM";
  const [viewport, setViewport] = useState("desktop");
  const [mobilePane, setMobilePane] = useState("templates");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [upgradeNeeded, setUpgradeNeeded] = useState(false);
  const [slugError, setSlugError] = useState(false);

  const creationKeyRef = useRef(null);
  const creationKeyScopeRef = useRef("");
  const lastAttemptFailedRef = useRef(false);

  const selectedTemplate = useMemo(
    () => templates.find((item) => item.id === selectedTemplateId) || templates[0] || null,
    [templates, selectedTemplateId],
  );

  const cleanSlug = slugify(publicSlug);
  const trimmedProjectName = projectName.trim();
  const displayUrl = `waitlyze.com/${isForm ? "f" : "w"}/${cleanSlug || "your-url"}`;

  const previewSnapshot = useMemo(() => {
    if (!selectedTemplate?.snapshot) return null;
    const base = structuredClone(selectedTemplate.snapshot);
    if (!isForm && selectedTemplate.id === "blank" && trimmedProjectName) {
      const heroSection = base.sections?.find((section) => section.type === "hero");
      if (heroSection) {
        heroSection.heading = trimmedProjectName.slice(0, 140);
      }
    }
    if (isForm) {
      return formPageSnapshot(base, trimmedProjectName || selectedTemplate.name);
    }
    return base;
  }, [selectedTemplate, isForm, trimmedProjectName]);

  const previewHeading = useMemo(
    () => previewSnapshot?.sections?.find((section) => section.type === "form")?.heading || "",
    [previewSnapshot],
  );

  function handleSelectTemplate(id) {
    if (busy) return;
    setError("");
    setUpgradeNeeded(false);
    setSlugError(false);
    onSelectTemplate(id);
    trackClientEvent(POSTHOG_EVENTS.ONBOARDING_TEMPLATE_PREVIEWED, {
      template_id: id,
      kind: goal,
    });
  }

  async function handleCreate() {
    if (busy || !selectedTemplate || !trimmedProjectName || cleanSlug.length < 3) return;
    const scope = `${goal}|${cleanSlug}|${selectedTemplate.id}`;
    if (
      !creationKeyRef.current ||
      (lastAttemptFailedRef.current && creationKeyScopeRef.current !== scope)
    ) {
      creationKeyRef.current = crypto.randomUUID();
      creationKeyScopeRef.current = scope;
    }
    lastAttemptFailedRef.current = false;

    setBusy(true);
    setError("");
    setUpgradeNeeded(false);
    setSlugError(false);

    try {
      const result = await createWaitlistDraft({
        name: trimmedProjectName,
        description: "",
        publicSlug: cleanSlug,
        creationKey: creationKeyRef.current,
        templateId: selectedTemplate.id,
        kind: goal,
        presentationMode: resolvePresentationMode(selectedTemplate, goal),
        source: "onboarding",
        expectedWorkspaceId: workspaceId,
      });

      if (result?.ok) {
        trackClientEvent(POSTHOG_EVENTS.ONBOARDING_STEP_COMPLETED, {
          step_id: "template",
          step_number: 2,
          kind: goal,
          template_id: selectedTemplate.id,
        });
        onCreated({
          id: result.id,
          publicSlug: result.publicSlug || cleanSlug,
          name: result.name || trimmedProjectName,
          kind: result.kind || goal,
          templateId: result.templateId || selectedTemplate.id,
        });
        return;
      }

      lastAttemptFailedRef.current = true;
      const isPlanError = result?.code === "PLAN_UPGRADE_REQUIRED";
      const message =
        isPlanError && !canManageBilling
          ? "This workspace has reached its plan limit. Ask a workspace owner to upgrade to Pro to create more projects."
          : result?.message || "Could not create your project.";
      setError(message);
      setUpgradeNeeded(isPlanError);
      setSlugError(result?.field === "publicSlug");
      if (!isPlanError && result?.field !== "publicSlug") {
        toast.error(message);
      }
    } catch {
      lastAttemptFailedRef.current = true;
      const message = "Could not create your project. Try again.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] lg:overflow-hidden">
      <div className="flex shrink-0 border-b border-product-border-subtle bg-product-bg-page px-4 py-2.5 lg:hidden">
        <div
          role="radiogroup"
          aria-label="Step view"
          className="grid w-full grid-cols-2 gap-1 rounded-lg bg-product-bg-inset p-1"
        >
          <Button
            type="button"
            role="radio"
            variant="product-segment-surface"
            size="sm"
            aria-checked={mobilePane === "templates"}
            onClick={() => setMobilePane("templates")}
            className="h-9 rounded-md text-caption font-medium"
          >
            Templates
          </Button>
          <Button
            type="button"
            role="radio"
            variant="product-segment-surface"
            size="sm"
            aria-checked={mobilePane === "preview"}
            onClick={() => setMobilePane("preview")}
            className="h-9 rounded-md text-caption font-medium"
          >
            Live preview
          </Button>
        </div>
      </div>

      <aside
        className={cn(
          "flex min-h-0 w-full flex-col border-product-border-subtle bg-product-bg-page lg:w-96 lg:overflow-hidden lg:border-r",
          mobilePane !== "templates" && "max-lg:hidden",
        )}
      >
        <div className="grid shrink-0 gap-3 border-b border-product-border-subtle px-5 pt-5 pb-4">
          <Button
            type="button"
            variant="product-ghost"
            size="sm"
            onClick={onBack}
            disabled={busy}
            className="-ml-2 w-fit gap-1.5 px-2 text-caption"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} className="size-3.5" aria-hidden="true" />
            Back
          </Button>
          <div className="grid gap-1">
            <h1
              tabIndex={-1}
              className="m-0 font-product-display text-section leading-tight font-semibold tracking-tight text-product-text-primary outline-none"
            >
              Start blank or pick a template
            </h1>
            <p className="m-0 text-caption text-product-text-secondary">
              {loadingTemplates
                ? `Loading ${isForm ? "form" : "waitlist"} templates…`
                : templatesLoadError
                  ? "Templates could not be loaded. Refresh to try again."
                  : `${templates.length} ${isForm ? "form" : "waitlist"} templates — edit everything later in Builder.`}
            </p>
          </div>
        </div>

        <div
          className="flex-1 space-y-2 overflow-y-auto px-4 py-3"
          role="list"
          aria-label={isForm ? "Form templates" : "Waitlist templates"}
        >
          {loadingTemplates ? (
            <div className="space-y-2" aria-busy="true">
              <Skeleton className="h-18 w-full rounded-xl" />
              <Skeleton className="h-18 w-full rounded-xl" />
              <Skeleton className="h-18 w-full rounded-xl" />
            </div>
          ) : templatesLoadError ? (
            <Alert
              variant="destructive"
              className="border-product-danger-text/25 bg-product-danger-bg text-product-danger-text"
            >
              <HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" />
              <AlertDescription className="text-caption text-product-danger-text">
                Could not load templates. Refresh the page to try again.
              </AlertDescription>
            </Alert>
          ) : (
            templates.map((item) => {
              const selected = item.id === selectedTemplate?.id;
              const isBlank = item.id === "blank" || item.id === "form-blank";
              const modeLabel = isForm ? compactModeLabel(item.presentationMode) : null;
              const swatch = templateSwatchColor(item);

              return (
                <div key={item.id} role="listitem">
                  <button
                    type="button"
                    aria-pressed={selected}
                    disabled={busy}
                    onClick={() => handleSelectTemplate(item.id)}
                    className={cn(
                      "group flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border p-3.5 text-left transition-all outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-product-focus disabled:cursor-not-allowed disabled:opacity-60",
                      selected
                        ? "border-product-text-primary bg-product-bg-inset/70 ring-1 ring-product-text-primary"
                        : isBlank
                          ? "border-dashed border-product-border-control bg-product-bg-surface hover:border-product-text-secondary/60 hover:bg-product-bg-inset/40"
                          : "border-product-border-subtle bg-product-bg-surface hover:border-product-text-secondary/50 hover:bg-product-bg-inset/40",
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={cn(
                            "size-2.5 shrink-0 rounded-full ring-1 ring-black/15",
                            isBlank && "ring-dashed bg-transparent ring-product-text-muted",
                          )}
                          style={isBlank ? undefined : { backgroundColor: swatch }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-sm font-semibold text-product-text-primary">
                          {isBlank ? "Start from blank" : item.name}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {isBlank ? (
                          <Badge
                            variant="secondary"
                            className="rounded-md bg-product-bg-inset text-micro text-product-text-secondary"
                          >
                            Blank canvas
                          </Badge>
                        ) : modeLabel ? (
                          <Badge
                            variant="outline"
                            className="rounded-md border-product-border-subtle bg-product-bg-surface text-micro text-product-text-secondary"
                          >
                            {modeLabel}
                          </Badge>
                        ) : null}
                        {selected ? (
                          <span className="inline-flex size-4.5 items-center justify-center rounded-full bg-product-text-primary text-product-bg-surface">
                            <HugeiconsIcon
                              icon={Tick02Icon}
                              className="size-3"
                              aria-hidden="true"
                            />
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <p className="m-0 line-clamp-2 pl-4.5 text-caption leading-snug text-product-text-secondary">
                      {item.useCase || item.description}
                    </p>
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="sticky bottom-0 grid shrink-0 gap-3 border-t border-product-border-subtle bg-product-bg-page px-5 py-4">
          {error ? (
            <Alert
              variant="destructive"
              className="gap-2 border-product-danger-text/25 bg-product-danger-bg text-product-danger-text"
            >
              <HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" />
              <AlertDescription className="grid gap-2 text-caption text-product-danger-text">
                <span>{error}</span>
                {upgradeNeeded && canManageBilling ? (
                  <UpgradeButton workspaceId={workspaceId} className="w-fit" />
                ) : null}
                {slugError ? (
                  <Button
                    type="button"
                    variant="product-outline"
                    size="sm"
                    onClick={onBackToSlug}
                    className="w-fit"
                  >
                    Edit URL
                  </Button>
                ) : null}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex items-center justify-between gap-2 text-caption">
            <span className="text-product-text-muted">Selected</span>
            <span className="truncate font-semibold text-product-text-primary">
              {selectedTemplate?.id === "blank" || selectedTemplate?.id === "form-blank"
                ? "Start from blank"
                : selectedTemplate?.name}
            </span>
          </div>

          <Button
            type="button"
            variant="product-accent"
            size="md"
            disabled={busy || !selectedTemplate}
            onClick={handleCreate}
            className="h-11 w-full gap-2 text-sm font-semibold"
          >
            {busy ? (
              <>
                <Spinner className="size-4" />
                Creating {isForm ? "form" : "waitlist"}…
              </>
            ) : (
              <>
                Create {isForm ? "form" : "waitlist"}
                <HugeiconsIcon icon={ArrowRight02Icon} className="size-4" aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </aside>

      <section
        aria-label="Live template preview"
        className={cn(
          "flex min-h-0 min-w-0 flex-1 flex-col bg-product-bg-inset/60 lg:overflow-hidden",
          mobilePane !== "preview" && "max-lg:hidden",
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-4 pb-3 md:px-6">
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-product-border-control" />
            <span className="size-2.5 rounded-full bg-product-border-control" />
            <span className="size-2.5 rounded-full bg-product-border-control" />
          </div>

          <div className="flex max-w-md min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-product-border-subtle bg-product-bg-surface px-3.5 py-1.5 font-mono text-micro text-product-text-secondary shadow-2xs">
            <HugeiconsIcon
              icon={Globe02Icon}
              className="size-3.5 shrink-0 text-product-text-muted"
              aria-hidden="true"
            />
            <span className="truncate">{displayUrl}</span>
          </div>

          <div
            className="flex shrink-0 items-center gap-0.5 rounded-lg border border-product-border-subtle bg-product-bg-surface p-0.5"
            role="radiogroup"
            aria-label="Preview viewport"
          >
            <Button
              type="button"
              role="radio"
              variant="product-segment"
              size="icon-sm"
              aria-checked={viewport === "desktop"}
              aria-label="Desktop preview"
              onClick={() => setViewport("desktop")}
            >
              <HugeiconsIcon icon={MonitorIcon} className="size-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              role="radio"
              variant="product-segment"
              size="icon-sm"
              aria-checked={viewport === "mobile"}
              aria-label="Mobile preview"
              onClick={() => setViewport("mobile")}
            >
              <HugeiconsIcon icon={SmartphoneIcon} className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-6 md:px-6">
          {loadingTemplates ? (
            <Skeleton className="mx-auto h-96 max-w-4xl rounded-xl" />
          ) : previewSnapshot ? (
            <div
              className={cn(
                "canvas-zoom overflow-hidden rounded-xl border border-product-border-subtle bg-white shadow-canvas",
                viewport === "mobile"
                  ? "mx-auto w-mobile-canvas max-w-full"
                  : "max-w-canvas mx-auto w-full",
              )}
              style={{ "--canvas-zoom": viewport === "mobile" ? 0.85 : 0.72 }}
            >
              <WaitlistPageContent
                snapshot={previewSnapshot}
                name={trimmedProjectName || selectedTemplate?.name || ""}
                previewViewport={viewport}
                hideCounts={previewSnapshot.rewards?.hideCounts === true}
                renderSignupForm={
                  isForm
                    ? () => (
                        <SignupForm
                          key={selectedTemplate.id}
                          preview
                          showPreviewTrace={false}
                          kind="FORM"
                          formConfig={previewSnapshot.form}
                          statusPage={previewSnapshot.statusPage}
                          brand={previewSnapshot.brand}
                          pageHeading={previewHeading}
                          showReferrals={false}
                        />
                      )
                    : () => <WaitlistSignupPreview form={previewSnapshot.form} />
                }
              />
            </div>
          ) : null}

          <p className="mt-3 text-center text-caption text-product-text-muted">
            {isForm
              ? "Interactive preview — test questions and steps here. Answers are not saved."
              : "Live preview — customize copy, colors, and sections anytime in Builder."}
          </p>
        </div>
      </section>
    </div>
  );
}
