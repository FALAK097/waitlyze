"use client";

import {
  Add01Icon,
  Copy01Icon,
  Delete02Icon,
  Key01Icon,
  ViewIcon,
  ViewOffIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { McpConnectPanel } from "@/components/shared/mcp-connect-panel";
import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isValidMcpApiKey } from "@/lib/mcp/client-configs";
import { trackClientEvent } from "@/lib/posthog/client";
import { POSTHOG_EVENTS } from "@/lib/posthog/events.mjs";
import { formatProductDate } from "@/lib/product-date.mjs";

const PROJECT_READ_SCOPES = ["waitlist:read", "audience:read", "analytics:read"];
const PROJECT_MANAGE_SCOPES = [...PROJECT_READ_SCOPES, "waitlist:manage", "audience:write"];

function formatKeyAccess(scopes = []) {
  if (!Array.isArray(scopes) || scopes.length === 0) return "Signups, status, points";
  if (scopes.includes("mcp:write")) return "Full workspace access";
  if (scopes.includes("mcp:read")) return "Read-only workspace access";
  if (scopes.every((scope) => scope === "waitlist:read" || scope === "waitlist:write")) {
    return scopes.includes("waitlist:write") ? "Signups, status, points" : "Lookup status";
  }
  if (scopes.includes("waitlist:manage")) return "Manage project";
  if (scopes.includes("audience:read")) return "Responses and insights (read only)";
  return scopes.join(", ");
}

