import { Add01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Input } from "@/components/ui/input";
import {
  SCORE_SOURCE_ID,
  describeRule,
  reviewLogic,
  ruleConditions,
  usesScoreSource,
} from "@/lib/campaigns/logic-review.mjs";

import { Field, PointsField, SelectField } from "../snapshot-editor-fields";

const operators = [
  { id: "equals", label: "Is" },
  { id: "not_equals", label: "Is not" },
  { id: "contains", label: "Contains" },
  { id: "gte", label: "Is at least" },
  { id: "lte", label: "Is at most" },
  { id: "is_checked", label: "Is checked" },
  { id: "is_not_empty", label: "Has an answer" },
];
const basicActions = [
  { id: "show_field", label: "Show a follow-up question" },
  { id: "hide_field", label: "Hide a question" },
  { id: "require_field", label: "Require an answer" },
  { id: "optional_field", label: "Make an answer optional" },
  { id: "route_ending", label: "Send to an ending" },
];
const advancedActions = [
  { id: "add_points", label: "Add points" },
  { id: "add_tag", label: "Add a tag" },
  { id: "qualify", label: "Mark as qualified" },
  { id: "disqualify", label: "Mark as not qualified" },
];

function operatorChoicesFor(source, currentOperator, sourceId) {
  const values = source?.options || [];
  if (sourceId === SCORE_SOURCE_ID) {
    const scoreChoices = operators.filter((o) =>
      ["equals", "not_equals", "gte", "lte"].includes(o.id),
    );
    if (currentOperator && !scoreChoices.some((o) => o.id === currentOperator)) {
      scoreChoices.push(
        operators.find((o) => o.id === currentOperator) || {
          id: currentOperator,
          label: currentOperator,
        },
      );
    }
    return scoreChoices;
  }
  const ordered = ["rating", "nps", "scale", "number", "date", "time"].includes(source?.type);
  const ranking = source?.type === "ranking";
  const choices = operators
    .filter((o) =>
      ordered
        ? ["equals", "not_equals", "gte", "lte", "is_not_empty"].includes(o.id)
        : values.length
          ? ["equals", "not_equals", "contains", "is_not_empty"].includes(o.id)
          : source?.type === "consent"
            ? ["is_checked", "equals", "is_not_empty"].includes(o.id)
            : !["gte", "lte", "is_checked"].includes(o.id),
    )
    .map((o) =>
      ranking
        ? {
            ...o,
            label:
              o.id === "equals"
                ? "Top choice is"
                : o.id === "not_equals"
                  ? "Top choice is not"
                  : o.id === "contains"
                    ? "Includes choice"
                    : o.label,
          }
        : o,
    );
  if (currentOperator && !choices.some((o) => o.id === currentOperator)) {
    choices.push(
      operators.find((o) => o.id === currentOperator) || {
        id: currentOperator,
        label: currentOperator,
      },
    );
  }
  return choices;
}

function defaultCondition(source) {
  return {
    fieldId: source.id,
    operator:
      source.type === "consent" ? "is_checked" : source.options?.length ? "equals" : "is_not_empty",
    value: source.options?.[0] || "",
  };
}

