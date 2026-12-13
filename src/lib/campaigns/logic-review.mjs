export const controlsVisibility = (rule) => ["show_field", "hide_field"].includes(rule.action);

export function describeRule(form, rule) {
  const label = (id) => form.customFields?.find((field) => field.id === id)?.label || id;
  const operator = {
    equals: "is",
    not_equals: "is not",
    contains: "contains",
    gte: "is at least",
    lte: "is at most",
    is_checked: "is checked",
    is_not_empty: "has an answer",
  }[rule.operator];
  const value = ["is_checked", "is_not_empty"].includes(rule.operator) ? "" : ` “${rule.value}”`;
  const ending = form.endingScreens?.find((item) => item.id === rule.targetId);
  const outcome = {
    show_field: `show ${label(rule.targetId)}`,
    hide_field: `hide ${label(rule.targetId)}`,
    add_tag: `add tag ${rule.tag}`,
    add_points: `add ${rule.points} points`,
    route_ending: `finish at ${ending?.title || rule.targetId}`,
    disqualify: "disqualify",
  }[rule.action];
  return `If ${label(rule.fieldId)} ${operator}${value}, ${outcome}.`;
}

export function reviewLogic({
  customFields = [],
  hiddenFields = [],
  logicRules = [],
  endingScreens = [],
} = {}) {
  const sources = new Set([
    ...customFields.filter((f) => f.type !== "statement").map((f) => f.id),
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
      (r) => controlsVisibility(r) && r.targetId === id && dependsOn(r.fieldId, target, visited),
    );
  }
  for (const rule of logicRules) {
    const report = (message, blocking = true) => issues.push({ id: rule.id, message, blocking });
    if (!sources.has(rule.fieldId)) report("Select an existing question or URL parameter.");
    const visibility = controlsVisibility(rule);
    const routing = rule.action === "route_ending";
    if (visibility) {
      if (!customFields.some((f) => f.id === rule.targetId))
        report("Select an existing target question.");
      else if (rule.fieldId === rule.targetId)
        report("A question cannot control its own visibility.");
      else if (dependsOn(rule.fieldId, rule.targetId))
        report("These questions depend on each other. Break the loop.");
    }
    if (routing && !endingScreens.some((e) => e.id === rule.targetId))
      report("Select an existing ending.");
    if (!visibility && !routing) continue;
    const key = JSON.stringify([
      rule.fieldId,
      rule.operator,
      ["is_checked", "is_not_empty"].includes(rule.operator)
        ? ""
        : rule.value?.trim().toLowerCase(),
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
