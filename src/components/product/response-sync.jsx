"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const base = "/api/settings/integrations/composio";
const hint = "m-0 text-xs leading-relaxed text-product-text-secondary";

export function ResponseMapping({ workspaceId, projectId, sheets, onApply, onCopy }) {
  const [fields, setFields] = useState(null);
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const [tab, setTab] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ workspaceId, projectId });
    fetch(`${base}/fields?${query}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        setFields(body.fields);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message || "Could not load questions.");
      });
    return () => controller.abort();
  }, [workspaceId, projectId]);

  if (error)
    return (
      <p role="alert" className={hint}>
        {error}
      </p>
    );
  if (!fields)
    return (
      <p role="status" className={hint}>
        Loading published questions…
      </p>
    );
  if (!sheets)
    return fields.length ? (
      <div className="grid gap-2">
        <p className={hint}>Copy an answer variable for your action inputs.</p>
        <div className="flex flex-wrap gap-1.5">
          {fields.map(({ id, label }) => (
            <Button
              key={id}
              type="button"
              variant="outline"
              size="xs"
              className="max-w-full"
              onClick={() => onCopy("answer." + id)}
            >
              <span className="truncate">{label}</span>
            </Button>
          ))}
        </div>
      </div>
    ) : null;

  const spreadsheetId =
    /^(?:https:\/\/docs\.google\.com\/spreadsheets\/d\/)?([\w-]{20,})(?:[/?#].*)?$/.exec(
      url.trim(),
    )?.[1];
  const headers = ["Response ID", "Verified at", "Email", ...fields.map((field) => field.label)];
  const columns = [
    "response.id",
    "subscriber.verifiedAt",
    "response.email",
    ...fields.map((field) => "answer." + field.id),
  ];
  async function copyHeaders() {
    try {
      await navigator.clipboard.writeText(
        headers
          .map((label) =>
            label
              .trim()
              .replace(/[\t\r\n]+/g, " ")
              .replace(/^([=+@-])/, "'$1"),
          )
          .join("\t"),
      );
      toast.success("Paste the headings into cell A1.");
    } catch {
      toast.error("Allow clipboard access to copy the headings.");
    }
  }
  return (
    <div className="grid gap-3 rounded-lg border border-product-border-subtle bg-product-bg-inset p-3">
      <p className="m-0 text-sm font-medium text-product-text-primary">
        Send responses to Google Sheets
      </p>
      <p className={hint}>
        Use an empty tab. Each verified response adds one row with its ID, verification time, email
        if collected, and {fields.length} answers. Files and hidden fields stay out of the sheet.
      </p>
      <Label htmlFor="sheet-url">Spreadsheet link or ID</Label>
      <Input
        id="sheet-url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="https://docs.google.com/spreadsheets/d/…"
      />
      {url && !spreadsheetId ? (
        <p className={hint}>Paste the full Google Sheets link or spreadsheet ID.</p>
      ) : null}
      <Label htmlFor="sheet-tab">Tab name</Label>
      <Input
        id="sheet-tab"
        value={tab}
        maxLength={100}
        onChange={(e) => setTab(e.target.value)}
        placeholder="Responses"
      />
      <p className={hint}>
        Paste the column headings into A1, then save and enable the automation. Update the mapping
        if you add questions.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={copyHeaders}>
          Copy headings
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={!spreadsheetId || !tab.trim()}
          onClick={() =>
            onApply({
              spreadsheetId,
              range: `'${tab.trim().replaceAll("'", "''")}'!A1`,
              valueInputOption: "RAW",
              insertDataOption: "INSERT_ROWS",
              values: [columns.map((key) => `{{${key}}}`)],
            })
          }
        >
          Use these columns
        </Button>
      </div>
    </div>
  );
}

export function DeliveryLog({ workspaceId, actionId }) {
  const [events, setEvents] = useState(null);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(null);
  const url = `${base}/actions/deliveries?${new URLSearchParams({ workspaceId, actionId })}`;
  async function load(id) {
    setBusy(true);
    try {
      if (id) {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        });
        if (!response.ok) throw new Error((await response.json()).error);
        toast.success("Delivery queued.");
      }
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load deliveries.");
      setEvents((await response.json()).events);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open) void load();
      }}
    >
      <summary className="cursor-pointer py-1 text-xs font-medium text-product-text-primary">
        Recent deliveries
      </summary>
      <div className="grid gap-2 pt-2" aria-busy={busy}>
        <div className="flex items-center justify-between gap-2">
          <span className={hint}>
            {busy ? "Loading…" : events?.length === 0 ? "No deliveries yet." : "Last 20 deliveries"}
          </span>
          <Button type="button" size="xs" variant="outline" disabled={busy} onClick={() => load()}>
            Refresh
          </Button>
        </div>
        {events?.map((event) => (
          <div
            key={event.id}
            className="flex items-center justify-between gap-2 border-t border-product-border-subtle pt-2"
          >
            <div className="min-w-0 text-xs wrap-anywhere">
              <strong className="capitalize">
                {event.error === "SKIPPED_NO_MARKETING_CONSENT"
                  ? "Skipped"
                  : event.status.toLowerCase()}
              </strong>{" "}
              · {new Date(event.createdAt).toLocaleString()}
              <p className={hint}>
                {event.attempts} {event.attempts === 1 ? "attempt" : "attempts"}
                {event.error
                  ? " · " +
                    (event.error === "DELIVERY_UNCERTAIN"
                      ? "Check the destination before sending again."
                      : event.error.toLowerCase().replaceAll("_", " "))
                  : ""}
              </p>
            </div>
            {event.canRetry && (
              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={busy}
                onClick={() => setRetry(event.id)}
              >
                Retry
              </Button>
            )}
          </div>
        ))}
      </div>
      <ConfirmDialog
        open={Boolean(retry)}
        onOpenChange={(open) => {
          if (!open) setRetry(null);
        }}
        title="Retry this delivery?"
        description="Check the destination for duplicates first. This sends the response using the current automation settings."
        confirmLabel="Retry delivery"
        variant="default"
        onConfirm={() => load(retry)}
      />
    </details>
  );
}
