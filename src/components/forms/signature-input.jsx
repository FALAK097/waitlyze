import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function SignatureInput({
  id,
  field,
  value,
  onChange,
  error,
  describedBy,
  waitListId,
  preview,
}) {
  const raw = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const method =
    raw.method === "typed" ? "typed" : raw.method === "uploaded" ? "uploaded" : "drawn";
  const signature = {
    method,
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
    file:
      raw.file && typeof raw.file === "object" && !Array.isArray(raw.file) && raw.file.key
        ? raw.file
        : null,
  };
  const uploadId = useId();
  const active = useRef(null);
  const surface = useRef(null);
  const latestRef = useRef(signature);
  const uploadSeqRef = useRef(0);
  const [drawing, setDrawing] = useState([]);
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadPreview, setUploadPreview] = useState("");
  useEffect(() => {
    latestRef.current = signature;
  });
  useEffect(() => {
    return () => {
      if (uploadPreview) URL.revokeObjectURL(uploadPreview);
    };
  }, [uploadPreview]);
  const count = signature.strokes?.reduce((n, s) => n + s.length, 0) || 0;
  const update = (patch) => onChange({ ...signature, ...patch });
  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploading) return;
    const mime = String(file.type || "").toLowerCase();
    if (!file.size || !ALLOWED_IMAGE_TYPES.has(mime)) {
      setNotice("Choose a PNG, JPG, or WebP image.");
      return;
    }
    const maxMb = Math.min(field.maxFileSizeMb || 5, 10);
    if (file.size > maxMb * 1024 * 1024) {
      setNotice(`Image must be smaller than ${maxMb}MB.`);
      return;
    }
    if (!preview && !waitListId) {
      setNotice("Upload is unavailable in this preview.");
      return;
    }
    setNotice("");
    const seq = ++uploadSeqRef.current;
    if (preview) {
      const localUrl = URL.createObjectURL(file);
      setUploadPreview(localUrl);
      onChange({
        ...latestRef.current,
        method: "uploaded",
        strokes: [],
        file: {
          key: "form-uploads/preview",
          url: "",
          name: file.name,
          size: file.size,
          type: mime,
        },
      });
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const data = await new Promise((resolve, reject) => {
        const fd = new FormData();
        fd.set("waitListId", waitListId);
        fd.set("fieldId", field.id);
        fd.set("file", file);
        const request = new XMLHttpRequest();
        request.open("POST", "/api/forms/upload");
        request.upload.onprogress = (ev) => {
          if (uploadSeqRef.current === seq && ev.lengthComputable && ev.total > 0)
            setProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
        };
        request.onload = () => {
          try {
            const payload = JSON.parse(request.responseText || "{}");
            if (request.status >= 200 && request.status < 300) resolve(payload);
            else reject(new Error(payload.error || "Upload failed."));
          } catch {
            reject(new Error("Upload failed."));
          }
        };
        request.onerror = () => reject(new Error("Upload failed."));
        request.send(fd);
      });
      if (uploadSeqRef.current !== seq || latestRef.current.method !== "uploaded") return;
      const localUrl = URL.createObjectURL(file);
      setUploadPreview(localUrl);
      onChange({
        ...latestRef.current,
        method: "uploaded",
        strokes: [],
        file: {
          key: data.key,
          url: data.url || "",
          name: data.name || file.name,
          size: data.size || file.size,
          type: data.type || mime,
        },
      });
    } catch (err) {
      if (uploadSeqRef.current === seq)
        setNotice(err?.message || "Could not upload signature image.");
    } finally {
      if (uploadSeqRef.current === seq) setUploading(false);
    }
  }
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
        {[
          { id: "drawn", label: "Draw signature" },
          { id: "typed", label: "Type signature" },
          { id: "uploaded", label: "Upload image" },
        ].map((option) => (
          <Button
            key={option.id}
            type="button"
            size="sm"
            variant={signature.method === option.id ? "default" : "outline"}
            aria-pressed={signature.method === option.id}
            onClick={() => {
              uploadSeqRef.current++;
              setUploading(false);
              active.current = null;
              setDrawing([]);
              setNotice("");
              update({ method: option.id, strokes: [], file: null });
            }}
          >
            {option.label}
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
      ) : signature.method === "uploaded" ? (
        <div className="grid gap-2">
          {signature.file ? (
            <div className="grid gap-2 rounded-wl border border-wl-input-border bg-white p-3 text-[#182018]">
              {(uploadPreview || signature.file.url) && (
                <img
                  src={uploadPreview || signature.file.url}
                  alt={signature.name ? `Signature of ${signature.name}` : "Uploaded signature"}
                  className="max-h-32 w-auto max-w-full object-contain"
                />
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-wl-muted">
                <span className="truncate">{signature.file.name}</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    uploadSeqRef.current++;
                    setUploading(false);
                    setUploadPreview("");
                    setNotice("");
                    update({ file: null });
                  }}
                >
                  Remove image
                </Button>
              </div>
            </div>
          ) : (
            <label
              htmlFor={uploadId}
              className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-wl border border-dashed border-wl-input-border px-4 py-6 text-center text-sm text-wl-muted transition hover:border-wl-text"
            >
              <span>
                {uploading
                  ? `Uploading signature… ${progress}%`
                  : "Upload signature image (PNG, JPG, WebP)"}
              </span>
              <input
                id={uploadId}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={uploading}
                aria-busy={uploading}
                className="sr-only"
                onChange={handleFileChange}
              />
            </label>
          )}
        </div>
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
