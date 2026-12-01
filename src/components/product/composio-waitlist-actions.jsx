"use client";

import { Loading03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  COMPOSIO_TEMPLATE_TOKENS,
  FEATURED_COMPOSIO_BY_SLUG,
  QUICK_CONNECT_COMPOSIO_TOOLKITS,
  scaffoldToolArguments,
} from "@/lib/integrations/composio-presets.mjs";

import { CHAT_CHANNELS, ChatChannelCard } from "./chat-notification-settings";
import { IntegrationGridCard } from "./integration-grid-card";
import { WebhookSettings } from "./webhook-settings";

const TRIGGERS = [
  ["VERIFIED_SIGNUP", "Subscriber confirms email"],
  ["MILESTONE_COUNTS", "Signup milestone reached"],
  ["REWARD_TIER_UNLOCKED", "Referral reward unlocked"],
];

const apiPath = (waitListId) =>
  `/api/wait-lists/${encodeURIComponent(waitListId)}/integrations/composio`;
const messageFrom = (body, fallback) => (typeof body?.error === "string" ? body.error : fallback);

function formatTrigger(trigger) {
  return TRIGGERS.find(([value]) => value === trigger)?.[1] || trigger;
}

function prettyTool(toolSlug) {
  return toolSlug.split("_").slice(1).join(" ").toLowerCase();
}

function matchesSearch(query, text) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return text.toLowerCase().includes(needle);
}