function ConditionGroupEditor({ group, fields, sources, onChange, depth = 0 }) {
  const fresh = () =>
    defaultCondition(fields.find((f) => f.id === sources[0]?.id) || { id: sources[0]?.id });
  return (
    <fieldset className="grid min-w-0 gap-3 rounded-lg border border-product-border-subtle p-3">
      <legend className="px-1 text-caption">{depth ? "Condition group" : "Conditions"}</legend>
      <SelectField
        label="Match"
        value={group.match}
        options={[
          { id: "all", label: "All (AND)" },
          { id: "any", label: "Any (OR)" },
        ]}
        onChange={(match) => onChange({ ...group, match })}
      />
      {group.children.map((child, index) => (
        <div className="grid min-w-0 gap-2" key={index}>
          {child.children ? (
            <ConditionGroupEditor
              group={child}
              depth={depth + 1}
              fields={fields}
              sources={sources}
              onChange={(value) =>
                onChange({ ...group, children: group.children.with(index, value) })
              }
            />
          ) : (
            <ConditionFields
              labelPrefix="Question"
              condition={child}
              fields={fields}
              sources={sources}
              onChange={(patch) =>
                onChange({ ...group, children: group.children.with(index, { ...child, ...patch }) })
              }
            />
          )}
          <Button
            type="button"
            size="xs"
            variant="ghost"
            disabled={group.children.length === 1}
            onClick={() => onChange({ ...group, children: group.children.toSpliced(index, 1) })}
          >
            Remove condition
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="xs"
          variant="outline"
          disabled={group.children.length >= 8}
          onClick={() => onChange({ ...group, children: [...group.children, fresh()] })}
        >
          Add condition
        </Button>
        {depth < 3 && (
          <Button
            type="button"
            size="xs"
            variant="outline"
            disabled={group.children.length >= 8}
            onClick={() =>
              onChange({
                ...group,
                children: [...group.children, { match: "any", children: [fresh()] }],
              })
            }
          >
            Add group
          </Button>
        )}
      </div>
    </fieldset>
  );
}

function ConditionFields({ labelPrefix, condition, fields, sources, onChange }) {
  const isScore = condition.fieldId === SCORE_SOURCE_ID;
  const source = isScore ? null : fields.find((f) => f.id === condition.fieldId);
  const values = source?.options || [];
  const choices = operatorChoicesFor(source, condition.operator, condition.fieldId);
  const placeholder = isScore
    ? "For example, 50"
    : source?.type === "time"
      ? "For example, 14:30"
      : source?.type === "date"
        ? "YYYY-MM-DD"
        : ["rating", "nps", "scale", "number"].includes(source?.type)
          ? "For example, 5"
          : "Type an answer";

  return (
    <div className="grid gap-3">
      <SelectField
        label={labelPrefix}
        value={condition.fieldId}
        options={sources}
        onChange={(fieldId) => {
          if (fieldId === SCORE_SOURCE_ID) {
            onChange({ fieldId, operator: "gte", value: "10", anyOf: undefined });
            return;
          }
          const f = fields.find((q) => q.id === fieldId);
          onChange({
            fieldId,
            anyOf: undefined,
            value: f?.options?.[0] || "",
            operator:
              f?.type === "consent" ? "is_checked" : f?.options?.length ? "equals" : "is_not_empty",
          });
        }}
      />
      <SelectField
        label={isScore ? "Score check" : "Their answer"}
        value={condition.operator}
        options={choices}
        onChange={(operator) => onChange({ operator, anyOf: undefined })}
      />
      {!["is_checked", "is_not_empty"].includes(condition.operator) &&
        (values.length && condition.operator === "equals" ? (
          <fieldset className="grid gap-2">
            <legend>Choose any matching answer</legend>
            {values.map((value) => {
              const selected = condition.anyOf ?? (condition.value ? [condition.value] : []);
              return (
                <label key={value} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selected.includes(value)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...selected, value]
                        : selected.filter((v) => v !== value);
                      if (!next.length) return;
                      onChange({ value: next[0] || "", anyOf: next.length > 1 ? next : undefined });
                    }}
                  />
                  {value}
                </label>
              );
            })}
          </fieldset>
        ) : values.length ? (
          <SelectField
            label="Choose an answer"
            value={String(condition.value ?? "")}
            options={[
              ...new Set([
                ...values,
                ...(condition.value && !values.includes(condition.value) ? [condition.value] : []),
              ]),
            ].map((v) => ({ id: v, label: v }))}
            onChange={(value) => onChange({ value })}
          />
        ) : (
          <Field
            label={
              isScore
                ? "Score"
                : source?.type === "time"
                  ? "Time (HH:MM)"
                  : source?.type === "date"
                    ? "Date (YYYY-MM-DD)"
                    : ["rating", "nps", "scale", "number"].includes(source?.type)
                      ? "Number"
                      : "Answer to match"
            }
            value={condition.value ?? ""}
            placeholder={placeholder}
            onChange={(value) => onChange({ value })}
          />
        ))}
    </div>
  );
}

