import { Button } from "@/components/ui/button";
import { reviewLogic } from "@/lib/campaigns/logic-review.mjs";

import { Field, SelectField } from "../snapshot-editor-fields";

export function CalculationsEditor({ form, update }) {
  const calculations = form.calculations || [];
  const issues = reviewLogic(form).filter((issue) =>
    calculations.some((item) => item.id === issue.id),
  );
  return (
    <div className="grid gap-3">
      {calculations.map((item, index) => (
        <div
          key={item.id}
          className="grid gap-3 rounded-lg border border-product-border-subtle p-3"
        >
          <Field
            label="Calculated value"
            value={item.label}
            maxLength={120}
            onChange={(label) =>
              update({ calculations: calculations.with(index, { ...item, label }) })
            }
          />
          <SelectField
            label="Result"
            value={item.type}
            options={[
              { id: "number", label: "Number" },
              { id: "text", label: "Text" },
            ]}
            onChange={(type) =>
              update({ calculations: calculations.with(index, { ...item, type }) })
            }
          />
          <Field
            label="Formula"
            value={item.expression}
            maxLength={1000}
            onChange={(expression) =>
              update({ calculations: calculations.with(index, { ...item, expression }) })
            }
          />
          <SelectField
            label="Insert answer or value"
            value=""
            options={[
              { id: "", label: "Choose a value" },
              ...form.customFields
                .filter(
                  (f) =>
                    ![
                      "file",
                      "group",
                      "address",
                      "daterange",
                      "matrix",
                      "signature",
                      "statement",
                    ].includes(f.type),
                )
                .map((f) => ({ id: f.id, label: f.label })),
              ...calculations.slice(0, index).map((c) => ({ id: "calc." + c.id, label: c.label })),
            ]}
            onChange={(id) => {
              if (id)
                update({
                  calculations: calculations.with(index, {
                    ...item,
                    expression: item.expression + " @{" + id + "}",
                  }),
                });
            }}
          />
          <p className="text-caption text-product-text-secondary">
            Use +, −, *, /, parentheses, min, max, round and concat. Put text in double quotes.
          </p>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => update({ calculations: calculations.toSpliced(index, 1) })}
          >
            Remove calculated value
          </Button>
        </div>
      ))}
      {issues.map((issue) => (
        <p
          key={issue.id + issue.message}
          role="alert"
          className="text-caption text-product-danger-text"
        >
          {issue.message}
        </p>
      ))}
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={calculations.length >= 20}
        onClick={() =>
          update({
            calculations: [
              ...calculations,
              {
                id: "value-" + crypto.randomUUID().slice(0, 8),
                label: "Calculated value",
                type: "number",
                expression: "0",
              },
            ],
          })
        }
      >
        Add calculated value
      </Button>
    </div>
  );
}