export function ComposioWaitlistActions({
  waitListId,
  workspaceId,
  canManage,
  composioConfigured = true,
  emailInfo = null,
  initialNotifications = [],
  initialWebhooks = null,
  initialData = { connections: [], actions: [] },
  initialOpenToolkit = null,
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [connections, setConnections] = useState(initialData.connections || []);
  const [actions, setActions] = useState(initialData.actions || []);
  const [open, setOpen] = useState(false);
  const [webhooksOpen, setWebhooksOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [connectionId, setConnectionId] = useState("");
  const [trigger, setTrigger] = useState(TRIGGERS[0][0]);
  const [tools, setTools] = useState([]);
  const [toolSlug, setToolSlug] = useState("");
  const [argumentsText, setArgumentsText] = useState("{}");
  const [argumentsDirty, setArgumentsDirty] = useState(false);
  const [loadingTools, setLoadingTools] = useState(false);
  const [busy, setBusy] = useState(false);
  const [connectingSlug, setConnectingSlug] = useState("");
  const [error, setError] = useState("");
  const [selectedActionId, setSelectedActionId] = useState("");
  const openedToolkitRef = useRef("");

  const activeConnection = useMemo(
    () => connections.find((connection) => connection.id === connectionId),
    [connectionId, connections],
  );
  const activePreset = FEATURED_COMPOSIO_BY_SLUG.get(activeConnection?.toolkitSlug || "");
  const activeConnectionActions = useMemo(
    () => actions.filter((action) => action.connectionId === connectionId),
    [actions, connectionId],
  );
  const selectedTool = tools.find((tool) => tool.slug === toolSlug);
  const existingAction = actions.find((action) => action.id === selectedActionId);

  const quickConnectSlugs = useMemo(
    () => new Set(QUICK_CONNECT_COMPOSIO_TOOLKITS.map((item) => item.slug)),
    [],
  );
  const extraConnections = useMemo(
    () => connections.filter((item) => !quickConnectSlugs.has(item.toolkitSlug)),
    [connections, quickConnectSlugs],
  );

  useEffect(() => {
    if (!initialOpenToolkit || openedToolkitRef.current === initialOpenToolkit) return;
    const connection = connections.find((item) => item.toolkitSlug === initialOpenToolkit);
    if (!connection) return;
    openedToolkitRef.current = initialOpenToolkit;
    setConnectionId(connection.id);
    setTrigger(TRIGGERS[0][0]);
    setToolSlug("");
    setArgumentsText("{}");
    setArgumentsDirty(false);
    setSelectedActionId("");
    setError("");
    setOpen(true);
    router.replace(`/waitlists/${encodeURIComponent(waitListId)}/settings?section=integrations`, {
      scroll: false,
    });
  }, [connections, initialOpenToolkit, router, waitListId]);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(apiPath(waitListId), { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(messageFrom(body, "Could not load waitlist integrations."));
      setConnections(body.data?.connections || []);
      setActions(body.data?.actions || []);
    } catch (loadError) {
      toast.error(loadError.message || "Could not load waitlist integrations.");
    }
  }, [waitListId]);

  useEffect(() => {
    if (!connectionId) {
      setTools([]);
      return;
    }
    let active = true;
    setLoadingTools(true);
    setError("");
    const query = new URLSearchParams({
      toolkit: connections.find((connection) => connection.id === connectionId)?.toolkitSlug || "",
      workspaceId,
    });
    fetch(`/api/settings/integrations/composio/tools?${query}`, { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(messageFrom(body, "Could not load app actions."));
        return body.data || [];
      })
      .then((data) => {
        if (!active) return;
        setTools(data);
        if (!data.some((tool) => tool.slug === toolSlug)) {
          const initial = data[0];
          setToolSlug(initial?.slug || "");
          if (initial && !selectedActionId && !argumentsDirty) {
            setArgumentsText(
              JSON.stringify(scaffoldToolArguments(initial.inputParameters), null, 2),
            );
          }
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Could not load app actions.");
      })
      .finally(() => {
        if (active) setLoadingTools(false);
      });
    return () => {
      active = false;
    };
  }, [argumentsDirty, connectionId, connections, selectedActionId, toolSlug, workspaceId]);

  async function startOAuthConnect(toolkitSlug) {
    if (!canManage) return;
    if (!composioConfigured) {
      toast.error("Configure COMPOSIO_API_KEY on this deployment to enable OAuth connections.");
      return;
    }
    setConnectingSlug(toolkitSlug);
    setError("");
    try {
      const response = await fetch(
        `/api/settings/integrations/composio/authorize?workspaceId=${encodeURIComponent(workspaceId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toolkitSlug, returnWaitlistId: waitListId }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(messageFrom(data, "Could not start the connection."));
      window.location.assign(data.redirectUrl);
    } catch (connectError) {
      toast.error(connectError.message || "Could not start the connection.");
      setConnectingSlug("");
    }
  }

  function openConnectionDrawer(connection) {
    setConnectionId(connection.id);
    setTrigger(TRIGGERS[0][0]);
    setToolSlug("");
    setArgumentsText("{}");
    setArgumentsDirty(false);
    setSelectedActionId("");
    setError("");
    setOpen(true);
  }

  function startEdit(action) {
    setSelectedActionId(action.id);
    setConnectionId(action.connectionId);
    setTrigger(action.trigger);
    setToolSlug(action.toolSlug);
    setArgumentsText(JSON.stringify(action.arguments || {}, null, 2));
    setArgumentsDirty(true);
    setError("");
    setOpen(true);
  }

  function selectTool(nextSlug) {
    setToolSlug(nextSlug);
    const matched = tools.find((item) => item.slug === nextSlug);
    if (matched && !argumentsDirty) {
      setArgumentsText(JSON.stringify(scaffoldToolArguments(matched.inputParameters), null, 2));
    }
  }

  async function copyToken(token) {
    const wrapped = `{{${token}}}`;
    try {
      await navigator.clipboard.writeText(wrapped);
      toast.success(`Copied ${wrapped}`);
    } catch {
      toast.error("Copy is unavailable in this browser.");
    }
  }

  async function saveAction(event) {
    event.preventDefault();
    if (!activeConnection || !toolSlug) return;
    let actionArguments;
    try {
      actionArguments = JSON.parse(argumentsText);
      if (!actionArguments || typeof actionArguments !== "object" || Array.isArray(actionArguments))
        throw new Error("Inputs must be a JSON object.");
    } catch (parseError) {
      setError(parseError.message || "Enter valid JSON inputs.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const currentAction = actions.find(
        (action) =>
          action.connectionId === activeConnection.id &&
          action.trigger === trigger &&
          action.toolSlug === toolSlug,
      );
      const response = await fetch(apiPath(waitListId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          connectionId: activeConnection.id,
          trigger,
          toolSlug,
          arguments: actionArguments,
          enabled: (existingAction || currentAction)?.enabled === true,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(messageFrom(body, "Could not save this action."));
      toast.success("Waitlist action saved.");
      setSelectedActionId("");
      setArgumentsDirty(false);
      await refresh();
    } catch (saveError) {
      setError(saveError.message || "Could not save this action.");
    } finally {
      setBusy(false);
    }
  }

  async function setEnabled(action, enabled) {
    if (
      enabled &&
      !window.confirm(
        "Enable this automatic action? It will run for every matching waitlist event until you pause or remove it.",
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(apiPath(waitListId), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actionId: action.id, enabled }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(messageFrom(body, "Could not update this action."));
      await refresh();
    } catch (updateError) {
      setError(updateError.message || "Could not update this action.");
    } finally {
      setBusy(false);
    }
  }

  async function removeAction(action) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(apiPath(waitListId), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actionId: action.id }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(messageFrom(body, "Could not remove this action."));
      toast.success("Waitlist action removed.");
      await refresh();
    } catch (removeError) {
      setError(removeError.message || "Could not remove this action.");
    } finally {
      setBusy(false);
    }
  }

  const webhookCount = initialWebhooks?.data?.length || 0;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="w-full max-w-sm">
          <Input
            type="search"
            name="waitlist-integration-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search integrations…"
            aria-label="Search integrations"
          />
        </div>
        <Button
          variant="ghost"
          nativeButton={false}
          render={
            <Link
              href={`/settings?section=integrations&workspaceId=${encodeURIComponent(workspaceId)}&returnWaitlistId=${encodeURIComponent(waitListId)}`}
            />
          }
        >
          Workspace connections
        </Button>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {CHAT_CHANNELS.map((meta) => {
          if (!matchesSearch(search, `${meta.name} ${meta.description} chat notification alert`)) {
            return null;
          }
          return (
            <ChatChannelCard
              key={meta.provider}
              waitListId={waitListId}
              meta={meta}
              canManage={canManage}
              initialRecord={
                initialNotifications.find((channel) => channel.provider === meta.provider) || null
              }
            />
          );
        })}

        {matchesSearch(search, "Webhooks HTTP signed event delivery zapier endpoint") ? (
          <Sheet open={webhooksOpen} onOpenChange={setWebhooksOpen}>
            <IntegrationGridCard
              name="Webhooks"
              description={
                webhookCount
                  ? `${webhookCount} signed HTTPS endpoint${webhookCount === 1 ? "" : "s"} configured for this waitlist.`
                  : "Send signed signup, referral, and milestone events to an HTTPS endpoint."
              }
              logo="/integrations/webhooks.svg"
              status={webhookCount ? `${webhookCount} active` : null}
              statusTone={webhookCount ? "connected" : "neutral"}
              action={
                <SheetTrigger render={<Button variant="outline" size="sm" />}>
                  {webhookCount ? "Manage" : canManage ? "Connect" : "View"}
                </SheetTrigger>
              }
            />
            <SheetContent className="sm:max-w-lg">
              <SheetHeader>
                <SheetTitle>Webhooks</SheetTitle>
                <SheetDescription>
                  Receive signed HTTP events for signups, email verifications, referrals, and
                  milestones.
                </SheetDescription>
              </SheetHeader>
              <div className="overflow-y-auto px-6 pb-6">
                <WebhookSettings
                  waitListId={waitListId}
                  canManage={canManage}
                  initialData={initialWebhooks}
                />
              </div>
            </SheetContent>
          </Sheet>
        ) : null}

        {emailInfo &&
        matchesSearch(
          search,
          `Email delivery sender ${emailInfo.title} ${emailInfo.detail} resend cloudflare postmark sendgrid brevo`,
        ) ? (
          <Sheet open={emailOpen} onOpenChange={setEmailOpen}>
            <IntegrationGridCard
              name="Email sender"
              description={emailInfo.detail}
              logo={emailInfo.logo || "/integrations/resend.svg"}
              status={emailInfo.connected ? "Connected" : null}
              statusTone={emailInfo.connected ? "connected" : "neutral"}
              action={
                <SheetTrigger render={<Button variant="outline" size="sm" />}>
                  {emailInfo.connected ? "Manage" : "Connect"}
                </SheetTrigger>
              }
            />
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Email sender</SheetTitle>
                <SheetDescription>
                  Waitlists inherit your workspace email connection automatically unless a
                  waitlist-specific sender override is configured.
                </SheetDescription>
              </SheetHeader>
              <div className="grid gap-4 px-6 pb-6">
                <div className="rounded-lg border border-product-border-subtle bg-product-bg-inset p-4">
                  <p className="m-0 text-sm font-medium text-product-text-primary">
                    {emailInfo.title}
                  </p>
                  <p className="mt-1 mb-0 text-xs leading-relaxed text-product-text-secondary">
                    {emailInfo.detail}
                  </p>
                </div>
                <Button
                  variant="outline"
                  nativeButton={false}
                  className="justify-self-start"
                  render={
                    <Link
                      href={`/settings?section=integrations&workspaceId=${encodeURIComponent(workspaceId)}&returnWaitlistId=${encodeURIComponent(waitListId)}`}
                    />
                  }
                >
                  Open workspace connections
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        ) : null}

        {QUICK_CONNECT_COMPOSIO_TOOLKITS.map((preset) => {
          if (!matchesSearch(search, `${preset.name} ${preset.description} ${preset.categoryName}`))
            return null;
          const connection = connections.find((item) => item.toolkitSlug === preset.slug);
          const appActions = connection
            ? actions.filter((action) => action.connectionId === connection.id)
            : [];
          return (
            <IntegrationGridCard
              key={preset.slug}
              name={preset.name}
              description={
                appActions.length
                  ? `${appActions.length} waitlist action${appActions.length === 1 ? "" : "s"} · ${preset.description}`
                  : preset.description
              }
              logo={preset.logo}
              status={
                appActions.length
                  ? `${appActions.length} action${appActions.length === 1 ? "" : "s"}`
                  : connection
                    ? "Connected"
                    : null
              }
              statusTone={connection ? "connected" : "neutral"}
              action={
                connection ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openConnectionDrawer(connection)}
                  >
                    {appActions.length ? "Manage" : "Configure"}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!canManage || Boolean(connectingSlug)}
                    onClick={() => startOAuthConnect(preset.slug)}
                  >
                    {connectingSlug === preset.slug ? "Connecting…" : "Connect"}
                  </Button>
                )
              }
            />
          );
        })}

        {extraConnections.map((connection) => {
          const preset = FEATURED_COMPOSIO_BY_SLUG.get(connection.toolkitSlug);
          const label = preset?.name || connection.accountLabel || connection.toolkitSlug;
          if (!matchesSearch(search, `${label} ${connection.toolkitSlug}`)) return null;
          const appActions = actions.filter((action) => action.connectionId === connection.id);
          return (
            <IntegrationGridCard
              key={connection.id}
              name={label}
              description={
                appActions.length
                  ? `${appActions.length} waitlist action${appActions.length === 1 ? "" : "s"} configured.`
                  : "Connected in workspace · configure an action for this waitlist."
              }
              logo={preset?.logo || null}
              status={
                appActions.length
                  ? `${appActions.length} action${appActions.length === 1 ? "" : "s"}`
                  : "Connected"
              }
              statusTone="connected"
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openConnectionDrawer(connection)}
                >
                  {appActions.length ? "Manage" : "Configure"}
                </Button>
              }
            />
          );
        })}
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>
              {activePreset?.name || activeConnection?.toolkitSlug || "Integration"}
            </SheetTitle>
            <SheetDescription>
              Choose when this waitlist triggers an action. Actions stay paused until you enable
              them; destructive actions are filtered out.
            </SheetDescription>
          </SheetHeader>
          <div className="grid gap-5 overflow-y-auto px-6 pb-6">
            {activeConnectionActions.length ? (
              <div className="grid gap-2.5">
                <p className="m-0 text-xs font-medium text-product-text-secondary">
                  Configured actions
                </p>
                <ul className="m-0 grid list-none gap-2 p-0">
                  {activeConnectionActions.map((action) => (
                    <li
                      key={action.id}
                      className="grid gap-2 rounded-lg border border-product-border-subtle bg-product-bg-inset p-3"
                    >
                      <div className="min-w-0">
                        <p className="m-0 text-sm font-medium text-product-text-primary capitalize">
                          {prettyTool(action.toolSlug)}
                        </p>
                        <p className="m-0 text-xs text-product-text-secondary">
                          {formatTrigger(action.trigger)}
                          {action.lastRunAt
                            ? ` · Last run ${new Date(action.lastRunAt).toLocaleString()}`
                            : ""}
                          {action.lastErrorCode ? ` · ${action.lastErrorCode}` : ""}
                        </p>
                      </div>
                      {canManage ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            aria-pressed={action.enabled}
                            disabled={busy}
                            onClick={() => setEnabled(action, !action.enabled)}
                          >
                            {action.enabled ? "Enabled" : "Paused"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => startEdit(action)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => removeAction(action)}
                          >
                            Remove
                          </Button>
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <form
              className="grid gap-4 border-t border-product-border-subtle pt-4"
              onSubmit={saveAction}
            >
              <p className="m-0 text-xs font-medium text-product-text-secondary">
                {existingAction ? "Edit action" : "Add action"}
              </p>
              {error ? (
                <p role="alert" className="m-0 text-sm text-product-danger-text">
                  {error}
                </p>
              ) : null}
              <label className="grid gap-1.5 text-sm font-medium" htmlFor="composio-trigger">
                When this happens
                <select
                  id="composio-trigger"
                  name="composio-trigger"
                  className="h-9 rounded-lg border border-product-border-subtle bg-product-bg-surface px-2.5 font-normal"
                  value={trigger}
                  onChange={(event) => setTrigger(event.target.value)}
                  disabled={busy}
                >
                  {TRIGGERS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-medium" htmlFor="composio-tool">
                Do this
                <select
                  id="composio-tool"
                  name="composio-tool"
                  className="h-9 rounded-lg border border-product-border-subtle bg-product-bg-surface px-2.5 font-normal capitalize"
                  value={toolSlug}
                  onChange={(event) => selectTool(event.target.value)}
                  disabled={busy || loadingTools || tools.length === 0}
                  required
                >
                  {tools.map((tool) => (
                    <option key={tool.slug} value={tool.slug}>
                      {tool.name}
                    </option>
                  ))}
                </select>
              </label>

              {loadingTools ? (
                <p
                  className="flex items-center gap-2 text-sm text-product-text-secondary"
                  role="status"
                >
                  <HugeiconsIcon
                    icon={Loading03Icon}
                    className="animate-spin motion-reduce:animate-none"
                    size={16}
                    aria-hidden="true"
                  />
                  Loading available actions…
                </p>
              ) : null}
              {selectedTool?.description ? (
                <p className="m-0 text-xs leading-relaxed text-product-text-secondary">
                  {selectedTool.description}
                </p>
              ) : null}

              <label className="grid gap-1.5 text-sm font-medium" htmlFor="composio-arguments">
                Action inputs (JSON)
                <textarea
                  id="composio-arguments"
                  name="composio-arguments"
                  className="min-h-36 w-full resize-y rounded-lg border border-product-border-subtle bg-product-bg-surface p-3 font-mono text-xs leading-relaxed text-product-text-primary outline-none focus-visible:ring-2 focus-visible:ring-product-focus"
                  value={argumentsText}
                  onChange={(event) => {
                    setArgumentsText(event.target.value);
                    setArgumentsDirty(true);
                  }}
                  spellCheck="false"
                  disabled={busy}
                  aria-describedby="composio-argument-help"
                />
              </label>
              <div id="composio-argument-help" className="grid gap-2">
                <p className="m-0 text-xs text-product-text-secondary">
                  Required action fields:{" "}
                  {(selectedTool?.inputParameters?.required || []).join(", ") || "none"}
                </p>
                <p className="m-0 text-xs text-product-text-secondary">
                  Click a Waitlyze variable to copy:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {COMPOSIO_TEMPLATE_TOKENS.map(([token, label]) => (
                    <button
                      key={token}
                      type="button"
                      title={label}
                      onClick={() => copyToken(token)}
                      className="rounded-md border border-product-border-subtle bg-product-bg-inset px-2 py-1 font-mono text-xs text-product-text-primary hover:bg-product-bg-surface"
                    >
                      {`{{${token}}}`}
                    </button>
                  ))}
                </div>
              </div>

              {canManage ? (
                <Button type="submit" disabled={busy || loadingTools || !toolSlug}>
                  {busy ? "Saving…" : "Save action"}
                </Button>
              ) : null}
            </form>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
