import { calculateExpression } from "../forms/calculations.mjs";
export const SCORE_SOURCE_ID = "$score";

export const controlsVisibility = (rule) => ["show_field", "hide_field"].includes(rule.action);

export function evaluateConditionGroup(group, matchLeaf) {
  return group.match === "any"
    ? group.children.some((child) =>
        child.children ? evaluateConditionGroup(child, matchLeaf) : matchLeaf(child),
      )
    : group.children.every((child) =>
        child.children ? evaluateConditionGroup(child, matchLeaf) : matchLeaf(child),
      );
}
const groupLeaves = (group) =>
  group.children.flatMap((child) => (child.children ? groupLeaves(child) : [child]));
export function ruleConditions(rule) {
  if (!rule || typeof rule !== "object") return [];
  if (rule.conditionGroup) return groupLeaves(rule.conditionGroup);
  const primary = {
    anyOf: rule.anyOf,
    fieldId: rule.fieldId,
    operator: rule.operator,
    value: rule.value ?? "",
  };
  return Array.isArray(rule.conditions) && rule.conditions.length > 0
    ? [primary, ...rule.conditions]
    : [primary];
}

export const usesScoreSource = (rule) =>
  ruleConditions(rule).some((c) => c.fieldId === SCORE_SOURCE_ID);

function describeCondition(label, condition, fieldType) {
  const operator =
    fieldType === "ranking" &&
    (condition.operator === "equals" || condition.operator === "not_equals")
      ? condition.operator === "equals"
        ? "top choice is"
        : "top choice is not"
      : {
          equals: "is",
          not_equals: "is not",
          contains: "contains",
          gte: "is at least",
          lte: "is at most",
          is_checked: "is checked",
          is_not_empty: "has an answer",
        }[condition.operator];
  const value = ["is_checked", "is_not_empty"].includes(condition.operator)
    ? ""
    : ` “${condition.anyOf?.join("” or “") || condition.value}”`;
  return `${label(condition.fieldId)} ${operator}${value}`;
}

export function describeRule(form, rule) {
  const label = (id) => {
    if (id === SCORE_SOURCE_ID) return "Total score";
    const custom = form.customFields?.find(
      (field) => field.id === id || (field.type === "hidden" && field.paramName === id),
    );
    if (custom) {
      return custom.type === "hidden"
        ? custom.paramName || custom.label || custom.id
        : custom.label || custom.id;
    }
    const hidden = form.hiddenFields?.find((field) => field.id === id || field.paramName === id);
    return hidden ? hidden.paramName || hidden.id : id;
  };
  const typeOf = (id) => form.customFields?.find((field) => field.id === id)?.type;
  const joiner = rule.match === "any" ? " or " : " and ";
  const describeGroup = (group) =>
    "(" +
    group.children
      .map((child) =>
        child.children
          ? describeGroup(child)
          : describeCondition(label, child, typeOf(child.fieldId)),
      )
      .join(group.match === "any" ? " or " : " and ") +
    ")";
  const conditionText = rule.conditionGroup
    ? describeGroup(rule.conditionGroup)
    : ruleConditions(rule)
        .map((condition) => describeCondition(label, condition, typeOf(condition.fieldId)))
        .join(joiner);
  const ending = form.endingScreens?.find((item) => item.id === rule.targetId);
  const outcome = {
    show_field: `show ${label(rule.targetId)}`,
    hide_field: `hide ${label(rule.targetId)}`,
    require_field: `require ${label(rule.targetId)}`,
    optional_field: `make ${label(rule.targetId)} optional`,
    add_tag: `add tag ${rule.tag}`,
    add_points: `add ${rule.points} points`,
    route_ending: `finish at ${ending?.title || rule.targetId}`,
    qualify: "mark as qualified",
    disqualify: "mark as not qualified",
  }[rule.action];
  return `If ${conditionText}, ${outcome}.`;
}

