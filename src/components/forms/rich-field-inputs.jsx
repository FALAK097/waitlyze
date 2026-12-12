"use client";

import {
  ArrowDown01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Upload04Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useId, useState } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const SAFE_URL_RE = /^(?:https?:\/\/|\/(?!\/))/i;

function safeHref(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return SAFE_URL_RE.test(trimmed) ? trimmed : null;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function moveRadio(event) {
  const offset = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (!offset) return;
  event.preventDefault();
  const radios = Array.from(
    event.currentTarget.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]'),
  );
  const next =
    radios[(radios.indexOf(event.currentTarget) + offset + radios.length) % radios.length];
  next.focus();
  next.click();
}

function StarRatingInput({ id, field, value, onChange }) {
  const max = Math.min(Math.max(Number(field.max || 5), 3), 10);
  const current = Number(value) || 0;
  return (
    <div id={id} role="radiogroup" aria-label={field.label} className="flex flex-wrap gap-2">
      {Array.from({ length: max }, (_, idx) => {
        const score = idx + 1;
        const selected = current === score;
        return (
          <button
            key={score}
            type="button"
            role="radio"
            tabIndex={(current >= 1 && current <= max ? selected : idx === 0) ? 0 : -1}
            onKeyDown={moveRadio}
            aria-checked={selected}
            onClick={() => onChange(score)}
            className={cn(
              "inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-wl border px-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
              selected
                ? "border-wl-button bg-wl-button text-wl-button-text"
                : "border-wl-input-border bg-wl-input text-wl-input-text hover:border-wl-button",
            )}
          >
            <span>{score}</span>
          </button>
        );
      })}
    </div>
  );
}

