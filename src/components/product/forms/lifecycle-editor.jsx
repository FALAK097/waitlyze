import { useId } from "react";

import { DateControl } from "@/components/ui/date-control";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
export function LifecycleEditor({ lifecycle = {}, onChange }) {
  const capId = useId();
  const opensId = useId();
  const closesId = useId();

  const current = {
    maxSubmissions: null,
    opensAt: "",
    closesAt: "",
    overflowMode: "close",
    closedHeading: "Submissions are closed",
    closedBody: "This form is no longer accepting new responses.",
    ...lifecycle,
  };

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

      <div className="grid gap-1.5">
        <Label htmlFor={opensId}>Opens at (optional schedule)</Label>
        <DateControl
          withTime
          id={opensId}
          value={toDatetimeLocalValue(current.opensAt)}
          onValueChange={(opensAt) => patch({ opensAt })}
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={closesId}>Closes at (optional schedule)</Label>
        <DateControl
          withTime
          id={closesId}
          value={toDatetimeLocalValue(current.closesAt)}
          onValueChange={(closesAt) => patch({ closesAt })}
        />
      </div>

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
