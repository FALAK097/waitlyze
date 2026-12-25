import { reviewLogic, ruleConditions } from "../campaigns/logic-review.mjs";
import { templateSnapshotSchema } from "../templates/catalog.mjs";

export function mergeAuthoringPatch(current, patch) {
  if (Array.isArray(patch) || patch === null || typeof patch !== "object") return patch;
  const next = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    if (["__proto__", "constructor", "prototype"].includes(key))
      throw new Error("Invalid property.");
    next[key] =
      value && typeof value === "object" && !Array.isArray(value)
        ? mergeAuthoringPatch(current?.[key], value)
        : value;
  }
  return next;
}

export function applyAuthoringChanges(snapshot, operations) {
  let next = structuredClone(snapshot);
  const changes = [];
  for (const op of operations) {
    if (["brand", "form_settings", "confirmation"].includes(op.action)) {
      const key =
        op.action === "form_settings"
          ? "form"
          : op.action === "confirmation"
            ? "statusPage"
            : "brand";
      next[key] = mergeAuthoringPatch(next[key], op.patch);
      changes.push({ action: op.action, properties: Object.keys(op.patch) });
      continue;
    }
    const property =
      op.entity === "question"
        ? "customFields"
        : op.entity === "rule"
          ? "logicRules"
          : op.entity === "calculation"
            ? "calculations"
            : "endingScreens";
    const items = next.form[property];
    const index = items.findIndex((item) => item.id === op.id);
    if (op.action === "add") {
      if (items.some((item) => item.id === op.value.id)) throw new Error("That ID already exists.");
      const before = op.beforeId
        ? items.findIndex((item) => item.id === op.beforeId)
        : items.length;
      if (before < 0) throw new Error("The insertion target no longer exists.");
      items.splice(before, 0, op.value);
    } else {
      if (index < 0) throw new Error("The item no longer exists. Read the current draft first.");
      if (op.action === "update") {
        items[index] = mergeAuthoringPatch(items[index], op.patch);
        for (const key of op.unset || []) {
          if (["id", "__proto__", "constructor", "prototype"].includes(key))
            throw new Error("This property cannot be removed.");
          delete items[index][key];
        }
      }
      if (op.action === "remove") {
        if (op.entity === "question") {
          const depends = next.form.logicRules.some(
            (rule) =>
              rule.targetId === op.id || ruleConditions(rule).some((c) => c.fieldId === op.id),
          );
          if (depends)
            throw new Error("Remove dependent logic rules before deleting this question.");
          if (next.form.contactBefore === op.id)
            next.form.contactBefore =
              items.slice(index + 1).find((f) => f.type !== "hidden")?.id ?? "";
        }
        items.splice(index, 1);
      }
      if (op.action === "move") {
        if (op.beforeId === op.id) continue;
        const [item] = items.splice(index, 1);
        const target = op.beforeId
          ? items.findIndex((entry) => entry.id === op.beforeId)
          : items.length;
        if (target < 0) throw new Error("The move target no longer exists.");
        items.splice(target, 0, { ...item, ...(op.step != null ? { step: op.step } : {}) });
      }
    }
    changes.push({ entity: op.entity, action: op.action, id: op.id ?? op.value?.id });
  }
  next = templateSnapshotSchema.parse(next);
  const diagnostics = reviewLogic(next.form);
  return {
    snapshot: next,
    changes,
    diagnostics,
    valid: !diagnostics.some((issue) => issue.blocking),
  };
}