function NpsScaleInput({ id, field, value, onChange }) {
  const hasVal = value !== undefined && value !== null && value !== "";
  const current = hasVal ? Number(value) : -1;
  return (
    <div id={id} role="radiogroup" aria-label={field.label} className="@container grid gap-2">
      <div className="grid grid-cols-6 gap-1.5 @min-[28rem]:grid-cols-11">
        {Array.from({ length: 11 }, (_, score) => {
          const selected = current === score;
          return (
            <button
              key={score}
              type="button"
              role="radio"
              tabIndex={(current >= 0 && current <= 10 ? selected : score === 0) ? 0 : -1}
              onKeyDown={moveRadio}
              aria-checked={selected}
              onClick={() => onChange(score)}
              className={cn(
                "flex h-11 items-center justify-center rounded-wl border text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
                selected
                  ? "border-wl-button bg-wl-button text-wl-button-text"
                  : "border-wl-input-border bg-wl-input text-wl-input-text hover:border-wl-button",
              )}
            >
              {score}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-wl-muted">
        <span>0 — Not at all likely</span>
        <span className="text-right">10 — Extremely likely</span>
      </div>
    </div>
  );
}

function FileUploadField({ id, field, value, onChange, waitListId }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const maxMb = field.maxFileSizeMb || 10;
  const accept =
    Array.isArray(field.allowedMimeTypes) && field.allowedMimeTypes.length > 0
      ? field.allowedMimeTypes.join(",")
      : ".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.docx,.zip";

  async function handleFileSelect(file) {
    if (!file) return;
    setUploadError("");
    if (file.size > maxMb * 1024 * 1024) {
      setUploadError(`File exceeds ${maxMb} MB limit.`);
      return;
    }
    if (!waitListId) {
      onChange({ key: "form-uploads/preview", name: file.name, size: file.size, type: file.type });
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.set("waitListId", waitListId);
      fd.set("fieldId", field.id);
      fd.set("file", file);
      const res = await fetch("/api/forms/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadError(data.error || "Upload failed.");
        return;
      }
      onChange({
        key: data.key,
        url: data.url,
        name: data.name || file.name,
        size: data.size || file.size,
        type: data.type || file.type,
      });
    } catch {
      setUploadError("Could not upload file. Try again.");
    } finally {
      setUploading(false);
    }
  }

  if (value && typeof value === "object" && value.url) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-wl border border-wl-input-border bg-wl-input px-4 py-3 text-sm text-wl-input-text">
        <div className="flex min-w-0 items-center gap-2.5">
          <HugeiconsIcon
            icon={CheckmarkCircle02Icon}
            size={18}
            className="shrink-0 text-wl-button"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="m-0 truncate font-medium">{value.name || "Uploaded file"}</p>
            {value.size ? (
              <p className="m-0 text-xs text-wl-muted">{formatBytes(value.size)}</p>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Remove uploaded file"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-wl-input-border text-wl-muted hover:text-wl-text"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={14} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-1.5">
      <label
        htmlFor={id}
        className={cn(
          "flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-wl border border-dashed border-wl-input-border bg-wl-input px-4 py-4 text-center transition hover:border-wl-button",
          uploading && "pointer-events-none opacity-60",
        )}
      >
        <HugeiconsIcon icon={Upload04Icon} size={20} className="text-wl-muted" aria-hidden="true" />
        <span className="text-sm font-medium text-wl-input-text">
          {uploading ? "Uploading file…" : "Choose a file or drop it here"}
        </span>
        <span className="text-xs text-wl-muted">Max size {maxMb} MB</span>
        <input
          id={id}
          type="file"
          accept={accept}
          className="sr-only"
          disabled={uploading}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFileSelect(file);
          }}
        />
      </label>
      {uploadError ? <p className="m-0 text-xs text-red-600">{uploadError}</p> : null}
    </div>
  );
}

/**
 * Renders any of the 15 form field types with accessible markup and Waitlyze CSS tokens.
 */
export function RichFieldInput({
  field,
  value,
  onChange,
  waitListId,
  controlClass,
  choiceVariant = "select",
  autoFocus = false,
  showShortcuts = false,
}) {
  const baseId = useId();
  const inputClass =
    controlClass ||
    "w-full min-w-0 rounded-wl border border-wl-input-border bg-wl-input px-4 text-base text-wl-input-text transition outline-none placeholder:text-wl-muted focus-visible:border-wl-button focus-visible:ring-2 focus-visible:ring-wl-button/20";

  if (field.type === "hidden") return null;

  if (field.type === "statement") {
    return (
      <div className="rounded-wl border border-wl-input-border bg-wl-input/50 px-5 py-4 text-left">
        <p className="m-0 text-base font-bold text-wl-text">{field.label}</p>
        {field.description ? (
          <p className="mt-1.5 mb-0 text-sm leading-relaxed text-wl-muted">{field.description}</p>
        ) : null}
      </div>
    );
  }

  if (field.type === "checkbox" || field.type === "consent") {
    const link = field.type === "consent" ? safeHref(field.consentUrl) : null;
    return (
      <div className="grid gap-1 text-left">
        <label
          htmlFor={baseId}
          className="flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed text-wl-text"
        >
          <input
            id={baseId}
            type="checkbox"
            checked={Boolean(value)}
            required={field.required === true}
            onChange={(event) => onChange(event.target.checked)}
            className="mt-1 size-4 shrink-0 cursor-pointer accent-wl-button"
          />
          <span>
            {field.label}
            {field.required ? " *" : ""}
            {link ? (
              <>
                {" "}
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:opacity-80"
                >
                  {field.consentLinkLabel || "View details"}
                </a>
              </>
            ) : null}
          </span>
        </label>
        {field.description ? (
          <p className="m-0 pl-6 text-xs text-wl-muted">{field.description}</p>
        ) : null}
      </div>
    );
  }

  const labelEl = (
    <div className="grid gap-0.5 text-left">
      <label
        htmlFor={baseId}
        className={cn(
          "block font-bold wrap-anywhere text-wl-text",
          showShortcuts ? "text-lg leading-snug sm:text-xl" : "text-sm",
        )}
      >
        {field.label}
        {field.required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {field.description ? (
        <span className="text-xs font-normal text-wl-muted">{field.description}</span>
      ) : null}
    </div>
  );

  if (field.type === "textarea") {
    return (
      <div className="grid gap-1.5">
        {labelEl}
        <textarea
          id={baseId}
          rows={4}
          autoFocus={autoFocus}
          required={field.required === true}
          maxLength={field.maxLength || 2000}
          placeholder={field.placeholder || "Type your answer…"}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
          className={cn(inputClass, "min-h-24 resize-y py-3 leading-relaxed")}
        />
      </div>
    );
  }

  if (field.type === "select" && choiceVariant === "cards") {
    const options = Array.isArray(field.options) ? field.options : [];
    return (
      <div className="grid gap-2">
        {labelEl}
        <div role="radiogroup" aria-label={field.label} className="grid gap-2">
          {options.map((option, idx) => {
            const selected = value === option;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                tabIndex={(options.includes(value) ? selected : idx === 0) ? 0 : -1}
                onKeyDown={moveRadio}
                aria-checked={selected}
                onClick={() => onChange(option)}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-wl border px-4 py-3 text-left text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
                  selected
                    ? "border-wl-button bg-wl-button text-wl-button-text"
                    : "border-wl-input-border bg-wl-input text-wl-input-text hover:border-wl-button",
                )}
              >
                <span className="flex items-center gap-3">
                  {showShortcuts && idx < 9 ? (
                    <span
                      className={cn(
                        "inline-flex size-6 shrink-0 items-center justify-center rounded border text-xs font-bold",
                        selected
                          ? "border-wl-button-text/30 bg-wl-button-text/15"
                          : "border-wl-input-border text-wl-muted",
                      )}
                    >
                      {idx + 1}
                    </span>
                  ) : null}
                  <span>{option}</span>
                </span>
                {selected ? (
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (field.type === "select") {
    const options = Array.isArray(field.options) ? field.options : [];
    return (
      <div className="grid gap-1.5">
        {labelEl}
        <div className="relative">
          <select
            id={baseId}
            required={field.required === true}
            value={typeof value === "string" ? value : ""}
            onChange={(event) => onChange(event.target.value)}
            className={cn(inputClass, "h-12 appearance-none pr-10")}
          >
            <option value="">{field.placeholder || "Choose an option"}</option>
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-wl-muted"
          />
        </div>
      </div>
    );
  }

  if (field.type === "multiselect") {
    const options = Array.isArray(field.options) ? field.options : [];
    const selectedValues = Array.isArray(value) ? value : [];
    const toggle = (option) => {
      if (selectedValues.includes(option)) {
        onChange(selectedValues.filter((item) => item !== option));
      } else {
        onChange([...selectedValues, option]);
      }
    };
    return (
      <div className="grid gap-2">
        {labelEl}
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((option) => {
            const active = selectedValues.includes(option);
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(option)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-wl border px-3.5 py-2.5 text-left text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
                  active
                    ? "border-wl-button bg-wl-button text-wl-button-text"
                    : "border-wl-input-border bg-wl-input text-wl-input-text hover:border-wl-button",
                )}
              >
                <span>{option}</span>
                {active ? (
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (field.type === "rating") {
    return (
      <div className="grid gap-2">
        {labelEl}
        <StarRatingInput id={baseId} field={field} value={value} onChange={onChange} />
      </div>
    );
  }

  if (field.type === "nps") {
    return (
      <div className="grid gap-2">
        {labelEl}
        <NpsScaleInput id={baseId} field={field} value={value} onChange={onChange} />
      </div>
    );
  }

  if (field.type === "file") {
    return (
      <div className="grid gap-2">
        {labelEl}
        <FileUploadField
          id={baseId}
          field={field}
          value={value}
          onChange={onChange}
          waitListId={waitListId}
        />
      </div>
    );
  }

  const htmlType =
    field.type === "number"
      ? "number"
      : field.type === "date"
        ? "date"
        : field.type === "url"
          ? "url"
          : field.type === "phone"
            ? "tel"
            : "text";

  return (
    <div className="grid gap-1.5">
      {labelEl}
      <Input
        id={baseId}
        type={htmlType}
        autoFocus={autoFocus}
        required={field.required === true}
        min={field.type === "number" && field.min != null ? field.min : undefined}
        max={field.type === "number" && field.max != null ? field.max : undefined}
        maxLength={field.maxLength || 320}
        placeholder={
          field.placeholder ||
          (field.type === "url"
            ? "https://example.com"
            : field.type === "phone"
              ? "+1 415 555 0100"
              : "")
        }
        value={value == null ? "" : String(value)}
        onChange={(event) => onChange(event.target.value)}
        className={cn(inputClass, "h-12 min-h-12")}
      />
    </div>
  );
}
