"use client";

import {
  AlertCircleIcon,
  ArrowLeft01Icon,
  ArrowRight02Icon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  Tick01Icon,
  ViewIcon,
  ViewOffIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { finishSetupOnboarding } from "@/app/actions/onboarding";
import { McpConnectPanel } from "@/components/shared/mcp-connect-panel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { trackClientEvent } from "@/lib/posthog/client";
import { POSTHOG_EVENTS } from "@/lib/posthog/events.mjs";

function formatKeyExpiry(expiresAt) {
  if (!expiresAt) return "Never expires";
  const parsed = new Date(expiresAt);
  if (Number.isNaN(parsed.getTime())) return "Never expires";
  return `Expires ${parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;
}

function formatKeyAccessLabel(scopes) {
  if (!Array.isArray(scopes) || scopes.length === 0) return "Workspace key";
  if (scopes.includes("mcp:write")) return "Full workspace";
  if (scopes.includes("mcp:read")) return "Read-only";
  return "Workspace key";
}

export function StepConnectLaunch({
  workspaceId,
  createdProject,
  projectName,
  goal,
  publicSlug,
  canManageWorkspace,
  apiKeyData,
  provisioning = false,
  provisionError = "",
  onRetryProvision,
  copiedFlags,
  onCopiedChange,
  startedAtRef,
  onBack,
}) {
  const router = useRouter();
  const [revealed, setRevealed] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [finishingDestination, setFinishingDestination] = useState(null);

  const copyTimerRef = useRef(null);

  const effectiveKind = createdProject?.kind || goal;
  const effectiveName = createdProject?.name || projectName;
  const effectiveSlug = createdProject?.publicSlug || publicSlug;
  const isForm = effectiveKind === "FORM";
  const prefix = isForm ? "f" : "w";

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  async function handleCopyApiKey() {
    if (!apiKeyData?.created || !apiKeyData?.apiKey) return;
    try {
      await navigator.clipboard.writeText(apiKeyData.apiKey);
      setCopiedKey(true);
      onCopiedChange("apiKey");
      trackClientEvent(POSTHOG_EVENTS.ONBOARDING_API_KEY_COPIED, {
        source: "onboarding",
      });
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(false);
      }, 2000);
    } catch {
      toast.error("Could not copy. Select the key manually.");
    }
  }

  async function handleFinish(destination) {
    if (finishingDestination) return;
    setFinishingDestination(destination);
    const totalDurationMs = startedAtRef?.current
      ? Math.min(86400000, Math.max(0, Math.round(Date.now() - startedAtRef.current)))
      : 0;
    try {
      const result = await finishSetupOnboarding({
        destination,
        createdProjectId: createdProject?.id || null,
        projectKind: effectiveKind,
        templateId: createdProject?.templateId || null,
        copiedApiKey: Boolean(copiedFlags.apiKey),
        copiedMcp: Boolean(copiedFlags.mcp),
        copiedPrompt: Boolean(copiedFlags.prompt),
        totalDurationMs,
        expectedWorkspaceId: workspaceId,
      });
      if (result?.ok) {
        router.push(
          result.redirectTo ||
            (destination === "settings_api_keys"
              ? "/settings?section=api-keys"
              : destination === "builder" && createdProject?.id
                ? `/projects/${createdProject.id}`
                : "/projects"),
        );
        return;
      }
      toast.error(result?.message || "Could not finish setup. Try again.");
      setFinishingDestination(null);
    } catch {
      toast.error("Could not finish setup. Try again.");
      setFinishingDestination(null);
    }
  }

  return (
    <div className="grid gap-7">
      {/* Clean header — no card box */}
      <header className="grid gap-2">
        <div className="flex items-center gap-2.5">
          <HugeiconsIcon
            icon={CheckmarkCircle02Icon}
            className="size-6 shrink-0 text-product-success-text"
            aria-hidden="true"
          />
          <h1
            tabIndex={-1}
            className="m-0 font-product-display text-display leading-tight font-semibold tracking-tight text-product-text-primary outline-none"
          >
            {effectiveName
              ? `${effectiveName} is ready`
              : `Your ${isForm ? "form" : "waitlist"} is ready`}
          </h1>
        </div>
        <p className="m-0 text-caption text-product-text-secondary">
          <span className="font-product-mono text-product-text-primary">
            waitlyze.com/{prefix}/{effectiveSlug}
          </span>{" "}
          · Saved as a private draft
        </p>
      </header>

      {/* Flat Default API key section */}
      <section aria-labelledby="onboarding-api-key-title" className="grid gap-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="onboarding-api-key-title"
            className="m-0 text-sm font-semibold text-product-text-primary"
          >
            Default API key
          </h2>
          {canManageWorkspace && apiKeyData && !provisioning ? (
            <span className="text-micro text-product-text-muted">
              {formatKeyAccessLabel(apiKeyData.scopes)} · {formatKeyExpiry(apiKeyData.expiresAt)}
            </span>
          ) : null}
        </div>

        {!canManageWorkspace ? (
          <p className="m-0 text-caption text-product-text-secondary">
            Only workspace owners and admins can manage API keys. Connect with OAuth below.
          </p>
        ) : provisioning ? (
          <div className="grid gap-2" aria-busy="true" aria-label="Provisioning default API key">
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        ) : provisionError ? (
          <Alert
            variant="destructive"
            className="gap-2 border-product-danger-text/25 bg-product-danger-bg text-product-danger-text"
          >
            <HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" />
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3 text-caption text-product-danger-text">
              <span>{provisionError}</span>
              <Button
                type="button"
                variant="product-outline"
                size="sm"
                onClick={onRetryProvision}
                className="shrink-0"
              >
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : apiKeyData?.created && apiKeyData?.apiKey ? (
          <div className="grid gap-2" data-ph-no-capture="true" data-ph-mask="true">
            <InputGroup className="h-11 rounded-lg border-input bg-product-bg-inset/40 shadow-none">
              <InputGroupInput
                type={revealed ? "text" : "password"}
                value={apiKeyData.apiKey}
                readOnly
                autoComplete="off"
                spellCheck={false}
                aria-label="Default API key"
                data-ph-no-capture="true"
                data-ph-mask="true"
                className="h-full px-3.5 font-mono text-caption text-product-text-primary"
                onFocus={(event) => event.currentTarget.select()}
              />
              <InputGroupAddon align="inline-end" className="gap-1 pr-2">
                <InputGroupButton
                  size="icon-sm"
                  aria-label={revealed ? "Hide API key" : "Reveal API key"}
                  aria-pressed={revealed}
                  onClick={() => setRevealed((current) => !current)}
                >
                  <HugeiconsIcon
                    icon={revealed ? ViewOffIcon : ViewIcon}
                    className="size-4"
                    aria-hidden="true"
                  />
                </InputGroupButton>
                <InputGroupButton
                  size="sm"
                  aria-label={copiedKey ? "API key copied" : "Copy API key"}
                  onClick={handleCopyApiKey}
                  className="gap-1.5 font-medium text-product-text-primary"
                >
                  <HugeiconsIcon
                    icon={copiedKey ? Tick01Icon : Copy01Icon}
                    className="size-3.5"
                    aria-hidden="true"
                  />
                  <span>{copiedKey ? "Copied" : "Copy"}</span>
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            <span className="sr-only" role="status" aria-live="polite">
              {copiedKey ? "API key copied to clipboard" : ""}
            </span>
            <p className="m-0 text-micro text-product-text-muted">
              Shown once. For write access, use OAuth or create a key in{" "}
              <button
                type="button"
                disabled={Boolean(finishingDestination)}
                onClick={() => handleFinish("settings_api_keys")}
                className="cursor-pointer font-medium text-product-text-primary underline underline-offset-4 hover:text-product-text-secondary disabled:opacity-50"
              >
                Settings → API keys
              </button>
              .
            </p>
          </div>
        ) : apiKeyData ? (
          <div className="grid gap-2" data-ph-no-capture="true" data-ph-mask="true">
            <div className="flex h-10 items-center justify-between gap-3 rounded-lg border border-product-border-subtle bg-product-bg-inset/40 px-3.5">
              <span className="truncate font-mono text-caption text-product-text-secondary">
                {apiKeyData.keyPreview || "wl2_••••••••"}
              </span>
              <span className="shrink-0 text-micro text-product-text-muted">
                {apiKeyData.name || "Active key"}
              </span>
            </div>
            <p className="m-0 text-micro text-product-text-muted">
              Already active. Create a new key anytime in{" "}
              <button
                type="button"
                disabled={Boolean(finishingDestination)}
                onClick={() => handleFinish("settings_api_keys")}
                className="cursor-pointer font-medium text-product-text-primary underline underline-offset-4 hover:text-product-text-secondary disabled:opacity-50"
              >
                Settings → API keys
              </button>
              .
            </p>
          </div>
        ) : null}
      </section>

      {/* Flat Connect your AI section */}
      <section
        aria-labelledby="onboarding-mcp-title"
        className="grid gap-3.5 border-t border-product-border-subtle pt-6"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="onboarding-mcp-title"
            className="m-0 text-sm font-semibold text-product-text-primary"
          >
            Connect your AI
          </h2>
          <span className="text-micro text-product-text-muted">Optional</span>
        </div>

        <McpConnectPanel
          apiKey={apiKeyData?.created ? apiKeyData.apiKey : null}
          projectName={effectiveName}
          projectKind={effectiveKind}
          publicSlug={effectiveSlug}
          source="onboarding"
          defaultClient="claude"
          defaultAuth="oauth"
          allowApiKey={canManageWorkspace}
          showDocsLink
          onClientSelect={(clientId) =>
            trackClientEvent(POSTHOG_EVENTS.ONBOARDING_MCP_CLIENT_SELECTED, {
              client: clientId,
              source: "onboarding",
            })
          }
          onAuthChange={(authMethod) =>
            trackClientEvent(POSTHOG_EVENTS.MCP_AUTH_METHOD_CHANGED, {
              auth_method: authMethod,
              source: "onboarding",
            })
          }
          onConfigCopy={({ clientId, auth } = {}) => {
            onCopiedChange("mcp");
            trackClientEvent(POSTHOG_EVENTS.ONBOARDING_MCP_CONFIG_COPIED, {
              client: clientId,
              auth_method: auth,
              source: "onboarding",
            });
          }}
          onPromptCopy={(promptId) => {
            onCopiedChange("prompt");
            trackClientEvent(POSTHOG_EVENTS.ONBOARDING_MCP_PROMPT_COPIED, {
              prompt_id: promptId,
              source: "onboarding",
            });
          }}
          onEndpointCopy={() =>
            trackClientEvent(POSTHOG_EVENTS.MCP_ENDPOINT_COPIED, {
              source: "onboarding",
            })
          }
          onChatGptClick={() =>
            trackClientEvent(POSTHOG_EVENTS.ONBOARDING_CHATGPT_CLICKED, {
              source: "onboarding",
            })
          }
        />
      </section>

      {/* Footer actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-product-border-subtle pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="product-ghost"
          size="md"
          disabled={Boolean(finishingDestination)}
          onClick={onBack}
          className="h-11 gap-1.5 px-3 text-sm sm:w-auto"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" aria-hidden="true" />
          Back
        </Button>

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="product-outline"
            size="md"
            disabled={Boolean(finishingDestination)}
            onClick={() => handleFinish("dashboard")}
            className="h-11 gap-2 px-5 text-sm font-medium"
          >
            {finishingDestination === "dashboard" ? (
              <>
                <Spinner className="size-4" />
                Opening…
              </>
            ) : (
              "Dashboard"
            )}
          </Button>
          <Button
            type="button"
            variant="product-accent"
            size="md"
            disabled={Boolean(finishingDestination)}
            onClick={() => handleFinish("builder")}
            className="h-11 gap-2 px-6 text-sm font-semibold"
          >
            {finishingDestination === "builder" ? (
              <>
                <Spinner className="size-4" />
                Opening…
              </>
            ) : (
              <>
                Open in Builder
                <HugeiconsIcon icon={ArrowRight02Icon} className="size-4" aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
