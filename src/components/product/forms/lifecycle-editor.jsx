import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { DateControl } from "@/components/ui/date-control";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseUtcTimestamp } from "@/lib/campaigns/form-rules.mjs";

import { Field, SelectField } from "../snapshot-editor-fields";

const OVERFLOW_MODES = [
  { id: "close", label: "Close submissions & show closed screen" },
  { id: "waitlist", label: "Overflow into waitlist mode" },
];

function toDatetimeLocalValue(isoString) {
  if (!isoString) return "";
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(isoString)) return isoString.slice(0, 16);
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 16);
}

/**
 * Inspector editor for response limits, open/close schedule windows, and overflow copy.
 */
export function LifecycleEditor({ projectId, lifecycle = {}, onChange }) {
  const capId = useId();
  const opensId = useId();
  const closesId = useId();
  const windowErrorId = useId();

  const current = {
    maxSubmissions: null,
    opensAt: "",
    closesAt: "",
    overflowMode: "close",
    closedHeading: "Submissions are closed",
    closedBody: "This form is no longer accepting new responses.",
    ...lifecycle,
  };

  const capacity = useQuery({
    queryKey: ["form-capacity", projectId],
    enabled: Boolean(projectId && current.maxSubmissions),
    refetchInterval: 30000,
    retry: 1,
    queryFn: async ({ signal }) => {
      const response = await fetch(`/api/wait-lists/${encodeURIComponent(projectId)}/capacity`, {
        signal,
      });
      if (!response.ok) throw new Error("Could not load responses");
      return response.json();
    },
  });
  const count = capacity.data?.count;
  const [now, setNow] = useState(() => Date.now());
  const hasSchedule = Boolean(current.opensAt || current.closesAt);
  useEffect(() => {
    if (!hasSchedule) return;
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [hasSchedule]);
  const opensAtMs = parseUtcTimestamp(current.opensAt);
  const closesAtMs = parseUtcTimestamp(current.closesAt);
  const invalidWindow =
    Number.isFinite(opensAtMs) && Number.isFinite(closesAtMs) && closesAtMs <= opensAtMs;
  const closedBySchedule = !invalidWindow && Number.isFinite(closesAtMs) && now > closesAtMs;
  const scheduledToOpen = !invalidWindow && Number.isFinite(opensAtMs) && now < opensAtMs;
  const patch = (next) => onChange({ ...current, ...next });

  return (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor={capId}>Max total submissions (empty = unlimited)</Label>
        <Input
          id={capId}
          type="number"
          min={1}
          max={1000000}
          placeholder="Unlimited"
          value={current.maxSubmissions == null ? "" : String(current.maxSubmissions)}
          onChange={(event) => {
            const raw = event.target.value.trim();
            if (!raw) {
              patch({ maxSubmissions: null });
              return;
            }
            const parsed = Number.parseInt(raw, 10);
            if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 1000000) {
              patch({ maxSubmissions: parsed });
            }
          }}
        />
      </div>

      {projectId && current.maxSubmissions && (
        <div className="grid gap-2 rounded-lg bg-product-bg-inset p-3 text-caption">
          {capacity.isError ? (
            <Button type="button" variant="outline" size="sm" onClick={() => capacity.refetch()}>
              Retry response count
            </Button>
          ) : count == null ? (
            <span>Loading response count…</span>
          ) : (
            <>
              <div className="flex flex-wrap justify-between gap-1">
                <strong>
                  {count.toLocaleString()} of {current.maxSubmissions.toLocaleString()} responses
                </strong>
                <span>
                  {count >= current.maxSubmissions
                    ? "Limit reached"
                    : `${(current.maxSubmissions - count).toLocaleString()} left`}
                </span>
              </div>
              <progress
                className="h-1.5 w-full accent-current"
                aria-label="Responses against limit"
                max={current.maxSubmissions}
                value={Math.min(count, current.maxSubmissions)}
              />
              {count >= current.maxSubmissions && (
                <p>
                  {current.overflowMode === "waitlist"
                    ? "Additional responses go to the waitlist."
                    : "Raise or remove the limit and publish to accept more responses."}
                </p>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => patch({ maxSubmissions: null })}
              >
                Remove limit
              </Button>
            </>
          )}
        </div>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor={opensId}>Opens at (optional schedule)</Label>
        <DateControl
          withTime
          id={opensId}
          value={toDatetimeLocalValue(current.opensAt)}
          aria-invalid={invalidWindow || undefined}
          aria-describedby={invalidWindow ? windowErrorId : undefined}
          onValueChange={(opensAt) => patch({ opensAt })}
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={closesId}>Closes at (optional schedule)</Label>
        <DateControl
          withTime
          id={closesId}
          value={toDatetimeLocalValue(current.closesAt)}
          aria-invalid={invalidWindow || undefined}
          aria-describedby={invalidWindow ? windowErrorId : undefined}
          onValueChange={(closesAt) => patch({ closesAt })}
        />
      </div>

      {invalidWindow && (
        <p id={windowErrorId} role="alert" className="m-0 text-caption text-destructive">
          Close time must be later than open time.
        </p>
      )}
      {closedBySchedule && (
        <div className="grid gap-2 rounded-lg bg-product-bg-inset p-3 text-caption">
          <strong>Closed by schedule</strong>
          <p className="m-0">
            {current.overflowMode === "waitlist"
              ? "The close time has passed. Additional responses go to the waitlist."
              : "The close time has passed. Clear or extend it and publish to reopen."}
          </p>
          <Button type="button" size="sm" variant="outline" onClick={() => patch({ closesAt: "" })}>
            Clear close time
          </Button>
        </div>
      )}
      {scheduledToOpen && (
        <div className="grid gap-2 rounded-lg bg-product-bg-inset p-3 text-caption">
          <strong>Scheduled to open</strong>
          <p className="m-0">Responses stay closed until {new Date(opensAtMs).toLocaleString()}.</p>
          <Button type="button" size="sm" variant="outline" onClick={() => patch({ opensAt: "" })}>
            Open immediately
          </Button>
        </div>
      )}

      <SelectField
        label="When cap reached or window closes"
        value={current.overflowMode}
        options={OVERFLOW_MODES}
        onChange={(overflowMode) => patch({ overflowMode })}
      />

      <Field
        label="Closed state heading"
        value={current.closedHeading}
        maxLength={140}
        onChange={(closedHeading) => patch({ closedHeading })}
      />

      <Field
        label="Closed state message"
        multiline
        value={current.closedBody}
        maxLength={500}
        onChange={(closedBody) => patch({ closedBody })}
      />
    </div>
  );
}
