"use client";

import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUpRight01Icon,
  CodeIcon,
  Copy01Icon,
  Tick01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MCP_CLIENT_CONFIGS } from "@/lib/mcp/client-configs";
import { trackClientEvent } from "@/lib/posthog/client";

const CONNECTION_PROMPT = `Help me connect this AI assistant to my Waitlyze account using the remote MCP server at https://waitlyze.com/mcp.

Follow https://waitlyze.com/docs/api/mcp for this client's setup. Use OAuth and let me complete sign-in and approve access in my browser. If this client cannot connect to a remote MCP server, tell me and suggest a supported option.

Once connected, ask what waitlist I want to manage or analyze. Keep new changes as a draft for my review. Ask before publishing or deleting a waitlist.`;

// Assigned once Waitlyze plugin is published in ChatGPT plugin directory.
const CHATGPT_PLUGIN_URL =
  process.env.NEXT_PUBLIC_CHATGPT_PLUGIN_URL || "/docs/api/mcp#chatgpt-and-claude";
const CLAUDE_CONNECTOR_URL =
  process.env.NEXT_PUBLIC_CLAUDE_CONNECTOR_URL || "/docs/api/mcp#chatgpt-and-claude";

function highlightJsonLine(line) {
  const tokenPattern = /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?)|\b(true|false|null)\b/g;
  const output = [];
  let cursor = 0;
  let tokenIndex = 0;

  for (const match of line.matchAll(tokenPattern)) {
    if (match.index > cursor) output.push(line.slice(cursor, match.index));

    const [token, quoted, colon, number, literal] = match;
    if (quoted) {
      output.push(
        <span key={`json-${tokenIndex++}`} className={colon ? "text-sky-700" : "text-emerald-700"}>
          {quoted}
        </span>,
      );
      if (colon) {
        output.push(
          <span key={`json-${tokenIndex++}`} className="text-neutral-500">
            {colon}
          </span>,
        );
      }
    } else {
      output.push(
        <span key={`json-${tokenIndex++}`} className="text-amber-700">
          {number || literal || token}
        </span>,
      );
    }
    cursor = match.index + token.length;
  }

  if (cursor < line.length) output.push(line.slice(cursor));
  return output;
}

function highlightShellLine(line) {
  const tokenPattern =
    /(\s+|https?:\/\/[^\s]+|--[\w-]+|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s]+)/g;
  let commandSeen = false;

  return Array.from(line.matchAll(tokenPattern), ([token], tokenIndex) => {
    if (/^\s+$/.test(token)) return token;

    let className = "text-neutral-800";
    if (!commandSeen) {
      commandSeen = true;
      className = "font-semibold text-sky-700";
    } else if (token.startsWith("--")) {
      className = "text-amber-700";
    } else if (token.startsWith("http")) {
      className = "text-emerald-700";
    } else if (["mcp", "add"].includes(token)) {
      className = "text-sky-600";
    }

    return (
      <span key={`shell-${tokenIndex}`} className={className}>
        {token}
      </span>
    );
  });
}

function SyntaxHighlightedCode({ code, language }) {
  return (
    <code>
      {code.split("\n").map((line, lineIndex) => (
        <span key={`${language}-${lineIndex}`} className="block min-h-[1.5em]">
          {language === "json" ? highlightJsonLine(line) : highlightShellLine(line)}
        </span>
      ))}
    </code>
  );
}