export function reviewLogic({
  customFields = [],
  hiddenFields = [],
  logicRules = [],
  endingScreens = [],
  calculations = [],
} = {}) {
  const sources = new Set([
    SCORE_SOURCE_ID,
    ...customFields.filter((f) => f.type !== "statement").map((f) => f.id),
    ...customFields.filter((f) => f.type === "hidden").map((f) => f.paramName || f.id),
    ...hiddenFields.flatMap((f) => [f.paramName, f.id]),
  ]);
  const scoringInputIds = new Set();
  const scoreQueue = [];
  for (const r of logicRules) {
    if (r.action === "add_points" && !usesScoreSource(r)) {
      for (const c of ruleConditions(r)) {
        if (c.fieldId && !scoringInputIds.has(c.fieldId)) {
          scoringInputIds.add(c.fieldId);
          scoreQueue.push(c.fieldId);
        }
      }
    }
  }
  while (scoreQueue.length > 0) {
    const cur = scoreQueue.shift();
    for (const r of logicRules) {
      if (!controlsVisibility(r) || usesScoreSource(r) || r.targetId !== cur) continue;
      for (const c of ruleConditions(r)) {
        if (c.fieldId && !scoringInputIds.has(c.fieldId)) {
          scoringInputIds.add(c.fieldId);
          scoreQueue.push(c.fieldId);
        }
      }
    }
  }
  const issues = [];
  const seenCalculations = new Set();
  for (const item of calculations) {
    try {
      if (seenCalculations.has(item.id)) throw new Error("Calculated values need unique IDs.");
      let hasReferences = false;
      const sample = calculateExpression(
        item.expression,
        (key) => {
          hasReferences = true;
          if (
            key.startsWith("calc.")
              ? !seenCalculations.has(key.slice(5))
              : !customFields.some(
                  (f) =>
                    f.id === key &&
                    ![
                      "file",
                      "group",
                      "address",
                      "daterange",
                      "matrix",
                      "signature",
                      "statement",
                    ].includes(f.type),
                ) && !hiddenFields.some((f) => f.id === key || f.paramName === key)
          )
            throw new Error("Use an existing answer or earlier calculated value.");
          const source = key.startsWith("calc.")
            ? calculations.find((c) => c.id === key.slice(5))
            : customFields.find((f) => f.id === key);
          return ["number", "rating", "scale", "nps"].includes(source?.type) ? 0 : "";
        },
        { validateOnly: true },
      );
      if (!hasReferences) calculateExpression(item.expression);
      if (item.type === "number" && typeof sample !== "number")
        throw new Error("This calculation must return a number.");
      seenCalculations.add(item.id);
    } catch (error) {
      issues.push({ id: item.id, message: error.message, blocking: true });
    }
  }

  const routes = new Set();
  const conditions = new Map();
  function dependsOn(id, target, visited = new Set()) {
    if (id === target) return true;
    if (visited.has(id)) return false;
    visited.add(id);
    return logicRules.some(
      (r) =>
        controlsVisibility(r) &&
        r.targetId === id &&
        ruleConditions(r).some((c) => dependsOn(c.fieldId, target, visited)),
    );
  }
  for (const rule of logicRules) {
    const report = (message, blocking = true) => issues.push({ id: rule.id, message, blocking });
    const ruleConds = ruleConditions(rule);
    if (ruleConds.some((c) => !sources.has(c.fieldId)))
      report("Select an existing question or URL parameter.");
    const visibility = controlsVisibility(rule);
    if (
      ["require_field", "optional_field"].includes(rule.action) &&
      !customFields.some(
        (field) =>
          field.id === rule.targetId && !["hidden", "statement", "consent"].includes(field.type),
      )
    )
      report("Select an answerable question for the requirement action.");
    const routing = rule.action === "route_ending";
    if (ruleConds.length > 40) report("Use at most 40 conditions in a rule.");
    if (usesScoreSource(rule)) {
      if (rule.action === "add_points") {
        report("Score rules cannot depend on total score.");
      }
      if (visibility && scoringInputIds.has(rule.targetId)) {
        report("A score rule cannot hide or show a question that affects the score.");
      }
      if (
        ruleConds.some(
          (c) =>
            c.fieldId === SCORE_SOURCE_ID &&
            !["equals", "not_equals", "gte", "lte"].includes(c.operator),
        )
      ) {
        report("Use a numeric comparison for total score.");
      }
      if (
        ruleConds.some(
          (c) =>
            c.fieldId === SCORE_SOURCE_ID &&
            (!String(c.value ?? "").trim() || !Number.isFinite(Number(c.value))),
        )
      ) {
        report("Enter a number to compare with total score.");
      }
    }
    if (visibility) {
      if (!customFields.some((f) => f.id === rule.targetId))
        report("Select an existing target question.");
      else if (ruleConds.some((c) => c.fieldId === rule.targetId))
        report("A question cannot control its own visibility.");
      else if (ruleConds.some((c) => dependsOn(c.fieldId, rule.targetId)))
        report("These questions depend on each other. Break the loop.");
    }
    if (routing && !endingScreens.some((e) => e.id === rule.targetId))
      report("Select an existing ending.");
    if (!visibility && !routing) continue;
    const serializedConds = ruleConds
      .map((c) => [
        c.fieldId,
        c.operator,
        c.operator === "equals" && c.anyOf?.length
          ? [...new Set(c.anyOf.map((v) => String(v).trim().toLowerCase()))].sort()
          : undefined,
        ["is_checked", "is_not_empty"].includes(c.operator) ||
        (c.operator === "equals" && c.anyOf?.length)
          ? ""
          : String(c.value ?? "")
              .trim()
              .toLowerCase(),
      ])
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    const canonicalGroup = (group) => [
      group.match,
      group.children
        .map((child) =>
          child.children
            ? canonicalGroup(child)
            : [
                child.fieldId,
                child.operator,
                child.operator === "equals" && child.anyOf?.length
                  ? [...new Set(child.anyOf.map((v) => String(v).trim().toLowerCase()))].sort()
                  : String(child.value ?? "")
                      .trim()
                      .toLowerCase(),
              ],
        )
        .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
    ];
    const key = JSON.stringify([
      rule.conditionGroup ? canonicalGroup(rule.conditionGroup) : null,
      ruleConds.length > 1 && rule.match === "any" ? "any" : "all",
      serializedConds,
      routing ? null : rule.targetId,
    ]);
    const previous = conditions.get(key);
    if (previous) {
      if (previous.action !== rule.action)
        report("The same answer both shows and hides this question.");
      else
        report(
          routing
            ? "An earlier rule already chooses the ending for this answer."
            : "This rule repeats an earlier rule.",
          false,
        );
    } else {
      conditions.set(key, rule);
      if (routing) routes.add(rule.targetId);
    }
  }
  for (const ending of endingScreens)
    if (!routes.has(ending.id))
      issues.push({
        id: ending.id,
        message: `No rule leads to “${ending.title || ending.id}”.`,
        blocking: false,
      });
  return issues;
}
