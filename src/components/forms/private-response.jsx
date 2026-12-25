"use client";
import { useState, useEffect, useId, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Disclosure } from "@/components/ui/disclosure";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { focusField } from "@/lib/forms/focus-field";

import { RichFieldInput } from "./rich-field-inputs";

export async function requestResponse(path, body) {
  const response = await fetch("/api/v1/sign_up/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.message || "Try again."), { details: data });
  return data;
}

export function clearLocal(id) {
  try {
    const key = "waitlyze:draft:" + id;
    localStorage.removeItem(key);
    localStorage.removeItem(key + ":token");
    localStorage.removeItem(key + ":token:visit");
  } catch {
    /* Storage may be blocked in embeds. */
  }
}

function savedAnswerText(value, field) {
  if (value == null || value === "") return "";
  if (Array.isArray(value)) {
    if (value[0]?.values)
      return value
        .map(
          (row, index) =>
            `${index + 1}. ` +
            Object.entries(row.values || {})
              .map(
                ([id, answer]) =>
                  `${field?.group?.columns?.find((column) => column.id === id)?.label || "Answer"}: ${String(answer)}`,
              )
              .join("; "),
        )
        .join("\n");
    return value
      .map((item) => (typeof item === "object" ? item?.name || "Attachment" : String(item)))
      .join(", ");
  }
  if (typeof value === "object") {
    if (typeof value.name === "string") return value.name;
    return Object.entries(value)
      .map(([id, answer]) => {
        const row = field?.matrixRows?.find((row) => row.id === id);
        return row ? `${row.label}: ${savedAnswerText(answer)}` : savedAnswerText(answer);
      })
      .filter(Boolean)
      .join(", ");
  }
  return typeof value === "boolean" ? (value ? "Yes" : "No") : String(value);
}

export function LocalDraftRecovery({ draft, onRestart }) {
  const titleId = useId();
  const answersRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const fields = Array.isArray(draft.fields) ? draft.fields : [];
  const answers =
    draft.answers && typeof draft.answers === "object" && !Array.isArray(draft.answers)
      ? Object.entries(draft.answers)
      : [];
  const text = [
    draft.email ? `Email: ${draft.email}` : "",
    draft.phone ? `Phone: ${draft.phone}` : "",
    ...answers.map(([id, value], index) => {
      const field = fields.find((field) => field.id === id);
      if (field?.type === "hidden") return "";
      const answer = savedAnswerText(value, field);
      return answer ? `${field?.label || `Answer ${index + 1}`}\n${answer}` : "";
    }),
  ]
    .filter(Boolean)
    .join("\n\n");
  return (
    <section
      className="grid gap-4 text-left text-wl-text"
      aria-labelledby={titleId}
      data-ph-no-capture=""
    >
      <h2 id={titleId} className="text-xl font-bold">
        This form has changed
      </h2>
      <p className="text-sm text-wl-muted">
        Your saved answers belong to an earlier form. Keep a copy before starting again.
      </p>
      <Textarea
        ref={answersRef}
        aria-label="Earlier saved answers"
        readOnly
        value={text || "No saved answers."}
        className="min-h-48 border-wl-input-border bg-wl-input text-wl-input-text"
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
            } catch {
              answersRef.current?.select();
            }
          }}
        >
          {copied ? "Copied" : "Copy saved answers"}
        </Button>
        <Button type="button" onClick={onRestart}>
          Start a new response
        </Button>
      </div>
    </section>
  );
}

export function PrivateLink({ slug, token, expires }) {
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState(false);
  const draft = token.startsWith("draft.");
  const url = new URL(slug ? "/f/" + encodeURIComponent(slug) : location.pathname, location.origin);
  url.hash = (draft ? "resume=" : "edit=") + token;
  return (
    <div className="mt-3 grid gap-2 text-left text-sm" data-ph-no-capture="">
      <p>
        Anyone with this link can {draft ? "finish your draft" : "edit your response"} until{" "}
        {new Date(expires).toLocaleString()}.
      </p>
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url.href);
            setCopied(true);
          } catch {
            setFallback(true);
          }
        }}
      >
        {copied ? "Link copied" : draft ? "Copy resume link" : "Copy edit link"}
      </Button>
      {fallback && (
        <Input
          aria-label="Private link"
          className="w-full"
          readOnly
          onFocus={(e) => e.target.select()}
          value={url.href}
        />
      )}
    </div>
  );
}

