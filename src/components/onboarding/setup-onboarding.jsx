"use client";

import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { provisionOnboardingApiKey, skipSetupOnboarding } from "@/app/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ONBOARDING_STEP_META } from "@/lib/onboarding/constants.mjs";
import { trackClientEvent } from "@/lib/posthog/client";
import { POSTHOG_EVENTS } from "@/lib/posthog/events.mjs";
import { cn } from "@/lib/utils";

import { StepAttribution } from "./step-attribution";
import { StepConnectLaunch } from "./step-connect-launch";
import { StepTemplatePicker } from "./step-template-picker";
import { StepWorkspaceProject } from "./step-workspace-project";

const WAITLIST_PRIORITY = ["blank", "simple"];
const FORM_PRIORITY = [
  "form-blank",
  "form-beta-application",
  "form-lead-qualification",
  "form-nps-feedback",
  "form-contact",
  "form-event-registration",
  "form-job-application",
];

function buildTemplateList(templates, kind, preferredOrder, templateKind, getGalleryMeta) {
  const rank = new Map(preferredOrder.map((id, index) => [id, index]));
  return templates
    .filter((item) => templateKind(item.id) === kind)
    .map((item) => {
      const meta = getGalleryMeta(item.id);
      return {
        id: item.id,
        name: item.name,
        description: item.description,
        kind,
        useCase: meta?.useCase || item.description,
        bestFor: meta?.bestFor || [],
        presentationMode: meta?.presentationMode || null,
        snapshot: item.snapshot,
      };
    })
    .sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id) : Number.MAX_SAFE_INTEGER;
      const rb = rank.has(b.id) ? rank.get(b.id) : Number.MAX_SAFE_INTEGER;
      return ra - rb;
    });
}

let onboardingCatalogPromise = null;

function loadOnboardingCatalog() {
  onboardingCatalogPromise ??= Promise.all([
    import("@/lib/templates/catalog.mjs"),
    import("@/lib/templates/gallery.mjs"),
  ])
    .then(([{ listTemplates }, { getGalleryMeta, templateKind }]) => {
      const all = listTemplates();
      return {
        waitlistTemplates: buildTemplateList(
          all,
          "WAITLIST",
          WAITLIST_PRIORITY,
          templateKind,
          getGalleryMeta,
        ),
        formTemplates: buildTemplateList(all, "FORM", FORM_PRIORITY, templateKind, getGalleryMeta),
      };
    })
    .catch((error) => {
      onboardingCatalogPromise = null;
      throw error;
    });
  return onboardingCatalogPromise;
}

function BrandMark({ className }) {
  return (
    <span
      className={cn("inline-flex h-5 -skew-x-12 items-center gap-1", className)}
      aria-hidden="true"
    >
      <i className="block h-3 w-1 rounded-xs bg-product-accent-solid" />
      <i className="block h-5 w-1 rounded-xs bg-product-accent-solid" />
      <i className="block h-3.5 w-1 rounded-xs bg-product-accent-solid" />
    </span>
  );
}

function defaultTemplateForGoal(goal, waitlistTemplates, formTemplates) {
  if (goal === "FORM") {
    return (
      formTemplates.find((t) => t.id === "form-blank")?.id || formTemplates[0]?.id || "form-blank"
    );
  }
  return waitlistTemplates.find((t) => t.id === "blank")?.id || waitlistTemplates[0]?.id || "blank";
}

