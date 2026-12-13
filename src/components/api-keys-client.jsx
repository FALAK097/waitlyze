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
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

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

export function ApiKeysClient({ workspaceId = null }) {
  const [keys, setKeys] = useState([]);
  const [waitlists, setWaitlists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [waitlistId, setWaitlistId] = useState("");
  const [access, setAccess] = useState("read");
  const workspaceKey = waitlistId === "workspace";
  const selectedProject = waitlists.find((project) => project.id === waitlistId);
  const [expiresInDays, setExpiresInDays] = useState("90");
  const [newKey, setNewKey] = useState(null);
  const [reveal, setReveal] = useState(false);

  // Revoke Modal state
  const [toRevoke, setToRevoke] = useState(null);

  const load = useCallback(
    async (signal) => {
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
        setKeys(keyData.data);
        setWaitlists(waitlistData.data);
      } catch (failure) {
        if (failure.name !== "AbortError") setError(failure.message);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [workspaceId],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  function handleOpenCreate() {
    setName("");
    setWaitlistId(waitlists[0]?.id || (workspaceId ? "workspace" : ""));
    setAccess(waitlists[0]?.kind === "WAITLIST" ? "signup" : "read");
    setExpiresInDays("90");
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
      setExpiresInDays("90");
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
      const response = await fetch("/api/v1/api-keys/create-and-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          waitlistId: workspaceKey ? null : waitlistId,
          scopes: workspaceKey
            ? [access === "manage" ? "mcp:write" : "mcp:read"]
            : access === "signup"
              ? ["waitlist:read", "waitlist:write"]
              : access === "manage"
                ? PROJECT_MANAGE_SCOPES
                : PROJECT_READ_SCOPES,
          ...(workspaceId ? { workspaceId } : {}),
          expiresInDays: expiresInDays === "never" ? null : Number(expiresInDays),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error?.message || "Could not create the key. Try again.");
      }
      const created = data.data.apiKey;
      setNewKey(created);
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
    setKeys((current) => current.filter((key) => key.id !== toRevoke.id));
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

  return (
    <div className="grid gap-6" aria-busy={loading}>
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
          <div className="h-16 animate-pulse rounded-xl bg-product-bg-inset" aria-hidden="true" />
          <div className="h-16 animate-pulse rounded-xl bg-product-bg-inset" aria-hidden="true" />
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
          <h3 className="text-base font-semibold text-product-text-primary">No API keys yet</h3>
          <p className="mt-1.5 max-w-md text-center text-sm leading-relaxed text-pretty text-product-text-secondary">
            Connect your server or AI client to your forms and waitlists with the access it needs.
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

              <div className="space-y-4 [&_input]:font-mono [&_input]:text-caption">
                <InputGroup className="h-11">
                  <InputGroupInput
                    aria-label="New API key"
                    type={reveal ? "text" : "password"}
                    value={newKey.apiKey}
                    readOnly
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
