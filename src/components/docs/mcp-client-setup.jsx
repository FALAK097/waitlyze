"use client";

import { Copy01Icon, Tick01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { Input } from "@/components/ui/input";
import { getMcpClientConfigs, normalizeMcpEndpoint } from "@/lib/mcp/client-configs";
import { trackClientEvent } from "@/lib/posthog/client";

export function McpClientSetup() {
  const [selectedClient, setSelectedClient] = useState("cursor");
  const [copied, setCopied] = useState(false);
  const [selfHosted, setSelfHosted] = useState(false);
  const [instanceUrl, setInstanceUrl] = useState("");
  const [auth, setAuth] = useState("oauth");
  let endpoint = "https://waitlyze.com/mcp";
  let error = "";
  if (selfHosted) {
    try {
      endpoint = normalizeMcpEndpoint(instanceUrl);
    } catch (cause) {
      error = instanceUrl ? cause.message : "Enter the URL of your Waitlyze instance.";
    }
  }
  const configs = getMcpClientConfigs({ endpoint, auth });
  const activeConfig = configs.find((client) => client.id === selectedClient);
  const code = error ? "" : activeConfig.command || activeConfig.snippet;

  async function copyConfig() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      trackClientEvent("mcp_config_copied", {
        source: "mcp_docs",
        client: selectedClient,
        instance_type: selfHosted ? "self_hosted" : "cloud",
        auth_method: activeConfig.type === "cli" ? "oauth" : auth,
      });
      setCopied(true);
      toast.success("Configuration copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy configuration");
    }
  }

  return (
    <div
      data-ph-mask
      className="my-6 space-y-3 rounded-2xl border border-fd-border bg-fd-card p-4 sm:p-5"
    >
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Where is your Waitlyze account?</legend>
        <ChoiceSelect
          aria-label="Waitlyze instance"
          value={selfHosted ? "self" : "cloud"}
          onValueChange={(v) => {
            setSelfHosted(v === "self");
            setCopied(false);
          }}
          options={[
            { value: "cloud", label: "Waitlyze Cloud" },
            { value: "self", label: "Self-hosted" },
          ]}
        />
      </fieldset>
      {selfHosted && (
        <div className="space-y-2">
          <label htmlFor="waitlyze-instance-url" className="text-sm font-medium">
            Your instance URL
          </label>
          <Input
            id="waitlyze-instance-url"
            type="url"
            value={instanceUrl}
            placeholder="https://waitlist.example.com"
            aria-describedby="waitlyze-instance-help"
            aria-invalid={Boolean(error)}
            onChange={(event) => {
              setInstanceUrl(event.target.value);
              setCopied(false);
            }}
            className="w-full rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"
          />
          <p id="waitlyze-instance-help" className="m-0 text-xs text-fd-muted-foreground">
            Connect directly to your instance. Enter a URL without a key or token. The URL only
            generates the example below; it is not saved or sent to Waitlyze.
          </p>
        </div>
      )}
      <p className="m-0 text-sm font-semibold">Choose your AI client</p>
      <div
        role="group"
        aria-label="AI client configuration"
        className="grid grid-cols-2 gap-1 rounded-xl border border-fd-border bg-fd-secondary p-1 sm:grid-cols-5"
      >
        {configs.map((client) => (
          <Button
            variant="plain"
            size="auto"
            key={client.id}
            type="button"
            aria-pressed={selectedClient === client.id}
            onClick={() => {
              setSelectedClient(client.id);
              setCopied(false);
            }}
            className={`flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs transition-colors ${
              selectedClient === client.id
                ? "bg-white font-semibold text-fd-foreground shadow-sm"
                : "text-fd-muted-foreground hover:bg-white/70"
            }`}
          >
            <img src={client.iconSrc} alt="" className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{client.name}</span>
          </Button>
        ))}
      </div>
      {activeConfig.type === "json" && (
        <label className="flex flex-wrap items-center gap-2 text-sm">
          Authentication
          <ChoiceSelect
            value={auth}
            onValueChange={(v) => {
              setAuth(v);
              setCopied(false);
            }}
            options={[
              { value: "oauth", label: "OAuth sign-in" },
              { value: "api-key", label: "API key fallback" },
            ]}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="m-0 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="overflow-hidden rounded-xl border border-fd-border bg-fd-secondary">
        <pre className="m-0 max-h-72 overflow-auto p-4 text-xs leading-relaxed">
          <code>{code}</code>
        </pre>
      </div>
      <Button
        variant="plain"
        size="auto"
        type="button"
        onClick={copyConfig}
        disabled={!code}
        className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-product-text-primary bg-product-accent-solid px-4 py-2.5 text-sm font-semibold text-product-accent-label transition-colors hover:bg-product-accent-hover"
      >
        <HugeiconsIcon icon={copied ? Tick01Icon : Copy01Icon} size={16} aria-hidden="true" />
        {copied ? "Copied configuration" : "Copy configuration"}
      </Button>
      <p className="m-0 text-xs leading-relaxed text-fd-muted-foreground">
        {activeConfig.type === "cli" || auth === "oauth"
          ? "Complete sign-in and review permissions in your browser when the client prompts you. OAuth support depends on your client and instance version."
          : "Replace the placeholder in your client's secret settings. Never paste a real API key into this page, a chat, or source control."}
      </p>
    </div>
  );
}
