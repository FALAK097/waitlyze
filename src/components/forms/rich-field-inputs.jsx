"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  DragDropIcon,
  StarIcon,
  Upload04Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { getCountries } from "react-phone-number-input";
import countryLabels from "react-phone-number-input/locale/en.json";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { DateControl } from "@/components/ui/date-control";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { sanitizeCustomFieldAnswers } from "@/lib/campaigns/form-rules.mjs";
import { addressCountries } from "@/lib/forms/field-validation.mjs";
import { acceptsUpload } from "@/lib/forms/upload-types.mjs";
import { cn } from "@/lib/utils";

import { MatrixInput } from "./matrix-input";
import { RepeatingGroup } from "./repeating-group";
import { SignatureInput } from "./signature-input";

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
    event.currentTarget
      .closest('[role="radiogroup"]')
      .querySelectorAll('[role="radio"]:not(:disabled)'),
  );
  const next =
    radios[(radios.indexOf(event.currentTarget) + offset + radios.length) % radios.length];
  next.focus();
  next.click();
}

function StarRatingInput({ id, field, value, onChange, onCommit }) {
  const max = Math.min(Math.max(Number(field.max || 5), 3), 10);
  const current = Number(value) || 0;
  const [hovered, setHovered] = useState(0);
  const activeUntil = hovered || current;
  return (
    <div id={id} role="radiogroup" aria-label={field.label} className="grid gap-1.5">
      <div className="flex flex-wrap gap-2" onMouseLeave={() => setHovered(0)}>
        {Array.from({ length: max }, (_, idx) => {
          const score = idx + 1;
          const selected = current === score;
          const filled = score <= activeUntil;
          return (
            <Button
              variant="ghost"
              size="auto"
              key={score}
              type="button"
              role="radio"
              aria-label={`${score} of ${max} stars`}
              tabIndex={(current >= 1 && current <= max ? selected : idx === 0) ? 0 : -1}
              onKeyDown={moveRadio}
              aria-checked={selected}
              onMouseEnter={() => setHovered(score)}
              onClick={(event) => {
                onChange(score);
                if (event.detail > 0) onCommit?.();
              }}
              className={cn(
                "inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-wl border px-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
                selected
                  ? "border-wl-button bg-wl-button text-wl-button-text"
                  : filled
                    ? "border-wl-button text-wl-text"
                    : "border-wl-input-border bg-wl-input text-wl-input-text hover:border-wl-button",
              )}
            >
              <HugeiconsIcon
                icon={StarIcon}
                size={16}
                fill={filled ? "currentColor" : "none"}
                aria-hidden="true"
              />
              <span className="tabular-nums">{score}</span>
            </Button>
          );
        })}
      </div>
      {(field.lowLabel || field.highLabel) && (
        <div className="flex items-center justify-between gap-3 text-xs text-wl-muted">
          <span>{field.lowLabel || ""}</span>
          <span className="text-right">{field.highLabel || ""}</span>
        </div>
      )}
    </div>
  );
}

