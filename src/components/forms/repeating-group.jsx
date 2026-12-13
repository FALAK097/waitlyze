import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function RepeatingGroup({ field, value, onChange, inputClass, errorId }) {
  const { columns, minRows, maxRows } = field.group;
  const rows = Array.isArray(value) ? value : [];
  const [removed, setRemoved] = useState(null);
  const [notice, setNotice] = useState("");
  const root = useRef(null);
  function change(next, index, message) {
    onChange(next);
    setNotice(message);
    requestAnimationFrame(() => {
      const inputs = root.current?.querySelectorAll("fieldset");
      (inputs?.[index]?.querySelector("input") || root.current?.querySelector("button"))?.focus();
    });
  }
  return (
    <div ref={root} className="grid min-w-0 gap-3 text-left">
      <span className="text-xs text-wl-muted">
        {minRows}–{maxRows} entries
      </span>
      {rows.map((row, i) => (
        <fieldset
          key={row.id}
          className="grid min-w-0 gap-3 rounded-wl border border-wl-input-border p-3"
        >
          <legend className="px-1 font-medium">
            {field.label} {i + 1}
          </legend>
          {columns.map((col) => (
            <label key={col.id} className="grid gap-1 text-sm">
              {col.label}
              <Input
                className={inputClass}
                type={col.type}
                step={col.type === "number" ? "any" : undefined}
                maxLength={240}
                aria-describedby={errorId}
                aria-invalid={!!errorId}
                value={row.values[col.id] || ""}
                onChange={(e) =>
                  onChange(
                    rows.with(i, { ...row, values: { ...row.values, [col.id]: e.target.value } }),
                  )
                }
              />
            </label>
          ))}
          <div className="flex flex-wrap gap-1">
            {i > 0 && (
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={() =>
                  change(rows.with(i, rows[i - 1]).with(i - 1, row), i - 1, "Entry moved up")
                }
              >
                Move up
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setRemoved({ row, i });
                change(rows.toSpliced(i, 1), Math.max(0, i - 1), "Entry removed");
              }}
            >
              Remove
            </Button>
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={rows.length >= maxRows}
          onClick={() =>
            change([...rows, { id: crypto.randomUUID(), values: {} }], rows.length, "Entry added")
          }
        >
          {rows.length ? "Add another" : "Add entry"}
        </Button>
        {removed && rows.length < maxRows && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              change(rows.toSpliced(removed.i, 0, removed.row), removed.i, "Entry restored");
              setRemoved(null);
            }}
          >
            Undo removal
          </Button>
        )}
      </div>
      <span role="status" className="sr-only">
        {notice} · {rows.length} {rows.length === 1 ? "entry" : "entries"}
      </span>
    </div>
  );
}
