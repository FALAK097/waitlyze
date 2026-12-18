import { FileUploadIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRef, useState } from "react";

import { CodeBlock } from "@/components/shared/code-block";
import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { Input } from "@/components/ui/input";
import { providers, formLink } from "@/lib/forms/import-providers.mjs";
import { integrationLogo } from "@/lib/integrations/logos.mjs";
const examples = {
  tally: JSON.stringify({
    name: "Session signup",
    blocks: [
      { uuid: "title1", type: "TITLE", groupType: "QUESTION", payload: { html: "Your name" } },
      { uuid: "input1", type: "INPUT_TEXT", groupUuid: "input1", payload: { isRequired: true } },
      { uuid: "title2", type: "TITLE", groupType: "QUESTION", payload: { html: "Session" } },
      {
        uuid: "choice1",
        type: "MULTIPLE_CHOICE_OPTION",
        groupUuid: "choices",
        payload: { text: "Morning", isRequired: true },
      },
      {
        uuid: "choice2",
        type: "MULTIPLE_CHOICE_OPTION",
        groupUuid: "choices",
        payload: { text: "Evening", isRequired: true },
      },
    ],
  }),
  jotform: JSON.stringify({
    content: {
      1: { type: "control_textbox", text: "Your name", required: "Yes" },
      2: { type: "control_radio", text: "Session", options: "Morning|Evening" },
    },
  }),
  youform: JSON.stringify({
    name: "Session signup",
    blocks: [
      { type: "short_text", title: "Your name", required: true },
      { type: "multiple_choice", title: "Session", choices: ["Morning", "Evening"] },
    ],
  }),
  fillout: JSON.stringify({
    name: "Session signup",
    questions: [
      { type: "ShortAnswer", name: "Your name", required: true },
      { type: "Dropdown", name: "Session", options: [{ label: "Morning" }, { label: "Evening" }] },
    ],
  }),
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
  ...Object.fromEntries(Object.entries(providers).map(([key, p]) => [key, p.name])),
  json: "Waitlyze JSON",
  csv: "CSV",
  markdown: "Markdown",
};
const options = Object.entries(labels).map(([value, label]) => ({
  value,
  label,
  icon: providers[value]?.toolkit
    ? integrationLogo(providers[value].toolkit)
    : value === "youform"
      ? "/competitors/youform.svg"
      : undefined,
}));
export function ImportPreview({ value, onChange, report, workspaceId }) {
  const { format, source } = value;
  const file = useRef(null);
  const apiKey = useRef(null);
  const [formId, setFormId] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [connectionId, setConnectionId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paste, setPaste] = useState(false);
  const provider = providers[format];
  const query = workspaceId ? "&workspaceId=" + encodeURIComponent(workspaceId) : "";
  function reset(next) {
    setError("");
    setAccounts([]);
    setConnectionId("");
    setFormId("");
    setPaste(false);
    onChange({ format: next, source: "" });
  }
  async function loadForm() {
    const id = formLink(formId)?.id ?? formId.trim();
    if (!/^[a-zA-Z0-9_-]{3,160}$/.test(id)) {
      setError(
        format === "googleforms"
          ? "Use the Google Forms editor link ending in /edit, or enter the form ID."
          : "Use a " + provider.name + " link or form ID.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/settings/integrations/composio/import?" + query.slice(1), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, formId: id, connectionId, apiKey: apiKey.current?.value }),
      });
      const data = await response.json();
      if (data.accounts) {
        setAccounts(data.accounts);
        setConnectionId(data.accounts[0]?.value || "");
      }
      if (!response.ok) {
        setError(data.error);
        return;
      }
      onChange({
        format,
        source: (() => {
          try {
            return JSON.stringify(JSON.parse(data.source), null, 2);
          } catch {
            return data.source;
          }
        })(),
      });
    } catch {
      setError("Couldn’t load the form. Try again.");
    } finally {
      if (apiKey.current) apiKey.current.value = "";
      setBusy(false);
    }
  }
  async function upload(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    e.target.value = "";
    setError("");
    if (f.size > 512000) {
      setError("Choose a file under 128,000 characters.");
      return;
    }
    setBusy(true);
    try {
      const text = (await f.text()).replace(/^\uFEFF/, "");
      if (text.length > 128000) {
        setError("Choose a file under 128,000 characters.");
        return;
      }
      let next = format;
      if (/\.csv$/i.test(f.name)) next = "csv";
      else if (/\.md$/i.test(f.name)) next = "markdown";
      else {
        const obj = JSON.parse(text);
        if (obj.version === 1 && obj.questions) next = "json";
        else if (obj.items) next = "googleforms";
        else if (obj.blocks)
          next = obj.blocks.some((b) => b.groupUuid || b.groupType) ? "tally" : "youform";
        else if (obj.content) next = "jotform";
        else if (obj.fields && format !== "youform") next = "typeform";
        else if (obj.questions && !["tally", "fillout"].includes(format))
          next = obj.questions.some((q) => q.type?.includes("_")) ? "tally" : "fillout";
      }
      setPaste(false);
      onChange({ format: next, source: text });
    } catch {
      setError("Choose a form definition in JSON, CSV or Markdown.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="grid min-h-96 min-w-0 content-start gap-3 text-sm"
      aria-label="Import questions"
    >
      {!report.valid ? (
        <>
          <label className="grid gap-1.5">
            Import from
            <ChoiceSelect options={options} value={format} disabled={busy} onValueChange={reset} />
          </label>
          {provider && !paste && (
            <>
              <label className="grid gap-1.5">
                {format === "googleforms" ? "Google Forms editor link or ID" : "Form link or ID"}
                <Input
                  placeholder="Paste a form link or ID"
                  data-ph-no-capture=""
                  value={formId}
                  disabled={busy}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const match = formLink(raw);
                    setFormId(raw);
                    setError("");
                    if (match && match.format !== format)
                      onChange({ format: match.format, source: "" });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (!busy && formId.trim()) void loadForm();
                    }
                  }}
                />
              </label>
              {accounts.length > 0 && (
                <label className="grid gap-1.5">
                  Account
                  <ChoiceSelect
                    value={connectionId}
                    options={accounts}
                    disabled={busy}
                    onValueChange={(id) => {
                      setConnectionId(id);
                      setError("");
                    }}
                  />
                </label>
              )}
              {format === "youform" && (
                <label className="grid gap-1.5">
                  Youform API key
                  <Input
                    ref={apiKey}
                    type="password"
                    data-ph-no-capture=""
                    autoComplete="off"
                    placeholder="Used once for this import"
                    disabled={busy}
                  />
                </label>
              )}
              <Button type="button" onClick={loadForm} disabled={busy || !formId.trim()}>
                {busy ? "Loading…" : "Preview questions"}
              </Button>
            </>
          )}
          {(!provider || paste || source) && (
            <div className="grid gap-1.5">
              <CodeBlock
                label={provider ? "Form JSON" : format === "json" ? "Questions JSON" : "Questions"}
                language={provider || format === "json" ? "json" : "text"}
                code={source}
                placeholder={examples[format]}
                disabled={busy}
                onChange={(text) => onChange({ format, source: text })}
              />
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-1">
            <Input
              ref={file}
              type="file"
              hidden
              className="hidden"
              accept=".json,.csv,.md"
              aria-label="Form definition"
              onChange={upload}
            />
            <Button
              variant="outline"
              size="sm"
              type="button"
              disabled={busy}
              onClick={() => file.current?.click()}
            >
              <HugeiconsIcon icon={FileUploadIcon} aria-hidden="true" />
              Upload file
            </Button>
            {provider && (
              <Button
                size="sm"
                variant="ghost"
                type="button"
                disabled={busy}
                onClick={() => {
                  setError("");
                  setPaste(!paste);
                  onChange({ format, source: "" });
                }}
              >
                {paste ? "Use link" : "Paste JSON"}
              </Button>
            )}
            {!source && (
              <Button
                variant="product-ghost"
                size="sm"
                type="button"
                disabled={busy}
                onClick={() => {
                  setError("");
                  onChange({ format, source: examples[format] });
                }}
              >
                Try example
              </Button>
            )}
          </div>
          {error && (
            <div role="alert" className="text-product-danger-text">
              {error}{" "}
              {provider?.toolkit && (
                <a
                  href={"/settings?section=integrations" + query}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  Open Integrations
                </a>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <strong>{labels[format]}</strong>
          <Button variant="ghost" type="button" size="sm" onClick={() => reset(format)}>
            Change source
          </Button>
        </div>
      )}
      {provider && (
        <p className="text-caption text-product-text-secondary">
          Only questions are copied. Responses, files and branching stay in {provider.name}.
        </p>
      )}
      <div role="status" className="wrap-anywhere">
        {source &&
          (report.valid ? (
            <p>
              {report.questions.length} {report.questions.length === 1 ? "question" : "questions"}
              {report.rules > 0 && <> · {report.rules} rules</>}
              {report.endings > 0 && <> · {report.endings} endings</>}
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
                scale: "Opinion scale",
                ranking: "Ranking",
                url: "Website",
                time: "Time",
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
