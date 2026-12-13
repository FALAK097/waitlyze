import { Add01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Input } from "@/components/ui/input";
import { reviewLogic, describeRule } from "@/lib/campaigns/logic-review.mjs";

import { Field, PointsField, SelectField } from "../snapshot-editor-fields";

const OPERATORS = [
  { id: "equals", label: "Equals" },
  { id: "not_equals", label: "Does not equal" },
  { id: "contains", label: "Contains" },
  { id: "gte", label: "Greater or equal (>=)" },
  { id: "lte", label: "Less or equal (<=)" },
  { id: "is_checked", label: "Is checked / yes" },
  { id: "is_not_empty", label: "Has any answer" },
];

const ACTIONS = [
  { id: "show_field", label: "Show question" },
  { id: "hide_field", label: "Hide question" },
  { id: "add_points", label: "Add qualification points" },
  { id: "add_tag", label: "Add lead tag" },
  { id: "route_ending", label: "Jump to ending screen" },
  { id: "disqualify", label: "Mark disqualified" },
];

function makeRuleId() {
  return `rule-${crypto.randomUUID().slice(0, 8).toLowerCase()}`;
}

/**
 * Inspector editor for conditional form logic rules (visibility, lead scoring,
 * tagging, qualification, and ending screen routing).
 */