function NpsScaleInput({ id, field, value, onChange, onCommit }) {
  const hasVal = value !== undefined && value !== null && value !== "";
  const current = hasVal ? Number(value) : -1;
  return (
    <div id={id} role="radiogroup" aria-label={field.label} className="@container grid gap-2">
      <div className="grid grid-cols-6 gap-1.5 @min-[28rem]:grid-cols-11">
        {Array.from({ length: 11 }, (_, score) => {
          const selected = current === score;
          return (
            <Button
              variant="ghost"
              size="auto"
              key={score}
              type="button"
              role="radio"
              tabIndex={(current >= 0 && current <= 10 ? selected : score === 0) ? 0 : -1}
              onKeyDown={moveRadio}
              aria-checked={selected}
              onClick={(event) => {
                onChange(score);
                if (event.detail > 0) onCommit?.();
              }}
              className={cn(
                "flex h-11 items-center justify-center rounded-wl border text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
                selected
                  ? "border-wl-button bg-wl-button text-wl-button-text"
                  : "border-wl-input-border bg-wl-input text-wl-input-text hover:border-wl-button",
              )}
            >
              {score}
            </Button>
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

function LinearScaleInput({ id, field, value, onChange, onCommit }) {
  const min = Number.isInteger(field.min) ? field.min : 1;
  const max = Number.isInteger(field.max) ? field.max : 5;
  const points = Array.from({ length: Math.max(2, max - min + 1) }, (_, idx) => min + idx);
  const hasVal = value !== undefined && value !== null && value !== "";
  const current = hasVal ? Number(value) : null;
  return (
    <div id={id} role="radiogroup" aria-label={field.label} className="@container grid gap-2">
      <div className="grid grid-cols-5 gap-1.5 @min-[28rem]:flex @min-[28rem]:flex-wrap">
        {points.map((score) => {
          const selected = current === score;
          return (
            <Button
              variant="ghost"
              size="auto"
              key={score}
              type="button"
              role="radio"
              tabIndex={
                (current != null && current >= min && current <= max ? selected : score === min)
                  ? 0
                  : -1
              }
              onKeyDown={moveRadio}
              aria-checked={selected}
              onClick={(event) => {
                onChange(score);
                if (event.detail > 0) onCommit?.();
              }}
              className={cn(
                "flex h-11 min-w-10 flex-1 items-center justify-center rounded-wl border text-sm font-semibold tabular-nums transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
                selected
                  ? "border-wl-button bg-wl-button text-wl-button-text"
                  : "border-wl-input-border bg-wl-input text-wl-input-text hover:border-wl-button",
              )}
            >
              {score}
            </Button>
          );
        })}
      </div>
      {(field.lowLabel || field.highLabel) && (
        <div className="flex items-center justify-between gap-3 text-xs text-wl-muted">
          <span>{field.lowLabel || ""}</span>
          <span className="text-right">{field.highLabel || ""}</span>
        </div>
      )}
    </div>
  );
}

function SortableRankRow({ option, index, total, onMoveUp, onMoveDown, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: option,
  });
  return (
    <li
      ref={setNodeRef}
      style={{
        "--sortable-transform": CSS.Transform.toString(transform),
        "--sortable-transition": transition,
      }}
      className={cn(
        "sortable-block-row flex min-h-11 items-center gap-2 rounded-wl border border-wl-input-border bg-wl-input px-3 py-2 text-sm text-wl-input-text",
        isDragging && "z-10 opacity-85 ring-2 ring-wl-button/30",
      )}
    >
      <Button
        {...attributes}
        {...listeners}
        type="button"
        variant="ghost"
        size="auto"
        aria-label={`Drag ${option} to reorder`}
        className="inline-flex min-h-9 min-w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-wl-muted hover:text-wl-text active:cursor-grabbing"
      >
        <HugeiconsIcon icon={DragDropIcon} size={15} aria-hidden="true" />
      </Button>
      <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded border border-wl-input-border text-xs font-bold text-wl-muted tabular-nums">
        #{index + 1}
      </span>
      <span className="min-w-0 flex-1 font-medium wrap-anywhere">{option}</span>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="auto"
          disabled={index === 0}
          aria-label={`Move ${option} up`}
          onClick={onMoveUp}
          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-md border border-wl-input-border text-wl-muted hover:text-wl-text disabled:opacity-40"
        >
          <HugeiconsIcon icon={ArrowUp01Icon} size={14} aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="auto"
          disabled={index === total - 1}
          aria-label={`Move ${option} down`}
          onClick={onMoveDown}
          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-md border border-wl-input-border text-wl-muted hover:text-wl-text disabled:opacity-40"
        >
          <HugeiconsIcon icon={ArrowDown01Icon} size={14} aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="auto"
          aria-label={`Remove ${option} from ranking`}
          onClick={onRemove}
          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-md border border-wl-input-border text-wl-muted hover:text-wl-text"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={14} aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

function RankingInput({ id, field, value, onChange, describedBy }) {
  const allOptions = useMemo(
    () => (Array.isArray(field.options) ? field.options : []),
    [field.options],
  );
  const ranked = useMemo(() => {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    const out = [];
    for (const item of value) {
      if (allOptions.includes(item) && !seen.has(item)) {
        seen.add(item);
        out.push(item);
      }
    }
    return out;
  }, [value, allOptions]);
  const unranked = allOptions.filter((opt) => !ranked.includes(opt));
  const [announcement, setAnnouncement] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const addItem = (option) => {
    const next = [...ranked, option];
    onChange(next);
    setAnnouncement(`Ranked ${option} as number ${next.length}.`);
  };
  const moveItem = (from, to) => {
    if (to < 0 || to >= ranked.length || from === to) return;
    const next = arrayMove(ranked, from, to);
    onChange(next);
    setAnnouncement(`Moved ${ranked[from]} to position ${to + 1} of ${next.length}.`);
  };
  const removeItem = (option) => {
    const next = ranked.filter((item) => item !== option);
    onChange(next);
    setAnnouncement(`Removed ${option} from ranking.`);
  };
  const rankRemaining = () => {
    const next = [...ranked, ...unranked];
    onChange(next);
    setAnnouncement(`Ranked all ${next.length} choices.`);
  };

  return (
    <div id={id} aria-describedby={describedBy} className="grid gap-3">
      {ranked.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={({ active, over }) => {
            if (!over || active.id === over.id) return;
            const from = ranked.indexOf(active.id);
            const to = ranked.indexOf(over.id);
            if (from >= 0 && to >= 0) moveItem(from, to);
          }}
        >
          <SortableContext items={ranked} strategy={verticalListSortingStrategy}>
            <ol
              aria-label={`${field.label} ranked order`}
              className="m-0 grid list-none gap-1.5 p-0"
            >
              {ranked.map((option, idx) => (
                <SortableRankRow
                  key={option}
                  option={option}
                  index={idx}
                  total={ranked.length}
                  onMoveUp={() => moveItem(idx, idx - 1)}
                  onMoveDown={() => moveItem(idx, idx + 1)}
                  onRemove={() => removeItem(option)}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      )}
      {unranked.length > 0 && (
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-wl-muted">
            <span>
              {ranked.length === 0
                ? "Select choices in priority order"
                : `Remaining choices (${unranked.length})`}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="auto"
              onClick={rankRemaining}
              className="text-xs font-medium text-wl-text underline underline-offset-4"
            >
              Rank remaining in order
            </Button>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {unranked.map((option) => (
              <Button
                key={option}
                variant="ghost"
                size="auto"
                type="button"
                onClick={() => addItem(option)}
                className="flex min-h-11 items-center justify-between gap-2 rounded-wl border border-dashed border-wl-input-border bg-wl-input px-3.5 py-2.5 text-left text-sm font-medium text-wl-input-text transition hover:border-wl-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent"
              >
                <span className="min-w-0 wrap-anywhere">{option}</span>
                <span aria-hidden="true" className="text-xs font-bold text-wl-muted">
                  +
                </span>
              </Button>
            ))}
          </div>
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
    </div>
  );
}

function FileUploadField({
  id,
  field,
  value,
  onChange,
  waitListId,
  remaining = 1,
  disabled = false,
  onBusy,
}) {
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const maxMb = field.maxFileSizeMb || 10;
  const accept =
    Array.isArray(field.allowedMimeTypes) && field.allowedMimeTypes.length > 0
      ? field.allowedMimeTypes.join(",")
      : ".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.docx,.zip";

  async function handleSelection(list) {
    if (!list.length || uploading) return;
    if (list.length > remaining) {
      setUploadError("Choose up to " + remaining + " more files.");
      return;
    }
    setUploading(true);
    onBusy?.(true);
    const uploaded = [];
    try {
      for (const file of list) {
        const data = await upload(file);
        if (!data) break;
        uploaded.push(data);
      }
      if (uploaded.length) onChange(field.maxFiles > 1 ? uploaded : uploaded[0]);
    } finally {
      setUploading(false);
      onBusy?.(false);
    }
  }

  async function upload(file) {
    if (!file.size || !acceptsUpload(field, file.type.toLowerCase())) {
      setUploadError(
        !file.size ? "Choose a non-empty file." : "Choose an allowed file type: " + accept,
      );
      return;
    }
    setUploadError("");
    if (file.size > maxMb * 1024 * 1024) {
      setUploadError(`File exceeds ${maxMb} MB limit.`);
      return;
    }
    if (!waitListId) {
      return { key: "form-uploads/preview", name: file.name, size: file.size, type: file.type };
    }
    setProgress(0);
    try {
      const fd = new FormData();
      fd.set("waitListId", waitListId);
      fd.set("fieldId", field.id);
      fd.set("file", file);
      const request = new XMLHttpRequest();
      request.open("POST", "/api/forms/upload");
      request.responseType = "json";
      request.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total)
          setProgress(Math.floor((100 * event.loaded) / event.total));
      };
      await new Promise((resolve, reject) => {
        request.onload = resolve;
        request.onerror = request.onabort = reject;
        request.send(fd);
      });
      const data = request.response || {};
      if (request.status < 200 || request.status >= 300 || !data.key) {
        setUploadError(data.error || "Upload failed.");
        return;
      }
      return {
        key: data.key,
        url: data.url,
        name: data.name || file.name,
        size: data.size || file.size,
        type: data.type || file.type,
      };
    } catch {
      setUploadError("Could not upload file. Try again.");
    }
  }

  if (value && typeof value === "object" && value.key) {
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
        <Button
          variant="ghost"
          size="auto"
          type="button"
          onClick={() => onChange(null)}
          disabled={disabled}
          aria-label={"Remove " + value.name}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-wl-input-border text-wl-muted hover:text-wl-text"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={14} aria-hidden="true" />
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-1.5">
      <label
        htmlFor={id}
        className={cn(
          "relative flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-wl border border-dashed border-wl-input-border bg-wl-input px-4 py-4 text-center transition focus-within:ring-2 hover:border-wl-button",
          uploading && "opacity-60",
        )}
      >
        <HugeiconsIcon icon={Upload04Icon} size={20} className="text-wl-muted" aria-hidden="true" />
        <span className="text-sm font-medium text-wl-input-text">
          {uploading
            ? progress === 100
              ? "Saving file…"
              : `Uploading file… ${progress}%`
            : "Choose a file or drop it here"}
        </span>
        <span className="text-xs text-wl-muted">Max size {maxMb} MB</span>
        <Input
          id={id}
          type="file"
          multiple={remaining > 1}
          aria-busy={uploading}
          accept={accept}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          disabled={uploading}
          onChange={(event) => {
            const files = Array.from(event.target.files || []);
            event.target.value = "";
            void handleSelection(files);
          }}
        />
      </label>
      {uploadError ? (
        <p role="alert" className="m-0 text-xs text-red-600">
          {uploadError}
        </p>
      ) : null}
    </div>
  );
}

const ALL_COUNTRIES = getCountries()
  .map((code) => ({ code, name: countryLabels[code] || code }))
  .sort((a, b) => a.name.localeCompare(b.name));

function AddressInput({ id, field, value, onChange, inputClass, invalid, describedBy }) {
  const parts = value && typeof value === "object" ? value : {};
  const accepted = addressCountries(field);
  const countries = useMemo(
    () =>
      accepted.length ? ALL_COUNTRIES.filter(({ code }) => accepted.includes(code)) : ALL_COUNTRIES,
    [accepted],
  );
  const country = parts.country || (accepted.length === 1 ? accepted[0] : "");
  const set = (key, next) => onChange({ ...parts, country, [key]: next });
  const control = cn(inputClass, "h-12 min-h-12");
  const shared = { "aria-invalid": invalid || undefined, "aria-describedby": describedBy };
  return (
    <div id={id} role="group" aria-label={field.label} className="grid gap-2 sm:grid-cols-6">
      <Input
        className={cn(control, "sm:col-span-6")}
        aria-label="Street address"
        autoComplete="address-line1"
        placeholder="Street address"
        maxLength={200}
        value={parts.line1 || ""}
        onChange={(event) => set("line1", event.target.value)}
        {...shared}
      />
      <Input
        className={cn(control, "sm:col-span-6")}
        aria-label="Apartment, suite or unit (optional)"
        autoComplete="address-line2"
        placeholder="Apartment, suite or unit (optional)"
        maxLength={200}
        value={parts.line2 || ""}
        onChange={(event) => set("line2", event.target.value)}
      />
      <Input
        className={cn(control, "sm:col-span-3")}
        aria-label="City"
        autoComplete="address-level2"
        placeholder="City"
        maxLength={120}
        value={parts.city || ""}
        onChange={(event) => set("city", event.target.value)}
        {...shared}
      />
      <Input
        className={cn(control, "sm:col-span-3")}
        aria-label="State, province or region (optional)"
        autoComplete="address-level1"
        placeholder="State or region (optional)"
        maxLength={120}
        value={parts.region || ""}
        onChange={(event) => set("region", event.target.value)}
      />
      <Input
        className={cn(control, "sm:col-span-2")}
        aria-label="Postal code (optional)"
        autoComplete="postal-code"
        placeholder="Postal code (optional)"
        maxLength={20}
        value={parts.postalCode || ""}
        onChange={(event) => set("postalCode", event.target.value)}
      />
      <ChoiceSelect
        aria-label="Country"
        className={cn(inputClass, "min-h-12 sm:col-span-4")}
        value={country}
        onValueChange={(value) => set("country", value)}
        options={[
          { value: "", label: "Country" },
          ...countries.map(({ code, name }) => ({ value: code, label: name })),
        ]}
        {...shared}
      />
    </div>
  );
}

function subscribeUtcDay(notify) {
  let timer;
  function schedule() {
    const now = Date.now();
    const midnight = new Date(now).setUTCHours(24, 0, 0, 0);
    timer = setTimeout(() => {
      notify();
      schedule();
    }, midnight - now);
  }
  schedule();
  return () => clearTimeout(timer);
}

const utcTime = () => new Date().toISOString().slice(11, 16);
function subscribeMinute(notify) {
  const timer = setInterval(notify, 1000);
  return () => clearInterval(timer);
}
const utcDay = () => new Date().toISOString().slice(0, 10);
const noDay = () => undefined;
const noSubscription = () => () => {};

function useDateBounds(field) {
  const limit =
    field.type === "date" || field.type === "daterange" ? (field.dateLimit ?? "future") : undefined;
  const enabled = limit === "future" || limit === "past";
  // Leave time-dependent bounds unset until hydration. Validation uses UTC too.
  const today = useSyncExternalStore(
    enabled ? subscribeUtcDay : noSubscription,
    enabled ? utcDay : noDay,
    noDay,
  );
  return {
    earliest: [limit === "future" ? today : "", field.minDate || ""].filter(Boolean).sort().at(-1),
    latest: [limit === "past" ? today : "", field.maxDate || ""].filter(Boolean).sort().at(0),
  };
}

function DateRangeInput({
  id,
  field,
  value,
  onChange,
  inputClass,
  invalid,
  describedBy,
  earliest,
  latest,
}) {
  const range = value && typeof value === "object" ? value : {};
  const control = cn(inputClass, "h-12 min-h-12");
  const shared = { "aria-invalid": invalid || undefined, "aria-describedby": describedBy };
  return (
    <div id={id} role="group" aria-label={field.label} className="grid gap-2 sm:grid-cols-2">
      <label htmlFor={id + "-start"} className="grid gap-1 text-xs font-medium text-wl-muted">
        From
        <DateControl
          id={id + "-start"}
          className={control}
          value={range.start || ""}
          min={earliest}
          max={latest && (!range.end || range.end > latest) ? latest : range.end || undefined}
          onValueChange={(start) => onChange({ ...range, start })}
          {...shared}
        />
      </label>
      <label htmlFor={id + "-end"} className="grid gap-1 text-xs font-medium text-wl-muted">
        To (included)
        <DateControl
          id={id + "-end"}
          className={control}
          value={range.end || ""}
          max={latest}
          min={
            earliest && (!range.start || range.start < earliest)
              ? earliest
              : range.start || undefined
          }
          onValueChange={(end) => onChange({ ...range, end })}
          {...shared}
        />
      </label>
    </div>
  );
}

/**
 * Renders any form field type with accessible markup and Waitlyze CSS tokens.
 * `error` is shown under the field and linked to its input.
 */
export function RichFieldInput(props) {
  const { field, value } = props;
  const [invalid, setInvalid] = useState(null);
  useEffect(() => {
    if (
      ![
        "url",
        "phone",
        "text",
        "textarea",
        "number",
        "time",
        "date",
        "daterange",
        "address",
      ].includes(field.type) ||
      !value
    )
      return;
    const timer = setTimeout(() => {
      const { error } = sanitizeCustomFieldAnswers({ customFields: [field] }, [
        { id: field.id, value },
      ]);
      setInvalid(error ? { value, error } : null);
    }, 450);
    return () => clearTimeout(timer);
  }, [field, value]);
  const error = props.error || (invalid?.value === value && invalid?.error);
  const errorId = useId();
  return (
    <div data-field-id={field.id} className="contents">
      <FieldBody {...props} error={error} errorId={error ? errorId : undefined} />
      {error ? (
        <p id={errorId} role="alert" className="m-0 text-left text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function SelectWithOther({
  id,
  field,
  labelEl,
  searchBox,
  search,
  choiceVariant,
  searchable,
  showShortcuts,
  value,
  onChange,
  onCommit,
  full,
  inputClass,
  error,
  errorId,
}) {
  const [otherState, setOtherState] = useState({ active: false, text: "", syncedValue: "" });
  const allOptions = Array.isArray(field.options) ? field.options : [];
  const isCustomProp = typeof value === "string" && value !== "" && !allOptions.includes(value);
  const activeFromDraft = otherState.active && value === otherState.syncedValue;
  const otherActive = Boolean(field.allowOther && (isCustomProp || activeFromDraft));
  const otherInputValue = activeFromDraft ? otherState.text : isCustomProp ? value : "";
  const otherLabel = field.otherLabel || "Other";
  const otherInput = otherActive ? (
    <Input
      type="text"
      aria-label={otherLabel}
      placeholder="Please specify…"
      maxLength={200}
      aria-invalid={error ? true : undefined}
      aria-describedby={errorId}
      value={otherInputValue}
      onChange={(event) => {
        const nextText = event.target.value;
        setOtherState({ active: true, text: nextText, syncedValue: nextText });
        onChange(nextText);
      }}
      className={cn(inputClass, "h-12 min-h-12")}
    />
  ) : null;

  if (choiceVariant === "cards" && !searchable) {
    return (
      <div className="grid gap-2">
        {labelEl}
        <div role="radiogroup" aria-label={field.label} className="grid gap-2">
          {allOptions.map((option, idx) => {
            const selected = !otherActive && value === option;
            return (
              <Button
                variant="ghost"
                size="auto"
                key={option}
                type="button"
                role="radio"
                disabled={full(option)}
                tabIndex={
                  (
                    !otherActive && allOptions.includes(value) && !full(value)
                      ? selected
                      : !otherActive && idx === allOptions.findIndex((o) => !full(o))
                  )
                    ? 0
                    : -1
                }
                onKeyDown={moveRadio}
                aria-checked={selected}
                onClick={(event) => {
                  setOtherState({ active: false, text: "", syncedValue: "" });
                  onChange(option);
                  if (event.detail > 0) onCommit?.();
                }}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-wl border px-4 py-3 text-left text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent disabled:cursor-not-allowed disabled:opacity-60",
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
                  <span>
                    {option}
                    {full(option) ? " (Full)" : ""}
                  </span>
                </span>
                {selected ? (
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} aria-hidden="true" />
                ) : null}
              </Button>
            );
          })}
          {field.allowOther ? (
            <Button
              variant="ghost"
              size="auto"
              type="button"
              role="radio"
              tabIndex={otherActive || allOptions.every(full) ? 0 : -1}
              onKeyDown={moveRadio}
              aria-checked={otherActive}
              onClick={() => {
                const nextText = otherInputValue;
                setOtherState({ active: true, text: nextText, syncedValue: nextText });
                if (!isCustomProp && !activeFromDraft) onChange("");
              }}
              className={cn(
                "flex items-center justify-between gap-3 rounded-wl border px-4 py-3 text-left text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
                otherActive
                  ? "border-wl-button bg-wl-button text-wl-button-text"
                  : "border-wl-input-border bg-wl-input text-wl-input-text hover:border-wl-button",
              )}
            >
              <span>{otherLabel}</span>
              {otherActive ? (
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} aria-hidden="true" />
              ) : null}
            </Button>
          ) : null}
        </div>
        {otherInput}
      </div>
    );
  }

  const options = allOptions.filter(
    (option) => option === value || option.toLowerCase().includes(search.toLowerCase()),
  );
  const selectValue = otherActive
    ? "o"
    : typeof value === "string" && allOptions.includes(value)
      ? "p:" + value
      : "";
  return (
    <div className="grid gap-1.5">
      {labelEl}
      {searchBox}
      <div className="relative">
        <ChoiceSelect
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          aria-label={field.label}
          required={field.required === true}
          value={selectValue}
          onValueChange={(next) => {
            if (field.allowOther && next === "o") {
              const nextText = otherInputValue;
              setOtherState({ active: true, text: nextText, syncedValue: nextText });
              if (!isCustomProp && !activeFromDraft) onChange("");
            } else if (next.startsWith("p:")) {
              setOtherState({ active: false, text: "", syncedValue: "" });
              onChange(next.slice(2));
              onCommit?.();
            } else {
              setOtherState({ active: false, text: "", syncedValue: "" });
              onChange("");
            }
          }}
          className={cn(inputClass, "min-h-12")}
          options={[
            { value: "", label: field.placeholder || "Choose an option" },
            ...options.map((option) => ({
              value: "p:" + option,
              disabled: full(option),
              label: full(option) ? option + " · Full" : option,
            })),
            ...(field.allowOther ? [{ value: "o", label: otherLabel }] : []),
          ]}
        />
      </div>
      {otherInput}
    </div>
  );
}

function MultiselectField({
  field,
  labelEl,
  searchBox,
  search,
  searchable,
  showShortcuts,
  value,
  onChange,
  full,
  inputClass,
  error,
  errorId,
}) {
  const [otherDraft, setOtherDraft] = useState({
    active: false,
    text: "",
    syncedText: "",
    injected: null,
  });
  const allOptions = Array.isArray(field.options) ? field.options : [];
  const selectedValues = Array.isArray(value) ? value : [];
  const activeInjected =
    otherDraft.active && otherDraft.injected && selectedValues.includes(otherDraft.injected)
      ? otherDraft.injected
      : null;
  const selectedPresets = selectedValues.filter(
    (item) => allOptions.includes(item) && item !== activeInjected,
  );
  const latestPresetsRef = useRef(selectedPresets);
  useEffect(() => {
    latestPresetsRef.current = selectedPresets;
  }, [selectedPresets]);
  const externalCustom = field.allowOther
    ? (selectedValues.find((item) => !allOptions.includes(item)) ?? "")
    : "";
  const draftStillSynced =
    otherDraft.active &&
    (otherDraft.syncedText === "" || selectedValues.includes(otherDraft.syncedText));
  const otherActive = Boolean(field.allowOther && (externalCustom !== "" || draftStillSynced));
  const otherInputValue = draftStillSynced ? otherDraft.text : externalCustom;
  const otherLabel = field.otherLabel || "Other";
  const options = allOptions.filter(
    (option) =>
      selectedPresets.includes(option) || option.toLowerCase().includes(search.toLowerCase()),
  );
  const emit = (nextPresets, nextOtherActive, nextText) => {
    const customText = nextOtherActive ? nextText : "";
    const matchesUnselectedPreset =
      customText !== "" && allOptions.includes(customText) && !nextPresets.includes(customText);
    const nextInjected = matchesUnselectedPreset ? customText : null;
    const emitted =
      customText !== "" && !nextPresets.includes(customText)
        ? [...nextPresets, customText]
        : nextPresets;
    latestPresetsRef.current = nextPresets;
    setOtherDraft({
      active: nextOtherActive,
      text: customText,
      syncedText: customText,
      injected: nextInjected,
    });
    onChange(emitted);
  };
  const toggle = (option) => {
    const current = latestPresetsRef.current;
    const nextPresets = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    emit(nextPresets, otherActive, otherInputValue);
  };
  return (
    <div className="grid gap-2">
      {labelEl}
      {searchBox}
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option, idx) => {
          const active = selectedPresets.includes(option);
          return (
            <Button
              variant="ghost"
              size="auto"
              key={option}
              type="button"
              disabled={!active && full(option)}
              role="checkbox"
              aria-checked={active}
              data-preset-option=""
              onClick={() => toggle(option)}
              className={cn(
                "flex min-h-11 items-center justify-between gap-2 rounded-wl border px-3.5 py-2.5 text-left text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
                active
                  ? "border-wl-button bg-wl-button text-wl-button-text"
                  : "border-wl-input-border bg-wl-input text-wl-input-text hover:border-wl-button",
              )}
            >
              <span className="flex items-center gap-2.5">
                {showShortcuts && !searchable && idx < 9 ? (
                  <span
                    className={cn(
                      "inline-flex size-6 shrink-0 items-center justify-center rounded border text-xs font-bold",
                      active
                        ? "border-wl-button-text/30 bg-wl-button-text/15"
                        : "border-wl-input-border text-wl-muted",
                    )}
                  >
                    {idx + 1}
                  </span>
                ) : null}
                <span>
                  {option}
                  {full(option) ? " · Full" : ""}
                </span>
              </span>
              {active ? (
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} aria-hidden="true" />
              ) : null}
            </Button>
          );
        })}
        {field.allowOther ? (
          <Button
            variant="ghost"
            size="auto"
            type="button"
            aria-pressed={otherActive}
            onClick={() => {
              if (otherActive) {
                emit(selectedPresets, false, "");
              } else {
                emit(selectedPresets, true, externalCustom);
              }
            }}
            className={cn(
              "flex min-h-11 items-center justify-between gap-2 rounded-wl border px-3.5 py-2.5 text-left text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
              otherActive
                ? "border-wl-button bg-wl-button text-wl-button-text"
                : "border-wl-input-border bg-wl-input text-wl-input-text hover:border-wl-button",
            )}
          >
            <span>{otherLabel}</span>
            {otherActive ? (
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} aria-hidden="true" />
            ) : null}
          </Button>
        ) : null}
      </div>
      {otherActive ? (
        <Input
          type="text"
          aria-label={otherLabel}
          placeholder="Please specify…"
          maxLength={200}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          value={otherInputValue}
          onChange={(event) => emit(selectedPresets, true, event.target.value)}
          className={cn(inputClass, "h-12 min-h-12")}
        />
      ) : null}
    </div>
  );
}

function FieldBody({
  field,
  value,
  onChange,
  onCommit,
  waitListId,
  preview = false,
  controlClass,
  choiceVariant = "select",
  autoFocus = false,
  showShortcuts = false,
  error,
  errorId,
}) {
  const baseId = useId();
  const [uploadBusy, setUploadBusy] = useState(false);
  const [search, setSearch] = useState("");
  const { earliest, latest } = useDateBounds(field);
  const futureTime = field.type === "time" && (field.dateLimit ?? "future") === "future";
  const minimumTime = useSyncExternalStore(
    futureTime ? subscribeMinute : noSubscription,
    futureTime ? utcTime : noDay,
    noDay,
  );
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
          <Checkbox
            id={baseId}
            checked={Boolean(value)}
            required={field.required === true}
            onCheckedChange={onChange}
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

  if (field.type === "signature")
    return (
      <SignatureInput
        id={baseId}
        field={field}
        value={value}
        onChange={onChange}
        error={error}
        describedBy={errorId}
        waitListId={waitListId}
        preview={preview || waitListId === "preview"}
      />
    );
  if (field.type === "matrix")
    return (
      <MatrixInput
        id={baseId}
        field={field}
        value={value}
        onChange={onChange}
        error={error}
        describedBy={errorId}
      />
    );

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
        <Textarea
          id={baseId}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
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

  if (field.type === "group")
    return (
      <div className="grid gap-2">
        {labelEl}
        <RepeatingGroup {...{ field, value, onChange, inputClass, errorId }} />
      </div>
    );
  const full = (option) =>
    field.fullKeys?.includes(field.optionKeys?.[field.options.indexOf(option)]);
  const searchable = field.options?.length > 8;
  const searchBox = searchable ? (
    <Input
      type="search"
      className={inputClass}
      aria-label={"Search " + field.label}
      placeholder="Search choices"
      value={search}
      onChange={(e) => setSearch(e.target.value)}
    />
  ) : null;
  if (field.type === "select") {
    return (
      <SelectWithOther
        id={baseId}
        field={field}
        labelEl={labelEl}
        searchBox={searchBox}
        search={search}
        choiceVariant={choiceVariant}
        searchable={searchable}
        showShortcuts={showShortcuts}
        value={value}
        onChange={onChange}
        onCommit={onCommit}
        full={full}
        inputClass={inputClass}
        error={error}
        errorId={errorId}
      />
    );
  }

  if (field.type === "multiselect") {
    return (
      <MultiselectField
        field={field}
        labelEl={labelEl}
        searchBox={searchBox}
        search={search}
        searchable={searchable}
        showShortcuts={showShortcuts}
        value={value}
        onChange={onChange}
        onCommit={onCommit}
        full={full}
        inputClass={inputClass}
        error={error}
        errorId={errorId}
      />
    );
  }

  if (field.type === "rating") {
    return (
      <div className="grid gap-2">
        {labelEl}
        <StarRatingInput
          id={baseId}
          field={field}
          value={value}
          onChange={onChange}
          onCommit={onCommit}
        />
      </div>
    );
  }

  if (field.type === "nps") {
    return (
      <div className="grid gap-2">
        {labelEl}
        <NpsScaleInput
          id={baseId}
          field={field}
          value={value}
          onChange={onChange}
          onCommit={onCommit}
        />
      </div>
    );
  }

  if (field.type === "scale") {
    return (
      <div className="grid gap-2">
        {labelEl}
        <LinearScaleInput
          id={baseId}
          field={field}
          value={value}
          onChange={onChange}
          onCommit={onCommit}
        />
      </div>
    );
  }

  if (field.type === "ranking") {
    return (
      <div className="grid gap-2">
        {labelEl}
        <RankingInput
          id={baseId}
          field={field}
          value={value}
          onChange={onChange}
          describedBy={errorId}
        />
      </div>
    );
  }

  if (field.type === "address") {
    return (
      <div className="grid gap-1.5">
        {labelEl}
        <AddressInput
          id={baseId}
          field={field}
          value={value}
          onChange={onChange}
          inputClass={inputClass}
          invalid={Boolean(error)}
          describedBy={errorId}
        />
      </div>
    );
  }

  if (field.type === "daterange") {
    return (
      <div className="grid gap-1.5">
        {labelEl}
        <DateRangeInput
          earliest={earliest}
          latest={latest}
          id={baseId}
          field={field}
          value={value}
          onChange={onChange}
          inputClass={inputClass}
          invalid={Boolean(error)}
          describedBy={errorId}
        />
      </div>
    );
  }

  if (field.type === "file") {
    const files = Array.isArray(value) ? value : value ? [value] : [];
    if (field.maxFiles > 1)
      return (
        <div className="grid gap-2">
          {labelEl}
          <span className="text-sm text-wl-muted">
            {files.length} of {field.maxFiles} files
          </span>
          {files.map((file, i) => (
            <FileUploadField
              disabled={uploadBusy}
              key={i + file.key}
              id={baseId + i}
              field={field}
              value={file}
              onChange={() => onChange(files.filter((_, index) => index !== i))}
              waitListId={waitListId}
            />
          ))}
          {files.length < field.maxFiles && (
            <FileUploadField
              id={baseId}
              field={field}
              remaining={field.maxFiles - files.length}
              onBusy={setUploadBusy}
              onChange={(added) => onChange([...files, ...added])}
              waitListId={waitListId}
            />
          )}
        </div>
      );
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

  if (field.type === "date")
    return (
      <div className="grid gap-1.5">
        {labelEl}
        <DateControl
          id={baseId}
          value={value || ""}
          min={earliest}
          max={latest}
          aria-invalid={!!error}
          aria-describedby={errorId}
          className={cn(inputClass, "min-h-12")}
          onValueChange={onChange}
        />
      </div>
    );
  if (field.type === "time")
    return (
      <div className="grid gap-1.5">
        {labelEl}
        {futureTime && (
          <span className="text-sm text-wl-muted">Today, UTC · {minimumTime} or later</span>
        )}
        <Input
          id={baseId}
          type="time"
          min={minimumTime}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          autoFocus={autoFocus}
          required={field.required === true}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
          className={cn(inputClass, "h-12 min-h-12")}
        />
      </div>
    );
  if (field.type === "url")
    return (
      <div className="grid gap-1.5">
        {labelEl}
        <div
          className={cn(
            inputClass,
            "flex h-12 items-center gap-2 focus-within:ring-2 focus-within:ring-wl-button/20",
          )}
        >
          <span className="shrink-0 text-wl-muted select-none">
            {String(value ?? "").match(/^https?:\/\//i)?.[0] || "https://"}
          </span>
          <input
            id={baseId}
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="off"
            spellCheck={false}
            className="h-full min-w-0 flex-1 bg-transparent outline-none"
            placeholder={(field.placeholder || "example.com").replace(/^https?:\/\//i, "")}
            aria-invalid={!!error}
            aria-describedby={errorId}
            required={field.required}
            maxLength={Math.max(1, (field.maxLength || 320) - 8)}
            value={String(value ?? "").replace(/^https?:\/\//i, "")}
            onChange={(e) => {
              const raw = e.target.value.trim();
              const scheme =
                raw.match(/^https?:\/\//i)?.[0] ||
                String(value ?? "").match(/^https?:\/\//i)?.[0] ||
                "https://";
              const next = raw.replace(/^https?:\/\//i, "");
              onChange(next ? scheme + next : "");
            }}
          />
        </div>
      </div>
    );
  const htmlType =
    field.type === "number"
      ? "number"
      : field.type === "phone"
        ? "tel"
        : field.type === "email"
          ? "email"
          : "text";
  return (
    <div className="grid gap-1.5">
      {labelEl}
      <Input
        id={baseId}
        type={htmlType}
        step={field.type === "number" ? "any" : undefined}
        inputMode={field.validation?.format === "digits" ? "numeric" : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        autoFocus={autoFocus}
        required={field.required === true}
        min={field.type === "number" ? field.min : earliest}
        max={field.type === "number" ? field.max : latest}
        maxLength={field.maxLength || 320}
        placeholder={field.placeholder || (field.type === "phone" ? "+1 415 555 0100" : "")}
        value={value == null ? "" : String(value)}
        onChange={(event) => onChange(event.target.value)}
        className={cn(inputClass, "h-12 min-h-12")}
      />
    </div>
  );
}
