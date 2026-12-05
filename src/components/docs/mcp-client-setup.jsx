"use client";

import { Copy01Icon, Tick01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { toast } from "sonner";

import { MCP_CLIENT_CONFIGS } from "@/lib/mcp/client-configs";

export function McpClientSetup() {
  const [selectedClient, setSelectedClient] = useState("cursor");
  const [copied, setCopied] = useState(false);
  const activeConfig = MCP_CLIENT_CONFIGS.find((client) => client.id === selectedClient);
  const code = activeConfig.command || activeConfig.snippet;

  async function copyConfig() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Configuration copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy configuration");
    }
  }

  return (
    <div className="my-6 space-y-3 rounded-2xl border border-fd-border bg-fd-card p-4 sm:p-5">
      <p className="m-0 text-sm font-semibold">Choose your AI client</p>
      <div
        role="group"
        aria-label="AI client configuration"
        className="grid grid-cols-2 gap-1 rounded-xl border border-fd-border bg-fd-secondary p-1 sm:grid-cols-5"
      >
        {MCP_CLIENT_CONFIGS.map((client) => (
          <button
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
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border border-fd-border bg-fd-secondary">
        <pre className="m-0 max-h-72 overflow-auto p-4 text-xs leading-relaxed">
          <code>{code}</code>
        </pre>
      </div>
      <button
        type="button"
        onClick={copyConfig}
        className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-black"
      >
        <HugeiconsIcon icon={copied ? Tick01Icon : Copy01Icon} size={16} aria-hidden="true" />
        {copied ? "Copied configuration" : "Copy configuration"}
      </button>
      <p className="m-0 text-xs leading-relaxed text-fd-muted-foreground">
        The JSON examples use a Waitlyze API key. If your client offers OAuth sign-in for remote MCP
        servers, choose that option instead; you can approve access in your browser without putting
        a key in a config file.
      </p>
    </div>
  );
}