export function LogicRulesEditor({
  rules = [],
  fields = [],
  hiddenFields = [],
  endingScreens = [],
  onChange,
  onSelect,
}) {
  const safeRules = Array.isArray(rules) ? rules : [];
  const safeFields = Array.isArray(fields) ? fields : [];
  const safeHidden = Array.isArray(hiddenFields) ? hiddenFields : [];
  const safeEndings = Array.isArray(endingScreens) ? endingScreens : [];

  const [query, setQuery] = useState("");
  const form = {
    customFields: safeFields,
    logicRules: safeRules,
    hiddenFields: safeHidden,
    endingScreens: safeEndings,
  };
  const issues = reviewLogic(form);
  const sourceOptions = [
    ...safeFields
      .filter((field) => field.type !== "statement")
      .map((field) => ({
        id: field.id,
        label: field.label || field.id,
      })),
    ...safeHidden.map((hidden) => ({
      id: hidden.paramName || hidden.id,
      label: `URL param: ${hidden.paramName || hidden.id}`,
    })),
  ];

  const fieldTargetOptions = safeFields.map((field, index) => ({
    id: field.id,
    label: `Q${index + 1}: ${field.label || field.id}`,
  }));

  const endingTargetOptions = safeEndings.map((ending, index) => ({
    id: ending.id,
    label: `Ending ${index + 1}: ${ending.title || ending.id}`,
  }));

  const updateRule = (id, patch) => {
    onChange(safeRules.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)));
  };

  const addRule = () => {
    setQuery("");
    const defaultSource = sourceOptions[0]?.id || "email";
    const defaultTarget = safeFields[1]?.id || safeFields[0]?.id || "";
    onChange([
      ...safeRules,
      {
        id: makeRuleId(),
        fieldId: defaultSource,
        operator: "equals",
        value: "",
        action: "show_field",
        targetId: defaultTarget,
        points: 0,
        tag: "",
      },
    ]);
  };

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-micro text-product-text-secondary">Conditional logic</p>
        {safeRules.length < 50 && (
          <Button
            variant="outline"
            size="sm"
            type="button"
            disabled={sourceOptions.length === 0}
            onClick={addRule}
          >
            <HugeiconsIcon icon={Add01Icon} size={14} aria-hidden="true" />
            Add rule
          </Button>
        )}
      </div>

      {sourceOptions.length === 0 && (
        <p className="m-0 rounded-md border border-product-border-subtle bg-product-bg-inset px-3 py-2 text-caption text-product-text-secondary">
          Add at least one question or hidden URL field before creating conditional rules.
        </p>
      )}

      {safeRules.length > 0 && (
        <Input
          type="search"
          aria-label="Search rules"
          placeholder="Search rules…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}
      {issues
        .filter((i) => safeEndings.some((e) => e.id === i.id))
        .map((i) => (
          <p key={i.id} className="text-caption">
            {i.message}
          </p>
        ))}
      {safeRules.map((rule, index) => {
        const summary = describeRule(form, rule);
        if (!summary.toLowerCase().includes(query.trim().toLowerCase())) return null;
        const needsValue = rule.operator !== "is_checked" && rule.operator !== "is_not_empty";
        const isFieldTarget = rule.action === "show_field" || rule.action === "hide_field";
        const isEndingTarget = rule.action === "route_ending";
        const missingFieldTarget =
          isFieldTarget &&
          Boolean(rule.targetId) &&
          !safeFields.some((field) => field.id === rule.targetId);
        const missingEndingTarget =
          isEndingTarget &&
          (!rule.targetId || !safeEndings.some((ending) => ending.id === rule.targetId));

        return (
          <div
            key={rule.id}
            className="grid gap-2.5 rounded-lg border border-product-border-subtle bg-product-bg-surface p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-micro font-semibold text-product-text-secondary">
                Rule {index + 1}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                type="button"
                aria-label={`Remove rule ${index + 1}`}
                onClick={() => onChange(safeRules.filter((entry) => entry.id !== rule.id))}
              >
                <HugeiconsIcon icon={Delete02Icon} size={14} aria-hidden="true" />
              </Button>
            </div>

            <p className="m-0 text-caption font-medium wrap-anywhere">{summary}</p>
            {issues
              .filter((i) => i.id === rule.id)
              .map((issue) => (
                <p
                  key={issue.message}
                  className={
                    issue.blocking
                      ? "text-caption text-product-danger-text"
                      : "text-caption text-product-text-secondary"
                  }
                >
                  {issue.blocking ? "Blocks publishing. " : "Warning. "}
                  {issue.message}
                </p>
              ))}
            {onSelect &&
              safeFields
                .filter((f) => f.id === rule.fieldId || (isFieldTarget && f.id === rule.targetId))
                .map((f) => (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="min-w-0 justify-start"
                    key={f.id}
                    onClick={() => onSelect(f.id)}
                  >
                    <span className="truncate">Edit {f.label}</span>
                  </Button>
                ))}
            <Disclosure
              className="wrap-anywhere"

              title={<>Advanced IDs</>}
            >
              {[rule.id, rule.fieldId, rule.targetId].filter(Boolean).join(" · ")}
            </Disclosure>
            <SelectField
              label="When answer to"
              value={rule.fieldId}
              options={
                sourceOptions.some((item) => item.id === rule.fieldId)
                  ? sourceOptions
                  : [{ id: rule.fieldId, label: rule.fieldId }, ...sourceOptions]
              }
              onChange={(fieldId) => updateRule(rule.id, { fieldId })}
            />

            <SelectField
              label="Condition"
              value={rule.operator}
              options={OPERATORS}
              onChange={(operator) =>
                updateRule(rule.id, {
                  operator,
                  value: operator === "is_checked" || operator === "is_not_empty" ? "" : rule.value,
                })
              }
            />

            {needsValue && (
              <Field
                label="Matches value"
                value={rule.value ?? ""}
                placeholder="Enterprise, 9, yes..."
                maxLength={200}
                onChange={(value) => updateRule(rule.id, { value })}
              />
            )}

            <SelectField
              label="Then do"
              value={rule.action}
              options={ACTIONS}
              onChange={(action) => {
                let nextTarget = rule.targetId || "";
                if (action === "show_field" || action === "hide_field") {
                  if (!safeFields.some((f) => f.id === nextTarget)) {
                    nextTarget = safeFields.find((f) => f.id !== rule.fieldId)?.id || "";
                  }
                } else if (action === "route_ending") {
                  if (!safeEndings.some((e) => e.id === nextTarget)) {
                    nextTarget = safeEndings[0]?.id || "";
                  }
                } else {
                  nextTarget = "";
                }
                updateRule(rule.id, {
                  action,
                  targetId: nextTarget,
                  points: action === "add_points" ? rule.points || 10 : 0,
                  tag: action === "add_tag" ? rule.tag || "" : "",
                });
              }}
            />

            {isFieldTarget && (
              <>
                <SelectField
                  label="Target question"
                  value={rule.targetId || fieldTargetOptions[0]?.id || ""}
                  options={
                    fieldTargetOptions.length > 0
                      ? fieldTargetOptions
                      : [{ id: "", label: "No questions available" }]
                  }
                  onChange={(targetId) => updateRule(rule.id, { targetId })}
                />
                {missingFieldTarget && (
                  <p className="m-0 text-micro text-product-text-muted">
                    This target question was deleted. Pick an active question.
                  </p>
                )}
              </>
            )}

            {isEndingTarget && (
              <>
                <SelectField
                  label="Target ending screen"
                  value={rule.targetId || ""}
                  options={
                    endingTargetOptions.length > 0
                      ? endingTargetOptions
                      : [{ id: "", label: "Add an ending screen below first" }]
                  }
                  onChange={(targetId) => updateRule(rule.id, { targetId })}
                />
                {missingEndingTarget && (
                  <p className="m-0 text-micro text-product-text-muted">
                    Choose an ending in form settings.
                  </p>
                )}
              </>
            )}

            {rule.action === "add_points" && (
              <PointsField
                label="Score delta"
                unit="pts"
                value={Number(rule.points ?? 0)}
                onCommit={(points) => updateRule(rule.id, { points })}
              />
            )}

            {rule.action === "add_tag" && (
              <Field
                label="Tag name"
                value={rule.tag ?? ""}
                maxLength={40}
                placeholder="vip, qualified, high-intent"
                onChange={(tag) => updateRule(rule.id, { tag })}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