export function ApiKeysClient({ workspaceId = null, initialTab = "keys", canManageKeys = true }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("tab") === "mcp" ? "mcp" : "keys";
  const resolvedTab = canManageKeys
    ? searchParams.has("tab")
      ? urlTab
      : initialTab === "mcp"
        ? "mcp"
        : "keys"
    : "mcp";
  const [activeTab, setActiveTab] = useState(resolvedTab);
  const [keys, setKeys] = useState([]);
  const [waitlists, setWaitlists] = useState([]);
  const [loading, setLoading] = useState(canManageKeys);
  const [error, setError] = useState("");
  const [sessionMcpKey, setSessionMcpKey] = useState(null);
  const [mcpDefaultAuth, setMcpDefaultAuth] = useState("oauth");
  const [mcpPanelKey, setMcpPanelKey] = useState(0);

  // Create Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [waitlistId, setWaitlistId] = useState("");
  const [access, setAccess] = useState("read");
  const workspaceKey = waitlistId === "workspace";
  const selectedProject = waitlists.find((project) => project.id === waitlistId);
  const [expiresInDays, setExpiresInDays] = useState("never");
  const [newKey, setNewKey] = useState(null);
  const [reveal, setReveal] = useState(false);

  // Revoke Modal state
  const [toRevoke, setToRevoke] = useState(null);

  const loadVersionRef = useRef(0);
  const lastTrackedMcpViewRef = useRef(false);

  useEffect(() => {
    setActiveTab(resolvedTab);
  }, [resolvedTab]);

  useEffect(() => {
    if (activeTab === "mcp" && !lastTrackedMcpViewRef.current) {
      lastTrackedMcpViewRef.current = true;
      trackClientEvent(POSTHOG_EVENTS.MCP_TAB_VIEWED, {
        source: "settings_mcp_tab",
        can_manage_keys: canManageKeys,
      });
    } else if (activeTab !== "mcp") {
      lastTrackedMcpViewRef.current = false;
    }
  }, [activeTab, canManageKeys]);

  function handleTabChange(nextTab) {
    if (!canManageKeys) return;
    const resolved = nextTab === "mcp" ? "mcp" : "keys";
    setActiveTab(resolved);
    const params = new URLSearchParams(searchParams.toString());
    params.set("section", "api-keys");
    if (resolved === "mcp") {
      params.set("tab", "mcp");
    } else {
      params.delete("tab");
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const load = useCallback(
    async (signal) => {
      if (!canManageKeys) {
        setLoading(false);
        return;
      }
      const version = loadVersionRef.current + 1;
      loadVersionRef.current = version;
      setLoading(true);
      setError("");
      try {
        const query = workspaceId ? `?workspaceId=${encodeURIComponent(workspaceId)}` : "";
        const responses = await Promise.all([
          fetch(`/api/v1/api-keys${query}`, { signal }),
          fetch(`/api/v1/waitlists${query}`, { signal }),
        ]);
        const [keyData, waitlistData] = await Promise.all(
          responses.map((response) => response.json()),
        );
        if (
          !responses[0].ok ||
          !responses[1].ok ||
          !Array.isArray(keyData.data) ||
          !Array.isArray(waitlistData.data)
        ) {
          throw new Error("Could not load API keys. Try again.");
        }
        if (loadVersionRef.current !== version) return;
        setKeys(keyData.data);
        setWaitlists(waitlistData.data);
      } catch (failure) {
        if (failure.name !== "AbortError" && loadVersionRef.current === version) {
          setError(failure.message);
        }
      } finally {
        if (!signal?.aborted && loadVersionRef.current === version) setLoading(false);
      }
    },
    [canManageKeys, workspaceId],
  );

  useEffect(() => {
    if (!canManageKeys) return undefined;
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [canManageKeys, load]);

  function handleOpenCreate() {
    setName("");
    setWaitlistId(waitlists[0]?.id || (workspaceId ? "workspace" : ""));
    setAccess(waitlists[0]?.kind === "WAITLIST" ? "signup" : "read");
    setExpiresInDays("never");
    setNewKey(null);
    setReveal(false);
    setCreateOpen(true);
  }

  function openCreateMcpKey() {
    if (!canManageKeys || loading) return;
    setName("");
    setWaitlistId("workspace");
    setAccess("manage");
    setExpiresInDays("never");
    setNewKey(null);
    setReveal(false);
    setCreateOpen(true);
  }

  function handleCloseCreate(next) {
    if (busy && !next) return;
    setCreateOpen(next);
    if (!next) {
      setNewKey(null);
      setName("");
      setWaitlistId("");
      setExpiresInDays("never");
      setReveal(false);
    }
  }

  async function createKey(event) {
    event.preventDefault();
    if (!waitlistId) {
      toast.error("Choose a project.");
      return;
    }
    setBusy(true);
    try {
      const scopes = workspaceKey
        ? [access === "manage" ? "mcp:write" : "mcp:read"]
        : access === "signup"
          ? ["waitlist:read", "waitlist:write"]
          : access === "manage"
            ? PROJECT_MANAGE_SCOPES
            : PROJECT_READ_SCOPES;
      const response = await fetch("/api/v1/api-keys/create-and-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          waitlistId: workspaceKey ? null : waitlistId,
          scopes,
          ...(workspaceId ? { workspaceId } : {}),
          expiresInDays: expiresInDays === "never" ? null : Number(expiresInDays),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error?.message || "Could not create the key. Try again.");
      }
      const created = data.data.apiKey;
      loadVersionRef.current += 1;
      setNewKey(created);
      if (
        workspaceKey &&
        (scopes.includes("mcp:write") || scopes.includes("mcp:read")) &&
        isValidMcpApiKey(created.apiKey)
      ) {
        setSessionMcpKey({ id: created.id, apiKey: created.apiKey });
      }
      setKeys((current) => [{ ...created, apiKey: undefined }, ...current]);
      toast.success("API key created. Copy it now; it won't be shown again.");
    } catch (failure) {
      toast.error(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function revokeKey() {
    if (!toRevoke) return;
    const response = await fetch(`/api/v1/api-keys/${toRevoke.id}`, { method: "DELETE" });
    if (response.status !== 204) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error?.message || "Could not revoke the key. Try again.");
    }
    loadVersionRef.current += 1;
    setKeys((current) => current.filter((key) => key.id !== toRevoke.id));
    setSessionMcpKey((current) => (current?.id === toRevoke.id ? null : current));
    toast.success("API key revoked.");
  }

  async function copyKey() {
    if (!newKey?.apiKey) return;
    try {
      await navigator.clipboard.writeText(newKey.apiKey);
      toast.success("API key copied to clipboard.");
    } catch {
      toast.error("Copy failed. Reveal and select the key to copy it manually.");
    }
  }

  const newKeyIsMcp = Boolean(newKey && sessionMcpKey?.id === newKey.id);

  return (
    <div
      className="grid gap-6"
      aria-busy={canManageKeys && activeTab === "keys" ? loading : undefined}
    >
      <Tabs value={activeTab} onValueChange={handleTabChange} className="flex-col gap-6">
        {canManageKeys ? (
          <TabsList className="h-9 w-fit">
            <TabsTrigger id="settings-tab-keys" value="keys">
              API keys
            </TabsTrigger>
            <TabsTrigger id="settings-tab-mcp" value="mcp">
              MCP
            </TabsTrigger>
          </TabsList>
        ) : null}

        {canManageKeys ? (
          <TabsContent value="keys" className="grid gap-6">
            {/* Header action bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                prefetch={false}
                href="/docs/api/reference"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-product-text-secondary underline underline-offset-4 hover:text-product-text-primary"
              >
                View API reference ↗
              </Link>
              {keys.length > 0 && (
                <Button
                  onClick={handleOpenCreate}
                  disabled={loading || Boolean(error) || (!waitlists.length && !workspaceId)}
                  className="cursor-pointer"
                >
                  <HugeiconsIcon icon={Add01Icon} size={16} aria-hidden="true" />
                  Create API key
                </Button>
              )}
            </div>

            {/* Loading state */}
            {loading && (
              <div className="space-y-3">
                <p role="status" className="sr-only">
                  Loading API keys…
                </p>
                <div
                  className="h-16 animate-pulse rounded-xl bg-product-bg-inset"
                  aria-hidden="true"
                />
                <div
                  className="h-16 animate-pulse rounded-xl bg-product-bg-inset"
                  aria-hidden="true"
                />
              </div>
            )}

            {/* Error state */}
            {!loading && error && (
              <div
                role="alert"
                className="border-product-danger-border bg-product-danger-surface rounded-xl border p-4 text-product-danger-text"
              >
                <p className="font-medium">{error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => load()}
                  className="mt-3 cursor-pointer"
                >
                  Try again
                </Button>
              </div>
            )}

            {/* Empty state: No waitlists and no keys */}
            {!loading && !error && !waitlists.length && keys.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-xl border border-product-border-subtle bg-product-bg-surface px-6 py-12 text-center sm:py-16">
                <h3 className="text-base font-medium text-product-text-primary">No API keys yet</h3>
                <p className="mt-1.5 max-w-md text-center text-sm text-product-text-secondary">
                  {workspaceId
                    ? "Connect an AI client with a workspace key, or create a project for project-specific access."
                    : "Create a form or waitlist before generating a project API key."}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  {workspaceId && <Button onClick={handleOpenCreate}>Create workspace key</Button>}
                  <Button
                    nativeButton={false}
                    variant="outline"
                    render={<Link href="/projects/new" />}
                    className="cursor-pointer"
                  >
                    Create project
                  </Button>
                </div>
              </div>
            )}

            {/* Empty state: Waitlists exist, but no keys yet */}
            {!loading && !error && waitlists.length > 0 && keys.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-xl border border-product-border-subtle bg-product-bg-surface px-6 py-12 text-center sm:py-16">
                <HugeiconsIcon
                  icon={Key01Icon}
                  size={32}
                  className="mb-3 text-product-text-secondary"
                  aria-hidden="true"
                />
                <h3 className="text-base font-semibold text-product-text-primary">
                  No API keys yet
                </h3>
                <p className="mt-1.5 max-w-md text-center text-sm leading-relaxed text-pretty text-product-text-secondary">
                  Connect your server or AI client to your forms and waitlists with the access it
                  needs.
                </p>
                <div className="mt-5">
                  <Button onClick={handleOpenCreate} className="cursor-pointer">
                    <HugeiconsIcon icon={Add01Icon} size={16} aria-hidden="true" />
                    Create API key
                  </Button>
                </div>
              </div>
            )}

            {/* Table view: Keys exist */}
            {!loading && !error && keys.length > 0 && (
              <div
                className={[
                  "overflow-hidden rounded-xl border border-product-border-subtle bg-product-bg-surface",
                  "[&_table]:min-w-190",
                  "[&_th]:border-b [&_th]:border-product-border-subtle [&_th]:px-4 [&_th]:py-3.5",
                  "[&_thead_th]:font-medium [&_thead_th]:text-product-text-secondary",
                  "[&_td]:border-b [&_td]:border-product-border-subtle [&_td]:px-4 [&_td]:py-4",
                  "[&_td]:text-product-text-secondary",
                  "[&_tr:last-child_td]:border-b-0",
                ].join(" ")}
              >
                <Table scrollLabel="API keys">
                  <TableHeader>
                    <TableRow>
                      <TableHead scope="col" className="w-1/4">
                        Key
                      </TableHead>
                      <TableHead scope="col" className="w-1/4">
                        Project
                      </TableHead>
                      <TableHead scope="col" className="w-1/4">
                        Access
                      </TableHead>
                      <TableHead scope="col" className="w-1/6">
                        Expires
                      </TableHead>
                      <TableHead scope="col" className="w-12 text-right">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {keys.map((key) => (
                      <TableRow key={key.id}>
                        <TableCell>
                          <span className="font-medium text-product-text-primary">{key.name}</span>
                        </TableCell>
                        <TableCell className="text-product-text-secondary">
                          {key.waitlist?.name ||
                            (key.workspaceId ? "All projects (workspace)" : "Unlinked")}
                        </TableCell>
                        <TableCell className="text-product-text-secondary">
                          {formatKeyAccess(key.scopes)}
                        </TableCell>
                        <TableCell className="text-product-text-secondary">
                          {key.expiresAt
                            ? formatProductDate(key.expiresAt, { includeTime: false })
                            : "Never"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Revoke ${key.name}`}
                            title="Revoke key"
                            className="cursor-pointer text-product-text-secondary hover:bg-transparent hover:text-product-danger-text"
                            onClick={() => setToRevoke(key)}
                          >
                            <HugeiconsIcon icon={Delete02Icon} size={16} aria-hidden="true" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        ) : null}

        <TabsContent value="mcp" className="grid max-w-2xl gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-caption text-product-text-secondary">
              {canManageKeys
                ? "Connect your AI coding agent or ChatGPT with OAuth or a workspace API key."
                : "Only workspace owners and admins can manage API keys. Connect with OAuth below."}
            </p>
            {canManageKeys && workspaceId && (
              <Button
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={openCreateMcpKey}
                className="shrink-0"
              >
                <HugeiconsIcon icon={Add01Icon} size={14} aria-hidden="true" />
                Create MCP key
              </Button>
            )}
          </div>

          <McpConnectPanel
            key={mcpPanelKey}
            apiKey={canManageKeys ? sessionMcpKey?.apiKey || null : null}
            source="settings_mcp_tab"
            defaultClient="claude"
            defaultAuth={canManageKeys ? mcpDefaultAuth : "oauth"}
            allowApiKey={canManageKeys}
            showDocsLink
            onCreateApiKey={canManageKeys && workspaceId ? openCreateMcpKey : undefined}
            createApiKeyDisabled={loading}
            onClientSelect={(clientId) =>
              trackClientEvent(POSTHOG_EVENTS.MCP_CLIENT_SELECTED, {
                source: "settings_mcp_tab",
                client: clientId,
              })
            }
            onAuthChange={(authMethod) =>
              trackClientEvent(POSTHOG_EVENTS.MCP_AUTH_METHOD_CHANGED, {
                source: "settings_mcp_tab",
                auth_method: authMethod,
              })
            }
            onConfigCopy={({ clientId, auth }) =>
              trackClientEvent(POSTHOG_EVENTS.MCP_CONFIG_COPIED, {
                source: "settings_mcp_tab",
                client: clientId,
                auth_method: auth,
              })
            }
            onPromptCopy={(promptId) =>
              trackClientEvent(POSTHOG_EVENTS.MCP_PROMPT_COPIED, {
                source: "settings_mcp_tab",
                prompt_id: promptId,
              })
            }
            onEndpointCopy={() =>
              trackClientEvent(POSTHOG_EVENTS.MCP_ENDPOINT_COPIED, {
                source: "settings_mcp_tab",
              })
            }
            onChatGptClick={() =>
              trackClientEvent(POSTHOG_EVENTS.MCP_CHATGPT_CLICKED, {
                source: "settings_mcp_tab",
              })
            }
          />

          <p className="text-micro text-product-text-muted">
            Connected assistants create drafts first and ask before publishing or deleting.
          </p>
        </TabsContent>
      </Tabs>

      {/* Create Key Dialog */}
      <Dialog open={createOpen} onOpenChange={handleCloseCreate}>
        <DialogContent className="sm:max-w-md" showCloseButton={!busy}>
          {newKey ? (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>Save your API key</DialogTitle>
                <DialogDescription>
                  Copy this secret now and store it on your server. You cannot retrieve it after
                  closing this window.
                </DialogDescription>
              </DialogHeader>

              <div
                className="space-y-4 [&_input]:font-mono [&_input]:text-caption"
                data-ph-no-capture="true"
                data-ph-mask="true"
              >
                <InputGroup className="h-11">
                  <InputGroupInput
                    aria-label="New API key"
                    type={reveal ? "text" : "password"}
                    value={newKey.apiKey}
                    readOnly
                    autoComplete="off"
                    spellCheck={false}
                    data-ph-no-capture="true"
                    data-ph-mask="true"
                    onFocus={(event) => event.target.select()}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      size="icon-xs"
                      aria-label={reveal ? "Hide new API key" : "Show new API key"}
                      aria-pressed={reveal}
                      className="cursor-pointer"
                      onClick={() => setReveal(!reveal)}
                    >
                      {reveal ? (
                        <HugeiconsIcon icon={ViewOffIcon} size={16} aria-hidden="true" />
                      ) : (
                        <HugeiconsIcon icon={ViewIcon} size={16} aria-hidden="true" />
                      )}
                    </InputGroupButton>
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Copy new API key"
                      className="cursor-pointer"
                      onClick={copyKey}
                    >
                      <HugeiconsIcon icon={Copy01Icon} size={16} aria-hidden="true" />
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
              </div>

              <DialogFooter>
                {newKeyIsMcp && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      trackClientEvent(POSTHOG_EVENTS.MCP_KEY_HANDOFF_CLICKED, {
                        source: "settings_api_keys_dialog",
                      });
                      setMcpDefaultAuth("api-key");
                      setMcpPanelKey((current) => current + 1);
                      handleCloseCreate(false);
                      handleTabChange("mcp");
                    }}
                    className="cursor-pointer"
                  >
                    Use in MCP tab
                  </Button>
                )}
                <Button onClick={() => handleCloseCreate(false)} className="cursor-pointer">
                  I’ve saved this key
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={createKey} className="space-y-4">
              <DialogHeader>
                <DialogTitle>Create API key</DialogTitle>
                <DialogDescription>
                  Choose the project and permissions your server or AI client needs. Keep this key
                  private.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="api-key-name">Name</Label>
                  <Input
                    id="api-key-name"
                    required
                    minLength={3}
                    maxLength={64}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Production server"
                    disabled={busy}
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="api-key-waitlist">Project</Label>
                  <Select
                    value={waitlistId}
                    onValueChange={(id) => {
                      setWaitlistId(id);
                      if (
                        id === "workspace" ||
                        waitlists.find((project) => project.id === id)?.kind === "FORM"
                      )
                        setAccess("read");
                    }}
                    disabled={busy}
                  >
                    <SelectTrigger id="api-key-waitlist" className="w-full">
                      <SelectValue placeholder="Choose a project">
                        {workspaceKey
                          ? "All projects in this workspace"
                          : selectedProject?.name || "Choose a project"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {workspaceId && (
                        <SelectItem value="workspace">All projects in this workspace</SelectItem>
                      )}
                      {waitlists.map((waitlist) => (
                        <SelectItem key={waitlist.id} value={waitlist.id}>
                          {waitlist.name} · {waitlist.kind === "FORM" ? "Form" : "Waitlist"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="api-key-access">Access</Label>
                  <ChoiceSelect
                    id="api-key-access"
                    value={access}
                    onValueChange={setAccess}
                    disabled={busy}
                    options={[
                      {
                        value: "read",
                        label: workspaceKey
                          ? "Read-only workspace and MCP"
                          : "Read responses and insights",
                      },
                      {
                        value: "manage",
                        label: workspaceKey
                          ? "Full workspace and MCP access"
                          : "Manage project and responses",
                      },
                      ...(!workspaceKey && selectedProject?.kind !== "FORM"
                        ? [{ value: "signup", label: "Signup API and response access" }]
                        : []),
                    ]}
                  />
                  <p className="text-caption text-product-text-secondary">
                    {access === "manage"
                      ? workspaceKey
                        ? "Can publish, delete, send messages and manage workspace data. Choose only for trusted automation."
                        : "Can edit, publish and pause this project and change its responses."
                      : access === "signup"
                        ? "For the waitlist Signup API. Also allows reading and changing this project's responses. Keep this key on your server."
                        : "Cannot publish, delete, send messages or change project data."}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="api-key-expiry">Expires</Label>
                  <Select value={expiresInDays} onValueChange={setExpiresInDays} disabled={busy}>
                    <SelectTrigger id="api-key-expiry" className="w-full">
                      <SelectValue>
                        {
                          {
                            30: "In 30 days",
                            90: "In 90 days",
                            365: "In one year",
                            never: "Never",
                          }[expiresInDays]
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">In 30 days</SelectItem>
                      <SelectItem value="90">In 90 days</SelectItem>
                      <SelectItem value="365">In one year</SelectItem>
                      <SelectItem value="never">Never</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <DialogFooter>
                <DialogClose
                  render={<Button type="button" variant="outline" />}
                  disabled={busy}
                  className="cursor-pointer"
                >
                  Cancel
                </DialogClose>
                <Button
                  type="submit"
                  disabled={busy || !name.trim() || !waitlistId}
                  className="cursor-pointer"
                >
                  {busy ? "Creating…" : "Create key"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Revoke Key Modal */}
      <ConfirmDialog
        open={Boolean(toRevoke)}
        onOpenChange={(open) => !open && setToRevoke(null)}
        title={`Revoke ${toRevoke?.name || "API key"}?`}
        description="Apps using this key will lose access immediately. Create, configure, test, and switch all integrations to a replacement key before revoking."
        confirmLabel="Revoke key"
        pendingLabel="Revoking…"
        variant="destructive"
        onConfirm={revokeKey}
      />
    </div>
  );
}
