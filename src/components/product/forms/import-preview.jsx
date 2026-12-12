import { Button } from "@/components/ui/button";
const examples = {
  json: JSON.stringify(
    { version: 1, questions: [{ id: "name", type: "text", label: "Your name", required: true }] },
    null,
    2,
  ),
  markdown: "- Your name *\n- What would you like to learn?",
  csv: "label,type,required,choices\nYour name,text,yes,\nSession,select,yes,Morning|Afternoon",
};
export function ImportPreview({ value, onChange, report }) {
  const { format, source } = value;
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
            onClick={() => onChange({ ...value, format: key })}
          >
            {key === "markdown" ? "Markdown" : key.toUpperCase()}
          </Button>
        ))}
      </div>
      <label className="grid gap-1">
        Paste questions
        <textarea
          className="min-h-32 w-full rounded-lg border border-product-border-subtle bg-product-bg-inset p-3 font-mono text-xs"
          data-ph-no-capture=""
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
          onClick={() => onChange({ format, source: examples[format] })}
        >
          Try an example
        </Button>
      )}
      <div role="status">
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
              <span className="font-medium">{q.label}</span> · {q.type}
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
