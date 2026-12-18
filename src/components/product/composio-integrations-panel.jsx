"use client";

import { Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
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
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  isComposioToken,
  COMPOSIO_TEMPLATE_TOKENS,
  FEATURED_COMPOSIO_BY_SLUG,
  VISIBLE_COMPOSIO_TOOLKITS,
  scaffoldToolArguments,
} from "@/lib/integrations/composio-presets.mjs";

import { IntegrationGridCard } from "./integration-grid-card";
import {
  deliveryAdvice,
  DeliveryLog,
  ResponseMapping,
  SheetDestination,
  testDescription,
} from "./response-sync";

const TRIGGERS = [
  ["VERIFIED_SIGNUP", "Response or signup is verified"],
  ["MILESTONE_COUNTS", "Signup milestone reached"],
  ["REWARD_TIER_UNLOCKED", "Referral reward unlocked"],
];

const ALL_WAITLISTS_VALUE = "__all__";
const TOKEN_SCAN_RE = /\{\{\s*([^}]+?)\s*\}\}/g;
const INITIAL_TOOLKITS = VISIBLE_COMPOSIO_TOOLKITS.map((preset) => ({
  ...preset,
  categories: [{ slug: preset.categorySlug, name: preset.categoryName }],
  toolsCount: 0,
  noAuth: false,
  connections: [],
}));

function requestError(data, fallback) {
  return typeof data?.error === "string" ? data.error : fallback;
}

async function readJsonResponse(response, fallback) {
  const body = await response.text();
  if (!body.trim()) throw new Error(fallback);
  try {
    return JSON.parse(body);
  } catch {
    throw new Error(fallback);
  }
}

function formatTrigger(trigger) {
  return TRIGGERS.find(([value]) => value === trigger)?.[1] || trigger;
}

function isFailedAction(action) {
  return Boolean(
    action?.enabled &&
    action?.lastErrorCode &&
    action.lastErrorCode !== "SKIPPED_NO_MARKETING_CONSENT",
  );
}

function prettyTool(toolSlug) {
  return toolSlug.split("_").slice(1).join(" ").toLowerCase();
}

