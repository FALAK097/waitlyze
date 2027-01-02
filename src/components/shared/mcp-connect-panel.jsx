"use client";

import { ArrowUpRight01Icon, Copy01Icon, Tick01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { CodeBlock } from "@/components/shared/code-block";
import { Button } from "@/components/ui/button";
import {
  CHATGPT_PLUGIN_URL,
  CLOUD_ENDPOINT,
  DEFAULT_TOKEN_HINT,
  buildMcpConnectionPrompt,
  getMcpClientConfigs,
  isValidMcpApiKey,
  normalizeMcpEndpoint,
} from "@/lib/mcp/client-configs";
import { trackClientEvent } from "@/lib/posthog/client";
import { POSTHOG_EVENTS } from "@/lib/posthog/events.mjs";
import { cn } from "@/lib/utils";

const PROVIDER_ORDER = [
  { id: "claude", name: "Claude Code", iconSrc: "/assets/icons/claude.svg" },
  { id: "cursor", name: "Cursor", iconSrc: "/assets/icons/cursor.svg" },
  { id: "chatgpt", name: "ChatGPT", iconSrc: "/assets/icons/chatgpt.svg" },
  { id: "codex", name: "Codex", iconSrc: "/assets/icons/codex.svg" },
  { id: "vscode", name: "VS Code", iconSrc: "/assets/icons/vscode.svg" },
  { id: "opencode", name: "OpenCode", iconSrc: "/assets/icons/opencode.svg" },
];

const PROVIDER_IDS = new Set(PROVIDER_ORDER.map((provider) => provider.id));

const AUTH_OPTIONS = [
  { value: "oauth", label: "OAuth" },
  { value: "api-key", label: "API key" },
];

/**
 * Reusable flat MCP connection panel for onboarding and Settings.
 * Keeps plaintext `apiKey` strictly in memory and mounts a fresh
 * replay-blocked wrapper whenever a live key is rendered.
 */
export function McpConnectPanel({
  endpoint = CLOUD_ENDPOINT,
  apiKey = null,
  projectName = "",
  projectKind = null,
  publicSlug = "",
  source = "onboarding",
  defaultClient = "claude",
  defaultAuth = "oauth",
  allowApiKey = true,
  showDocsLink = true,
  onCreateApiKey,
  createApiKeyDisabled = false,
  onClientSelect,
  onAuthChange,
  onConfigCopy,
  onPromptCopy,
  onEndpointCopy,
  onChatGptClick,
  className = "",
}) {
  const safeDefaultClient = PROVIDER_IDS.has(defaultClient) ? defaultClient : "claude";
  const [selectedClient, setSelectedClient] = useState(safeDefaultClient);
  const [auth, setAuth] = useState(allowApiKey && defaultAuth === "api-key" ? "api-key" : "oauth");
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const effectiveAuth = allowApiKey ? auth : "oauth";
  const isOnboarding = source === "onboarding";

  const endpointTimerRef = useRef(null);
  const promptTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      clearTimeout(endpointTimerRef.current);
      clearTimeout(promptTimerRef.current);
    };
  }, []);

  const resolvedEndpoint = useMemo(() => {
    try {
      return normalizeMcpEndpoint(endpoint);
    } catch {
      return CLOUD_ENDPOINT;
    }
  }, [endpoint]);

  const hasLiveKey = allowApiKey && isValidMcpApiKey(apiKey);
  const configs = useMemo(
    () => getMcpClientConfigs({ endpoint: resolvedEndpoint, auth: effectiveAuth, apiKey }),
    [resolvedEndpoint, effectiveAuth, apiKey],
  );
  const activeConfig = configs.find((client) => client.id === selectedClient) || configs[0];
  const isChatGpt = selectedClient === "chatgpt";
  const copyText = activeConfig.command || activeConfig.snippet;
  const usesLiveKey = !isChatGpt && effectiveAuth === "api-key" && hasLiveKey;

  const promptText = useMemo(
    () =>
      buildMcpConnectionPrompt({
        projectName,
        projectKind,
        publicSlug,
        endpoint: resolvedEndpoint,
        auth: isChatGpt ? "oauth" : effectiveAuth,
      }),
    [projectName, projectKind, publicSlug, resolvedEndpoint, isChatGpt, effectiveAuth],
  );

  useEffect(() => {
    setCopiedPrompt(false);
    clearTimeout(promptTimerRef.current);
  }, [promptText]);

  function handleSelectClient(clientId) {
    setSelectedClient(clientId);
    if (onClientSelect) {
      onClientSelect(clientId);
      return;
    }
    trackClientEvent(
      isOnboarding
        ? POSTHOG_EVENTS.ONBOARDING_MCP_CLIENT_SELECTED
        : POSTHOG_EVENTS.MCP_CLIENT_SELECTED,
      {
        source,
        client: clientId,
      },
    );
  }

  function handleAuthSelect(nextAuth) {
    if (!allowApiKey || nextAuth === effectiveAuth) return;
    setAuth(nextAuth);
    if (onAuthChange) {
      onAuthChange(nextAuth);
      return;
    }
    trackClientEvent(POSTHOG_EVENTS.MCP_AUTH_METHOD_CHANGED, {
      source,
      auth_method: nextAuth,
    });
  }

  function handleChatGptClick() {
    if (onChatGptClick) {
      onChatGptClick();
      return;
    }
    trackClientEvent(
      isOnboarding ? POSTHOG_EVENTS.ONBOARDING_CHATGPT_CLICKED : POSTHOG_EVENTS.MCP_CHATGPT_CLICKED,
      { source },
    );
  }

  function handleConfigCopy() {
    if (onConfigCopy) {
      onConfigCopy({ clientId: activeConfig.id, auth: effectiveAuth });
      return;
    }
    trackClientEvent(
      isOnboarding ? POSTHOG_EVENTS.ONBOARDING_MCP_CONFIG_COPIED : POSTHOG_EVENTS.MCP_CONFIG_COPIED,
      {
        source,
        client: activeConfig.id,
        instance_type: resolvedEndpoint === CLOUD_ENDPOINT ? "cloud" : "self_hosted",
        auth_method: effectiveAuth,
      },
    );
  }

  async function handleCopyEndpoint() {
    try {
      await navigator.clipboard.writeText(resolvedEndpoint);
      setCopiedEndpoint(true);
      toast.success("Endpoint copied");
      if (onEndpointCopy) {
        onEndpointCopy();
      } else {
        trackClientEvent(POSTHOG_EVENTS.MCP_ENDPOINT_COPIED, { source });
      }
      clearTimeout(endpointTimerRef.current);
      endpointTimerRef.current = setTimeout(() => setCopiedEndpoint(false), 2000);
    } catch {
      toast.error("Could not copy endpoint");
    }
  }

  async function handleCopyPrompt() {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedPrompt(true);
      toast.success("Prompt copied");
      if (onPromptCopy) {
        onPromptCopy("connect");
      } else {
        trackClientEvent(
          isOnboarding
            ? POSTHOG_EVENTS.ONBOARDING_MCP_PROMPT_COPIED
            : POSTHOG_EVENTS.MCP_PROMPT_COPIED,
          {
            source,
            prompt_id: "connect",
          },
        );
      }
      clearTimeout(promptTimerRef.current);
      promptTimerRef.current = setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      toast.error("Could not copy prompt");
    }
  }

  return (
    <div className={cn("product-ui grid min-w-0 gap-3.5", className)}>
      {/* Compact provider pill row */}
      <div
        role="radiogroup"
        aria-label="Choose an AI client"
        className="flex flex-wrap items-center gap-1.5"
      >
        {PROVIDER_ORDER.map((provider) => {
          const isSelected = selectedClient === provider.id;
          return (
            <Button
              key={provider.id}
              type="button"
              role="radio"
              variant="plain"
              size="auto"
              aria-checked={isSelected}
              onClick={() => handleSelectClient(provider.id)}
              className={cn(
                "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-caption transition-colors focus-visible:ring-2 focus-visible:ring-product-focus focus-visible:outline-none",
                isSelected
                  ? "border-product-text-primary bg-product-bg-inset font-semibold text-product-text-primary"
                  : "border-product-border-subtle bg-product-bg-page font-medium text-product-text-secondary hover:bg-product-bg-inset/50 hover:text-product-text-primary",
              )}
            >
              <img
                src={provider.iconSrc}
                alt=""
                className="size-3.5 shrink-0 object-contain"
                aria-hidden="true"
              />
              <span>{provider.name}</span>
            </Button>
          );
        })}
      </div>

      {/* Selected client setup — flat, zero outer card wrapper */}
      {isChatGpt ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-product-border-subtle bg-product-bg-inset/40 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/assets/icons/chatgpt.svg"
              alt=""
              className="size-4 shrink-0 object-contain"
              aria-hidden="true"
            />
            <p className="m-0 text-caption text-product-text-secondary">
              Open Waitlyze in ChatGPT and sign in with OAuth.
            </p>
          </div>
          <Button
            nativeButton={false}
            variant="product-outline"
            size="sm"
            className="shrink-0"
            render={
              <a
                href={CHATGPT_PLUGIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open ChatGPT app (opens in new tab)"
                onClick={handleChatGptClick}
              />
            }
          >
            <span>Open ChatGPT</span>
            <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <div className="grid min-w-0 gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="m-0 text-caption text-product-text-secondary">{activeConfig.setupHint}</p>
            {allowApiKey ? (
              <div
                role="radiogroup"
                aria-label="Authentication method"
                className="inline-flex items-center rounded-lg bg-product-bg-inset p-0.5"
              >
                {AUTH_OPTIONS.map((option) => {
                  const active = effectiveAuth === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleAuthSelect(option.value)}
                      className={cn(
                        "cursor-pointer rounded-md px-2.5 py-1 text-micro transition-colors focus-visible:ring-2 focus-visible:ring-product-focus focus-visible:outline-none",
                        active
                          ? "bg-product-bg-page font-semibold text-product-text-primary shadow-pressed"
                          : "font-medium text-product-text-secondary hover:text-product-text-primary",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div
            key={usesLiveKey ? "live-key" : "placeholder"}
            data-ph-no-capture={usesLiveKey ? "true" : undefined}
            data-ph-mask={usesLiveKey ? "true" : undefined}
            className="min-w-0"
          >
            <CodeBlock
              code={copyText}
              language={activeConfig.language}
              label={
                activeConfig.type === "cli"
                  ? "Terminal"
                  : activeConfig.type === "toml"
                    ? "~/.codex/config.toml"
                    : activeConfig.name
              }
              onCopy={handleConfigCopy}
            />
          </div>

          {effectiveAuth === "api-key" &&
            (hasLiveKey ? (
              <p className="m-0 text-micro text-product-text-muted">
                Uses your new key (shown once).
                {activeConfig.type === "cli"
                  ? " Clear terminal history after running."
                  : " Keep this config out of version control."}
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-micro text-product-text-secondary">
                <span>
                  Replace{" "}
                  <code className="font-product-mono text-product-text-primary">
                    {DEFAULT_TOKEN_HINT}
                  </code>{" "}
                  with a workspace key.
                </span>
                {onCreateApiKey && (
                  <button
                    type="button"
                    disabled={createApiKeyDisabled}
                    onClick={onCreateApiKey}
                    className="cursor-pointer font-medium text-product-text-primary underline underline-offset-4 hover:text-product-text-secondary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Create key
                  </button>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Compact prompt copy strip */}
      <div className="flex flex-col items-start gap-2.5 rounded-lg border border-product-border-subtle bg-product-bg-inset/35 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="m-0 text-micro font-medium text-product-text-primary">
            Or paste this prompt into your AI
          </p>
          <p className="m-0 text-caption leading-snug text-product-text-secondary">{promptText}</p>
        </div>
        <Button
          type="button"
          variant="product-outline"
          size="sm"
          className="shrink-0"
          onClick={handleCopyPrompt}
        >
          <HugeiconsIcon
            icon={copiedPrompt ? Tick01Icon : Copy01Icon}
            className="size-3.5"
            aria-hidden="true"
          />
          <span>{copiedPrompt ? "Copied" : "Copy prompt"}</span>
        </Button>
      </div>

      {/* Quiet 1-line footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-micro text-product-text-muted">
        <button
          type="button"
          onClick={handleCopyEndpoint}
          aria-label={copiedEndpoint ? "Endpoint copied" : "Copy MCP endpoint URL"}
          className="inline-flex cursor-pointer items-center gap-1.5 font-product-mono transition-colors hover:text-product-text-primary"
        >
          <span>{resolvedEndpoint}</span>
          <HugeiconsIcon
            icon={copiedEndpoint ? Tick01Icon : Copy01Icon}
            className="size-3"
            aria-hidden="true"
          />
        </button>
        {showDocsLink && (
          <Link
            prefetch={false}
            href="/docs/api/mcp"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-medium transition-colors hover:text-product-text-primary"
          >
            <span>MCP docs</span>
            <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
