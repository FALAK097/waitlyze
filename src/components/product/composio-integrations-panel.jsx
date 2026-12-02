"use client";

import { Loading03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  COMPOSIO_TEMPLATE_TOKENS,
  FEATURED_COMPOSIO_BY_SLUG,
  scaffoldToolArguments,
} from "@/lib/integrations/composio-presets.mjs";

import { IntegrationGridCard } from "./integration-grid-card";

const TRIGGERS = [
  ["VERIFIED_SIGNUP", "Subscriber confirms email"],
  ["MILESTONE_COUNTS", "Signup milestone reached"],
  ["REWARD_TIER_UNLOCKED", "Referral reward unlocked"],
];

function requestError(data, fallback) {
  return typeof data?.error === "string" ? data.error : fallback;
}

function formatTrigger(trigger) {
  return TRIGGERS.find(([value]) => value === trigger)?.[1] || trigger;
}

function prettyTool(toolSlug) {
  return toolSlug.split("_").slice(1).join(" ").toLowerCase();
}

export function ComposioIntegrationsPanel({
  workspaceId,
  waitlists = [],
  canManage,
  search = "",
  returnContext = null,
}) {
  const router = useRouter();
  const [toolkits, setToolkits] = useState([]);
  const [actions, setActions] = useState([]);
  const [workspaceConnections, setWorkspaceConnections] = useState([]);
  const [configured, setConfigured] = useState(true);
  const [nextCursor, setNextCursor] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyToolkit, setBusyToolkit] = useState("");
  const [error, setError] = useState("");
  const [openToolkit, setOpenToolkit] = useState(() => returnContext?.toolkitSlug || "");
  const [disconnectId, setDisconnectId] = useState("");
  const [disconnecting, setDisconnecting] = useState("");
  const [pendingRetryReturn, setPendingRetryReturn] = useState(null);
  const [verificationError, setVerificationError] = useState("");
  const [retryingVerification, setRetryingVerification] = useState(false);

  const [selectedConnectionId, setSelectedConnectionId] = useState("");
  const [editingActionId, setEditingActionId] = useState("");
  const [appliesToWaitlistId, setAppliesToWaitlistId] = useState("");
  const [trigger, setTrigger] = useState(TRIGGERS[0][0]);
  const [tools, setTools] = useState([]);
  const [toolSlug, setToolSlug] = useState("");
  const [argumentsText, setArgumentsText] = useState("{}");
  const [argumentsDirty, setArgumentsDirty] = useState(false);
  const [loadingTools, setLoadingTools] = useState(false);
  const [savingAction, setSavingAction] = useState(false);
  const [actionError, setActionError] = useState("");

  const handledReturn = useRef("");
  const editingActionIdRef = useRef("");
  const toolSlugRef = useRef("");
  const argumentsDirtyRef = useRef(false);

  useEffect(() => {
    editingActionIdRef.current = editingActionId;
    toolSlugRef.current = toolSlug;
    argumentsDirtyRef.current = argumentsDirty;
  }, [argumentsDirty, editingActionId, toolSlug]);

  const waitlistNameById = useMemo(
    () => new Map(waitlists.map((item) => [item.id, item.name || "Untitled waitlist"])),
    [waitlists],
  );

  const actionsByConnectionId = useMemo(() => {
    const map = new Map();
    for (const action of actions) {
      if (!map.has(action.connectionId)) map.set(action.connectionId, []);
      map.get(action.connectionId).push(action);
    }
    return map;
  }, [actions]);

  const loadCatalog = useCallback(
    async ({ cursor = "", append = false, signal } = {}) => {
      setLoading(true);
      if (!append) setError("");
      try {
        const query = new URLSearchParams({ workspaceId });
        if (search.trim()) query.set("q", search.trim());
        if (cursor) query.set("cursor", cursor);
        const response = await fetch(`/api/settings/integrations/composio/catalog?${query}`, {
          cache: "no-store",
          signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(requestError(data, "Could not load integrations."));
        const results = Array.isArray(data.data) ? data.data : [];
        setToolkits((previous) => (append ? [...previous, ...results] : results));
        setConfigured(data.configured !== false);
        setNextCursor(typeof data.nextCursor === "string" ? data.nextCursor : "");
      } catch (loadError) {
        if (signal?.aborted) return;
        setError(loadError.message || "Could not load integrations.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [search, workspaceId],
  );

  const loadActions = useCallback(
    async ({ signal } = {}) => {
      try {
        const response = await fetch(
          `/api/settings/integrations/composio/actions?workspaceId=${encodeURIComponent(workspaceId)}`,
          { cache: "no-store", signal },
        );
        const body = await response.json();
        if (!response.ok) return;
        setWorkspaceConnections(Array.isArray(body.data?.connections) ? body.data.connections : []);
        setActions(Array.isArray(body.data?.actions) ? body.data.actions : []);
      } catch {
        // Initial action count stays best-effort if interrupted.
      }
    },
    [workspaceId],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => loadCatalog({ signal: controller.signal }), search ? 200 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadCatalog, search]);

  useEffect(() => {
    const controller = new AbortController();
    loadActions({ signal: controller.signal });
    return () => controller.abort();
  }, [loadActions]);

  const activeToolkit = useMemo(() => {
    if (!openToolkit) return null;
    const found = toolkits.find((item) => item.slug === openToolkit);
    if (found) return found;
    const preset = FEATURED_COMPOSIO_BY_SLUG.get(openToolkit);
    return {
      slug: openToolkit,
      name: preset?.name || openToolkit,
      description: preset?.description || "",
      connections: workspaceConnections.filter((item) => item.toolkitSlug === openToolkit),
    };
  }, [openToolkit, toolkits, workspaceConnections]);

  const selectedConnections = useMemo(() => activeToolkit?.connections || [], [activeToolkit]);
  const selectedConnectionIds = useMemo(
    () => new Set(selectedConnections.map((item) => item.id)),
    [selectedConnections],
  );
  const activeToolkitActions = useMemo(
    () => actions.filter((action) => selectedConnectionIds.has(action.connectionId)),
    [actions, selectedConnectionIds],
  );
  const effectiveConnectionId = useMemo(() => {
    if (selectedConnectionId && selectedConnectionIds.has(selectedConnectionId)) {
      return selectedConnectionId;
    }
    return selectedConnections[0]?.id || "";
  }, [selectedConnectionId, selectedConnectionIds, selectedConnections]);

  const selectedTool = useMemo(
    () => tools.find((item) => item.slug === toolSlug) || null,
    [toolSlug, tools],
  );
  const existingAction = useMemo(
    () => actions.find((item) => item.id === editingActionId) || null,
    [actions, editingActionId],
  );
  const missingEditingTool = Boolean(
    editingActionId && toolSlug && !tools.some((item) => item.slug === toolSlug),
  );

  const cleanSettingsUrl = useCallback(
    () => `/settings?section=integrations&workspaceId=${encodeURIComponent(workspaceId)}`,
    [workspaceId],
  );

  const submitCompletion = useCallback(
    async ({ attemptId, toolkitSlug, accountId }) => {
      const response = await fetch(
        `/api/settings/integrations/composio/complete?workspaceId=${encodeURIComponent(workspaceId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId,
            toolkitSlug,
            connectedAccountId: accountId,
          }),
        },
      );
      const data = await response.json();
      return { response, data };
    },
    [workspaceId],
  );

  useEffect(() => {
    if (!returnContext?.attemptId || !returnContext?.toolkitSlug) return;
    const key = `${returnContext.attemptId}:${returnContext.status}:${returnContext.accountId || ""}`;
    if (handledReturn.current === key) return;
    handledReturn.current = key;
    let active = true;

    async function finishConnection() {
      if (returnContext.status !== "success" || !returnContext.accountId) {
        toast.error("Connection was not completed. You can try connecting again.");
        await fetch(
          `/api/settings/integrations/composio/complete?workspaceId=${encodeURIComponent(workspaceId)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              attemptId: returnContext.attemptId,
              toolkitSlug: returnContext.toolkitSlug,
              status: "failed",
            }),
          },
        ).catch(() => null);
        if (!active) return;
        router.replace(cleanSettingsUrl(), { scroll: false });
        return;
      }

      try {
        const { response, data } = await submitCompletion({
          attemptId: returnContext.attemptId,
          toolkitSlug: returnContext.toolkitSlug,
          accountId: returnContext.accountId,
        });
        if (!active) return;
        if (response.status === 409) {
          setPendingRetryReturn({
            attemptId: returnContext.attemptId,
            toolkitSlug: returnContext.toolkitSlug,
            accountId: returnContext.accountId,
          });
          setVerificationError(
            requestError(data, "The provider is still confirming your account. Retry in a moment."),
          );
          return;
        }
        if (!response.ok) {
          throw new Error(requestError(data, "Could not verify the connection."));
        }
        setPendingRetryReturn(null);
        setVerificationError("");
        setLoadingTools(true);
        toast.success("Integration connected.");
        await Promise.all([loadCatalog(), loadActions()]);
        if (!active) return;
        router.replace(cleanSettingsUrl(), { scroll: false });
      } catch (completionError) {
        if (!active) return;
        toast.error(completionError.message || "Could not verify the connection.");
        router.replace(cleanSettingsUrl(), { scroll: false });
      }
    }

    finishConnection();
    return () => {
      active = false;
    };
  }, [
    cleanSettingsUrl,
    loadActions,
    loadCatalog,
    returnContext,
    router,
    submitCompletion,
    workspaceId,
  ]);

  const hasActiveConnectionInDrawer = Boolean(
    openToolkit && selectedConnections.some((item) => item.status === "ACTIVE"),
  );

  useEffect(() => {
    if (!openToolkit || !hasActiveConnectionInDrawer) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ toolkit: openToolkit, workspaceId });

    fetch(`/api/settings/integrations/composio/tools?${query}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(requestError(body, "Could not load app actions."));
        return Array.isArray(body.data) ? body.data : [];
      })
      .then((loadedTools) => {
        if (controller.signal.aborted) return;
        setTools(loadedTools);
        setLoadingTools(false);
        const currentSlug = toolSlugRef.current;
        const isEditing = Boolean(editingActionIdRef.current);
        if (isEditing && currentSlug) {
          return;
        }
        if (!loadedTools.some((item) => item.slug === currentSlug)) {
          const initial = loadedTools[0];
          setToolSlug(initial?.slug || "");
          if (initial && !argumentsDirtyRef.current) {
            setArgumentsText(
              JSON.stringify(scaffoldToolArguments(initial.inputParameters), null, 2),
            );
          }
        }
      })
      .catch((loadError) => {
        if (controller.signal.aborted) return;
        setLoadingTools(false);
        setActionError(loadError.message || "Could not load app actions.");
      });

    return () => controller.abort();
  }, [hasActiveConnectionInDrawer, openToolkit, workspaceId]);

  function resetAutomationForm(nextConnectionId = "") {
    setSelectedConnectionId(nextConnectionId);
    setEditingActionId("");
    setAppliesToWaitlistId("");
    setTrigger(TRIGGERS[0][0]);
    setToolSlug("");
    setArgumentsText("{}");
    setArgumentsDirty(false);
    setActionError("");
  }

  function openToolkitDrawer(toolkitSlug) {
    const matchedToolkit = toolkits.find((item) => item.slug === toolkitSlug);
    const hasActive = Boolean(
      matchedToolkit?.connections?.some((item) => item.status === "ACTIVE"),
    );
    setOpenToolkit(toolkitSlug);
    setDisconnectId("");
    setError("");
    setTools([]);
    setLoadingTools(hasActive);
    resetAutomationForm(matchedToolkit?.connections?.[0]?.id || "");
  }

  function handleDrawerOpenChange(nextOpen) {
    if (nextOpen) return;
    setOpenToolkit("");
    setDisconnectId("");
    setTools([]);
    setLoadingTools(false);
    resetAutomationForm("");
  }

  async function retryVerification() {
    if (!pendingRetryReturn) return;
    setRetryingVerification(true);
    setVerificationError("");
    try {
      const { response, data } = await submitCompletion(pendingRetryReturn);
      if (response.status === 409) {
        setVerificationError(
          requestError(
            data,
            "The provider has not confirmed your connection yet. Try again shortly.",
          ),
        );
        return;
      }
      if (!response.ok) {
        throw new Error(requestError(data, "Could not verify the connection."));
      }
      setPendingRetryReturn(null);
      setVerificationError("");
      setLoadingTools(true);
      toast.success("Integration connected.");
      await Promise.all([loadCatalog(), loadActions()]);
      router.replace(cleanSettingsUrl(), { scroll: false });
    } catch (retryError) {
      setVerificationError(retryError.message || "Could not verify the connection.");
    } finally {
      setRetryingVerification(false);
    }
  }

  function dismissRetryVerification() {
    setPendingRetryReturn(null);
    setVerificationError("");
    router.replace(cleanSettingsUrl(), { scroll: false });
  }

  async function connectToolkit(toolkit) {
    if (!canManage) return;
    if (!configured) {
      toast.error(
        "Configure COMPOSIO_API_KEY on this deployment to connect apps through Composio.",
      );
      return;
    }
    setBusyToolkit(toolkit.slug);
    setError("");
    try {
      const response = await fetch(
        `/api/settings/integrations/composio/authorize?workspaceId=${encodeURIComponent(workspaceId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toolkitSlug: toolkit.slug }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(requestError(data, "Could not start the connection."));
      window.location.assign(data.redirectUrl);
    } catch (connectError) {
      toast.error(connectError.message || "Could not start the connection.");
      setBusyToolkit("");
    }
  }

  async function disconnect(connection) {
    setDisconnecting(connection.id);
    setError("");
    try {
      const response = await fetch(
        `/api/settings/integrations/composio?workspaceId=${encodeURIComponent(workspaceId)}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ connectionId: connection.id }),
        },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(requestError(data, "Could not disconnect the integration."));
      toast.success("Integration disconnected.");
      setDisconnectId("");
      await Promise.all([loadCatalog(), loadActions()]);
    } catch (disconnectError) {
      setError(disconnectError.message || "Could not disconnect the integration.");
    } finally {
      setDisconnecting("");
    }
  }

  function startEditAction(action) {
    setEditingActionId(action.id);
    setSelectedConnectionId(action.connectionId);
    setAppliesToWaitlistId(action.waitListId || "");
    setTrigger(action.trigger);
    setToolSlug(action.toolSlug);
    setArgumentsText(JSON.stringify(action.arguments || {}, null, 2));
    setArgumentsDirty(true);
    setActionError("");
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
    if (!effectiveConnectionId || !toolSlug) return;
    let actionArguments;
    try {
      actionArguments = JSON.parse(argumentsText);
      if (!actionArguments || typeof actionArguments !== "object" || Array.isArray(actionArguments))
        throw new Error("Inputs must be a JSON object.");
    } catch (parseError) {
      setActionError(parseError.message || "Enter valid JSON inputs.");
      return;
    }

    setSavingAction(true);
    setActionError("");
    try {
      const isEditing = Boolean(editingActionId);
      const response = await fetch(
        `/api/settings/integrations/composio/actions?workspaceId=${encodeURIComponent(workspaceId)}`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isEditing
              ? {
                  actionId: editingActionId,
                  connectionId: effectiveConnectionId,
                  waitListId: appliesToWaitlistId || null,
                  trigger,
                  toolSlug,
                  arguments: actionArguments,
                }
              : {
                  connectionId: effectiveConnectionId,
                  waitListId: appliesToWaitlistId || null,
                  trigger,
                  toolSlug,
                  arguments: actionArguments,
                },
          ),
        },
      );
      const body = await response.json();
      if (!response.ok) throw new Error(requestError(body, "Could not save this automation."));
      toast.success(isEditing ? "Automation updated." : "Automation saved (paused by default).");
      resetAutomationForm(effectiveConnectionId);
      const fallbackFirst = tools[0];
      if (fallbackFirst) {
        setToolSlug(fallbackFirst.slug);
        setArgumentsText(
          JSON.stringify(scaffoldToolArguments(fallbackFirst.inputParameters), null, 2),
        );
      }
      await loadActions();
    } catch (saveError) {
      setActionError(saveError.message || "Could not save this automation.");
    } finally {
      setSavingAction(false);
    }
  }

  async function toggleActionEnabled(action, enabled) {
    if (
      enabled &&
      !window.confirm(
        "Enable this automatic action? It will run for every matching waitlist event until you pause or remove it.",
      )
    ) {
      return;
    }
    setSavingAction(true);
    setActionError("");
    try {
      const response = await fetch(
        `/api/settings/integrations/composio/actions?workspaceId=${encodeURIComponent(workspaceId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ actionId: action.id, enabled }),
        },
      );
      const body = await response.json();
      if (!response.ok) throw new Error(requestError(body, "Could not update this automation."));
      await loadActions();
    } catch (updateError) {
      setActionError(updateError.message || "Could not update this automation.");
    } finally {
      setSavingAction(false);
    }
  }

  async function removeAction(action) {
    setSavingAction(true);
    setActionError("");
    try {
      const response = await fetch(
        `/api/settings/integrations/composio/actions?workspaceId=${encodeURIComponent(workspaceId)}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ actionId: action.id }),
        },
      );
      const body = await response.json();
      if (!response.ok) throw new Error(requestError(body, "Could not remove this automation."));
      toast.success("Automation removed.");
      if (editingActionId === action.id) {
        resetAutomationForm(effectiveConnectionId);
      }
      await loadActions();
    } catch (removeError) {
      setActionError(removeError.message || "Could not remove this automation.");
    } finally {
      setSavingAction(false);
    }
  }

  return (
    <>
      {toolkits.map((toolkit) => {
        const connections = toolkit.connections || [];
        const connectedCount = connections.length;
        const connected = connectedCount > 0;
        const automationCount = connections.reduce(
          (sum, connection) => sum + (actionsByConnectionId.get(connection.id)?.length || 0),
          0,
        );
        return (
          <IntegrationGridCard
            key={toolkit.slug}
            name={toolkit.name}
            description={
              connected
                ? `${connectedCount} account${connectedCount === 1 ? "" : "s"} connected · ${toolkit.description || "Automate waitlist events across your waitlists."}`
                : toolkit.description ||
                  "Connect this app with Composio to automate waitlist events."
            }
            logo={toolkit.logo}
            status={
              automationCount > 0
                ? `${automationCount} automation${automationCount === 1 ? "" : "s"}`
                : connected
                  ? "Connected"
                  : null
            }
            statusTone={connected ? "connected" : "neutral"}
            action={
              connected ? (
                <Button variant="outline" size="sm" onClick={() => openToolkitDrawer(toolkit.slug)}>
                  Manage
                </Button>
              ) : toolkit.noAuth ? (
                <Button variant="ghost" size="sm" disabled>
                  No sign-in
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!canManage || Boolean(busyToolkit)}
                  onClick={() => connectToolkit(toolkit)}
                >
                  {busyToolkit === toolkit.slug ? "Connecting…" : "Connect"}
                </Button>
              )
            }
          />
        );
      })}

      {loading && !toolkits.length ? (
        <div
          className="col-span-full flex items-center gap-2 py-4 text-sm text-product-text-secondary"
          role="status"
        >
          <HugeiconsIcon
            icon={Loading03Icon}
            className="animate-spin motion-reduce:animate-none"
            size={16}
            aria-hidden="true"
          />
          Loading integrations…
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="col-span-full m-0 text-sm text-product-danger-text">
          {error}
        </p>
      ) : null}

      {!loading && nextCursor ? (
        <div className="col-span-full pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => loadCatalog({ cursor: nextCursor, append: true })}
          >
            Load more integrations
          </Button>
        </div>
      ) : null}

      <Sheet open={Boolean(openToolkit)} onOpenChange={handleDrawerOpenChange}>
        <SheetContent className="sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{activeToolkit?.name || "Integration"}</SheetTitle>
            <SheetDescription>
              Manage connected accounts and configure automations that run across all waitlists or a
              specific waitlist.
            </SheetDescription>
          </SheetHeader>
          <div className="grid gap-5 overflow-y-auto px-6 pb-6">
            {activeToolkit?.description ? (
              <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                {activeToolkit.description}
              </p>
            ) : null}

            {pendingRetryReturn && pendingRetryReturn.toolkitSlug === openToolkit ? (
              <div
                role="alert"
                className="grid gap-3 rounded-lg border border-product-border-subtle bg-product-bg-inset p-4"
              >
                <p className="m-0 text-sm text-product-danger-text">
                  {verificationError ||
                    "The provider has not confirmed your connection yet. Retry verification in a moment."}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={retryingVerification}
                    onClick={retryVerification}
                  >
                    {retryingVerification ? "Checking…" : "Retry verification"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={retryingVerification}
                    onClick={dismissRetryVerification}
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            ) : null}

            {selectedConnections.length > 0 ? (
              <div className="grid gap-3 border-t border-product-border-subtle pt-4">
                <p className="m-0 text-xs font-medium text-product-text-secondary">
                  Connected accounts
                </p>
                {selectedConnections.map((connection) => (
                  <div
                    key={connection.id}
                    className="grid gap-2 rounded-lg border border-product-border-subtle bg-product-bg-inset p-3"
                  >
                    <div>
                      <p className="m-0 text-sm font-medium text-product-text-primary">
                        {connection.accountLabel || activeToolkit?.name || "Connected account"}
                      </p>
                      <p className="mt-1 mb-0 text-xs text-product-text-secondary">
                        {connection.status === "ACTIVE" ? "Connected" : connection.status}
                      </p>
                    </div>
                    {canManage ? (
                      disconnectId === connection.id ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="m-0 basis-full text-sm text-product-text-secondary">
                            Disconnecting removes access and any automations using this account.
                          </p>
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={Boolean(disconnecting)}
                            onClick={() => disconnect(connection)}
                          >
                            {disconnecting === connection.id
                              ? "Disconnecting…"
                              : "Confirm disconnect"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={Boolean(disconnecting)}
                            onClick={() => setDisconnectId("")}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="justify-self-start"
                          disabled={Boolean(disconnecting)}
                          onClick={() => setDisconnectId(connection.id)}
                        >
                          Disconnect
                        </Button>
                      )
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}

            {activeToolkit && canManage && configured ? (
              <Button
                variant="outline"
                disabled={Boolean(busyToolkit)}
                onClick={() => connectToolkit(activeToolkit)}
              >
                {selectedConnections.length > 0 ? "Connect another account" : "Connect account"}
              </Button>
            ) : null}

            {activeToolkitActions.length > 0 ? (
              <div className="grid gap-2.5 border-t border-product-border-subtle pt-4">
                <p className="m-0 text-xs font-medium text-product-text-secondary">
                  Configured automations
                </p>
                <ul className="m-0 grid list-none gap-2 p-0">
                  {activeToolkitActions.map((action) => {
                    const scopeLabel = action.waitListId
                      ? waitlistNameById.get(action.waitListId) || "Selected waitlist"
                      : "All waitlists";
                    return (
                      <li
                        key={action.id}
                        className="grid gap-2 rounded-lg border border-product-border-subtle bg-product-bg-inset p-3"
                      >
                        <div className="min-w-0">
                          <p className="m-0 text-sm font-medium text-product-text-primary capitalize">
                            {prettyTool(action.toolSlug)}
                          </p>
                          <p className="m-0 text-xs text-product-text-secondary">
                            {scopeLabel} · {formatTrigger(action.trigger)}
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
                              disabled={savingAction}
                              onClick={() => toggleActionEnabled(action, !action.enabled)}
                            >
                              {action.enabled ? "Enabled" : "Paused"}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={savingAction}
                              onClick={() => startEditAction(action)}
                            >
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={savingAction}
                              onClick={() => removeAction(action)}
                            >
                              Remove
                            </Button>
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {canManage && selectedConnections.some((item) => item.status === "ACTIVE") ? (
              <form
                className="grid gap-4 border-t border-product-border-subtle pt-4"
                onSubmit={saveAction}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="m-0 text-xs font-medium text-product-text-secondary">
                    {existingAction ? "Edit automation" : "Add automation"}
                  </p>
                  {existingAction ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={savingAction}
                      onClick={() => resetAutomationForm(effectiveConnectionId)}
                    >
                      Cancel edit
                    </Button>
                  ) : null}
                </div>

                {actionError ? (
                  <p role="alert" className="m-0 text-sm text-product-danger-text">
                    {actionError}
                  </p>
                ) : null}

                {selectedConnections.length > 1 ? (
                  <label className="grid gap-1.5 text-sm font-medium" htmlFor="composio-account">
                    Account
                    <select
                      id="composio-account"
                      name="composio-account"
                      className="h-9 rounded-lg border border-product-border-subtle bg-product-bg-surface px-2.5 font-normal"
                      value={effectiveConnectionId}
                      onChange={(event) => setSelectedConnectionId(event.target.value)}
                      disabled={savingAction || Boolean(editingActionId)}
                    >
                      {selectedConnections.map((connection) => (
                        <option key={connection.id} value={connection.id}>
                          {connection.accountLabel || activeToolkit?.name || "Connected account"}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}

                <label className="grid gap-1.5 text-sm font-medium" htmlFor="composio-waitlist">
                  Applies to
                  <select
                    id="composio-waitlist"
                    name="composio-waitlist"
                    className="h-9 rounded-lg border border-product-border-subtle bg-product-bg-surface px-2.5 font-normal"
                    value={appliesToWaitlistId}
                    onChange={(event) => setAppliesToWaitlistId(event.target.value)}
                    disabled={savingAction}
                  >
                    <option value="">All waitlists</option>
                    {waitlists.map((waitlist) => (
                      <option key={waitlist.id} value={waitlist.id}>
                        {waitlist.name || "Untitled waitlist"}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1.5 text-sm font-medium" htmlFor="composio-trigger">
                  When this happens
                  <select
                    id="composio-trigger"
                    name="composio-trigger"
                    className="h-9 rounded-lg border border-product-border-subtle bg-product-bg-surface px-2.5 font-normal"
                    value={trigger}
                    onChange={(event) => setTrigger(event.target.value)}
                    disabled={savingAction}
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
                    disabled={
                      savingAction || loadingTools || (tools.length === 0 && !missingEditingTool)
                    }
                    required
                  >
                    {missingEditingTool ? (
                      <option value={toolSlug}>{`${prettyTool(toolSlug)} (unavailable)`}</option>
                    ) : null}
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
                    disabled={savingAction}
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

                <Button type="submit" disabled={savingAction || loadingTools || !toolSlug}>
                  {savingAction ? "Saving…" : existingAction ? "Save changes" : "Save automation"}
                </Button>
              </form>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
