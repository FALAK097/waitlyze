import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SignatureInput({ id, field, value, onChange, error, describedBy }) {
  const raw = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const signature = {
    method: raw.method === "typed" ? "typed" : "drawn",
    name: typeof raw.name === "string" ? raw.name : "",
    strokes: Array.isArray(raw.strokes)
      ? raw.strokes
          .slice(0, 64)
          .filter(
            (stroke) =>
              Array.isArray(stroke) &&
              stroke.length <= 512 &&
              stroke.every(
                (point) =>
                  Array.isArray(point) &&
                  point.length === 2 &&
                  point.every(
                    (n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1,
                  ),
              ),
          )
      : [],
  };
  const active = useRef(null);
  const surface = useRef(null);
  const [drawing, setDrawing] = useState([]);
  const [notice, setNotice] = useState("");
  const count = signature.strokes?.reduce((n, s) => n + s.length, 0) || 0;
  const update = (patch) => onChange({ ...signature, ...patch });
  function point(event) {
    const box = surface.current.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)),
      Math.max(0, Math.min(1, (event.clientY - box.top) / box.height)),
    ];
  }
  function finish(event) {
    if (active.current?.id !== event.pointerId) return;
    const points = active.current.points;
    active.current = null;
    setDrawing([]);
    if (surface.current.hasPointerCapture(event.pointerId))
      surface.current.releasePointerCapture(event.pointerId);
    if (points.length >= 2) update({ strokes: [...(signature.strokes || []), points] });
  }
  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-invalid={!!error}
      aria-describedby={describedBy}
      className="grid min-w-0 gap-3"
    >
      <legend className="mb-2 font-medium">
        {field.label}
        {field.required ? " *" : ""}
      </legend>
      {field.description && <p className="text-sm text-wl-muted">{field.description}</p>}
      <label className="grid gap-2 text-sm">
        Full name
        <Input
          value={signature.name}
          maxLength={160}
          autoComplete="name"
          onChange={(e) => update({ name: e.target.value })}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {["drawn", "typed"].map((method) => (
          <Button
            key={method}
            type="button"
            size="sm"
            variant={signature.method === method ? "default" : "outline"}
            aria-pressed={signature.method === method}
            onClick={() => {
              active.current = null;
              setDrawing([]);
              update({ method, strokes: [] });
            }}
          >
            {method === "drawn" ? "Draw signature" : "Type signature"}
          </Button>
        ))}
      </div>
      {signature.method === "drawn" ? (
        <>
          <svg
            ref={surface}
            viewBox="0 0 600 200"
            style={{ width: "100%", height: "auto", aspectRatio: "3 / 1", pointerEvents: "auto" }}
            role="img"
            aria-label="Draw your signature here, or choose Type signature to use the keyboard"
            className="aspect-[3/1] w-full touch-none rounded-wl border border-wl-input-border bg-white text-[#182018]"
            onPointerDown={(e) => {
              if (e.button !== 0 || active.current) return;
              if ((signature.strokes?.length || 0) >= 64 || count >= 2048) {
                setNotice("Clear the signature to draw again.");
                return;
              }
              e.preventDefault();
              surface.current.setPointerCapture(e.pointerId);
              active.current = { id: e.pointerId, points: [point(e)] };
              setDrawing(active.current.points);
            }}
            onPointerMove={(e) => {
              if (active.current?.id !== e.pointerId) return;
              const points = active.current.points;
              if (points.length >= 512 || count + points.length >= 2048) {
                setNotice("Signature is full. Finish or clear it to draw again.");
                return;
              }
              const next = point(e);
              const last = points.at(-1);
              if (Math.hypot(next[0] - last[0], next[1] - last[1]) < 0.002) return;
              active.current.points = [...points, next];
              setDrawing(active.current.points);
            }}
            onPointerUp={finish}
            onPointerCancel={() => {
              active.current = null;
              setDrawing([]);
            }}
          >
            {[...(signature.strokes || []), drawing].map((stroke, index) => (
              <polyline
                key={index}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={stroke.map(([x, y]) => `${x * 600},${y * 200}`).join(" ")}
              />
            ))}
          </svg>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              active.current = null;
              setDrawing([]);
              setNotice("");
              update({ strokes: [] });
            }}
          >
            Clear signature
          </Button>
        </>
      ) : (
        <div
          className="rounded-wl border border-wl-input-border p-4 font-serif text-2xl italic"
          aria-live="polite"
        >
          {signature.name || "Your signature"}
        </div>
      )}
      {notice && (
        <p role="status" className="text-sm text-wl-muted">
          {notice}
        </p>
      )}
    </fieldset>
  );
}
