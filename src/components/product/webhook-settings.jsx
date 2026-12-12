"use client";

import {
  Add01Icon,
  Clock03Icon,
  Copy01Icon,
  MoreHorizontalIcon,
  PauseIcon,
  PlayIcon,
  RotateLeft01Icon,
  SentIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const events = ["signup.created", "signup.verified", "referral.completed", "milestone.reached"];
const MAX_ENDPOINTS = 5;
const deliveryDateTime = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

async function safeReadJson(response, defaultError = "Request failed") {
  const text = await response.text().catch(() => "");
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {}
  if (!response.ok) {
    throw new Error(data?.error || defaultError);
  }
  return data;
}

export function WebhookSettings({
  waitListId,
  isForm = false,
  canManage = true,
  initialData = null,
  onChange,
}) {
  const [rows, setRows] = useState(initialData?.data || []);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [decisions, setDecisions] = useState(false);
  const [includeSubscriberData, setIncludeSubscriberData] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [sheetId, setSheetId] = useState(null);
  const [showSecret, setShowSecret] = useState(false);
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [initialLoad, setInitialLoad] = useState(initialData ? "ready" : "loading");
  const [loadError, setLoadError] = useState("");
  const [configured, setConfigured] = useState(
    initialData ? initialData.configured !== false : true,
  );
  const [rotateTarget, setRotateTarget] = useState(null);
  const controlsDisabled =
    !canManage || !configured || busy || initialLoad !== "ready" || Boolean(loadError);

  const refresh = useCallback(
    async ({ signal, initial = false } = {}) => {
      if (initial) {
        setInitialLoad("loading");
        setLoadError("");
      }
      try {
        const response = await fetch(`/api/wait-lists/${encodeURIComponent(waitListId)}/webhooks`, {
          cache: "no-store",
          signal,
        });
        const data = await safeReadJson(response, "Unable to load webhooks.");
        if (!Array.isArray(data?.data))
          throw new Error("The webhook list could not be read. Try again.");
        setRows(data.data);
        setConfigured(data.configured !== false);
        setInitialLoad("ready");
        setLoadError("");
        return true;
      } catch (error) {
        if (error.name === "AbortError") return false;
        setLoadError(
          error.message || "Unable to load webhooks. Check your connection and try again.",
        );
        if (initial) setInitialLoad("error");
        return false;
      }
    },
    [waitListId],
  );
  useEffect(() => {
    if (initialData) return;
    const controller = new AbortController();
    refresh({ signal: controller.signal, initial: true });
    return () => controller.abort();
  }, [initialData, refresh]);

  async function call(path, method = "POST", body) {
    setBusy(true);
    try {
      const response = await fetch(
        `/api/wait-lists/${encodeURIComponent(waitListId)}/webhooks${path}`,
        {
          method,
          headers: { "content-type": "application/json" },
          ...(body ? { body: JSON.stringify(body) } : {}),
        },
      );
      const data = await safeReadJson(response, "Request failed.");
      if (data?.data?.secret) {
        setSecret(data.data.secret);
        setShowSecret(false);
      }
      const success = path.endsWith("/test")
        ? "Test delivery queued."
        : path.endsWith("/rotate")
          ? "Signing secret rotated."
          : path.endsWith("/deliveries")
            ? "Replay queued."
            : method === "PATCH"
              ? "Endpoint updated."
              : "Webhook endpoint created.";
      toast.success(success);
      await refresh();
      onChange?.();
      return true;
    } catch (error) {
      toast.error(error.message || "Request failed. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function createEndpoint(event) {
    event.preventDefault();
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" || !parsed.hostname || /\s/.test(url)) {
        throw new Error("Invalid endpoint");
      }
    } catch {
      toast.error("Enter a valid HTTPS endpoint.");
      return;
    }
    const created = await call("", "POST", {
      name,
      url,
      events: isForm
        ? [...events.slice(0, 2), "response.updated", ...(decisions ? ["response.reviewed"] : [])]
        : events,
      includeSubscriberData,
    });
    if (created) {
      setName("");
      setUrl("");
      setDecisions(false);
      setIncludeSubscriberData(false);
      setAddOpen(false);
    }
  }

  async function copySecret(subscriptionId) {
    setBusy(true);
    try {
      const response = await fetch(
        `/api/wait-lists/${encodeURIComponent(waitListId)}/webhooks/${encodeURIComponent(subscriptionId)}/secret`,
        { method: "POST" },
      );
      const data = await safeReadJson(response, "Could not read the signing secret.");
      if (data?.data?.secret) {
        try {
          await navigator.clipboard.writeText(data.data.secret);
        } catch {
          throw new Error(
            "Copy is unavailable in this browser. Rotate the secret to reveal a new one.",
          );
        }
      }
      toast.success("Signing secret copied.");
    } catch (error) {
      toast.error(error.message || "Could not copy the signing secret. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function openAdd() {
    setAddOpen(true);
  }

  const atLimit = rows.length >= MAX_ENDPOINTS;
  const sheetRow = sheetId ? rows.find((row) => row.id === sheetId) || null : null;

  return (
    <div aria-busy={initialLoad === "loading"}>
      {initialLoad === "loading" && (
        <>
          <p role="status" className="sr-only">
            Loading webhook endpoints…
          </p>
          <div className="mt-4 grid gap-3" aria-hidden="true">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </>
      )}
      {loadError && (
        <Alert variant="destructive" className="mb-4">
          <AlertTitle>Webhook endpoints couldn’t be loaded.</AlertTitle>
          <AlertDescription>
            <div className="grid justify-items-start gap-3">
              <p className="m-0">{loadError}</p>
              <Button
                variant="outline"
                size="sm"
                type="button"
                disabled={busy}
                onClick={() => refresh({ initial: initialLoad !== "ready" })}
              >
                Try again
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}
      {initialLoad === "ready" && !configured && (
        <p className="mb-4! text-sm leading-relaxed text-product-text-secondary" role="note">
          Webhook delivery isn&rsquo;t configured on this deployment yet. Endpoints can be added
          once an administrator finishes setup.
        </p>
      )}
      {initialLoad === "ready" && configured && (
        <>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 text-sm text-product-text-secondary tabular-nums">
              {rows.length ? `${rows.length} of ${MAX_ENDPOINTS} endpoints` : "No endpoints yet"}
            </p>
            {canManage && (
              <Button
                size="sm"
                type="button"
                disabled={controlsDisabled || atLimit}
                title={atLimit ? "A project can have up to five endpoints." : undefined}
                onClick={openAdd}
              >
                <HugeiconsIcon icon={Add01Icon} aria-hidden="true" />
                Add endpoint
              </Button>
            )}
          </div>
          {rows.length > 0 && (
            <Table scrollLabel="Webhook endpoints">
              <TableCaption className="sr-only">Webhook endpoints</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>Endpoint</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="max-[640px]:hidden">Last delivery</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-normal">
                      <div className="[&_code]:text-caption [&_code]:wrap-anywhere [&_code]:text-product-text-secondary [&_strong]:block [&_strong]:font-medium [&_strong]:wrap-anywhere">
                        <strong>{row.name}</strong>
                        <code>{row.url}</code>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={row.enabled ? "secondary" : "outline"}>
                        {row.enabled ? (
                          <i className="size-1.5 shrink-0 rounded-full bg-product-success-text" />
                        ) : null}
                        {row.enabled ? "Active" : "Paused"}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-[640px]:hidden">
                      {row.lastDeliveredAt
                        ? deliveryDateTime.format(new Date(row.lastDeliveredAt))
                        : "-"}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={<Button variant="ghost" size="icon-sm" />}
                          aria-label={`Actions for ${row.name}`}
                        >
                          <HugeiconsIcon icon={MoreHorizontalIcon} aria-hidden="true" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" sideOffset={8} className="min-w-56">
                          {canManage && (
                            <DropdownMenuItem
                              className="cursor-pointer"
                              disabled={controlsDisabled}
                              onClick={() => call(`/${row.id}/test`)}
                            >
                              <HugeiconsIcon icon={SentIcon} aria-hidden="true" />
                              <span className="flex-1 whitespace-nowrap">Send test</span>
                            </DropdownMenuItem>
                          )}
                          {canManage && (
                            <DropdownMenuItem
                              className="cursor-pointer"
                              disabled={controlsDisabled}
                              onClick={() => call(`/${row.id}`, "PATCH", { enabled: !row.enabled })}
                            >
                              <HugeiconsIcon
                                icon={row.enabled ? PauseIcon : PlayIcon}
                                aria-hidden="true"
                              />
                              <span className="flex-1 whitespace-nowrap">
                                {row.enabled ? "Pause" : "Resume"}
                              </span>
                            </DropdownMenuItem>
                          )}
                          {canManage && (
                            <DropdownMenuItem
                              className="cursor-pointer"
                              disabled={controlsDisabled}
                              onClick={() => copySecret(row.id)}
                            >
                              <HugeiconsIcon icon={Copy01Icon} aria-hidden="true" />
                              <span className="flex-1 whitespace-nowrap">Copy signing secret</span>
                            </DropdownMenuItem>
                          )}
                          {canManage && (
                            <DropdownMenuItem
                              className="cursor-pointer"
                              disabled={controlsDisabled}
                              onClick={() => setRotateTarget(row)}
                            >
                              <HugeiconsIcon icon={RotateLeft01Icon} aria-hidden="true" />
                              <span className="flex-1 whitespace-nowrap">Rotate secret</span>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            className="cursor-pointer"
                            onClick={() => setSheetId(row.id)}
                          >
                            <HugeiconsIcon icon={Clock03Icon} aria-hidden="true" />
                            <span className="flex-1 whitespace-nowrap">View deliveries</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Sheet
            open={sheetRow !== null}
            onOpenChange={(next) => {
              if (!next) setSheetId(null);
            }}
          >
            <SheetContent>
              {sheetRow && (
                <>
                  <SheetHeader>
                    <SheetTitle>{sheetRow.name}</SheetTitle>
                  </SheetHeader>
                  <div className="-mt-2 grid min-h-0 min-w-0 flex-1 content-start gap-4 overflow-x-clip overflow-y-auto px-4 pb-4 [&>*]:min-w-0">
                    <div className="flex items-center gap-2 rounded-lg border border-product-border-subtle bg-product-bg-inset p-3">
                      <code className="min-w-0 flex-1 truncate text-caption text-product-text-secondary">
                        {sheetRow.url}
                      </code>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        type="button"
                        aria-label="Copy endpoint URL"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(sheetRow.url);
                            toast.success("Endpoint URL copied.");
                          } catch {
                            toast.error("Copy is unavailable in this browser.");
                          }
                        }}
                      >
                        <HugeiconsIcon icon={Copy01Icon} aria-hidden="true" />
                      </Button>
                      <Badge variant={sheetRow.enabled ? "secondary" : "outline"}>
                        {sheetRow.enabled ? (
                          <i className="size-1.5 shrink-0 rounded-full bg-product-success-text" />
                        ) : null}
                        {sheetRow.enabled ? "Active" : "Paused"}
                      </Badge>
                    </div>
                    <div className="flex items-start justify-between gap-4 rounded-lg border border-product-border-subtle p-3">
                      <div className="grid gap-1">
                        <Label htmlFor="webhook-subscriber-data">Include personal data</Label>
                        <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                          Share email, phone and answers with this endpoint. Leave off for ID-only
                          payloads.
                        </p>
                      </div>
                      <Checkbox
                        id="webhook-subscriber-data"
                        checked={sheetRow.includeSubscriberData}
                        onCheckedChange={(checked) =>
                          call(`/${sheetRow.id}`, "PATCH", { includeSubscriberData: checked })
                        }
                        disabled={controlsDisabled}
                        aria-label={`Include personal data for ${sheetRow.name}`}
                      />
                    </div>
                    <div className="grid content-start gap-1">
                      <h4 className="mt-3 mb-0 text-caption font-medium text-product-text-secondary">
                        Recent deliveries
                      </h4>
                      {sheetRow.deliveries.length ? (
                        <ul>
                          {sheetRow.deliveries.map((delivery) => (
                            <li
                              key={delivery.id}
                              data-status={delivery.status.toLowerCase()}
                              className="group flex items-center gap-3 border-t border-product-border-subtle py-3 text-sm [&_button]:min-h-8 [&_button]:px-3 [&_button]:py-1 [&_button]:text-caption"
                            >
                              <i className="size-1.75 shrink-0 rounded-full bg-product-text-secondary group-data-[status=delivered]:bg-product-success-text group-data-[status=failed]:bg-product-danger-text" />
                              <div className="grid min-w-0 flex-1 gap-0.5 [&>span]:wrap-anywhere [&>span:first-child]:font-medium [&>span:last-child]:text-caption [&>span:last-child]:text-product-text-secondary">
                                <span>
                                  {delivery.eventType} ·{" "}
                                  {delivery.status.charAt(0) +
                                    delivery.status.slice(1).toLowerCase()}
                                </span>
                                <span>
                                  {deliveryDateTime.format(new Date(delivery.createdAt))} ·{" "}
                                  {delivery.responseStatus
                                    ? `HTTP ${delivery.responseStatus}`
                                    : delivery.lastErrorCode || "Queued"}
                                </span>
                              </div>
                              {canManage && delivery.status === "FAILED" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  type="button"
                                  disabled={controlsDisabled}
                                  onClick={() =>
                                    call(`/${sheetRow.id}/deliveries`, "POST", {
                                      deliveryId: delivery.id,
                                    })
                                  }
                                >
                                  Replay
                                </Button>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mb-4! text-sm leading-relaxed text-product-text-secondary">
                          No deliveries yet.
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}
            </SheetContent>
          </Sheet>
          <Dialog
            open={addOpen}
            onOpenChange={(next) => {
              if (!busy) setAddOpen(next);
            }}
          >
            <DialogContent>
              <DialogTitle>Add endpoint</DialogTitle>
              <DialogDescription>Signed events will be sent to this URL.</DialogDescription>
              <form onSubmit={createEndpoint} className="product-form">
                <div className="product-field">
                  <Label htmlFor="webhook-endpoint-name">Endpoint name</Label>
                  <Input
                    id="webhook-endpoint-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={80}
                    required
                    placeholder="Production app"
                    disabled={controlsDisabled}
                    autoComplete="off"
                  />
                </div>
                <div className="product-field">
                  <Label htmlFor="webhook-endpoint-url">HTTPS endpoint</Label>
                  <InputGroup className="h-10">
                    <InputGroupAddon>https://</InputGroupAddon>
                    <InputGroupInput
                      id="webhook-endpoint-url"
                      type="text"
                      inputMode="url"
                      value={url.replace(/^https?:\/\//i, "")}
                      onChange={(event) => {
                        const host = event.target.value.trim().replace(/^https?:\/\//i, "");
                        setUrl(host ? `https://${host}` : "");
                      }}
                      required
                      placeholder="api.example.com/events"
                      disabled={controlsDisabled}
                      autoComplete="url"
                      aria-describedby="webhook-endpoint-dialog-help"
                    />
                  </InputGroup>
                  <p
                    id="webhook-endpoint-dialog-help"
                    className="mb-4! text-sm leading-relaxed text-product-text-secondary"
                  >
                    Use a public HTTPS endpoint. Payloads exclude subscriber email addresses unless
                    you enable subscriber data.
                  </p>
                </div>
                <div className="product-field">
                  <div className="flex items-start gap-3">
                    {isForm && (
                      <div className="grid gap-1">
                        <label className="flex items-center gap-2 text-sm">
                          <Checkbox
                            checked={decisions}
                            onCheckedChange={setDecisions}
                            disabled={controlsDisabled}
                          />
                          Send application decisions
                        </label>
                        <p className="text-caption text-product-text-secondary">
                          Preview · Response ID, decision and version only. Notes and answers stay
                          private.
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="webhook-add-subscriber-data"
                      checked={includeSubscriberData}
                      onCheckedChange={setIncludeSubscriberData}
                      disabled={controlsDisabled}
                    />
                    <div className="grid gap-1">
                      <Label htmlFor="webhook-add-subscriber-data">Include personal data</Label>
                      <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                        Optional: send email, phone and answers to this endpoint. Only enable this
                        for a receiver you trust.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="product-actions">
                  <DialogClose render={<Button variant="outline" />} disabled={busy}>
                    Cancel
                  </DialogClose>
                  <Button type="submit" disabled={controlsDisabled}>
                    {busy ? "Adding…" : "Add endpoint"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </>
      )}
      {secret && (
        <section
          className="my-7 grid gap-2.5 border-0 p-0 wrap-anywhere"
          aria-labelledby="webhook-secret-title"
        >
          <h3 id="webhook-secret-title" className="text-base">
            Signing secret
          </h3>
          <p className="m-0 text-sm leading-relaxed">
            Copy and store this secret before dismissing it.
          </p>
          <code className="rounded-lg border border-product-border-control bg-product-bg-inset p-3">
            {showSecret ? secret : "••••••••••••••••••••••••"}
          </code>
          <div className="flex flex-wrap gap-2 [&_button]:min-h-8 [&_button]:px-3 [&_button]:py-1 [&_button]:text-caption">
            <Button
              size="sm"
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(secret);
                  toast.success("Signing secret copied.");
                } catch {
                  setShowSecret(true);
                  toast.error("Copy is unavailable. Select and copy the secret above.");
                }
              }}
            >
              Copy secret
            </Button>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => setShowSecret((value) => !value)}
            >
              {showSecret ? "Hide" : "Show"}
            </Button>
            <Button variant="ghost" size="sm" type="button" onClick={() => setSecret("")}>
              Dismiss
            </Button>
          </div>
        </section>
      )}
      {rotateTarget && (
        <ConfirmDialog
          open={Boolean(rotateTarget)}
          onOpenChange={(next) => {
            if (!next) setRotateTarget(null);
          }}
          title="Rotate this signing secret?"
          description="The current secret stops working immediately. Update your receiving endpoint with the new secret right away."
          confirmLabel="Rotate secret"
          pendingLabel="Rotating…"
          onConfirm={async () => {
            await call(`/${rotateTarget.id}/rotate`);
          }}
        />
      )}
    </div>
  );
}