export function ConnectAiButton({ className = "" }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("main"); // "main" | "coding-agents"
  const [selectedClient, setSelectedClient] = useState("cursor");
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);

  const handleOpen = () => {
    trackClientEvent("mcp_connect_clicked", { source: "landing_hero" });
    setView("main");
    setOpen(true);
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(CONNECTION_PROMPT);
      setCopiedPrompt(true);
      toast.success("Connection prompt copied to clipboard!");
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      toast.error("Failed to copy connection prompt");
    }
  };

  const activeConfig =
    MCP_CLIENT_CONFIGS.find((c) => c.id === selectedClient) || MCP_CLIENT_CONFIGS[0];
  const copyRawText = activeConfig.command || activeConfig.snippet;

  const handleCopyConfig = async () => {
    try {
      await navigator.clipboard.writeText(copyRawText);
      trackClientEvent("mcp_config_copied", {
        source: "connect_ai_modal",
        client: selectedClient,
        instance_type: "cloud",
        auth_method: "oauth",
      });
      setCopiedConfig(true);
      toast.success("Configuration copied to clipboard!");
      setTimeout(() => setCopiedConfig(false), 2000);
    } catch {
      toast.error("Failed to copy configuration");
    }
  };

  return (
    <>
      <Button
        variant="plain"
        size="auto"
        type="button"
        onClick={handleOpen}
        className={`wl-secondary-button cursor-pointer ${className}`}
        aria-label="Connect your AI agent to Waitlyze via Model Context Protocol"
      >
        <span aria-hidden="true" className="flex items-center gap-1.5 text-neutral-900">
          <img
            src="/assets/icons/chatgpt.svg"
            alt="ChatGPT icon"
            className="h-4 w-4 shrink-0 object-contain"
            aria-hidden="true"
          />
          <img
            src="/assets/icons/claude.svg"
            alt="Claude icon"
            className="h-3.5 w-3.5 shrink-0 object-contain"
            aria-hidden="true"
          />
          <img
            src="/assets/icons/cursor.svg"
            alt="Cursor icon"
            className="h-3.5 w-3.5 shrink-0 object-contain"
            aria-hidden="true"
          />
          <img
            src="/assets/icons/codex.svg"
            alt="Codex icon"
            className="h-3.5 w-3.5 shrink-0 object-contain"
            aria-hidden="true"
          />
        </span>
        <span className="tracking-tight">Connect your AI</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] w-[calc(100vw-2rem)] min-w-0 overflow-y-auto rounded-2xl border border-neutral-200/90 bg-white p-5 text-neutral-900 shadow-xl sm:w-full sm:max-w-xl sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold tracking-tight text-neutral-900 sm:text-xl">
              Connect your AI agent to Waitlyze
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs leading-relaxed text-neutral-500">
              Manage waitlists, evaluate viral referrals, and inspect signups directly from your
              favorite AI assistant.
            </DialogDescription>
          </DialogHeader>

          {view === "main" ? (
            <div className="mt-4 min-w-0 space-y-3">
              {/* Top Options: ChatGPT & Coding Agents Drilldown */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <a
                  href={CHATGPT_PLUGIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Connect Waitlyze to ChatGPT (opens in new tab)"
                  onClick={() =>
                    trackClientEvent("mcp_chatgpt_connect_clicked", { source: "connect_ai_modal" })
                  }
                  className="group flex cursor-pointer items-center justify-between rounded-xl border border-neutral-200/90 bg-white p-3.5 transition-all hover:border-neutral-900 hover:shadow-2xs"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/assets/icons/chatgpt.svg"
                      alt=""
                      className="h-5 w-5 shrink-0 object-contain"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="text-xs font-semibold text-neutral-900 group-hover:text-black">
                        ChatGPT
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        {process.env.NEXT_PUBLIC_CHATGPT_PLUGIN_URL
                          ? "Open listing"
                          : "Setup guide"}
                      </div>
                    </div>
                  </div>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={15}
                    className="text-neutral-400 transition-colors group-hover:text-neutral-900"
                    aria-hidden="true"
                  />
                </a>

                <a
                  href={CLAUDE_CONNECTOR_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Connect Waitlyze to Claude (opens in new tab)"
                  onClick={() =>
                    trackClientEvent("mcp_claude_connect_clicked", { source: "connect_ai_modal" })
                  }
                  className="group flex cursor-pointer items-center justify-between rounded-xl border border-neutral-200/90 bg-white p-3.5 transition-all hover:border-neutral-900 hover:shadow-2xs"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/assets/icons/claude.svg"
                      alt=""
                      className="h-5 w-5 shrink-0 object-contain"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="text-xs font-semibold text-neutral-900">Claude</div>
                      <div className="text-[11px] text-neutral-500">
                        {process.env.NEXT_PUBLIC_CLAUDE_CONNECTOR_URL
                          ? "Open listing"
                          : "Setup guide"}
                      </div>
                    </div>
                  </div>
                  <HugeiconsIcon icon={ArrowRight01Icon} size={15} aria-hidden="true" />
                </a>

                <Button
                  variant="plain"
                  size="auto"
                  type="button"
                  onClick={() => setView("coding-agents")}
                  className="group flex cursor-pointer items-center justify-between rounded-xl border border-neutral-200/90 bg-white p-3.5 text-left transition-all hover:border-neutral-900 hover:shadow-2xs"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center text-neutral-800">
                      <HugeiconsIcon icon={CodeIcon} size={16} aria-hidden="true" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-neutral-900 group-hover:text-black">
                        Coding Agents
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        Cursor, Claude Code, Codex...
                      </div>
                    </div>
                  </div>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={15}
                    className="text-neutral-400 transition-colors group-hover:text-neutral-900"
                    aria-hidden="true"
                  />
                </Button>
              </div>

              {/* Conversational Auto-Connect Box */}
              <div className="rounded-xl border border-neutral-200/90 bg-neutral-50/60 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-900">
                    Auto-connect via prompt
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    Paste into Cursor, Claude Code, or Codex
                  </span>
                </div>
                <div className="mt-2.5">
                  <div className="max-h-36 overflow-y-auto rounded-lg border border-neutral-200 bg-white p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-neutral-800 select-all sm:max-h-none">
                    {CONNECTION_PROMPT}
                  </div>
                </div>
                <Button
                  variant="plain"
                  size="auto"
                  type="button"
                  onClick={handleCopyPrompt}
                  className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-product-text-primary bg-product-accent-solid px-4 py-2.5 text-xs font-semibold text-product-accent-label shadow-xs transition-all hover:bg-product-accent-hover active:scale-[0.99]"
                >
                  <HugeiconsIcon
                    icon={copiedPrompt ? Tick01Icon : Copy01Icon}
                    size={14}
                    className={
                      copiedPrompt ? "text-product-success-text" : "text-product-accent-label"
                    }
                    aria-hidden="true"
                  />
                  <span>
                    {copiedPrompt ? "Copied connection prompt!" : "Copy connection prompt"}
                  </span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-4 min-w-0 space-y-3">
              {/* Back to Options Navigation */}
              <div className="flex items-center">
                <Button
                  variant="plain"
                  size="auto"
                  type="button"
                  onClick={() => setView("main")}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-neutral-600 transition-colors hover:text-neutral-900"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={14} aria-hidden="true" />
                  <span>Back to all options</span>
                </Button>
              </div>

              {/* Responsive Coding Agent Pill Selector */}
              <div className="grid w-full grid-cols-5 gap-1 rounded-xl border border-neutral-200/80 bg-neutral-100/70 p-1">
                {MCP_CLIENT_CONFIGS.map((client) => {
                  const isActive = selectedClient === client.id;
                  return (
                    <Button
                      variant="plain"
                      size="auto"
                      key={client.id}
                      type="button"
                      onClick={() => setSelectedClient(client.id)}
                      className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs font-medium transition-all ${
                        isActive
                          ? "border border-neutral-200/80 bg-white font-semibold text-neutral-950 shadow-2xs"
                          : "border border-transparent text-neutral-600 hover:bg-white/60 hover:text-neutral-900"
                      }`}
                    >
                      <img
                        src={client.iconSrc}
                        alt=""
                        className="h-3.5 w-3.5 shrink-0 object-contain"
                        aria-hidden="true"
                      />
                      <span className="truncate">{client.name}</span>
                    </Button>
                  );
                })}
              </div>

              {/* Light-style Command / Config Box */}
              <div className="h-56 w-full min-w-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50/80">
                <pre className="h-full w-full min-w-0 overflow-auto p-3.5 font-mono text-xs leading-relaxed text-neutral-800">
                  <SyntaxHighlightedCode code={copyRawText} language={activeConfig.language} />
                </pre>
              </div>

              <Button
                variant="plain"
                size="auto"
                type="button"
                onClick={handleCopyConfig}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-product-text-primary bg-product-accent-solid px-4 py-2.5 text-xs font-semibold text-product-accent-label shadow-xs transition-all hover:bg-product-accent-hover active:scale-[0.99]"
              >
                <HugeiconsIcon
                  icon={copiedConfig ? Tick01Icon : Copy01Icon}
                  size={14}
                  className={
                    copiedConfig ? "text-product-success-text" : "text-product-accent-label"
                  }
                  aria-hidden="true"
                />
                <span>{copiedConfig ? "Copied configuration!" : "Copy configuration"}</span>
              </Button>
            </div>
          )}

          {/* Dialog Footer */}
          <div className="mt-4 flex min-w-0 flex-col gap-2 border-t border-neutral-100 pt-3 text-xs sm:flex-row sm:items-center sm:justify-between">
            <span className="truncate text-neutral-500">
              Endpoint:{" "}
              <code className="font-mono font-medium text-neutral-900 select-all">
                https://waitlyze.com/mcp
              </code>
            </span>
            <Link
              href="/docs/api/mcp"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-medium text-neutral-900 hover:underline"
            >
              <span>Documentation & permissions</span>
              <HugeiconsIcon icon={ArrowUpRight01Icon} size={13} aria-hidden="true" />
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
