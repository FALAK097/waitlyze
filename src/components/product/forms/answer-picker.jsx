import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { recallSources } from "@/lib/forms/answer-recall.mjs";

import { Field, SelectField } from "../snapshot-editor-fields";

export function AnswerPicker({
  form,
  targetId,
  value = "",
  limit,
  title = "Insert answer",
  targetLabel,
  onChange,
}) {
  const [selected, setSelected] = useState("");
  const [fallback, setFallback] = useState("");
  const options = recallSources(form, targetId);
  if (!options.length) return null;
  const source = options.find((item) => item.id === selected) || options[0];
  const token = "{{" + source.id + (fallback ? "|" + fallback : "") + "}}";
  const next = value + (value && !/\s$/.test(value) ? " " : "") + token;
  const tooLong = next.length > limit;
  const destination = targetLabel || (targetId ? "question" : "message");
  return (
    <Disclosure title={title}>
      <div className="grid gap-3 pt-2">
        <SelectField
          label="Answer or URL parameter"
          options={options}
          value={source.id}
          onChange={setSelected}
        />
        <Field
          label="If missing, show"
          value={fallback}
          placeholder="Leave blank to omit"
          maxLength={40}
          onChange={(v) => setFallback(v.replace(/[{}]/g, ""))}
        />
        {tooLong && (
          <p role="status" className="text-caption text-product-text-secondary">
            Shorten the text by {next.length - limit} characters to insert this answer.
          </p>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={tooLong}
          onClick={() => onChange(next)}
        >
          Append to {destination}
        </Button>
      </div>
    </Disclosure>
  );
}