export function SetupOnboarding({
  workspace,
  plan,
  canManageWorkspace,
  canManageBilling,
  initialStep = "workspace",
  initialGoal = "WAITLIST",
  initialCreatedProject = null,
  initialAttribution = { source: null, detail: "" },
  existingApiKey = null,
}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const resolvedInitialGoal = initialCreatedProject?.kind || initialGoal;
  const [step, setStep] = useState(initialStep);
  const [workspaceName, setWorkspaceName] = useState(workspace.name || "");
  const [goal, setGoal] = useState(resolvedInitialGoal);
  const [projectName, setProjectName] = useState(initialCreatedProject?.name || "");
  const [publicSlug, setPublicSlug] = useState(initialCreatedProject?.publicSlug || "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialCreatedProject?.publicSlug));
  const [verifiedSlug, setVerifiedSlug] = useState(initialCreatedProject?.publicSlug || "");
  const [focusSlugNonce, setFocusSlugNonce] = useState(0);
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState(false);
  const [templateId, setTemplateId] = useState(() =>
    resolvedInitialGoal === "FORM" ? "form-blank" : "blank",
  );
  const [createdProject, setCreatedProject] = useState(initialCreatedProject);
  const [attribution, setAttribution] = useState(initialAttribution);
  const [apiKeyData, setApiKeyData] = useState(() =>
    existingApiKey ? { created: false, ...existingApiKey } : null,
  );
  const [provisioning, setProvisioning] = useState(false);
  const [provisionError, setProvisionError] = useState("");
  const [copiedFlags, setCopiedFlags] = useState({ apiKey: false, mcp: false, prompt: false });
  const [skipping, setSkipping] = useState(false);

  const startedAtRef = useRef(null);
  const startedTrackedRef = useRef(false);
  const lastViewedStepRef = useRef(null);
  const provisionRequestedRef = useRef(false);
  const mainRef = useRef(null);
  const hasMountedRef = useRef(false);

  const currentStepIndex = Math.max(
    0,
    ONBOARDING_STEP_META.findIndex((item) => item.id === step),
  );
  const stepNumber = currentStepIndex + 1;

  const waitlistTemplates = useMemo(() => catalog?.waitlistTemplates || [], [catalog]);
  const formTemplates = useMemo(() => catalog?.formTemplates || [], [catalog]);
  const activeTemplates = useMemo(
    () => (goal === "FORM" ? formTemplates : waitlistTemplates),
    [goal, formTemplates, waitlistTemplates],
  );

  const needsCatalog = step === "workspace" || step === "template";

  // Lazy-load templates client-side only for Steps 1/2 so resuming Steps 3/4 ships zero catalog payload.
  useEffect(() => {
    if (!needsCatalog || catalog) return undefined;
    let active = true;
    loadOnboardingCatalog()
      .then((loaded) => {
        if (!active) return;
        setCatalog(loaded);
      })
      .catch(() => {
        if (!active) return;
        setCatalogError(true);
      });
    return () => {
      active = false;
    };
  }, [needsCatalog, catalog]);

  const runProvision = useCallback(async () => {
    setProvisioning(true);
    setProvisionError("");
    try {
      const result = await provisionOnboardingApiKey({ expectedWorkspaceId: workspace.id });
      if (!result?.ok) {
        if (result?.code === "ALREADY_COMPLETED") {
          toast.info("Setup is already complete.");
          router.push("/projects");
          return;
        }
        // Keep the request marked as attempted so revisiting Connect preserves
        // the error and Retry state instead of auto-retrying on remount.
        setProvisionError(result?.message || "Could not create a default API key.");
        return;
      }
      setApiKeyData({
        created: Boolean(result.created),
        id: result.id || null,
        name: result.name || "Default API key",
        apiKey: result.apiKey || null,
        keyPreview: result.keyPreview || "wl2_••••••••",
        scopes: Array.isArray(result.scopes) ? result.scopes : [],
        expiresAt: result.expiresAt || null,
      });
    } catch {
      setProvisionError("Could not create a default API key. Try again.");
    } finally {
      setProvisioning(false);
    }
  }, [router, workspace.id]);

  useEffect(() => {
    if (
      step !== "connect" ||
      !canManageWorkspace ||
      apiKeyData ||
      existingApiKey ||
      provisionRequestedRef.current
    ) {
      return;
    }
    provisionRequestedRef.current = true;
    runProvision();
  }, [step, canManageWorkspace, apiKeyData, existingApiKey, runProvision]);

  useEffect(() => {
    if (startedAtRef.current === null) {
      startedAtRef.current = Date.now();
    }
    if (!startedTrackedRef.current) {
      startedTrackedRef.current = true;
      trackClientEvent(POSTHOG_EVENTS.ONBOARDING_STARTED, {
        initial_step: initialStep,
        initial_goal: resolvedInitialGoal,
        has_existing_project: Boolean(initialCreatedProject),
        plan: plan || "FREE",
      });
    }
  }, [initialStep, resolvedInitialGoal, initialCreatedProject, plan]);

  useEffect(() => {
    if (lastViewedStepRef.current === step) return;
    lastViewedStepRef.current = step;
    trackClientEvent(POSTHOG_EVENTS.ONBOARDING_STEP_VIEWED, {
      step_id: step,
      step_number: stepNumber,
      kind: goal,
    });
  }, [step, stepNumber, goal]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      mainRef.current?.querySelector("h1")?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [step]);

  function handleGoalChange(nextGoal) {
    if (nextGoal === goal) return;
    setGoal(nextGoal);
    setTemplateId(defaultTemplateForGoal(nextGoal, waitlistTemplates, formTemplates));
  }

  function handleCopiedChange(flag) {
    setCopiedFlags((current) => (current[flag] ? current : { ...current, [flag]: true }));
  }

  async function handleSkip() {
    if (skipping) return;
    setSkipping(true);
    try {
      const result = await skipSetupOnboarding({
        stepId: step,
        stepNumber,
        createdProjectId: createdProject?.id || null,
        expectedWorkspaceId: workspace.id,
      });
      if (result?.ok) {
        router.push(result.redirectTo || "/projects");
        return;
      }
      toast.error(result?.message || "Could not skip setup. Try again.");
      setSkipping(false);
    } catch {
      toast.error("Could not skip setup. Try again.");
      setSkipping(false);
    }
  }

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] };

  const currentMeta = ONBOARDING_STEP_META[currentStepIndex] || ONBOARDING_STEP_META[0];
  const isTemplateSplit = step === "template";

  return (
    <div
      className={cn(
        "flex min-h-dvh flex-col bg-product-bg-page",
        isTemplateSplit && "lg:h-dvh lg:overflow-hidden",
      )}
    >
      <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-product-border-subtle bg-product-bg-page/95 backdrop-blur-sm">
        <div className="grid h-full w-full grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark />
            <span className="font-product-display text-base font-semibold tracking-tight text-product-text-primary">
              Waitlyze
            </span>
          </div>

          <nav aria-label="Setup progress" className="hidden items-center md:flex">
            <ol className="flex items-center gap-1.5">
              {ONBOARDING_STEP_META.map((item, index) => {
                const completed = index < currentStepIndex;
                const active = index === currentStepIndex;
                return (
                  <li key={item.id} className="flex items-center gap-1.5">
                    {index > 0 ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-px w-5 transition-colors",
                          index <= currentStepIndex
                            ? "bg-product-text-primary"
                            : "bg-product-border-subtle",
                        )}
                      />
                    ) : null}
                    <span
                      aria-current={active ? "step" : undefined}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full px-2 py-1 text-caption transition-colors",
                        active && "font-semibold text-product-text-primary",
                        completed && "font-medium text-product-text-secondary",
                        !active && !completed && "text-product-text-muted",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex size-5 items-center justify-center rounded-full border text-micro font-semibold transition-colors",
                          active &&
                            "border-product-text-primary bg-product-accent-solid text-product-text-primary",
                          completed &&
                            "border-product-text-primary bg-product-text-primary text-product-bg-surface",
                          !active &&
                            !completed &&
                            "border-product-border-subtle bg-product-bg-inset text-product-text-muted",
                        )}
                      >
                        {completed ? (
                          <HugeiconsIcon icon={Tick02Icon} className="size-3" aria-hidden="true" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span>{item.label}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            <span className="text-caption font-medium text-product-text-primary">
              Step {stepNumber} of {ONBOARDING_STEP_META.length}
            </span>
            <span className="hidden text-caption text-product-text-muted sm:inline">
              · {currentMeta.label}
            </span>
          </div>

          <div className="flex justify-end">
            {step !== "connect" ? (
              <Button
                type="button"
                variant="product-ghost"
                size="sm"
                className="gap-1.5 px-2.5 text-caption"
                onClick={handleSkip}
                disabled={skipping}
              >
                {skipping ? <Spinner className="size-3.5" /> : null}
                <span className="max-sm:hidden">Skip to dashboard</span>
                <span className="sm:hidden">Skip</span>
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main
        ref={mainRef}
        className={cn("flex min-h-0 flex-1 flex-col", isTemplateSplit && "lg:overflow-hidden")}
      >
        <AnimatePresence mode="wait" initial={false}>
          {step === "workspace" ? (
            <motion.div
              key="workspace"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={transition}
              className="mx-auto w-full max-w-xl px-5 py-10 md:py-14"
            >
              <StepWorkspaceProject
                workspaceId={workspace.id}
                workspaceName={workspaceName}
                onWorkspaceNameChange={setWorkspaceName}
                canManageWorkspace={canManageWorkspace}
                goal={goal}
                onGoalChange={handleGoalChange}
                projectName={projectName}
                onProjectNameChange={setProjectName}
                publicSlug={publicSlug}
                onPublicSlugChange={setPublicSlug}
                slugTouched={slugTouched}
                onSlugTouchedChange={setSlugTouched}
                verifiedSlug={verifiedSlug}
                onVerifiedSlugChange={setVerifiedSlug}
                focusSlugNonce={focusSlugNonce}
                onComplete={(nextWorkspaceName) => {
                  setWorkspaceName(nextWorkspaceName);
                  setStep("template");
                }}
              />
            </motion.div>
          ) : step === "template" ? (
            <motion.div
              key="template"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={transition}
              className="flex min-h-0 w-full flex-1 flex-col"
            >
              <StepTemplatePicker
                goal={goal}
                projectName={projectName}
                publicSlug={publicSlug}
                templates={activeTemplates}
                loadingTemplates={!catalog && !catalogError}
                templatesLoadError={catalogError}
                selectedTemplateId={templateId}
                onSelectTemplate={setTemplateId}
                onBack={() => setStep("workspace")}
                onBackToSlug={() => {
                  setVerifiedSlug("");
                  setFocusSlugNonce((current) => current + 1);
                  setStep("workspace");
                }}
                canManageBilling={canManageBilling}
                workspaceId={workspace.id}
                onCreated={(project) => {
                  setCreatedProject(project);
                  setProjectName(project.name || projectName);
                  setPublicSlug(project.publicSlug || publicSlug);
                  setStep("attribution");
                }}
              />
            </motion.div>
          ) : step === "attribution" ? (
            <motion.div
              key="attribution"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={transition}
              className="mx-auto w-full max-w-xl px-5 py-10 md:py-16"
            >
              <StepAttribution
                workspaceId={workspace.id}
                initialAttribution={attribution}
                onComplete={(nextAttribution) => {
                  setAttribution(nextAttribution);
                  setStep("connect");
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              key="connect"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={transition}
              className="mx-auto w-full max-w-2xl px-5 py-8 md:py-10"
            >
              <StepConnectLaunch
                workspaceId={workspace.id}
                createdProject={createdProject}
                projectName={projectName}
                goal={goal}
                publicSlug={publicSlug}
                canManageWorkspace={canManageWorkspace}
                apiKeyData={apiKeyData}
                provisioning={provisioning}
                provisionError={provisionError}
                onRetryProvision={() => {
                  if (provisioning) return;
                  provisionRequestedRef.current = true;
                  runProvision();
                }}
                copiedFlags={copiedFlags}
                onCopiedChange={handleCopiedChange}
                startedAtRef={startedAtRef}
                onBack={() => setStep("attribution")}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