export function DraftControls({ waitListId, slug, collectEmail, initialDraft, busy, onSave }) {
  const [saved, setSaved] = useState(initialDraft);
  const [reminder, setReminder] = useState(!!initialDraft?.reminder);
  const [error, setError] = useState("");
  async function save(discard) {
    setError("");
    try {
      const result = await onSave({ discard, reminder });
      setSaved(result);
      setError(result?.warning || "");
      setReminder(!!result?.reminder);
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <Disclosure
      className="mt-5 text-left text-sm text-wl-text"
      data-ph-no-capture=""
      variant="link"
      title={<>Save and finish later</>}
    >
      <p>
        The form owner can see unfinished answers for up to seven days. This browser also keeps a
        copy when storage is available.
      </p>
      {collectEmail && (
        <label className="my-3 flex items-center gap-2">
          <Checkbox checked={reminder} onCheckedChange={setReminder} />
          Email me a reminder tomorrow
        </label>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={() => save(false)}>
          {saved?.reminder && !reminder
            ? "Cancel reminder and replace link"
            : saved
              ? "Replace private link"
              : "Get private link"}
        </Button>
        <ConfirmAction
          variant="ghost"
          disabled={busy}
          title="Discard this draft?"
          description="Your answers will be deleted and the resume link will stop working."
          confirmLabel="Discard draft"
          onConfirm={() => save(true)}
        >
          Discard draft
        </ConfirmAction>
      </div>
      {saved && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            clearLocal(waitListId);
            location.reload();
          }}
        >
          Clear this device
        </Button>
      )}
      {error && <p role="alert">{error}</p>}
      {saved && <PrivateLink key={saved.token} slug={slug} {...saved} />}
    </Disclosure>
  );
}

export function PrivateResponse({ waitListId, formConfig, children }) {
  const [token, setToken] = useState("");
  const [record, setRecord] = useState(null);
  const [answers, setAnswers] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState(null);
  useEffect(() => {
    function openLink() {
      const match = location.hash.match(/^#(?:resume|edit)=((?:draft|edit)\.[a-f0-9]{64})$/);
      if (match) {
        setRecord(null);
        setHistory(null);
        setAnswers({});
        setError(null);
        setToken(match[1]);
        window.history.replaceState(window.history.state, "", location.pathname + location.search);
      }
    }
    openLink();
    window.addEventListener("hashchange", openLink);
    return () => window.removeEventListener("hashchange", openLink);
  }, []);
  if (!token) return children(null);
  const draft = token.startsWith("draft.");
  if (record && draft) return children({ ...record, token });
  async function submit(operation) {
    setBusy(true);
    setError(null);
    try {
      const data = await requestResponse("access", {
        waitListId,
        token,
        operation,
        answers,
        revision: record?.revision,
      });
      if (operation === "discard") {
        clearLocal(waitListId);
        setToken("");
      } else if (operation === "correct") setHistory(data);
      else {
        setRecord(data);
        setAnswers(data.answers);
      }
    } catch (e) {
      setError(e.details || { message: "Couldn’t open your response. Try again." });
      requestAnimationFrame(() => focusField(e.details?.errorFieldId));
    } finally {
      setBusy(false);
    }
  }
  if (history) return <p role="status">Response updated. Changed {history.fields.join(", ")}.</p>;
  return (
    <div className="grid gap-4 text-left text-wl-text" data-ph-no-capture="">
      {record && (
        <>
          <h2 className="text-lg font-semibold">Edit your response</h2>
          {formConfig.customFields
            .filter((f) => record.ids.includes(f.id))
            .map((field) => (
              <RichFieldInput
                key={field.id}
                field={{ ...field, fullKeys: record.full?.[field.id] }}
                value={answers[field.id]}
                waitListId={waitListId}
                onChange={(value) => setAnswers((prev) => ({ ...prev, [field.id]: value }))}
                error={error?.errorFieldId === field.id ? error.message : undefined}
              />
            ))}
        </>
      )}
      {error && <p role="alert">{error.message}</p>}
      {error?.previous && (
        <Textarea
          aria-label="Previous answers"
          readOnly
          value={JSON.stringify(error.previous, null, 2)}
        />
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="public-action"
          disabled={busy}
          onClick={() => submit(record ? "correct" : "read")}
        >
          {record ? "Save changes" : draft ? "Resume draft" : "Edit response"}
        </Button>
        {draft && (
          <ConfirmAction
            variant="ghost"
            disabled={busy}
            title="Discard this draft?"
            description="Your answers will be deleted and the resume link will stop working."
            confirmLabel="Discard draft"
            onConfirm={() => submit("discard")}
          >
            Discard draft
          </ConfirmAction>
        )}
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() => {
            clearLocal(waitListId);
            setToken("");
          }}
        >
          Start a new response
        </Button>
      </div>
    </div>
  );
}
