"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Disclosure } from "@/components/ui/disclosure";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const base = "/api/settings/integrations/composio";
const hint = "m-0 text-xs leading-relaxed text-product-text-secondary";

function destination(args) {
  const id = args?.spreadsheetId;
  return typeof id === "string" && /^[\w-]{20,}$/.test(id) ? id : "";
}
export function testDescription(action) {
  if (action?.toolSlug === "NOTION_INSERT_ROW_DATABASE")
    return "Create one sample page in the selected Notion database?";
  const id = destination(action?.arguments);
  return id
    ? `Add one sample row to ${action.arguments.range} in spreadsheet ${id}? This writes to Google Sheets.`
    : "Run this action in the connected app using sample data? It may create records or send messages.";
}
export function SheetDestination({ action }) {
  const id = destination(action.arguments);
  if (!id) return null;
  return (
    <div className="grid gap-1 text-xs wrap-anywhere">
      <a
        className="underline"
        target="_blank"
        rel="noreferrer"
        href={`https://docs.google.com/spreadsheets/d/${id}`}
      >
        Open spreadsheet · {String(action.arguments.range || "")}
      </a>
      {!action.enabled && <span>Test a sample row, then enable delivery.</span>}
    </div>
  );
}
export function deliveryAdvice(error) {
  return (
    {
      DELIVERY_UNCERTAIN: "Check the destination. This write won’t retry.",
      SKIPPED_NO_MARKETING_CONSENT: "No current marketing consent.",
      CONNECTION_INVALID: "Reconnect the account and check access.",
      RATE_LIMITED: "Provider limit reached. Wait before retrying.",
      COMPOSIO_NOT_CONFIGURED: "Provider unavailable. Contact your workspace administrator.",
      FREE_AUDIENCE_HIDDEN: "Response locked.",
      RESPONSE_UNAVAILABLE: "Response is no longer available.",
      ACTION_EXECUTION_NOT_COMPLETED: "Check the destination and mapping before retrying.",
    }[error] || error.toLowerCase().replaceAll("_", " ")
  );
}
export function ResponseMapping({
  workspaceId,
  projectId,
  sheets,
  notion,
  onApply,
  onCopy,
  mapping,
  onDirty,
  isForm,
  advanced,
}) {
  const [initial] = useState(() => {
    try {
      return JSON.parse(mapping) || {};
    } catch {
      return {};
    }
  });
  const [url, setUrl] = useState(destination(initial));
  const [tab, setTab] = useState(() =>
    typeof initial.range === "string"
      ? initial.range.replace(/!.*$/, "").replace(/^'|'$/g, "").replaceAll("''", "'")
      : "",
  );
  const [excluded, setExcluded] = useState(null);
  const { data: fields, error } = useQuery({
    queryKey: ["composio-fields", workspaceId, projectId],
    queryFn: async ({ signal }) => {
      const query = new URLSearchParams({ workspaceId, projectId });
      const response = await fetch(`${base}/fields?${query}`, { signal });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not load questions.");
      return body.fields;
    },
    gcTime: 0,
    retry: false,
  });

  if (error)
    return (
      <p role="alert" className={hint}>
        {error.message}
      </p>
    );
  if (!fields)
    return (
      <p role="status" className={hint}>
        Loading published questions…
      </p>
    );
  if (notion && !advanced)
    return (
      <NotionMapping
        initial={initial}
        fields={fields}
        onApply={onApply}
        onDirty={onDirty}
        isForm={isForm}
      />
    );
  if (!sheets || advanced)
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
  const selected = fields.filter((field) =>
    excluded
      ? !excluded.includes(field.id)
      : !Array.isArray(initial.values) ||
        JSON.stringify(initial.values).includes("{{answer." + field.id + "}}"),
  );
  const missing = Array.from(
    mapping.matchAll(/\{\{\s*answer\.([\w-]+)\s*\}\}/g),
    (m) => m[1],
  ).filter((id) => !fields.some((f) => f.id === id));
  const headers = [
    isForm ? "Response ID" : "Signup ID",
    "Verified at",
    "Email",
    ...selected.map((f) => f.label),
  ];
  const columns = [
    "response.id",
    "subscriber.verifiedAt",
    "response.email",
    ...selected.map((field) => "answer." + field.id),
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
    <div className="grid min-w-0 gap-3 rounded-lg border border-product-border-subtle bg-product-bg-inset p-3">
      <p className="m-0 text-sm font-medium text-product-text-primary">1. Choose a destination</p>
      <Label htmlFor="sheet-url">Spreadsheet link or ID</Label>
      <Input
        id="sheet-url"
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          onDirty();
        }}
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
        onChange={(e) => {
          setTab(e.target.value);
          onDirty();
        }}
        placeholder="Responses"
      />
      <p className="m-0 text-sm font-medium">2. Choose columns</p>
      <p className={hint}>
        Each verified {isForm ? "response" : "signup"} adds a row with its ID, time and email if
        collected.
      </p>
      {missing.length > 0 && (
        <p role="alert" className="text-xs text-product-danger-text">
          Removed questions · {missing.join(", ")}. Update the columns before enabling.
        </p>
      )}
      {fields.map((field) => (
        <Label key={field.id} className="flex items-center wrap-anywhere">
          <Checkbox
            checked={selected.includes(field)}
            onCheckedChange={(checked) => {
              onDirty();
              setExcluded(
                fields
                  .filter((item) => (item === field ? !checked : !selected.includes(item)))
                  .map((item) => item.id),
              );
            }}
          />
          {field.label}
        </Label>
      ))}
      <Disclosure title={<>Sample row</>}>
        <div className="overflow-x-auto">
          <table className="text-left text-xs whitespace-nowrap">
            <thead>
              <tr>
                {headers.map((label, i) => (
                  <th key={columns[i]} className="p-2">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {[
                  "sample-…",
                  "UTC timestamp",
                  "sample@example.com",
                  ...selected.map((f) => "Sample " + f.id),
                ].map((value, i) => (
                  <td key={columns[i]} className="p-2">
                    {value}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Disclosure>
      <p className={hint}>Paste the headings into A1 on an empty tab.</p>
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

export function DeliveryLog({ workspaceId, actionId, defaultOpen = false, onRefresh }) {
  const [open, setOpen] = useState(defaultOpen);
  const [retrying, setRetrying] = useState(false);
  const [retry, setRetry] = useState(null);
  const url = `${base}/actions/deliveries?${new URLSearchParams({ workspaceId, actionId })}`;
  const {
    data,
    error: queryError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["composio-deliveries", workspaceId, actionId],
    enabled: open,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(url, { cache: "no-store", signal });
      if (!response.ok) throw new Error("Could not load deliveries.");
      return response.json();
    },
  });
  const busy = isFetching || retrying;
  const events = data?.events;
  const lastSuccess = data?.lastSuccess;
  async function load(id) {
    if (!id) {
      const result = await refetch();
      if (result.error) toast.error(result.error.message);
      else onRefresh?.();
      return;
    }
    setRetrying(true);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) throw new Error((await response.json()).error);
      toast.success("Delivery queued.");
      await refetch();
      onRefresh?.();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setRetrying(false);
    }
  }
  return (
    <Disclosure
      defaultOpen={defaultOpen}
      onOpenChange={(nextOpen) => setOpen(nextOpen)}
      title={<>Recent deliveries</>}
    >
      <div className="grid gap-2 pt-2" aria-busy={busy}>
        <div className="flex items-center justify-between gap-2">
          <span className={hint}>
            {busy ? "Loading…" : events?.length === 0 ? "No deliveries yet." : "Last 20 deliveries"}
          </span>
          <Button type="button" size="xs" variant="outline" disabled={busy} onClick={() => load()}>
            Refresh
          </Button>
        </div>
        {queryError && (
          <p role="alert" className={hint}>
            {queryError.message}
          </p>
        )}
        {lastSuccess && (
          <p className={hint}>Last success · {new Date(lastSuccess).toLocaleString()}</p>
        )}
        {events?.map((event) => (
          <div
            key={event.id}
            className="flex items-center justify-between gap-2 border-t border-product-border-subtle pt-2"
          >
            <div className="min-w-0 text-xs wrap-anywhere">
              <strong className="capitalize">
                {event.error === "DELIVERY_UNCERTAIN"
                  ? "Uncertain"
                  : event.error === "SKIPPED_NO_MARKETING_CONSENT"
                    ? "Skipped"
                    : event.status === "PENDING"
                      ? "Queued"
                      : event.status.toLowerCase()}
              </strong>{" "}
              · {new Date(event.createdAt).toLocaleString()}
              <p className={hint}>
                {event.attempts} {event.attempts === 1 ? "attempt" : "attempts"}
                {event.error ? " · " + deliveryAdvice(event.error) : ""}
              </p>
              {event.responseUrl && (
                <Link href={event.responseUrl} className="underline">
                  View response
                </Link>
              )}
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
    </Disclosure>
  );
}

function NotionMapping({ initial, fields, onApply, onDirty, isForm }) {
  const [url, setUrl] = useState(
    typeof initial.database_id === "string" ? initial.database_id : "",
  );
  const [names, setNames] = useState(() =>
    Object.fromEntries(
      (Array.isArray(initial.properties) ? initial.properties : [])
        .filter((p) => typeof p?.value === "string" && typeof p.name === "string")
        .map((p) => [p.value, p.name]),
    ),
  );
  const id = url
    .trim()
    .split(/[?#]/)[0]
    .replace(/\/$/, "")
    .split("/")
    .pop()
    .match(/(?:^|-)([0-9a-f]{32}|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i)?.[1];
  const rows = [
    { token: "{{response.id}}", label: isForm ? "Response ID (title)" : "Signup ID (title)" },
    { token: "{{response.email}}", label: "Email" },
    ...fields.map((f) => ({ token: "{{answer." + f.id + "}}", label: f.label })),
  ];
  const properties = rows
    .map(({ token }, i) => ({
      name: (names[token] ?? (i === 0 ? "Name" : "")).trim(),
      type: i === 0 ? "title" : "rich_text",
      value: token,
    }))
    .filter((p) => p.name);
  const duplicate = new Set(properties.map((p) => p.name.toLowerCase())).size !== properties.length;
  return (
    <div className="grid min-w-0 gap-3 rounded-lg border border-product-border-subtle bg-product-bg-inset p-3">
      <Label htmlFor="notion-url">Notion database link or ID</Label>
      <Input
        id="notion-url"
        placeholder="https://www.notion.so/…"
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          onDirty();
        }}
      />
      {url && !id && (
        <p role="alert" className={hint}>
          Paste the database link, including its ID.
        </p>
      )}
      <p className={hint}>
        Share the database with your connection. Enter its title column and any text columns you
        want to fill. Leave the rest blank.
      </p>
      {rows.map(({ token, label }, i) => (
        <label key={token} className="grid min-w-0 gap-1 text-xs font-medium wrap-anywhere">
          {label}
          <Input
            value={names[token] ?? (i === 0 ? "Name" : "")}
            maxLength={100}
            placeholder={i === 0 ? "Title column" : "Text column (optional)"}
            onChange={(e) => {
              setNames({ ...names, [token]: e.target.value });
              onDirty();
            }}
          />
        </label>
      ))}
      {duplicate && (
        <p role="alert" className={hint}>
          Use a different column for each answer.
        </p>
      )}
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={
          !id ||
          duplicate ||
          properties[0]?.type !== "title" ||
          properties.some((p) => /[{}]/.test(p.name))
        }
        onClick={() => onApply({ database_id: id, properties })}
      >
        Apply mapping
      </Button>
    </div>
  );
}
