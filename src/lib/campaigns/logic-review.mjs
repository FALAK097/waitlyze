export const controlsVisibility = (rule) => ["show_field", "hide_field"].includes(rule.action);

export function ruleConditions(rule) {
  if (!rule || typeof rule !== "object") return [];
  const primary = { fieldId: rule.fieldId, operator: rule.operator, value: rule.value ?? "" };
  return Array.isArray(rule.conditions) && rule.conditions.length > 0
    ? [primary, ...rule.conditions]
    : [primary];
}

function describeCondition(label, condition) {
  const operator = {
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
    : ` “${condition.value}”`;
  return `${label(condition.fieldId)} ${operator}${value}`;
}

export function describeRule(form, rule) {
  const label = (id) => {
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
  const joiner = rule.match === "any" ? " or " : " and ";
  const conditionText = ruleConditions(rule)
    .map((condition) => describeCondition(label, condition))
    .join(joiner);
  const ending = form.endingScreens?.find((item) => item.id === rule.targetId);
  const outcome = {
    show_field: `show ${label(rule.targetId)}`,
    hide_field: `hide ${label(rule.targetId)}`,
    add_tag: `add tag ${rule.tag}`,
    add_points: `add ${rule.points} points`,
    route_ending: `finish at ${ending?.title || rule.targetId}`,
    disqualify: "disqualify",
  }[rule.action];
  return `If ${conditionText}, ${outcome}.`;
}

export function reviewLogic({
  customFields = [],
  hiddenFields = [],
  logicRules = [],
  endingScreens = [],
} = {}) {
  const sources = new Set([
    ...customFields.filter((f) => f.type !== "statement").map((f) => f.id),
    ...customFields.filter((f) => f.type === "hidden").map((f) => f.paramName || f.id),
    ...hiddenFields.flatMap((f) => [f.paramName, f.id]),
  ]);
  const issues = [];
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
    const routing = rule.action === "route_ending";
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
        ["is_checked", "is_not_empty"].includes(c.operator)
          ? ""
          : String(c.value ?? "")
              .trim()
              .toLowerCase(),
      ])
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    const key = JSON.stringify([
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
