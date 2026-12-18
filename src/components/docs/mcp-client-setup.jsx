"use client";

import { useState } from "react";

import { CodeBlock } from "@/components/shared/code-block";
import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { Input } from "@/components/ui/input";
import { getMcpClientConfigs, normalizeMcpEndpoint } from "@/lib/mcp/client-configs";
import { trackClientEvent } from "@/lib/posthog/client";
import { cn } from "@/lib/utils";

export function McpClientSetup() {
  const [selectedClient, setSelectedClient] = useState("cursor");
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

  return (
    <div
      data-ph-mask
      className="not-prose my-6 space-y-3 rounded-2xl border border-fd-border bg-fd-card p-4 sm:p-5"
    >
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Where is your Waitlyze account?</legend>
        <ChoiceSelect
          aria-label="Waitlyze instance"
          value={selfHosted ? "self" : "cloud"}
          onValueChange={(v) => {
            setSelfHosted(v === "self");
          }}
          options={[
            { value: "cloud", label: "Waitlyze Cloud" },
            { value: "self", label: "Self-hosted" },
          ]}
        />
      </fieldset>
      <div className="h-24">
        {selfHosted ? (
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
              }}
              className="w-full rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"
            />
            <p id="waitlyze-instance-help" className="m-0 text-xs text-fd-muted-foreground">
              Connect directly to your instance. Enter a URL without a key or token. The URL only
              generates the example below; it is not saved or sent to Waitlyze.
            </p>
          </div>
        ) : (
          <p className="m-0 py-3 text-xs text-fd-muted-foreground">
            Connect to your Waitlyze Cloud account with browser sign-in.
          </p>
        )}
      </div>
      <p className="m-0 text-sm font-medium">Choose your AI client</p>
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
            }}
            className={cn(
              "flex h-9 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs transition-colors",
              selectedClient === client.id
                ? "bg-white font-semibold text-fd-foreground shadow-sm"
                : "text-fd-muted-foreground hover:bg-white/70",
            )}
          >
            <img src={client.iconSrc} alt="" className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{client.name}</span>
          </Button>
        ))}
      </div>
      <div className="h-20">
        <label
          className={cn("grid gap-2 text-sm", activeConfig.type !== "json" ? "invisible" : "")}
        >
          Authentication
          <ChoiceSelect
            disabled={activeConfig.type !== "json"}
            value={auth}
            onValueChange={setAuth}
            options={[
              { value: "oauth", label: "OAuth sign-in" },
              { value: "api-key", label: "API key fallback" },
            ]}
          />
        </label>
      </div>
      <p role={error ? "alert" : undefined} className="m-0 min-h-6 text-xs text-red-700">
        {error}
      </p>
      <CodeBlock
        language={activeConfig.type === "cli" ? "bash" : "json"}
        code={code}
        label={activeConfig.type === "cli" ? "Terminal" : "Client configuration · JSON"}
        onCopy={() =>
          trackClientEvent("mcp_config_copied", {
            source: "mcp_docs",
            client: selectedClient,
            instance_type: selfHosted ? "self_hosted" : "cloud",
            auth_method: activeConfig.type === "cli" ? "oauth" : auth,
          })
        }
      />
      <p className="m-0 min-h-12 text-xs leading-relaxed text-fd-muted-foreground">
        {activeConfig.type === "cli" || auth === "oauth"
          ? "Complete sign-in and review permissions in your browser when the client prompts you. OAuth support depends on your client and instance version."
          : "Replace the placeholder in your client's secret settings. Never paste a real API key into this page, a chat, or source control."}
      </p>
    </div>
  );
}
