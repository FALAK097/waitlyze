"use client";

import { Loading03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import { IntegrationGridCard } from "./integration-grid-card";

function requestError(data, fallback) {
  return typeof data?.error === "string" ? data.error : fallback;
}

export function ComposioIntegrationsPanel({
  workspaceId,
  canManage,
  search = "",
  returnContext = null,
  returnWaitlistId = null,
}) {
  const router = useRouter();
  const [toolkits, setToolkits] = useState([]);
  const [configured, setConfigured] = useState(true);
  const [nextCursor, setNextCursor] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyToolkit, setBusyToolkit] = useState("");
  const [error, setError] = useState("");
  const [openToolkit, setOpenToolkit] = useState("");
  const [disconnectId, setDisconnectId] = useState("");
  const [disconnecting, setDisconnecting] = useState("");
  const handledReturn = useRef("");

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

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => loadCatalog({ signal: controller.signal }), search ? 200 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadCatalog, search]);

  const activeToolkit = toolkits.find((item) => item.slug === openToolkit);
  const selectedConnections = activeToolkit?.connections || [];

  useEffect(() => {
    if (!returnContext?.attemptId || !returnContext?.toolkitSlug) return;
    const key = `${returnContext.attemptId}:${returnContext.status}:${returnContext.accountId || ""}`;
    if (handledReturn.current === key) return;
    handledReturn.current = key;
    setOpenToolkit(returnContext.toolkitSlug);

    async function finishConnection() {
      let completedWaitlistId = null;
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
      } else {
        try {
          const response = await fetch(
            `/api/settings/integrations/composio/complete?workspaceId=${encodeURIComponent(workspaceId)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                attemptId: returnContext.attemptId,
                toolkitSlug: returnContext.toolkitSlug,
                connectedAccountId: returnContext.accountId,
              }),
            },
          );
          const data = await response.json();
          if (!response.ok) throw new Error(requestError(data, "Could not verify the connection."));
          completedWaitlistId = data.data?.returnWaitlistId || null;
          toast.success("Integration connected.");
          await loadCatalog();
        } catch (completionError) {
          toast.error(completionError.message || "Could not verify the connection.");
        }
      }

      if (completedWaitlistId) {
        router.replace(
          `/waitlists/${encodeURIComponent(completedWaitlistId)}/settings?section=integrations&composioToolkit=${encodeURIComponent(returnContext.toolkitSlug)}`,
          { scroll: false },
        );
        return;
      }
      const cleanUrl = `/settings?section=integrations&workspaceId=${encodeURIComponent(workspaceId)}`;
      router.replace(cleanUrl, { scroll: false });
    }

    finishConnection();
  }, [loadCatalog, returnContext, router, workspaceId]);

  async function connectToolkit(toolkit) {
    if (!canManage) return;
    if (!configured) {
      toast.error("Configure COMPOSIO_API_KEY on this deployment to enable OAuth connections.");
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
          body: JSON.stringify({ toolkitSlug: toolkit.slug, returnWaitlistId }),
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
      await loadCatalog();
    } catch (disconnectError) {
      setError(disconnectError.message || "Could not disconnect the integration.");
    } finally {
      setDisconnecting("");
    }
  }

  return (
    <>
      {toolkits.map((toolkit) => {
        const count = toolkit.connections?.length || 0;
        const connected = count > 0;
        return (
          <IntegrationGridCard
            key={toolkit.slug}
            name={toolkit.slug === "brevo" ? "Brevo CRM" : toolkit.name}
            description={
              connected
                ? `${count} account${count === 1 ? "" : "s"} connected · ${toolkit.description || "Shared across this workspace."}`
                : toolkit.description || "Connect this app to use it with your waitlists."
            }
            logo={toolkit.logo}
            status={connected ? "Connected" : null}
            statusTone={connected ? "connected" : "neutral"}
            action={
              connected ? (
                <Button variant="outline" size="sm" onClick={() => setOpenToolkit(toolkit.slug)}>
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

      <Sheet open={Boolean(openToolkit)} onOpenChange={(open) => !open && setOpenToolkit("")}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>
              {activeToolkit ? `${activeToolkit.name} connection` : "Integration"}
            </SheetTitle>
            <SheetDescription>
              This account is shared across the workspace. Configure its use from an individual
              waitlist.
            </SheetDescription>
          </SheetHeader>
          <div className="grid gap-5 overflow-y-auto px-6 pb-6">
            {activeToolkit?.description ? (
              <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                {activeToolkit.description}
              </p>
            ) : null}
            {selectedConnections.map((connection) => (
              <div
                key={connection.id}
                className="grid gap-3 border-t border-product-border-subtle pt-4"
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
                        Disconnecting removes access and configured actions for every waitlist using
                        this account.
                      </p>
                      <Button
                        variant="destructive"
                        disabled={Boolean(disconnecting)}
                        onClick={() => disconnect(connection)}
                      >
                        {disconnecting === connection.id ? "Disconnecting…" : "Confirm disconnect"}
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={Boolean(disconnecting)}
                        onClick={() => setDisconnectId("")}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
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
            {activeToolkit && canManage && configured ? (
              <Button
                variant="outline"
                disabled={Boolean(busyToolkit)}
                onClick={() => connectToolkit(activeToolkit)}
              >
                Connect another account
              </Button>
            ) : null}
            {activeToolkit ? (
              <p className="m-0 text-xs text-product-text-secondary">
                Use this connection in a waitlist’s Integrations settings to choose its trigger and
                action.
              </p>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