export function LogicRulesEditor({
  rules = [],
  fields = [],
  hiddenFields = [],
  endingScreens = [],
  onChange,
  onSelect,
}) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const questions = fields.filter((f) => !["hidden", "statement"].includes(f.type));
  const hiddenById = new Map();
  for (const item of [
    ...hiddenFields.map((f) => ({
      id: f.id,
      paramName: f.paramName,
      label: `URL: ${f.paramName || f.id}`,
    })),
    ...fields
      .filter((f) => f.type === "hidden")
      .map((f) => ({
        id: f.id,
        paramName: f.paramName,
        label: `URL: ${f.paramName || f.label || f.id}`,
      })),
  ]) {
    if (item.id && !hiddenById.has(item.id)) hiddenById.set(item.id, item);
  }
  const baseSources = [
    ...questions.map((f) => ({ id: f.id, label: f.label || "Untitled question" })),
    ...Array.from(hiddenById.values(), ({ id, label }) => ({ id, label })),
  ];
  for (const rule of rules) {
    for (const cond of ruleConditions(rule)) {
      if (!cond.fieldId || baseSources.some((s) => s.id === cond.fieldId)) continue;
      const legacyHidden = Array.from(hiddenById.values()).find(
        (h) => h.paramName === cond.fieldId,
      );
      if (legacyHidden) baseSources.push({ id: cond.fieldId, label: legacyHidden.label });
    }
  }
  const hasScoring = rules.some((r) => r.action === "add_points" || usesScoreSource(r));
  const sources = hasScoring
    ? [...baseSources, { id: SCORE_SOURCE_ID, label: "Total score" }]
    : baseSources;
  const form = { customFields: fields, logicRules: rules, hiddenFields, endingScreens };
  const issues = reviewLogic(form);
  const search = query.trim().toLowerCase();
  const matches = rules.filter(
    (rule) =>
      rule.id === editing ||
      [
        describeRule(form, rule),
        rule.id,
        ...ruleConditions(rule).map((c) => c.fieldId),
        rule.targetId,
        rule.action,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search),
  );
  const unusedEndings = issues.filter((issue) =>
    endingScreens.some((ending) => ending.id === issue.id),
  );
  const patch = (id, update) => onChange(rules.map((r) => (r.id === id ? { ...r, ...update } : r)));
  function add(action = "show_field") {
    setQuery("");
    const source =
      questions.find((f, index) => f.options?.length && index < questions.length - 1) ||
      questions[0];
    if (!source) return;
    const id = `rule-${crypto.randomUUID().slice(0, 8)}`;
    const target = ["show_field", "hide_field", "require_field", "optional_field"].includes(action)
      ? (
          questions[questions.findIndex((f) => f.id === source.id) + 1] ||
          questions.find((f) => f.id !== source.id)
        )?.id
      : action === "route_ending"
        ? endingScreens[0]?.id
        : "";
    onChange([
      ...rules,
      {
        id,
        ...defaultCondition(source),
        match: "all",
        action,
        targetId: target || "",
        points: action === "add_points" ? 10 : 0,
        tag: "",
      },
    ]);
    setEditing(id);
  }
  function changeAction(rule, action) {
    const targetId = ["show_field", "hide_field", "require_field", "optional_field"].includes(
      action,
    )
      ? questions.find((f) => f.id !== rule.fieldId)?.id || ""
      : action === "route_ending"
        ? endingScreens[0]?.id || ""
        : "";
    patch(rule.id, { action, targetId, points: action === "add_points" ? rule.points || 10 : 0 });
  }
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <h3 className="text-sm font-medium">Only ask what matters</h3>
        <p className="text-caption leading-relaxed text-product-text-secondary">
          Use an answer to show a follow-up or choose a different ending.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={questions.length < 2 || rules.length >= 50}
            onClick={() => add()}
          >
            <HugeiconsIcon icon={Add01Icon} className="size-4" />
            Ask a follow-up
          </Button>
          {endingScreens.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!questions.length || rules.length >= 50}
              onClick={() => add("route_ending")}
            >
              Choose an ending
            </Button>
          )}
        </div>
        <Disclosure title="More rule types">
          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={!questions.length || rules.length >= 50}
              onClick={() => add("add_points")}
            >
              Score an answer
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={!questions.length || rules.length >= 50}
              onClick={() => add("add_tag")}
            >
              Tag an answer
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={!questions.length || rules.length >= 50}
              onClick={() => add("qualify")}
            >
              Mark as qualified
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={!questions.length || rules.length >= 50}
              onClick={() => add("disqualify")}
            >
              Mark as not qualified
            </Button>
          </div>
        </Disclosure>
        {!rules.length && (
          <p className="rounded-lg bg-product-bg-inset p-3 text-caption leading-relaxed text-product-text-secondary">
            For example: when someone chooses “Other”, show a question asking them to tell you more.{" "}
            {questions.length < 2
              ? "Add two questions to get started."
              : "Choose Ask a follow-up to build your first rule."}
          </p>
        )}
      </div>
      <div aria-live="polite" aria-atomic="true" className="grid gap-1">
        {unusedEndings.map((issue) => (
          <p key={issue.id} className="m-0 text-caption text-product-text-secondary">
            Warning · {issue.message}
          </p>
        ))}
      </div>
      {rules.length > 0 && (
        <div className="grid gap-1.5">
          <Input
            type="search"
            aria-label="Search rules"
            placeholder="Search questions, actions or endings"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {search && (
            <p role="status" className="text-caption text-product-text-secondary">
              {matches.length ? `${matches.length} of ${rules.length} rules` : "No matching rules"}
            </p>
          )}
        </div>
      )}
      {matches.map((rule) => {
        const index = rules.indexOf(rule);
        const source = fields.find((f) => f.id === rule.fieldId);
        const advanced = advancedActions.some((a) => a.id === rule.action);
        const open = editing === rule.id;
        const extraConditions = Array.isArray(rule.conditions) ? rule.conditions : [];
        const problems = issues.filter((i) => i.id === rule.id);
        return (
          <section
            key={rule.id}
            className="grid min-w-0 gap-3 rounded-lg border border-product-border-subtle p-3"
            aria-label={`Logic rule ${index + 1}`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 text-caption leading-relaxed wrap-anywhere">
                {describeRule(form, rule)}
              </p>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  aria-expanded={open}
                  onClick={() => setEditing(open ? null : rule.id)}
                >
                  {open ? "Done" : "Edit"}
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Remove rule ${index + 1}`}
                  onClick={() => onChange(rules.filter((r) => r.id !== rule.id))}
                >
                  <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                </Button>
              </div>
            </div>
            {problems.map((p) => (
              <p
                key={p.message}
                role={p.blocking ? "alert" : undefined}
                className={
                  p.blocking
                    ? "text-caption text-product-danger-text"
                    : "text-caption text-product-text-secondary"
                }
              >
                {p.blocking ? "Fix before publishing" : "Warning"} · {p.message}
              </p>
            ))}
            {problems.length > 0 && source && onSelect && (
              <Button type="button" size="xs" variant="outline" onClick={() => onSelect(source.id)}>
                Edit source question
              </Button>
            )}
            {open && (
              <div className="grid gap-3 border-t border-product-border-subtle pt-3">
                {rule.conditionGroup ? (
                  <ConditionGroupEditor
                    group={rule.conditionGroup}
                    fields={fields}
                    sources={rule.action === "add_points" ? baseSources : sources}
                    onChange={(conditionGroup) => patch(rule.id, { conditionGroup })}
                  />
                ) : (
                  <>
                    <ConditionFields
                      labelPrefix="When someone answers"
                      condition={rule}
                      fields={fields}
                      sources={
                        rule.action === "add_points" && rule.fieldId !== SCORE_SOURCE_ID
                          ? baseSources
                          : sources
                      }
                      onChange={(update) =>
                        patch(rule.id, {
                          ...update,
                          ...(update.fieldId && rule.targetId === update.fieldId
                            ? { targetId: questions.find((q) => q.id !== update.fieldId)?.id || "" }
                            : {}),
                        })
                      }
                    />
                    {extraConditions.length > 0 && (
                      <SelectField
                        label="Match"
                        value={rule.match === "any" ? "any" : "all"}
                        options={[
                          { id: "all", label: "All conditions (AND)" },
                          { id: "any", label: "Any condition (OR)" },
                        ]}
                        onChange={(match) => patch(rule.id, { match })}
                      />
                    )}
                    {extraConditions.map((condition, condIdx) => (
                      <div
                        key={`${rule.id}-cond-${condIdx}`}
                        className="grid gap-3 rounded-lg bg-product-bg-inset/50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-micro font-semibold text-product-text-secondary">
                            {rule.match === "any" ? "Or" : "And"} · Condition {condIdx + 2}
                          </span>
                          <Button
                            type="button"
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              const next = extraConditions.toSpliced(condIdx, 1);
                              patch(rule.id, { conditions: next.length ? next : undefined });
                            }}
                          >
                            Remove
                          </Button>
                        </div>
                        <ConditionFields
                          labelPrefix="Question or URL param"
                          condition={condition}
                          fields={fields}
                          sources={
                            rule.action === "add_points" && condition.fieldId !== SCORE_SOURCE_ID
                              ? baseSources
                              : sources
                          }
                          onChange={(update) =>
                            patch(rule.id, {
                              conditions: extraConditions.with(condIdx, {
                                ...condition,
                                ...update,
                              }),
                            })
                          }
                        />
                      </div>
                    ))}
                    {extraConditions.length < 5 && baseSources.length > 0 && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          const fallbackSource = fields.find(
                            (f) => f.id === (baseSources[1]?.id || baseSources[0]?.id),
                          ) ||
                            questions[0] || { id: baseSources[0].id };
                          patch(rule.id, {
                            match: rule.match || "all",
                            conditions: [...extraConditions, defaultCondition(fallbackSource)],
                          });
                        }}
                      >
                        <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
                        Add condition
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() =>
                        patch(rule.id, {
                          conditionGroup: {
                            match: rule.match || "all",
                            children: ruleConditions(rule),
                          },
                        })
                      }
                    >
                      Group conditions
                    </Button>
                  </>
                )}
                {!advanced && (
                  <SelectField
                    label="Then"
                    value={rule.action}
                    options={basicActions.filter(
                      (a) => a.id !== "route_ending" || endingScreens.length,
                    )}
                    onChange={(action) => changeAction(rule, action)}
                  />
                )}
                {["show_field", "hide_field", "require_field", "optional_field"].includes(
                  rule.action,
                ) && (
                  <>
                    <SelectField
                      label="This question"
                      value={rule.targetId}
                      options={questions
                        .filter((f) => !ruleConditions(rule).some((c) => c.fieldId === f.id))
                        .map((f) => ({ id: f.id, label: f.label || "Untitled question" }))}
                      onChange={(targetId) => patch(rule.id, { targetId })}
                    />
                    <p className="text-caption text-product-text-secondary">
                      {rule.action === "show_field"
                        ? "This follow-up stays hidden until the answer matches."
                        : "This question stays visible unless the answer matches."}
                    </p>
                    {onSelect && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => onSelect(rule.targetId)}
                      >
                        Edit this question
                      </Button>
                    )}
                  </>
                )}
                {rule.action === "route_ending" && (
                  <SelectField
                    label="Ending to show"
                    value={rule.targetId}
                    options={endingScreens.map((e) => ({
                      id: e.id,
                      label: e.title || "Untitled ending",
                    }))}
                    onChange={(targetId) => patch(rule.id, { targetId })}
                  />
                )}
                <Disclosure title="Qualification, scoring and tags" defaultOpen={advanced}>
                  <div className="grid gap-3 pt-2">
                    <SelectField
                      label="Action"
                      value={rule.action}
                      options={[
                        ...basicActions.filter(
                          (a) => a.id !== "route_ending" || endingScreens.length,
                        ),
                        ...advancedActions,
                      ]}
                      onChange={(action) => changeAction(rule, action)}
                    />
                    {rule.action === "add_points" && (
                      <PointsField
                        label="Points to add"
                        unit="points"
                        value={Number(rule.points || 0)}
                        onCommit={(points) => patch(rule.id, { points })}
                      />
                    )}
                    {rule.action === "add_tag" && (
                      <Field
                        label="Tag"
                        value={rule.tag || ""}
                        placeholder="For example, interested"
                        onChange={(tag) => patch(rule.id, { tag })}
                      />
                    )}
                  </div>
                </Disclosure>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