function compactToolkitSlug(slug) {
  return String(slug || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function validateArgumentsJson(argumentsText) {
  try {
    const parsed = JSON.parse(argumentsText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { valid: false, error: "Inputs must be a JSON object.", parsed: null };
    }
    const unknownTokens = new Set();
    const scanValue = (value) => {
      if (typeof value === "string") {
        for (const match of value.matchAll(TOKEN_SCAN_RE)) {
          const token = match[1].trim();
          if (!isComposioToken(token)) {
            unknownTokens.add(token);
          }
        }
      } else if (Array.isArray(value)) {
        for (const item of value) scanValue(item);
      } else if (value && typeof value === "object") {
        for (const item of Object.values(value)) scanValue(item);
      }
    };
    scanValue(parsed);
    if (unknownTokens.size > 0) {
      const formatted = Array.from(unknownTokens)
        .map((token) => `{{${token}}}`)
        .join(", ");
      return {
        valid: false,
        error: `Unsupported Waitlyze variable${unknownTokens.size === 1 ? "" : "s"}: ${formatted}.`,
        parsed: null,
      };
    }
    return { valid: true, error: "", parsed };
  } catch {
    return { valid: false, error: "Enter valid JSON inputs.", parsed: null };
  }
}

export function ComposioIntegrationsPanel({
  workspaceId,
  waitlists = [],
  waitlistsLoadError = false,
  canManage,
  search = "",
  returnContext = null,
}) {
  const router = useRouter();
  const requestedId = useSearchParams().get("projectId");
  const projectId = waitlists.find((item) => item.id === requestedId)?.id || "";
  const [advanced, setAdvanced] = useState(false);
  const [mapped, setMapped] = useState(false);
  const [toolkits, setToolkits] = useState(INITIAL_TOOLKITS);
  const [actions, setActions] = useState([]);
  const [workspaceConnections, setWorkspaceConnections] = useState([]);
  const [connectionsWorkspaceId, setConnectionsWorkspaceId] = useState("");
  const [configured, setConfigured] = useState(true);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogNextCursor, setCatalogNextCursor] = useState(null);
  const [loadingMoreCatalog, setLoadingMoreCatalog] = useState(false);
  const [busyToolkit, setBusyToolkit] = useState("");
  const [error, setError] = useState("");
  const [actionsRefreshError, setActionsRefreshError] = useState("");
  const [openToolkit, setOpenToolkit] = useState(() => returnContext?.toolkitSlug || "");
  const [disconnecting, setDisconnecting] = useState("");
  const [testingActionId, setTestingActionId] = useState("");
  const [pendingRetryReturn, setPendingRetryReturn] = useState(null);
  const [verificationError, setVerificationError] = useState("");
  const [retryingVerification, setRetryingVerification] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);

  const [selectedConnectionId, setSelectedConnectionId] = useState("");
  const [editingActionId, setEditingActionId] = useState("");
  const [appliesToWaitlistId, setAppliesToWaitlistId] = useState(projectId);
  const formSelected = waitlists.some(
    (item) => item.id === appliesToWaitlistId && item.kind === "FORM",
  );
  const hasMapping = ["googlesheets", "notion"].includes(openToolkit);
  const guided = hasMapping && Boolean(appliesToWaitlistId) && !advanced;
  const [trigger, setTrigger] = useState(TRIGGERS[0][0]);
  const [requiresMarketingConsent, setRequiresMarketingConsent] = useState(false);
  const [toolSearch, setToolSearch] = useState("");
  const [debouncedToolSearch, setDebouncedToolSearch] = useState("");
  const [toolsState, setToolsState] = useState({ key: "", items: [], error: "" });
  const [toolSlug, setToolSlug] = useState("");
  const [selectedToolMeta, setSelectedToolMeta] = useState(null);
  const [argumentsText, setArgumentsText] = useState("{}");
  const [argumentsDirty, setArgumentsDirty] = useState(false);
  const [savingAction, setSavingAction] = useState(false);
  const [actionError, setActionError] = useState("");

  const completionPromiseRef = useRef({ key: "", promise: null });
  const editingActionIdRef = useRef("");
  const toolSlugRef = useRef("");
  const argumentsDirtyRef = useRef(false);
  const catalogRequestIdRef = useRef(0);
  const actionsRequestIdRef = useRef(0);
  const actionsAbortRef = useRef(null);
  const drawerSessionRef = useRef(0);
  const activeSaveIdRef = useRef(0);
  const completionCallbacksRef = useRef(null);
  const searchRef = useRef(search.trim());

  useEffect(() => {
    searchRef.current = search.trim();
  }, [search]);

  useEffect(() => {
    editingActionIdRef.current = editingActionId;
    toolSlugRef.current = toolSlug;
    argumentsDirtyRef.current = argumentsDirty;
  }, [argumentsDirty, editingActionId, toolSlug]);

  useEffect(() => {
    const trimmed = toolSearch.trim();
    const timer = setTimeout(() => setDebouncedToolSearch(trimmed), trimmed ? 250 : 0);
    return () => clearTimeout(timer);
  }, [toolSearch]);

  const waitlistNameById = useMemo(
    () =>
      new Map(
        waitlists.map((item) => [
          item.id,
          (item.name || "Untitled project") + (item.kind === "FORM" ? " · Form" : " · Waitlist"),
        ]),
      ),
    [waitlists],
  );

  const actionsByConnectionId = useMemo(() => {
    const map = new Map();
    for (const action of actions) {
      if (projectId && action.waitListId && action.waitListId !== projectId) continue;
      if (!map.has(action.connectionId)) map.set(action.connectionId, []);
      map.get(action.connectionId).push(action);
    }
    return map;
  }, [actions, projectId]);

  const failingAutomations = useMemo(() => {
    const connectionToolkit = new Map();
    for (const toolkit of toolkits) {
      for (const connection of toolkit.connections || []) {
        if (connection?.id && toolkit.slug) connectionToolkit.set(connection.id, toolkit.slug);
      }
    }
    if (connectionsWorkspaceId === workspaceId) {
      for (const connection of workspaceConnections) {
        if (connection?.id && connection.toolkitSlug) {
          connectionToolkit.set(connection.id, connection.toolkitSlug);
        }
      }
    }
    const failing = [];
    for (const action of actions) {
      if (projectId && action.waitListId && action.waitListId !== projectId) continue;
      if (!isFailedAction(action)) continue;
      const toolkitSlug = connectionToolkit.get(action.connectionId);
      if (toolkitSlug) failing.push({ action, toolkitSlug });
    }
    return failing;
  }, [actions, connectionsWorkspaceId, projectId, toolkits, workspaceConnections, workspaceId]);

  const argumentsValidation = useMemo(() => validateArgumentsJson(argumentsText), [argumentsText]);

  const loadCatalog = useCallback(
    async ({ signal, cursor = "", append = false } = {}) => {
      const requestId = ++catalogRequestIdRef.current;
      const currentSearch = searchRef.current;
      const currentCatalogKey = `${workspaceId}:${currentSearch}`;
      if (append) setLoadingMoreCatalog(true);
      setError("");
      try {
        const query = new URLSearchParams({ workspaceId });
        if (currentSearch) query.set("q", currentSearch);
        if (cursor) query.set("cursor", cursor);
        const response = await fetch(`/api/settings/integrations/composio/catalog?${query}`, {
          cache: "no-store",
          signal,
        });
        const data = await readJsonResponse(
          response,
          "Could not load integrations. The server returned an empty or invalid response.",
        );
        if (
          signal?.aborted ||
          requestId !== catalogRequestIdRef.current ||
          currentSearch !== searchRef.current
        )
          return;
        if (!response.ok) throw new Error(requestError(data, "Could not load integrations."));
        const results = Array.isArray(data.data) ? data.data : [];
        setToolkits((current) => {
          if (!append) return results;
          const bySlug = new Map(current.map((item) => [item.slug, item]));
          for (const item of results) bySlug.set(item.slug, item);
          return Array.from(bySlug.values());
        });
        setCatalogNextCursor(data.nextCursor || null);
        setCatalogQuery(currentCatalogKey);
        setConfigured(data.configured !== false);
      } catch (loadError) {
        if (
          signal?.aborted ||
          requestId !== catalogRequestIdRef.current ||
          currentSearch !== searchRef.current
        )
          return;
        setError(loadError.message || "Could not load integrations.");
      } finally {
        if (append) setLoadingMoreCatalog(false);
      }
    },
    [workspaceId],
  );

  const loadActions = useCallback(
    async ({ silent = false } = {}) => {
      actionsAbortRef.current?.abort();
      const controller = new AbortController();
      actionsAbortRef.current = controller;
      const requestId = ++actionsRequestIdRef.current;

      try {
        const response = await fetch(
          `/api/settings/integrations/composio/actions?workspaceId=${encodeURIComponent(workspaceId)}`,
          { cache: "no-store", signal: controller.signal },
        );
        const body = await readJsonResponse(
          response,
          "Could not load automations. The server returned an empty or invalid response.",
        );
        if (controller.signal.aborted || requestId !== actionsRequestIdRef.current) return false;
        if (!response.ok) {
          throw new Error(requestError(body, "Could not load configured automations."));
        }
        setWorkspaceConnections(Array.isArray(body.data?.connections) ? body.data.connections : []);
        setConnectionsWorkspaceId(workspaceId);
        setActions(Array.isArray(body.data?.actions) ? body.data.actions : []);
        setActionsRefreshError("");
        return true;
      } catch (loadError) {
        if (controller.signal.aborted || requestId !== actionsRequestIdRef.current) return false;
        if (!silent) {
          setActionsRefreshError(loadError.message || "Could not load configured automations.");
        }
        return false;
      }
    },
    [workspaceId],
  );

  useEffect(() => {
    setToolkits(INITIAL_TOOLKITS);
    setCatalogNextCursor(null);
    setCatalogQuery("");
    const controller = new AbortController();
    const timer = setTimeout(() => loadCatalog({ signal: controller.signal }), 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadCatalog, search]);

  useEffect(() => {
    const currentCatalogKey = `${workspaceId}:${search.trim()}`;
    if (!catalogNextCursor || catalogQuery !== currentCatalogKey) return;

    const controller = new AbortController();
    void loadCatalog({ signal: controller.signal, cursor: catalogNextCursor, append: true });
    return () => controller.abort();
  }, [catalogNextCursor, catalogQuery, loadCatalog, search, workspaceId]);

  useEffect(() => {
    loadActions({ silent: false });
    return () => {
      actionsAbortRef.current?.abort();
    };
  }, [loadActions]);

  const activeToolkit = useMemo(() => {
    if (!openToolkit) return null;
    const found = toolkits.find((item) => item.slug === openToolkit);
    const connections =
      connectionsWorkspaceId === workspaceId
        ? workspaceConnections.filter((item) => item.toolkitSlug === openToolkit)
        : found?.connections || [];
    if (found) return { ...found, connections };
    const preset = FEATURED_COMPOSIO_BY_SLUG.get(openToolkit);
    return {
      slug: openToolkit,
      name: preset?.name || openToolkit,
      description: preset?.description || "",
      connections,
    };
  }, [connectionsWorkspaceId, openToolkit, toolkits, workspaceConnections, workspaceId]);

  const visibleToolkits = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const merged = toolkits.filter((item) =>
      VISIBLE_COMPOSIO_TOOLKITS.some(
        (preset) => compactToolkitSlug(preset.slug) === compactToolkitSlug(item.slug),
      ),
    );
    if (!needle || catalogQuery === `${workspaceId}:${search.trim()}`) return merged;
    return merged.filter((item) =>
      `${item.name} ${item.slug} ${item.description}`.toLowerCase().includes(needle),
    );
  }, [catalogQuery, search, toolkits, workspaceId]);

  const selectedConnections = useMemo(() => activeToolkit?.connections || [], [activeToolkit]);
  const selectedConnectionIds = useMemo(
    () => new Set(selectedConnections.map((item) => item.id)),
    [selectedConnections],
  );
  const activeToolkitActions = useMemo(
    () =>
      actions.filter(
        (action) =>
          selectedConnectionIds.has(action.connectionId) &&
          (!projectId || !action.waitListId || projectId === action.waitListId),
      ),
    [actions, selectedConnectionIds, projectId],
  );
  const effectiveConnectionId = useMemo(() => {
    if (selectedConnectionId && selectedConnectionIds.has(selectedConnectionId)) {
      return selectedConnectionId;
    }
    return selectedConnections[0]?.id || "";
  }, [selectedConnectionId, selectedConnectionIds, selectedConnections]);

  const hasActiveConnectionInDrawer = Boolean(
    openToolkit && selectedConnections.some((item) => item.status === "ACTIVE"),
  );
  const activeToolsKey = hasActiveConnectionInDrawer
    ? `${workspaceId}:${openToolkit}:${debouncedToolSearch}`
    : "";
  const loadingTools = Boolean(activeToolsKey) && toolsState.key !== activeToolsKey;
  const tools = useMemo(
    () => (toolsState.key === activeToolsKey ? toolsState.items : []),
    [activeToolsKey, toolsState],
  );
  const toolsLoadError = toolsState.key === activeToolsKey ? toolsState.error : "";

  const selectedTool = useMemo(
    () =>
      tools.find((item) => item.slug === toolSlug) ||
      (selectedToolMeta?.slug === toolSlug ? selectedToolMeta : null),
    [selectedToolMeta, toolSlug, tools],
  );
  const existingAction = useMemo(
    () => actions.find((item) => item.id === editingActionId) || null,
    [actions, editingActionId],
  );
  const missingSelectedInList = Boolean(toolSlug && !tools.some((item) => item.slug === toolSlug));
  const missingEditingTool = Boolean(
    editingActionId && missingSelectedInList && !debouncedToolSearch && !loadingTools,
  );

  const cleanSettingsUrl = useCallback(
    () =>
      `/settings?section=integrations&workspaceId=${encodeURIComponent(workspaceId)}${projectId ? "&projectId=" + encodeURIComponent(projectId) : ""}`,
    [workspaceId, projectId],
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
    completionCallbacksRef.current = {
      loadCatalog,
      loadActions,
      submitCompletion,
      cleanSettingsUrl,
      router,
    };
  }, [cleanSettingsUrl, loadActions, loadCatalog, router, submitCompletion]);

  const returnAttemptId = returnContext?.attemptId || "";
  const returnToolkitSlug = returnContext?.toolkitSlug || "";
  const returnAccountId = returnContext?.accountId || "";
  const returnStatus = returnContext?.status || "";

  useEffect(() => {
    if (!returnAttemptId || !returnToolkitSlug) return;
    const key = `${workspaceId}:${returnAttemptId}:${returnStatus}:${returnAccountId}`;
    let cancelled = false;

    if (completionPromiseRef.current.key !== key) {
      const callbacks = completionCallbacksRef.current;
      if (!callbacks) return;

      const promise = (async () => {
        if (returnStatus !== "success" || !returnAccountId) {
          await fetch(
            `/api/settings/integrations/composio/complete?workspaceId=${encodeURIComponent(workspaceId)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                attemptId: returnAttemptId,
                toolkitSlug: returnToolkitSlug,
                status: "failed",
              }),
            },
          ).catch(() => null);
          return { outcome: "cancelled" };
        }
        try {
          const { response, data } = await callbacks.submitCompletion({
            attemptId: returnAttemptId,
            toolkitSlug: returnToolkitSlug,
            accountId: returnAccountId,
          });
          return { outcome: "completed", status: response.status, ok: response.ok, data };
        } catch (completionError) {
          return {
            outcome: "error",
            message: completionError?.message || "Could not verify the connection.",
          };
        }
      })();

      completionPromiseRef.current = { key, promise };
    }

    completionPromiseRef.current.promise.then(async (result) => {
      if (cancelled) return;
      const latest = completionCallbacksRef.current;
      if (!latest) return;

      if (result.outcome === "cancelled") {
        toast.error("Connection was not completed. You can try connecting again.");
        latest.router.replace(latest.cleanSettingsUrl(), { scroll: false });
        return;
      }

      if (result.outcome === "completed" && result.status === 409) {
        setPendingRetryReturn({
          attemptId: returnAttemptId,
          toolkitSlug: returnToolkitSlug,
          accountId: returnAccountId,
        });
        setVerificationError(
          requestError(
            result.data,
            "The provider is still confirming your account. Retry in a moment.",
          ),
        );
        return;
      }

      if (result.outcome === "error" || (result.outcome === "completed" && result.status >= 500)) {
        setPendingRetryReturn({
          attemptId: returnAttemptId,
          toolkitSlug: returnToolkitSlug,
          accountId: returnAccountId,
        });
        setVerificationError(
          result.outcome === "error"
            ? result.message
            : requestError(result.data, "Could not verify the connection. Try again shortly."),
        );
        return;
      }

      if (!result.ok) {
        const message = requestError(
          result.data,
          "This connection link has expired. Connect the app again.",
        );
        setPendingRetryReturn(null);
        setVerificationError("");
        toast.error(message);
        latest.router.replace(latest.cleanSettingsUrl(), { scroll: false });
        return;
      }

      setPendingRetryReturn(null);
      setVerificationError("");
      toast.success("Integration connected.");
      await Promise.all([latest.loadCatalog(), latest.loadActions({ silent: false })]);
      if (cancelled) return;
      const postRefreshCallbacks = completionCallbacksRef.current;
      postRefreshCallbacks?.router.replace(postRefreshCallbacks.cleanSettingsUrl(), {
        scroll: false,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [returnAccountId, returnAttemptId, returnStatus, returnToolkitSlug, workspaceId]);

  useEffect(() => {
    if (!activeToolsKey || !openToolkit) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ toolkit: openToolkit, workspaceId });
    if (debouncedToolSearch) query.set("q", debouncedToolSearch);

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
        setToolsState({ key: activeToolsKey, items: loadedTools, error: "" });
        const currentSlug = toolSlugRef.current;
        if (currentSlug) {
          const matched = loadedTools.find((item) => item.slug === currentSlug);
          if (matched) setSelectedToolMeta(matched);
          return;
        }
        const initial = loadedTools[0] || null;
        setToolSlug(initial?.slug || "");
        setSelectedToolMeta(initial);
        if (initial && !argumentsDirtyRef.current) {
          setArgumentsText(JSON.stringify(scaffoldToolArguments(initial.inputParameters), null, 2));
        }
      })
      .catch((loadError) => {
        if (controller.signal.aborted) return;
        setToolsState({
          key: activeToolsKey,
          items: [],
          error: loadError.message || "Could not load app actions.",
        });
      });

    return () => controller.abort();
  }, [activeToolsKey, debouncedToolSearch, openToolkit, workspaceId]);

  function resetAutomationForm(nextConnectionId = "", { restoreFirstTool = false } = {}) {
    setSelectedConnectionId(nextConnectionId);
    setEditingActionId("");
    setAppliesToWaitlistId(projectId);
    setAdvanced(false);
    setMapped(false);
    setTrigger(TRIGGERS[0][0]);
    setRequiresMarketingConsent(false);
    setArgumentsDirty(false);
    setActionError("");
    if (restoreFirstTool && tools.length > 0) {
      const firstTool = tools[0];
      setToolSlug(firstTool.slug);
      setSelectedToolMeta(firstTool);
      setArgumentsText(JSON.stringify(scaffoldToolArguments(firstTool.inputParameters), null, 2));
    } else {
      setToolSlug("");
      setSelectedToolMeta(null);
      setArgumentsText("{}");
    }
  }

  const [pendingMapping, setPendingMapping] = useState(null);
  function applyMapping(args) {
    setMapped(true);
    const slug =
      openToolkit === "notion"
        ? "NOTION_INSERT_ROW_DATABASE"
        : "GOOGLESHEETS_SPREADSHEETS_VALUES_APPEND";
    setTrigger("VERIFIED_SIGNUP");
    setToolSlug(slug);
    setSelectedToolMeta(
      tools.find((item) => item.slug === slug) || {
        slug,
        name: openToolkit === "notion" ? "Add a page to Notion" : "Append values to spreadsheet",
      },
    );
    setArgumentsDirty(true);
    setArgumentsText(JSON.stringify(args, null, 2));
    setActionError("");
    toast.success("Columns mapped. Save the automation below.");
  }
  function openToolkitDrawer(toolkitSlug) {
    drawerSessionRef.current += 1;
    activeSaveIdRef.current += 1;
    const matchedToolkit = toolkits.find((item) => item.slug === toolkitSlug);
    setOpenToolkit(toolkitSlug);
    setError("");
    setToolSearch("");
    setDebouncedToolSearch("");
    setSavingAction(false);
    resetAutomationForm(matchedToolkit?.connections?.[0]?.id || "");
  }

  function handleDrawerOpenChange(nextOpen) {
    if (nextOpen) return;
    drawerSessionRef.current += 1;
    activeSaveIdRef.current += 1;
    setOpenToolkit("");
    setConfirmDialog(null);
    setPendingMapping(null);
    setToolSearch("");
    setDebouncedToolSearch("");
    setSavingAction(false);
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
        if (response.status >= 400 && response.status < 500) {
          setPendingRetryReturn(null);
          setVerificationError("");
          toast.error(
            requestError(data, "This connection link has expired. Connect the app again."),
          );
          router.replace(cleanSettingsUrl(), { scroll: false });
          return;
        }
        throw new Error(requestError(data, "Could not verify the connection."));
      }
      setPendingRetryReturn(null);
      setVerificationError("");
      toast.success("Integration connected.");
      await Promise.all([loadCatalog(), loadActions({ silent: false })]);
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
        "App integrations are not configured on this deployment yet. Ask a workspace owner to finish setup.",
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
          body: JSON.stringify({ toolkitSlug: toolkit.slug, projectId }),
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
      if (!response.ok) {
        throw new Error(requestError(data, "Could not disconnect the integration."));
      }
      toast.success("Integration disconnected.");
      await Promise.all([loadCatalog(), loadActions({ silent: false })]);
    } catch (disconnectError) {
      setError(disconnectError.message || "Could not disconnect the integration.");
    } finally {
      setDisconnecting("");
    }
  }

  function startEditAction(action) {
    drawerSessionRef.current += 1;
    setEditingActionId(action.id);
    setAdvanced(
      !["GOOGLESHEETS_SPREADSHEETS_VALUES_APPEND", "NOTION_INSERT_ROW_DATABASE"].includes(
        action.toolSlug,
      ) || action.trigger !== "VERIFIED_SIGNUP",
    );
    setMapped(false);
    setSelectedConnectionId(action.connectionId);
    setAppliesToWaitlistId(action.waitListId || "");
    setTrigger(action.trigger);
    setRequiresMarketingConsent(action.requiresMarketingConsent === true);
    setToolSlug(action.toolSlug);
    setSelectedToolMeta(tools.find((item) => item.slug === action.toolSlug) || null);
    setArgumentsText(JSON.stringify(action.arguments || {}, null, 2));
    setArgumentsDirty(true);
    setActionError("");
  }

  function selectTool(nextSlug) {
    setMapped(false);
    setToolSlug(nextSlug);
    const matched = tools.find((item) => item.slug === nextSlug) || null;
    setSelectedToolMeta(matched);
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
    if (!effectiveConnectionId || !toolSlug || (guided && !mapped)) return;
    if (!argumentsValidation.valid || !argumentsValidation.parsed) {
      setActionError(argumentsValidation.error || "Enter valid JSON inputs.");
      return;
    }

    const actionArguments = argumentsValidation.parsed;
    const submitSession = drawerSessionRef.current;
    const saveId = ++activeSaveIdRef.current;
    const isEditing = Boolean(editingActionId);
    setSavingAction(true);
    setActionError("");
    try {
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
                  requiresMarketingConsent,
                }
              : {
                  connectionId: effectiveConnectionId,
                  waitListId: appliesToWaitlistId || null,
                  trigger,
                  toolSlug,
                  arguments: actionArguments,
                  requiresMarketingConsent,
                },
          ),
        },
      );
      const body = await response.json();
      if (!response.ok) throw new Error(requestError(body, "Could not save this automation."));
      toast.success(isEditing ? "Automation updated." : "Automation saved (paused by default).");
      if (drawerSessionRef.current === submitSession) {
        resetAutomationForm(effectiveConnectionId, { restoreFirstTool: true });
      }
      await loadActions({ silent: false });
    } catch (saveError) {
      if (drawerSessionRef.current === submitSession) {
        setActionError(saveError.message || "Could not save this automation.");
      } else {
        toast.error(saveError.message || "Could not save this automation.");
      }
    } finally {
      if (activeSaveIdRef.current === saveId) {
        setSavingAction(false);
      }
    }
  }

  async function toggleActionEnabled(action, enabled) {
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
      toast.success(enabled ? "Automation enabled." : "Automation paused.");
      await loadActions({ silent: false });
    } catch (updateError) {
      setActionError(updateError.message || "Could not update this automation.");
    } finally {
      setSavingAction(false);
    }
  }

  async function runTestAction(action) {
    setTestingActionId(action.id);
    setActionError("");
    try {
      const response = await fetch(
        `/api/settings/integrations/composio/actions/test?workspaceId=${encodeURIComponent(workspaceId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ actionId: action.id }),
        },
      );
      const body = await response.json();
      if (!response.ok) {
        await loadActions({ silent: true });
        throw new Error(requestError(body, "Could not run the test execution."));
      }
      toast.success(
        body?.data?.metadataWarning
          ? "Test action ran on your connected app, though saving run status failed."
          : "Test execution succeeded.",
      );
      await loadActions({ silent: false });
    } catch (testError) {
      setActionError(testError.message || "Could not run the test execution.");
    } finally {
      setTestingActionId("");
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
        resetAutomationForm(effectiveConnectionId, { restoreFirstTool: true });
      }
      await loadActions({ silent: false });
    } catch (removeError) {
      setActionError(removeError.message || "Could not remove this automation.");
    } finally {
      setSavingAction(false);
    }
  }

  const displayActionError = actionError || toolsLoadError;
  const effectiveAccountLabel =
    selectedConnections.find((item) => item.id === effectiveConnectionId)?.accountLabel ||
    activeToolkit?.name ||
    "Connected account";
  const selectedToolLabel = missingEditingTool
    ? `${prettyTool(toolSlug)} (unavailable)`
    : selectedTool?.name || (loadingTools ? "Loading available actions…" : "Choose an action");

  return (
    <>
      {pendingRetryReturn && openToolkit !== pendingRetryReturn.toolkitSlug ? (
        <Alert variant="destructive" className="col-span-full">
          <AlertTitle>Verification pending</AlertTitle>
          <AlertDescription>
            <div className="grid gap-3">
              <p className="m-0">
                {verificationError ||
                  "The provider has not confirmed your connection yet. Retry verification in a moment."}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={retryingVerification}
                  onClick={() => {
                    openToolkitDrawer(pendingRetryReturn.toolkitSlug);
                    void retryVerification();
                  }}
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
          </AlertDescription>
        </Alert>
      ) : null}

      {actionsRefreshError && !openToolkit ? (
        <Alert variant="destructive" className="col-span-full">
          <AlertTitle>Could not load automations</AlertTitle>
          <AlertDescription>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{actionsRefreshError}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => loadActions({ silent: false })}
              >
                Retry refresh
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ) : null}

      {failingAutomations.length > 0 && !openToolkit ? (
        <Alert variant="destructive" className="col-span-full">
          <AlertTitle>
            {failingAutomations.length}{" "}
            {failingAutomations.length === 1 ? "destination needs" : "destinations need"} attention
          </AlertTitle>
          <AlertDescription>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{deliveryAdvice(failingAutomations[0].action.lastErrorCode)}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openToolkitDrawer(failingAutomations[0].toolkitSlug)}
              >
                Review deliveries
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ) : null}

      {visibleToolkits.map((toolkit) => {
        const connections =
          connectionsWorkspaceId === workspaceId
            ? workspaceConnections.filter((item) => item.toolkitSlug === toolkit.slug)
            : toolkit.connections || [];
        const connectedCount = connections.length;
        const connected = connectedCount > 0;
        const isPendingVerification =
          !connected && pendingRetryReturn?.toolkitSlug === toolkit.slug;
        const automations = connections.flatMap(
          (connection) => actionsByConnectionId.get(connection.id) || [],
        );
        const automationCount = automations.length;
        const failed = automations.filter(isFailedAction);
        const needsAttention = failed.length > 0;
        return (
          <IntegrationGridCard
            key={toolkit.slug}
            name={toolkit.name}
            logo={toolkit.logo}
            description={
              needsAttention
                ? deliveryAdvice(failed[0].lastErrorCode)
                : connected
                  ? `${connectedCount} account${connectedCount === 1 ? "" : "s"} connected · ${toolkit.description || "Automate project events."}`
                  : toolkit.description || "Connect this app to automate project events."
            }
            status={
              needsAttention
                ? `${failed.length} failed automation${failed.length === 1 ? "" : "s"}`
                : isPendingVerification
                  ? "Verification pending"
                  : automationCount > 0
                    ? `${automationCount} automation${automationCount === 1 ? "" : "s"}`
                    : connected
                      ? "Connected"
                      : null
            }
            statusTone={
              needsAttention || isPendingVerification
                ? "danger"
                : connected
                  ? "connected"
                  : "neutral"
            }
            action={
              connected ? (
                <Button variant="outline" size="sm" onClick={() => openToolkitDrawer(toolkit.slug)}>
                  {needsAttention ? "Review deliveries" : "Manage"}
                </Button>
              ) : isPendingVerification ? (
                <Button variant="outline" size="sm" onClick={() => openToolkitDrawer(toolkit.slug)}>
                  Retry verification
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

      {catalogNextCursor || loadingMoreCatalog ? (
        <p
          className="col-span-full m-0 py-2 text-center text-xs text-product-text-secondary"
          aria-live="polite"
        >
          Loading the full integrations catalog…
        </p>
      ) : null}

      {error ? (
        <Alert variant="destructive" className="col-span-full">
          <AlertTitle>Integrations error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Sheet open={Boolean(openToolkit)} onOpenChange={handleDrawerOpenChange}>
        <SheetContent className="sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{activeToolkit?.name || "Integration"}</SheetTitle>
            <SheetDescription>Choose an account and a project.</SheetDescription>
          </SheetHeader>
          <div className="grid gap-5 overflow-y-auto px-6 pb-6">
            {activeToolkit?.description ? (
              <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                {activeToolkit.description}
              </p>
            ) : null}

            {pendingRetryReturn && pendingRetryReturn.toolkitSlug === openToolkit ? (
              <Alert variant="destructive">
                <AlertTitle>Verification pending</AlertTitle>
                <AlertDescription>
                  <div className="grid gap-3">
                    <p className="m-0">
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
                </AlertDescription>
              </Alert>
            ) : null}

            {selectedConnections.length > 0 ? (
              <>
                <Separator />
                <div className="grid gap-3">
                  <p className="m-0 text-xs font-medium text-product-text-secondary">
                    Connected accounts
                  </p>
                  {selectedConnections.map((connection) => (
                    <div
                      key={connection.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-product-border-subtle bg-product-bg-inset p-3"
                    >
                      <div className="min-w-0">
                        <p className="m-0 truncate text-sm font-medium text-product-text-primary">
                          {connection.accountLabel || activeToolkit?.name || "Connected account"}
                        </p>
                        <div className="mt-1">
                          <Badge variant={connection.status === "ACTIVE" ? "secondary" : "outline"}>
                            {connection.status === "ACTIVE" ? (
                              <i className="size-1.5 shrink-0 rounded-full bg-product-success-text" />
                            ) : null}
                            {connection.status === "ACTIVE" ? "Connected" : connection.status}
                          </Badge>
                        </div>
                      </div>
                      {canManage ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={Boolean(disconnecting)}
                          onClick={() => setConfirmDialog({ kind: "disconnect", connection })}
                        >
                          {disconnecting === connection.id ? "Disconnecting…" : "Disconnect"}
                        </Button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </>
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

            {actionsRefreshError ? (
              <Alert variant="destructive">
                <AlertTitle>Could not refresh automations</AlertTitle>
                <AlertDescription>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>{actionsRefreshError}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => loadActions({ silent: false })}
                    >
                      Retry refresh
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            ) : null}

            {activeToolkitActions.length > 0 ? (
              <>
                <Separator />
                <div className="grid gap-2.5">
                  <p className="m-0 text-xs font-medium text-product-text-secondary">
                    Configured automations
                  </p>
                  <ul className="m-0 grid list-none gap-2 p-0">
                    {activeToolkitActions.map((action) => {
                      const scopeLabel = action.waitListId
                        ? waitlistNameById.get(action.waitListId) || "Selected project"
                        : "All projects";
                      return (
                        <li
                          key={action.id}
                          className="grid gap-2.5 rounded-lg border border-product-border-subtle bg-product-bg-inset p-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="m-0 text-sm font-medium text-product-text-primary capitalize">
                                {action.toolSlug === "GOOGLESHEETS_SPREADSHEETS_VALUES_APPEND"
                                  ? "Add a row to Google Sheets"
                                  : action.toolSlug === "NOTION_INSERT_ROW_DATABASE"
                                    ? "Add a page to Notion"
                                    : prettyTool(action.toolSlug)}
                              </p>
                              <p className="mt-0.5 mb-0 text-xs text-product-text-secondary">
                                {scopeLabel} ·{" "}
                                {waitlists.some(
                                  (p) => p.id === action.waitListId && p.kind === "FORM",
                                )
                                  ? "Response verified"
                                  : formatTrigger(action.trigger)}
                                {action.lastRunAt
                                  ? ` · Last run ${new Date(action.lastRunAt).toLocaleString()}`
                                  : ""}
                                {action.lastErrorCode === "SKIPPED_NO_MARKETING_CONSENT"
                                  ? " · Skipped: no marketing consent"
                                  : action.lastErrorCode
                                    ? ` · ${deliveryAdvice(action.lastErrorCode)}`
                                    : ""}
                              </p>
                            </div>
                            <Badge variant={action.enabled ? "secondary" : "outline"}>
                              {action.enabled ? "Enabled" : "Paused"}
                            </Badge>
                          </div>
                          {canManage && (
                            <>
                              <SheetDestination action={action} />
                              <DeliveryLog
                                workspaceId={workspaceId}
                                actionId={action.id}
                                defaultOpen={isFailedAction(action)}
                                onRefresh={() => void loadActions({ silent: false })}
                              />
                            </>
                          )}
                          {canManage ? (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Switch
                                  size="sm"
                                  checked={action.enabled}
                                  disabled={savingAction || Boolean(testingActionId)}
                                  aria-label={`Enable automation ${prettyTool(action.toolSlug)}`}
                                  onCheckedChange={(checked) => {
                                    if (checked) {
                                      setConfirmDialog({ kind: "enable", action });
                                    } else {
                                      toggleActionEnabled(action, false);
                                    }
                                  }}
                                />
                                <span className="text-xs text-product-text-secondary">
                                  {action.enabled ? "Active on live events" : "Paused"}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="xs"
                                  disabled={savingAction || Boolean(testingActionId)}
                                  onClick={() => setConfirmDialog({ kind: "test", action })}
                                >
                                  {testingActionId === action.id ? "Testing…" : "Test"}
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  disabled={savingAction || Boolean(testingActionId)}
                                  onClick={() => startEditAction(action)}
                                >
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  disabled={savingAction || Boolean(testingActionId)}
                                  onClick={() => setConfirmDialog({ kind: "remove", action })}
                                >
                                  Remove
                                </Button>
                              </div>
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </>
            ) : null}

            {canManage && selectedConnections.some((item) => item.status === "ACTIVE") ? (
              <>
                <Separator />
                <form className="grid gap-4" onSubmit={saveAction}>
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
                        onClick={() =>
                          resetAutomationForm(effectiveConnectionId, { restoreFirstTool: true })
                        }
                      >
                        Cancel edit
                      </Button>
                    ) : null}
                  </div>

                  {displayActionError ? (
                    <Alert variant="destructive">
                      <AlertDescription>{displayActionError}</AlertDescription>
                    </Alert>
                  ) : null}

                  {selectedConnections.length > 1 ? (
                    <div className="grid gap-1.5">
                      <Label htmlFor="integration-account">Account</Label>
                      <Select
                        value={effectiveConnectionId}
                        onValueChange={(value) => {
                          if (value) setSelectedConnectionId(value);
                        }}
                        disabled={savingAction || Boolean(editingActionId)}
                      >
                        <SelectTrigger id="integration-account" className="w-full">
                          <SelectValue placeholder="Choose an account">
                            {effectiveAccountLabel}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent align="start">
                          {selectedConnections.map((connection) => (
                            <SelectItem key={connection.id} value={connection.id}>
                              {connection.accountLabel ||
                                activeToolkit?.name ||
                                "Connected account"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}

                  <div className="grid gap-1.5">
                    <Label htmlFor="integration-waitlist">Applies to</Label>
                    <Select
                      value={appliesToWaitlistId || ALL_WAITLISTS_VALUE}
                      onValueChange={(value) => {
                        if (!value) return;
                        setAppliesToWaitlistId(value === ALL_WAITLISTS_VALUE ? "" : value);
                        if (waitlists.find((item) => item.id === value)?.kind === "FORM")
                          setTrigger("VERIFIED_SIGNUP");
                        setMapped(false);
                      }}
                      disabled={savingAction}
                    >
                      <SelectTrigger id="integration-waitlist" className="w-full">
                        <SelectValue placeholder="All projects">
                          {appliesToWaitlistId
                            ? waitlistNameById.get(appliesToWaitlistId) || "Selected project"
                            : "All projects"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent align="start">
                        <SelectItem value={ALL_WAITLISTS_VALUE}>All projects</SelectItem>
                        {waitlists.map((waitlist) => (
                          <SelectItem key={waitlist.id} value={waitlist.id}>
                            {waitlistNameById.get(waitlist.id)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {waitlistsLoadError ? (
                      <Alert variant="destructive">
                        <AlertDescription>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span>
                              Couldn’t load your workspace projects. Reload to target a specific
                              project.
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => router.refresh()}
                            >
                              Retry
                            </Button>
                          </div>
                        </AlertDescription>
                      </Alert>
                    ) : null}
                  </div>

                  {appliesToWaitlistId && (
                    <ResponseMapping
                      key={appliesToWaitlistId + ":" + editingActionId}
                      workspaceId={workspaceId}
                      projectId={appliesToWaitlistId}
                      mapping={argumentsDirty ? argumentsText : ""}
                      isForm={formSelected}
                      onDirty={() => setMapped(false)}
                      notion={openToolkit === "notion"}
                      sheets={openToolkit === "googlesheets"}
                      advanced={advanced}
                      onCopy={copyToken}
                      onApply={(args) => {
                        if (argumentsDirty && JSON.stringify(args, null, 2) !== argumentsText)
                          setPendingMapping(args);
                        else applyMapping(args);
                      }}
                    />
                  )}
                  {!appliesToWaitlistId && hasMapping && (
                    <p className="m-0 text-xs text-product-text-secondary">
                      Choose a project above to map its questions to columns.
                    </p>
                  )}

                  {hasMapping && appliesToWaitlistId && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setAdvanced(!advanced)}
                    >
                      {advanced ? "Guided setup" : "Advanced settings"}
                    </Button>
                  )}
                  {!guided && (
                    <div className="grid gap-1.5">
                      <Label htmlFor="integration-trigger">When this happens</Label>
                      <Select
                        value={trigger}
                        onValueChange={(value) => {
                          if (!value) return;
                          setMapped(false);
                          setTrigger(value);
                          if (value === "MILESTONE_COUNTS") setRequiresMarketingConsent(false);
                        }}
                        disabled={savingAction}
                      >
                        <SelectTrigger id="integration-trigger" className="w-full">
                          <SelectValue>
                            {formSelected ? "Response verified" : formatTrigger(trigger)}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent align="start">
                          {(formSelected
                            ? [["VERIFIED_SIGNUP", "Response verified"]]
                            : TRIGGERS
                          ).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-4 rounded-md border border-product-border-subtle p-3">
                    <div className="grid gap-1">
                      <Label htmlFor="integration-marketing-consent">
                        Require current marketing consent
                      </Label>
                      <p className="m-0 text-xs leading-relaxed text-product-text-secondary">
                        Only send data from people currently opted in.
                      </p>
                    </div>
                    <Switch
                      id="integration-marketing-consent"
                      checked={requiresMarketingConsent}
                      disabled={savingAction || trigger === "MILESTONE_COUNTS"}
                      aria-label="Require current marketing consent"
                      onCheckedChange={setRequiresMarketingConsent}
                    />
                  </div>

                  {!guided && (
                    <>
                      <div className="grid gap-1.5">
                        <Label htmlFor="integration-tool-search">Filter actions</Label>
                        <InputGroup>
                          <InputGroupAddon align="inline-start">
                            <HugeiconsIcon icon={Search01Icon} size={15} aria-hidden="true" />
                          </InputGroupAddon>
                          <InputGroupInput
                            id="integration-tool-search"
                            name="integration-tool-search"
                            type="search"
                            value={toolSearch}
                            onChange={(event) => setToolSearch(event.target.value)}
                            placeholder="Search app actions…"
                            disabled={savingAction}
                          />
                          {toolSearch ? (
                            <InputGroupAddon align="inline-end">
                              <InputGroupButton
                                size="icon-xs"
                                aria-label="Clear action search"
                                onClick={() => setToolSearch("")}
                              >
                                <HugeiconsIcon icon={Cancel01Icon} size={14} aria-hidden="true" />
                              </InputGroupButton>
                            </InputGroupAddon>
                          ) : null}
                        </InputGroup>
                      </div>

                      <div className="grid gap-1.5">
                        <Label htmlFor="integration-tool">Do this</Label>
                        <Select
                          value={toolSlug || null}
                          onValueChange={(value) => {
                            if (value) selectTool(value);
                          }}
                          disabled={
                            savingAction || loadingTools || (tools.length === 0 && !toolSlug)
                          }
                        >
                          <SelectTrigger id="integration-tool" className="w-full">
                            <SelectValue placeholder="Choose an action">
                              <span className="capitalize">{selectedToolLabel}</span>
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent align="start">
                            {missingSelectedInList ? (
                              <SelectItem value={toolSlug}>
                                <span className="capitalize">
                                  {selectedTool?.name || prettyTool(toolSlug)}
                                  {missingEditingTool ? " (unavailable)" : ""}
                                </span>
                              </SelectItem>
                            ) : null}
                            {tools.map((tool) => (
                              <SelectItem key={tool.slug} value={tool.slug}>
                                <span className="capitalize">{tool.name}</span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {loadingTools ? (
                        <p
                          className="m-0 flex items-center gap-2 text-sm text-product-text-secondary"
                          role="status"
                        >
                          <Spinner />
                          Loading available actions…
                        </p>
                      ) : null}

                      {selectedTool?.description ? (
                        <p className="m-0 text-xs leading-relaxed text-product-text-secondary">
                          {selectedTool.description}
                        </p>
                      ) : null}

                      <div className="grid gap-1.5 [&_textarea]:font-mono [&_textarea]:text-xs [&_textarea]:leading-relaxed">
                        <Label htmlFor="integration-arguments">Action inputs (JSON)</Label>
                        <Textarea
                          id="integration-arguments"
                          name="integration-arguments"
                          className="min-h-36 resize-y"
                          value={argumentsText}
                          onChange={(event) => {
                            setMapped(false);
                            setArgumentsText(event.target.value);
                            setArgumentsDirty(true);
                          }}
                          spellCheck={false}
                          aria-invalid={!argumentsValidation.valid || undefined}
                          disabled={savingAction}
                          aria-describedby={`integration-argument-help${!argumentsValidation.valid ? " integration-arguments-error" : ""}`}
                        />
                        {!argumentsValidation.valid ? (
                          <p
                            id="integration-arguments-error"
                            className="m-0 text-xs text-product-danger-text"
                          >
                            {argumentsValidation.error}
                          </p>
                        ) : null}
                      </div>

                      <div id="integration-argument-help" className="grid gap-2">
                        <p className="m-0 text-xs text-product-text-secondary">
                          Required action fields:{" "}
                          {(selectedTool?.inputParameters?.required || []).join(", ") || "none"}
                        </p>
                        <p className="m-0 text-xs text-product-text-secondary">
                          Click a Waitlyze variable to copy:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {COMPOSIO_TEMPLATE_TOKENS.filter(
                            ([token]) =>
                              !formSelected ||
                              ![
                                "subscriber.rank",
                                "subscriber.points",
                                "subscriber.referralCode",
                                "event.count",
                                "event.reward",
                              ].includes(token),
                          ).map(([token, label]) => (
                            <Button
                              key={token}
                              type="button"
                              variant="outline"
                              size="xs"
                              title={label}
                              onClick={() => copyToken(token)}
                            >
                              <code className="font-mono font-normal">{`{{${token}}}`}</code>
                            </Button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                  <Button
                    type="submit"
                    disabled={
                      (guided && !mapped) ||
                      savingAction ||
                      loadingTools ||
                      !toolSlug ||
                      !argumentsValidation.valid
                    }
                  >
                    {savingAction
                      ? "Saving…"
                      : existingAction
                        ? "Save changes"
                        : guided
                          ? "Save paused automation"
                          : "Save automation"}
                  </Button>
                </form>
              </>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={Boolean(pendingMapping)}
        onOpenChange={(open) => {
          if (!open) setPendingMapping(null);
        }}
        title="Replace action inputs?"
        description="These columns will replace the inputs you edited."
        confirmLabel="Replace inputs"
        variant="default"
        onConfirm={() => applyMapping(pendingMapping)}
      />
      <ConfirmDialog
        open={Boolean(confirmDialog)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setConfirmDialog(null);
        }}
        title={
          confirmDialog?.kind === "disconnect"
            ? "Disconnect this account?"
            : confirmDialog?.kind === "enable"
              ? "Enable this automation?"
              : confirmDialog?.kind === "test"
                ? "Run a test execution?"
                : "Remove this automation?"
        }
        description={
          confirmDialog?.kind === "disconnect"
            ? "Disconnecting removes access and any automations using this account."
            : confirmDialog?.kind === "enable"
              ? "This action will run automatically for every matching event until you pause or remove it."
              : confirmDialog?.kind === "test"
                ? testDescription(confirmDialog.action)
                : "Waitlyze stops triggering this action immediately. Your connected account stays active."
        }
        confirmLabel={
          confirmDialog?.kind === "disconnect"
            ? "Disconnect account"
            : confirmDialog?.kind === "enable"
              ? "Enable automation"
              : confirmDialog?.kind === "test"
                ? "Run test"
                : "Remove automation"
        }
        pendingLabel={
          confirmDialog?.kind === "disconnect"
            ? "Disconnecting…"
            : confirmDialog?.kind === "enable"
              ? "Enabling…"
              : confirmDialog?.kind === "test"
                ? "Testing…"
                : "Removing…"
        }
        variant={
          confirmDialog?.kind === "disconnect" || confirmDialog?.kind === "remove"
            ? "destructive"
            : "default"
        }
        onConfirm={async () => {
          if (!confirmDialog) return;
          if (confirmDialog.kind === "disconnect") {
            await disconnect(confirmDialog.connection);
          } else if (confirmDialog.kind === "enable") {
            await toggleActionEnabled(confirmDialog.action, true);
          } else if (confirmDialog.kind === "test") {
            await runTestAction(confirmDialog.action);
          } else if (confirmDialog.kind === "remove") {
            await removeAction(confirmDialog.action);
          }
        }}
      />
    </>
  );
}
