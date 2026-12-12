import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
const examples = {
  json: JSON.stringify(
    { version: 1, questions: [{ id: "name", type: "text", label: "Your name", required: true }] },
    null,
    2,
  ),
  markdown: "- Your name *\n- What would you like to learn?",
  csv: "label,type,required,choices\nYour name,text,yes,\nSession,select,yes,Morning|Afternoon",
  googleforms: JSON.stringify(
    {
      items: [
        {
          title: "What went well?",
          questionItem: { question: { textQuestion: { paragraph: true } } },
        },
        {
          title: "Would you return?",
          questionItem: {
            question: {
              choiceQuestion: { type: "RADIO", options: [{ value: "Yes" }, { value: "No" }] },
            },
          },
        },
      ],
    },
    null,
    2,
  ),
  typeform: JSON.stringify(
    {
      title: "Customer feedback",
      fields: [
        { ref: "name", title: "Your name", type: "short_text", validations: { required: true } },
        {
          ref: "rating",
          title: "How was your visit?",
          type: "rating",
          properties: { steps: 5 },
        },
      ],
    },
    null,
    2,
  ),
};
const labels = {
  json: "JSON",
  markdown: "Markdown",
  csv: "CSV",
  typeform: "Typeform",
  googleforms: "Google Forms",
};
export function ImportPreview({ value, onChange, report, workspaceId }) {
  const { format, source } = value;
  const [sources, setSources] = useState({});
  const [formId, setFormId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const provider = format === "googleforms" || format === "typeform";
  async function loadForm() {
    setBusy(true);
    setError("");
    try {
      const id =
        formId
          .trim()
          .match(
            format === "googleforms"
              ? /^https:\/\/docs\.google\.com\/forms\/(?:u\/\d+\/)?d\/([\w-]+)/
              : /^https:\/\/(?:[\w-]+\.)?typeform\.com\/(?:to|form)\/([\w-]+)/,
          )?.[1] ?? formId.trim();
      const query = workspaceId ? "?workspaceId=" + encodeURIComponent(workspaceId) : "";
      const response = await fetch("/api/settings/integrations/composio/import" + query, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, formId: id }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        return;
      }
      onChange({ format, source: data.source });
    } catch {
      setError("Couldn’t load the form. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="grid min-w-0 gap-3 text-sm" aria-label="Import questions">
      <div className="flex flex-wrap gap-1">
        {Object.keys(examples).map((key) => (
          <Button
            key={key}
            size="sm"
            type="button"
            variant={format === key ? "secondary" : "ghost"}
            aria-pressed={format === key}
            disabled={busy}
            onClick={() => {
              if (key === format) return;
              setFormId("");
              setError("");
              setSources({ ...sources, [format]: source });
              onChange({ format: key, source: sources[key] ?? "" });
            }}
          >
            {labels[key]}
          </Button>
        ))}
      </div>
      {provider && !source && (
        <div className="grid gap-2">
          <label className="grid min-w-0 gap-1">
            {labels[format]} edit link or ID
            <Input
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (formId.trim() && !busy) void loadForm();
                }
              }}
              data-ph-no-capture=""
              value={formId}
              disabled={busy}
              onChange={(e) => {
                setFormId(e.target.value);
                setError("");
              }}
            />
          </label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy || !formId.trim()}
            onClick={loadForm}
          >
            {busy ? "Loading…" : "Load form"}
          </Button>
          {error && (
            <p role="alert" className="text-product-danger-text">
              {error}
            </p>
          )}
        </div>
      )}
      <label className="grid min-w-0 gap-1">
        {provider ? (source ? "Form JSON" : "Or paste form JSON") : "Paste questions"}
        <textarea
          className="min-h-32 w-full rounded-lg border border-product-border-subtle bg-product-bg-inset p-3 font-mono text-xs"
          data-ph-no-capture=""
          disabled={busy}
          spellCheck={false}
          maxLength={128000}
          placeholder={examples[format]}
          value={source}
          onChange={(e) => onChange({ ...value, source: e.target.value })}
        />
      </label>
      {!source && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => onChange({ format, source: examples[format] })}
        >
          Try an example
        </Button>
      )}
      {provider && (
        <p className="text-caption text-product-text-secondary">
          Review questions before publishing. Branching, grading, images and responses stay in{" "}
          {labels[format]}.
        </p>
      )}
      <div role="status" className="wrap-anywhere">
        {source &&
          (report.valid ? (
            <p>
              {report.questions.length} {report.questions.length === 1 ? "question" : "questions"} ·{" "}
              {report.rules} {report.rules === 1 ? "rule" : "rules"} · {report.endings}{" "}
              {report.endings === 1 ? "ending" : "endings"}
            </p>
          ) : (
            report.errors.map((message, i) => (
              <p className="text-product-danger-text" key={i}>
                {message}
              </p>
            ))
          ))}
      </div>
      {report.valid && (
        <ol className="max-h-52 divide-y divide-product-border-subtle overflow-auto">
          {report.questions.map((q) => (
            <li key={q.id} className="py-2 wrap-anywhere">
              <span className="font-medium">{q.label}</span> ·{" "}
              {{
                textarea: "Long text",
                text: "Short text",
                select: "Single choice",
                multiselect: "Multiple choices",
                nps: "Net Promoter Score",
                url: "Website",
                daterange: "Date range",
              }[q.type] ?? q.type[0].toUpperCase() + q.type.slice(1)}
              {q.required ? " · Required" : ""}
              {q.options.length > 0 && (
                <p className="text-caption text-product-text-secondary">{q.options.join(", ")}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
