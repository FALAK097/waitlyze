import { getEmailDomain } from "@/utils/server/email-validation.mjs";

import { calculateVariables } from "../forms/calculations.mjs";
// Per-form join rules: allow/block lists, phone + custom fields, conditional
// logic, lifecycle caps, redirect allowlist, and double opt-in effective flag.
// Pure helpers shared by pre-DB validators, client form runtimes, and the signup
// transaction so every path enforces identical rules.
import {
  addressIsEmpty,
  formatAddress,
  normalizeAddress,
  normalizeDateRange,
  validateAddress,
  validateDate,
  validateDateRange,
  validatePreset,
} from "../forms/field-validation.mjs";
import { normalizeSignature } from "../forms/signature.mjs";
import { sanitizeLegacySnapshotForRead, templateSnapshotSchema } from "../templates/catalog.mjs";
import {
  SCORE_SOURCE_ID,
  controlsVisibility,
  evaluateConditionGroup,
  ruleConditions,
  usesScoreSource,
} from "./logic-review.mjs";

const MAX_CUSTOM_FIELDS = 60;
const MAX_CUSTOM_VALUE = 10000;

export function requiresDoubleOptIn(form) {
  if (!form || typeof form !== "object") return true;
  if (form.submissionPolicy === "anonymous" || form.collectEmail === false) return false;
  return form.verification !== false && form.doubleOptIn !== false;
}

export function normalizeDomainList(entries) {
  if (!Array.isArray(entries)) return [];
  const out = [];
  const seen = new Set();
  for (const entry of entries) {
    if (typeof entry !== "string") continue;
    const domain = entry.trim().toLowerCase().replace(/^@+/, "");
    if (domain && domain.length <= 253 && !seen.has(domain)) {
      seen.add(domain);
      out.push(domain);
    }
  }
  return out;
}

const domainMatches = (domain, entry) => domain === entry || domain.endsWith(`.${entry}`);

export function checkEmailDomainRules(form, email) {
  if (!email) return null;
  const domain = getEmailDomain(typeof email === "string" ? email.trim() : "");
  if (!domain) return null;
  const blocked = normalizeDomainList(form?.blockedEmailDomains);
  if (blocked.some((entry) => domainMatches(domain, entry))) {
    return `Email addresses from ${domain} aren't accepted on this form.`;
  }
  const allowed = normalizeDomainList(form?.allowedEmailDomains);
  if (allowed.length > 0 && !allowed.some((entry) => domainMatches(domain, entry))) {
    return "This form is only open to approved email domains.";
  }
  return null;
}

export function normalizeCountryList(entries) {
  if (!Array.isArray(entries)) return [];
  const out = [];
  const seen = new Set();
  for (const entry of entries) {
    if (typeof entry !== "string") continue;
    const code = entry.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(code) && !seen.has(code)) {
      seen.add(code);
      out.push(code);
    }
  }
  return out;
}

export function checkCountryRules(form, country) {
  const code = typeof country === "string" ? country.trim().toUpperCase() : "";
  const blocked = normalizeCountryList(form?.blockedCountries);
  if (code && blocked.includes(code)) {
    return "This form isn't available in your country right now.";
  }
  const allowed = normalizeCountryList(form?.allowedCountries);
  if (allowed.length > 0 && code && !allowed.includes(code)) {
    return "This form isn't available in your country right now.";
  }
  return null;
}

export function normalizePhoneNumber(phone) {
  if (typeof phone !== "string") return "";
  return phone.replace(/[\s\-().]/g, "");
}

export function validatePhoneNumber(phone, form) {
  const optional = !form?.collectPhone && !form?.requirePhone;
  const value = normalizePhoneNumber(phone);
  if (!value) {
    if (form?.requirePhone)
      return "Add your phone number with its country code (e.g. +14155552671).";
    return null;
  }
  if (!optional && !/^\+[1-9]\d{7,14}$/.test(value)) {
    return "Enter a valid phone number with country code (e.g. +14155552671).";
  }
  if (optional) return null;
  return null;
}

// Address and date range answers arrive as objects; rules compare their text.
function flattenStructured(value, fieldType) {
  if (fieldType === "matrix") return value;
  if (!value || typeof value !== "object" || Array.isArray(value) || value.key || value.url)
    return value;
  if ("line1" in value || "city" in value) {
    const parts = normalizeAddress(value);
    return parts ? formatAddress(parts) : "";
  }
  if ("start" in value || "end" in value)
    return value.start || value.end ? `${value.start ?? ""} to ${value.end ?? ""}` : "";
  return value;
}

function buildValuesMap(answersOrMap, hiddenFieldsMap = {}, fields = []) {
  const types = new Map(fields.map((field) => [field.id.toLowerCase(), field.type]));
  const map = new Map();
  if (hiddenFieldsMap && typeof hiddenFieldsMap === "object") {
    for (const [k, v] of Object.entries(hiddenFieldsMap)) {
      map.set(String(k).toLowerCase(), v);
    }
  }
  if (Array.isArray(answersOrMap)) {
    const seen = new Set();
    for (const entry of answersOrMap) {
      if (entry && typeof entry === "object" && entry.id) {
        const key = String(entry.id).toLowerCase();
        if (!seen.has(key)) map.set(key, flattenStructured(entry.value, types.get(key)));
        seen.add(key);
      }
    }
  } else if (answersOrMap && typeof answersOrMap === "object") {
    for (const [k, v] of Object.entries(answersOrMap)) {
      map.set(String(k).toLowerCase(), flattenStructured(v, types.get(String(k).toLowerCase())));
    }
  }
  return map;
}

function matchesRule(rawVal, operator, expectedRaw, fieldType) {
  if (fieldType === "signature" && typeof rawVal !== "string")
    rawVal = normalizeSignature(rawVal, { allowPreview: true })?.name || "";
  const expected = String(expectedRaw ?? "").trim();
  const expectedLower = expected.toLowerCase();
  const isTruthy = (v) => v === true || v === "true" || v === "on" || v === "yes";

  if (fieldType === "score") {
    const left = Number(rawVal);
    const right = Number(expected);
    if (rawVal == null || !expected || !Number.isFinite(left) || !Number.isFinite(right))
      return false;
    if (operator === "equals") return left === right;
    if (operator === "not_equals") return left !== right;
    if (operator === "gte") return left >= right;
    if (operator === "lte") return left <= right;
    return false;
  }

  if (operator === "is_checked") {
    return isTruthy(rawVal);
  }
  if (operator === "is_not_empty") {
    if (Array.isArray(rawVal)) return rawVal.length > 0;
    if (fieldType === "matrix" && rawVal && typeof rawVal === "object")
      return Object.values(rawVal).some(
        (selected) => Array.isArray(selected) && selected.length > 0,
      );
    if (rawVal && typeof rawVal === "object") return Boolean(rawVal.key || rawVal.url);
    return String(rawVal ?? "").trim() !== "";
  }
  if (operator === "gte" || operator === "lte") {
    const rawStr = String(rawVal ?? "").trim();
    if (!rawStr || !expected) return false;
    if (
      (/^\d{2}:\d{2}$/.test(rawStr) && /^\d{2}:\d{2}$/.test(expected)) ||
      (/^\d{4}-\d{2}-\d{2}$/.test(rawStr) && /^\d{4}-\d{2}-\d{2}$/.test(expected))
    ) {
      return operator === "gte" ? rawStr >= expected : rawStr <= expected;
    }
    const left = Number(rawVal);
    const right = Number(expected);
    if (!Number.isFinite(left) || !Number.isFinite(right)) {
      return false;
    }
    return operator === "gte" ? left >= right : left <= right;
  }

  if (fieldType === "ranking") {
    const items = normalizeMultiSelectValue(rawVal).map((item) =>
      String(item ?? "")
        .trim()
        .toLowerCase(),
    );
    if (operator === "equals") return items.length > 0 && items[0] === expectedLower;
    if (operator === "not_equals") return items.length > 0 && items[0] !== expectedLower;
    if (operator === "contains")
      return Boolean(expectedLower) && items.some((item) => item.includes(expectedLower));
    return false;
  }

  if (Array.isArray(rawVal)) {
    const items = rawVal.map((item) =>
      String(item ?? "")
        .trim()
        .toLowerCase(),
    );
    if (operator === "equals") return items.includes(expectedLower);
    if (operator === "not_equals") return !items.includes(expectedLower);
    if (operator === "contains") return items.some((item) => item.includes(expectedLower));
    return false;
  }

  const actual = String(rawVal ?? "")
    .trim()
    .toLowerCase();
  if (operator === "equals") return actual === expectedLower;
  if (operator === "not_equals") return actual !== expectedLower;
  if (operator === "contains") return Boolean(expectedLower) && actual.includes(expectedLower);
  return false;
}

// Contact details share one step so identity, consent and receipt settings stay together.
export function contactIndex(fields, mode, before) {
  if (before === undefined) return mode === "classic" ? 0 : fields.length;
  const index = fields.findIndex((field) => field.id === before);
  if (index < 0) return fields.length;
  if (mode !== "multistep") return index;
  return fields.findIndex((field) => (field.step || 1) === (fields[index].step || 1));
}
export function makeFormSteps({
  contactBefore,
  customFields,
  presentationMode,
  collectEmail,
  collectPhone,
  requireConsent,
}) {
  const steps = [];
  function finish() {
    if (collectEmail || collectPhone || requireConsent || !steps.length) {
      const position = steps.findIndex((s) => s.fields.some((f) => f.id === contactBefore));
      steps.splice(position < 0 ? steps.length : position, 0, {
        id: "contact",
        kind: "contact",
        fields: [],
      });
    }
    return steps;
  }

  if (presentationMode === "conversational") {
    for (const field of customFields) {
      steps.push({ id: `q-${field.id}`, kind: "field", fields: [field] });
    }
    return finish();
  }

  // Multi-step mode: group by field.step (1..30)
  const grouped = new Map();
  for (const field of customFields) {
    const stepNum = Number.isInteger(field.step) && field.step >= 1 ? field.step : 1;
    const list = grouped.get(stepNum) || [];
    list.push(field);
    grouped.set(stepNum, list);
  }
  const sortedKeys = Array.from(grouped.keys()).sort((a, b) => a - b);
  for (const key of sortedKeys) {
    steps.push({ id: `step-${key}`, kind: "group", fields: grouped.get(key) });
  }
  return finish();
}

export function evaluateFormLogic(form, answersOrMap = {}, hiddenFieldsMap = {}) {
  const rules = Array.isArray(form?.logicRules) ? form.logicRules : [];
  const endings = Array.isArray(form?.endingScreens) ? form.endingScreens : [];
  const validEndingIds = new Set(endings.map((ending) => ending.id));

  const values = buildValuesMap(answersOrMap, hiddenFieldsMap, form?.customFields || []);
  for (const def of form?.hiddenFields || []) {
    const key = def.paramName || def.id;
    const value = hiddenFieldsMap?.[key] ?? hiddenFieldsMap?.[def.id] ?? def.defaultValue;
    values.set(key.toLowerCase(), value);
    values.set(def.id.toLowerCase(), value);
  }
  for (const field of form?.customFields || []) {
    if (field.type === "hidden") {
      const value = hiddenFieldsMap?.[field.paramName || field.id] ?? hiddenFieldsMap?.[field.id];
      values.set(field.id.toLowerCase(), value);
      if (field.paramName) values.set(field.paramName.toLowerCase(), value);
    }
  }
  const fieldById = new Map();
  for (const field of form?.customFields || []) {
    if (field?.id) fieldById.set(String(field.id).toLowerCase(), field);
  }
  // Resolve dependencies in two stages so score-based branching evaluates deterministically:
  // 1) non-score visibility, 2) score accumulation, 3) score visibility, 4) final outcomes.
  const scoringInputIds = new Set();
  const scoreQueue = [];
  for (const rule of rules) {
    if (rule?.action === "add_points" && !usesScoreSource(rule)) {
      for (const cond of ruleConditions(rule)) {
        if (cond.fieldId && !scoringInputIds.has(cond.fieldId)) {
          scoringInputIds.add(cond.fieldId);
          scoreQueue.push(cond.fieldId);
        }
      }
    }
  }
  while (scoreQueue.length > 0) {
    const cur = scoreQueue.shift();
    for (const rule of rules) {
      if (!controlsVisibility(rule) || usesScoreSource(rule) || rule.targetId !== cur) continue;
      for (const cond of ruleConditions(rule)) {
        if (cond.fieldId && !scoringInputIds.has(cond.fieldId)) {
          scoringInputIds.add(cond.fieldId);
          scoreQueue.push(cond.fieldId);
        }
      }
    }
  }

  const incoming = new Map();
  for (const rule of rules.filter((r) => controlsVisibility(r) && !usesScoreSource(r))) {
    if (!incoming.has(rule.targetId)) incoming.set(rule.targetId, []);
    incoming.get(rule.targetId).push(rule);
  }
  const hiddenFieldIds = new Set();
  const requiredOverrides = new Map();
  const visited = new Set();
  const visiting = new Set();
  function matchesCondition(condition) {
    if (condition.operator === "equals" && condition.anyOf?.length)
      return condition.anyOf.some((value) =>
        matchesCondition({ ...condition, anyOf: undefined, value }),
      );
    const sourceField = fieldById.get(String(condition.fieldId).toLowerCase());
    return (
      visible(condition.fieldId) &&
      matchesRule(
        values.get(String(condition.fieldId).toLowerCase()),
        condition.operator,
        condition.value,
        condition.fieldId === SCORE_SOURCE_ID ? "score" : sourceField?.type,
      )
    );
  }
  function matches(rule) {
    if (rule.conditionGroup) return evaluateConditionGroup(rule.conditionGroup, matchesCondition);
    const conditions = ruleConditions(rule);
    return rule.match === "any"
      ? conditions.some(matchesCondition)
      : conditions.every(matchesCondition);
  }
  function visible(id) {
    if (id === SCORE_SOURCE_ID) return true;
    if (visited.has(id)) return !hiddenFieldIds.has(id);
    if (visiting.has(id)) {
      hiddenFieldIds.add(id);
      return false;
    }
    visiting.add(id);
    const parents = incoming.get(id) || [];
    const show = parents.filter((rule) => rule.action === "show_field");
    if (
      (show.length && !show.some(matches)) ||
      parents.some((rule) => rule.action === "hide_field" && matches(rule))
    )
      hiddenFieldIds.add(id);
    visiting.delete(id);
    visited.add(id);
    return !hiddenFieldIds.has(id);
  }
  for (const id of incoming.keys()) visible(id);

  let rawBonus = 0;
  for (const rule of rules) {
    if (!rule || typeof rule !== "object" || !rule.fieldId) continue;
    if (rule.action === "add_points" && !usesScoreSource(rule) && matches(rule)) {
      if (Number.isFinite(Number(rule.points))) rawBonus += Number(rule.points);
    }
  }
  const bonusPoints = Math.max(0, Math.min(100000, Math.trunc(rawBonus)));
  values.set(SCORE_SOURCE_ID, bonusPoints);

  const scoreVisRules = rules.filter((r) => controlsVisibility(r) && usesScoreSource(r));
  if (scoreVisRules.length > 0) {
    const resetSet = new Set();
    const queue = [];
    for (const rule of scoreVisRules) {
      if (rule.targetId && !scoringInputIds.has(rule.targetId)) {
        if (!incoming.has(rule.targetId)) incoming.set(rule.targetId, []);
        incoming.get(rule.targetId).push(rule);
        if (!resetSet.has(rule.targetId)) {
          resetSet.add(rule.targetId);
          queue.push(rule.targetId);
        }
      }
    }
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const [targetId, targetRules] of incoming.entries()) {
        if (resetSet.has(targetId) || scoringInputIds.has(targetId)) continue;
        if (targetRules.some((r) => ruleConditions(r).some((c) => c.fieldId === cur))) {
          resetSet.add(targetId);
          queue.push(targetId);
        }
      }
    }
    for (const targetId of resetSet) {
      visited.delete(targetId);
      hiddenFieldIds.delete(targetId);
    }
    for (const targetId of resetSet) visible(targetId);
  }

  const matchedIds = [];
  const tags = new Set();
  let endingId = null;
  let disqualified = false;

  for (const rule of rules) {
    if (!rule || typeof rule !== "object" || !rule.fieldId) continue;
    if (rule.action === "add_points" && usesScoreSource(rule)) continue;
    if (controlsVisibility(rule) && usesScoreSource(rule) && scoringInputIds.has(rule.targetId))
      continue;
    if (!matches(rule)) continue;
    matchedIds.push(rule.id);
    if (["require_field", "optional_field"].includes(rule.action)) {
      requiredOverrides.set(rule.targetId, rule.action === "require_field");
    } else if (rule.action === "add_tag" && typeof rule.tag === "string" && rule.tag.trim()) {
      tags.add(rule.tag.trim().slice(0, 40));
    } else if (
      rule.action === "route_ending" &&
      !endingId &&
      rule.targetId &&
      validEndingIds.has(rule.targetId)
    ) {
      endingId = rule.targetId;
    } else if (rule.action === "disqualify") {
      disqualified = true;
    }
  }

  const calculations = calculateVariables(form.calculations, (key) => {
    const field = fieldById.get(key.toLowerCase());
    if (!field && !values.has(key.toLowerCase())) throw new Error("Unknown answer reference.");
    const value = visible(key) ? (values.get(key.toLowerCase()) ?? "") : "";
    return ["number", "rating", "scale", "nps"].includes(field?.type)
      ? Number(value || 0)
      : Array.isArray(value)
        ? value.join(", ")
        : typeof value === "boolean"
          ? String(value)
          : typeof value === "string"
            ? value
            : "";
  });
  return {
    calculations,
    matchedIds,
    requiredOverrides,
    hiddenFieldIds,
    bonusPoints,
    tags: [...tags].slice(0, 20),
    endingId,
    disqualified,
  };
}

function sanitizeFileAnswer(rawValue) {
  if (!rawValue) return null;
  let parsed = rawValue;
  if (typeof rawValue === "string") {
    const trimmed = rawValue.trim();
    if (!trimmed) return null;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const key = typeof parsed.key === "string" ? parsed.key.trim() : "";
  const url = typeof parsed.url === "string" ? parsed.url.trim() : "";
  const name = typeof parsed.name === "string" ? parsed.name.trim().slice(0, 180) : "file";
  const type = typeof parsed.type === "string" ? parsed.type.trim().slice(0, 120) : "";
  const size = Number.isFinite(Number(parsed.size)) ? Math.max(0, Number(parsed.size)) : 0;
  if (!key || key.includes("..") || !key.startsWith("form-uploads/")) return null;
  if (url && !/^https:\/\/\S+/i.test(url)) return null;
  return { key, url, name, size, type };
}

function normalizeMultiSelectValue(rawValue) {
  if (Array.isArray(rawValue)) {
    return [
      ...new Set(
        rawValue
          .filter((item) => typeof item === "string")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ].slice(0, 41);
  }
  if (typeof rawValue === "string") {
    const trimmed = rawValue.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return normalizeMultiSelectValue(parsed);
      } catch {
        // fall through
      }
    }
    return [
      ...new Set(
        trimmed
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ].slice(0, 41);
  }
  return [];
}

// Custom field answers arrive as [{id, value}]. Returns {error, errorFieldId,
// answers, logic} with answers sanitized to [{id, label, type, value}]. Address
// and date range answers also carry their structured `parts`.
export function sanitizeCustomFieldAnswers(form, raw, options = {}) {
  const fields = Array.isArray(form?.customFields) ? form.customFields : [];
  if (Array.isArray(raw) && (raw.length > MAX_CUSTOM_FIELDS || JSON.stringify(raw).length > 128000))
    return { error: "Reduce the number or size of your answers.", answers: [] };
  const rawList = Array.isArray(raw) ? raw.slice(0, MAX_CUSTOM_FIELDS) : [];
  const logic = evaluateFormLogic(form, rawList, options.hiddenFields || {});

  const byId = new Map(fields.map((field) => [String(field.id).toLowerCase(), field]));
  const seen = new Set();
  const answers = [];
  const skipped = (field) =>
    field.type === "statement" || field.type === "hidden" || logic.hiddenFieldIds.has(field.id);

  const reject = (field, error) => ({ error, errorFieldId: field.id, answers: [], logic });
  let cells = 0;
  for (const entry of rawList) {
    if (!entry || typeof entry !== "object") continue;
    const field = byId.get(String(entry.id ?? "").toLowerCase());
    if (!field || seen.has(field.id.toLowerCase())) continue;
    seen.add(field.id.toLowerCase());
    if (skipped(field)) continue;

    let value = entry.value;
    let parts;
    if (field.type === "signature") {
      const empty =
        value == null ||
        value === "" ||
        (typeof value === "object" &&
          (value.name == null || (typeof value.name === "string" && !value.name.trim())) &&
          (value.strokes == null || (Array.isArray(value.strokes) && !value.strokes.length)) &&
          value.file == null);
      if (empty) {
        if (logic.requiredOverrides.get(field.id) ?? field.required)
          return reject(field, `Sign “${field.label}”.`);
        continue;
      }
      const signature = normalizeSignature(value, { allowPreview: !options.waitListId });
      if (!signature)
        return reject(field, "Enter your full name and draw, type, or upload your signature.");
      if (signature.method === "uploaded" && options.waitListId) {
        const key = signature.file.key;
        const isPrivate = field.privateUpload || key.startsWith("form-uploads/private/");
        if (isPrivate) {
          if (
            !key.startsWith(`form-uploads/private/${options.waitListId}/${field.id}/`) ||
            signature.file.url
          )
            return reject(field, "Upload your signature image again.");
        } else if (!key.startsWith(`form-uploads/${options.waitListId}/`)) {
          return reject(field, "Upload your signature image again.");
        } else {
          const base = (
            process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "https://assets.waitlyze.com"
          ).replace(/\/$/, "");
          signature.file.url = `${base}/${key}`;
        }
      }
      answers.push({
        id: field.id,
        label: field.label,
        type: field.type,
        value: signature.name,
        parts: signature,
      });
      continue;
    }
    if (field.type === "matrix") {
      const input = value == null || value === "" ? {} : value;
      if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input) ||
        Object.keys(input).some((key) => !field.matrixRows.some((r) => r.id === key))
      )
        return reject(field, "Check the matrix answers.");
      const parts = Object.create(null);
      for (const row of field.matrixRows) {
        const selected = Object.hasOwn(input, row.id) ? input[row.id] : [];
        if (
          !Array.isArray(selected) ||
          selected.length > (field.matrixMultiple ? field.options.length : 1) ||
          new Set(selected).size !== selected.length ||
          selected.some((v) => !field.options.includes(v))
        )
          return reject(field, `Check “${row.label}”.`);
        if ((logic.requiredOverrides.get(field.id) ?? field.required) && !selected.length)
          return reject(field, `Answer “${row.label}”.`);
        parts[row.id] = selected;
      }
      answers.push({
        id: field.id,
        label: field.label,
        type: field.type,
        parts,
        value: field.matrixRows
          .filter((r) => parts[r.id].length)
          .map((r) => r.label + ": " + parts[r.id].join(", "))
          .join("; "),
      });
      continue;
    }
    if (field.type === "group") {
      const { columns, minRows, maxRows } = field.group;
      const rows = value === "" ? [] : (value ?? []);
      if (
        !Array.isArray(rows) ||
        rows.length > maxRows ||
        (rows.length < minRows &&
          ((logic.requiredOverrides.get(field.id) ?? field.required) || rows.length))
      )
        return reject(field, `Enter ${minRows}–${maxRows} rows for “${field.label}”.`);
      cells += rows.length * columns.length;
      if (cells > 240) return reject(field, "Use fewer entries (240 answers across all groups).");
      const ids = new Set();
      value = [];
      for (const [i, row] of rows.entries()) {
        if (typeof row?.id !== "string" || !/^[a-z0-9-]{1,64}$/i.test(row.id) || ids.has(row.id))
          return reject(field, "Each entry needs a distinct row ID.");
        ids.add(row.id);
        const values = {};
        for (const col of columns) {
          const v = row.values?.[col.id];
          if (
            typeof v !== "string" ||
            !v.trim() ||
            v.length > 240 ||
            (col.type === "number" && !/^-?\d+(?:\.\d+)?$/.test(v)) ||
            (col.type === "date" && validateDate(col, v, options.now, "group-column"))
          )
            return reject(field, `Entry ${i + 1} · Check ${col.label}.`);
          values[col.id] = v.trim();
        }
        value.push({ id: row.id, values });
      }
      answers.push({ id: field.id, label: field.label, type: field.type, value, columns });
      continue;
    }
    if (
      ["address", "daterange"].includes(field.type) &&
      value != null &&
      value !== "" &&
      (typeof value !== "object" || Array.isArray(value))
    )
      return reject(field, `Check “${field.label}”.`);
    if (typeof value === "string" && field.maxLength && value.trim().length > field.maxLength)
      return reject(
        field,
        field.validation?.message || `Use at most ${field.maxLength} characters.`,
      );
    if (field.type === "checkbox" || field.type === "consent") {
      value =
        value === true || value === "true" || value === "on" || value === "yes" ? "yes" : "no";
    } else if (field.type === "multiselect" || field.type === "ranking") {
      value = normalizeMultiSelectValue(value);
    } else if (field.type === "file") {
      const multiple = field.maxFiles > 1;
      const files = Array.isArray(value) ? value : value ? [value] : [];
      if (files.length > (field.maxFiles || 1)) return reject(field, "Too many files.");
      const clean = [];
      for (const file of files) {
        value = sanitizeFileAnswer(file);
        if (!value) return reject(field, "Upload the file again.");
        clean.push(value);
        if (
          value &&
          field.privateUpload &&
          (options.waitListId || value.key !== "form-uploads/preview")
        ) {
          if (
            !value.key.startsWith("form-uploads/private/") ||
            value.url ||
            (options.waitListId &&
              !value.key.startsWith(`form-uploads/private/${options.waitListId}/${field.id}/`))
          )
            return reject(field, "Upload the file again.");
        }
      }
      value = multiple ? clean : (clean[0] ?? null);
    } else if (field.type === "address") {
      parts = normalizeAddress(value) || undefined;
      value = parts && !addressIsEmpty(parts) ? formatAddress(parts) : "";
    } else if (field.type === "daterange") {
      parts = normalizeDateRange(value) || undefined;
      value = parts && (parts.start || parts.end) ? `${parts.start} to ${parts.end}` : "";
    } else {
      const cap =
        Number.isFinite(field.maxLength) && field.maxLength > 0
          ? Math.min(field.maxLength, MAX_CUSTOM_VALUE)
          : MAX_CUSTOM_VALUE;
      value =
        typeof value === "string"
          ? value.trim().slice(0, cap)
          : typeof value === "number" && Number.isFinite(value)
            ? String(value)
            : "";
    }
    let choiceKeys;
    if (field.type === "multiselect" && Array.isArray(value)) {
      const predefined = [];
      const custom = [];
      for (const item of value) {
        if (field.options.includes(item)) predefined.push(item);
        else custom.push(item);
      }
      value = [...predefined, ...custom];
      const rawKeys = predefined.map((v) => {
        const idx = field.options.indexOf(v);
        return field.optionKeys?.[idx] || `${field.id}-${idx}`;
      });
      if (rawKeys.length) choiceKeys = rawKeys;
    } else if (
      field.type === "select" &&
      typeof value === "string" &&
      field.options.includes(value)
    ) {
      const idx = field.options.indexOf(value);
      choiceKeys = [field.optionKeys?.[idx] || `${field.id}-${idx}`];
    }
    answers.push({
      id: field.id,
      label: field.label,
      type: field.type,
      value,
      ...(parts ? { parts } : {}),
      ...(choiceKeys ? { choiceKeys } : {}),
    });
  }

  for (const field of fields) {
    if (skipped(field)) continue;
    const answer = answers.find((item) => item.id.toLowerCase() === String(field.id).toLowerCase());
    const empty =
      !answer ||
      (field.type === "checkbox" || field.type === "consent"
        ? answer.value !== "yes"
        : ["multiselect", "group", "ranking"].includes(field.type)
          ? !Array.isArray(answer.value) || answer.value.length === 0
          : field.type === "file"
            ? !answer.value || (Array.isArray(answer.value) && !answer.value.length)
            : answer.value === "");

    if ((logic.requiredOverrides.get(field.id) ?? field.required) && empty)
      return reject(field, `“${field.label}” is required.`);
    if (empty) continue;

    if (field.type === "select" && !field.options.includes(answer.value)) {
      if (!field.allowOther) return reject(field, `Choose a valid option for “${field.label}”.`);
      if (answer.value.length > 200)
        return reject(field, `Use at most 200 characters for “${field.label}”.`);
    }
    if (field.type === "multiselect") {
      if (answer.value.length < (field.minSelections ?? 0))
        return reject(field, `Choose at least ${field.minSelections} options.`);
      if (answer.value.length > (field.maxSelections ?? 40))
        return reject(field, `Choose at most ${field.maxSelections} options.`);
      const extraChoices = answer.value.filter((choice) => !field.options.includes(choice));
      if (
        extraChoices.length > 0 &&
        (!field.allowOther || extraChoices.length > 1 || extraChoices[0].length > 200)
      ) {
        return reject(field, `Choose valid options for “${field.label}”.`);
      }
    }
    if (field.type === "number" && !/^-?\d+(\.\d+)?$/.test(answer.value)) {
      return reject(field, `“${field.label}” must be a number.`);
    }
    if (field.type === "rating") {
      const min = Number.isFinite(field.min) ? field.min : 1;
      const max = Number.isFinite(field.max) ? field.max : 5;
      const num = Number(answer.value);
      if (!Number.isInteger(num) || num < min || num > max) {
        return reject(field, `“${field.label}” must be between ${min} and ${max}.`);
      }
    }
    if (field.type === "nps") {
      const num = Number(answer.value);
      if (!Number.isInteger(num) || num < 0 || num > 10) {
        return reject(field, `“${field.label}” must be a score from 0 to 10.`);
      }
    }
    if (field.type === "scale") {
      const min = Number.isInteger(field.min) ? field.min : 1;
      const max = Number.isInteger(field.max) ? field.max : 5;
      const num = Number(answer.value);
      if (!Number.isInteger(num) || num < min || num > max) {
        return reject(field, `“${field.label}” must be between ${min} and ${max}.`);
      }
    }
    if (field.type === "ranking") {
      const opts = Array.isArray(field.options) ? field.options : [];
      if (!Array.isArray(answer.value) || answer.value.some((choice) => !opts.includes(choice))) {
        return reject(field, `Choose valid options for “${field.label}”.`);
      }
      if (answer.value.length !== opts.length) {
        return reject(field, `Rank all choices for “${field.label}”.`);
      }
    }
    const unchangedTemporal =
      options.previousAnswers &&
      Object.hasOwn(options.previousAnswers, field.id) &&
      JSON.stringify(options.previousAnswers[field.id]) ===
        JSON.stringify(answer.parts ?? answer.value);
    if (field.type === "date") {
      const error = validateDate(
        unchangedTemporal ? { ...field, dateLimit: "any" } : field,
        answer.value,
        options.now,
      );
      if (error) return reject(field, error);
    }
    if (
      field.type === "time" &&
      !unchangedTemporal &&
      (field.dateLimit ?? "future") === "future" &&
      answer.value < (options.now ?? new Date()).toISOString().slice(11, 16)
    )
      return reject(field, "Choose a time later today (UTC).");
    if (field.type === "time" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(answer.value)) {
      return reject(field, `Choose a valid time for “${field.label}”.`);
    }
    if (field.type === "daterange") {
      const result = validateDateRange(
        unchangedTemporal ? { ...field, dateLimit: "any" } : field,
        answer.parts || {},
        options.now,
      );
      if (result.error) return reject(field, result.error);
      answer.value = result.value;
    }
    if (field.type === "address") {
      const result = validateAddress(field, answer.parts || {});
      if (result.error) return reject(field, result.error);
      answer.value = result.value;
    }
    if (
      field.type === "file" &&
      (Array.isArray(answer.value) ? answer.value.length : answer.value ? 1 : 0) <
        (field.minFiles ?? 0)
    )
      return reject(field, `Upload at least ${field.minFiles} files.`);
    if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answer.value))
      return reject(field, `Enter a valid email address for “${field.label}”.`);
    if (field.type === "url") {
      let validUrl = false;
      try {
        const parsed = new URL(answer.value);
        validUrl =
          /^https?:\/\/[^/]/i.test(answer.value) &&
          !/\s/.test(answer.value) &&
          !parsed.username &&
          !parsed.password &&
          parsed.hostname.split(".").length > 1 &&
          parsed.hostname
            .split(".")
            .every((part) => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(part));
      } catch {
        validUrl = false;
      }
      if (!validUrl) {
        return reject(field, `Enter a valid website URL for “${field.label}”.`);
      }
    }
    if (field.type === "phone") {
      const normalized = normalizePhoneNumber(answer.value);
      if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
        return reject(field, `Enter a valid phone number with country code for “${field.label}”.`);
      }
      answer.value = normalized;
    }
    if (["text", "textarea", "number", "url", "email", "phone"].includes(field.type)) {
      const error = validatePreset(field, answer.value);
      if (error) return reject(field, error);
    }
  }

  if (logic.calculations.errors.length)
    return { error: "Check the answers used by calculated values.", answers: [], logic };
  for (const item of form.calculations || [])
    if (Object.hasOwn(logic.calculations.values, item.id))
      answers.push({
        id: "calc." + item.id,
        label: item.label,
        type: "calculated",
        value: String(logic.calculations.values[item.id]),
      });
  return {
    error: null,
    answers: Number.isInteger(form.publicationRevision)
      ? answers.map((answer) => ({ ...answer, sourceRevision: form.publicationRevision }))
      : answers,
    logic,
  };
}

// Request-body sanitizer for public routes: caps counts/lengths while preserving
// multi-select arrays and R2 file attachment descriptors.
export function pickCustomFields(body) {
  const raw = body && typeof body === "object" ? body.customFields : undefined;
  if (!Array.isArray(raw)) return undefined;
  if (raw.length > MAX_CUSTOM_FIELDS || JSON.stringify(raw).length > 128000)
    return Array.from({ length: MAX_CUSTOM_FIELDS + 1 }, () => ({ id: "" }));
  return raw.map((entry) => {
    const id = typeof entry?.id === "string" ? entry.id.slice(0, 40) : "";
    const val = entry?.value;
    if (Array.isArray(val)) {
      if (val.some((v) => v && typeof v === "object")) return { id, value: val };
      return {
        id,
        value: val
          .filter((item) => typeof item === "string")
          .slice(0, 41)
          .map((item) => item.slice(0, 201)),
      };
    }
    if (val && typeof val === "object") {
      if (typeof val.key !== "string" && typeof val.url !== "string") return { id, value: val };
      return { id, value: sanitizeFileAnswer(val) };
    }
    if (typeof val === "number" && Number.isFinite(val)) {
      return { id, value: String(val) };
    }
    return {
      id,
      value:
        typeof val === "string"
          ? val.slice(0, MAX_CUSTOM_VALUE)
          : typeof val === "boolean"
            ? String(val)
            : "",
    };
  });
}

export function pickHiddenFields(body, form) {
  const raw = body && typeof body === "object" ? body.hiddenFields : undefined;
  const defs = [
    ...(form?.hiddenFields || []),
    ...(form?.customFields || []).filter((field) => field.type === "hidden"),
  ];
  const result = Object.create(null);
  const inputs = new Map(
    Object.entries(raw || {})
      .filter(([, v]) => typeof v === "string")
      .map(([k, v]) => [k.toLowerCase(), v]),
  );
  for (const def of defs) {
    const key = def.paramName || def.id;
    const value =
      inputs.get(key.toLowerCase()) ?? inputs.get(def.id.toLowerCase()) ?? def.defaultValue;
    if (value) result[key] = value.trim().slice(0, 200);
  }
  return result;
}

export function parseUtcTimestamp(raw) {
  if (typeof raw !== "string") return Number.NaN;
  const trimmed = raw.trim();
  if (!trimmed) return Number.NaN;
  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(trimmed)
    ? `${trimmed}Z`
    : trimmed;
  return Date.parse(normalized);
}

export function checkFormLifecycle(form, currentCount, now = new Date()) {
  const lifecycle = form?.lifecycle;
  if (!lifecycle || typeof lifecycle !== "object") {
    return { open: true, reason: null, overflowWaitlist: false };
  }
  const timestamp = now instanceof Date ? now.getTime() : new Date(now).getTime();
  if (lifecycle.opensAt) {
    const opensAtMs = parseUtcTimestamp(lifecycle.opensAt);
    if (Number.isFinite(opensAtMs) && timestamp < opensAtMs) {
      return {
        open: false,
        reason: "before_open",
        overflowWaitlist: false,
        closedHeading: lifecycle.closedHeading || "Not open yet",
        closedBody: lifecycle.closedBody || "This form is not accepting responses yet.",
      };
    }
  }
  if (lifecycle.closesAt) {
    const closesAtMs = parseUtcTimestamp(lifecycle.closesAt);
    if (Number.isFinite(closesAtMs) && timestamp > closesAtMs) {
      return {
        open: lifecycle.overflowMode === "waitlist",
        reason: "after_close",
        overflowWaitlist: lifecycle.overflowMode === "waitlist",
        closedHeading: lifecycle.closedHeading || "Submissions are closed",
        closedBody: lifecycle.closedBody || "This form is no longer accepting new responses.",
      };
    }
  }
  if (
    Number.isInteger(lifecycle.maxSubmissions) &&
    lifecycle.maxSubmissions > 0 &&
    currentCount >= lifecycle.maxSubmissions
  ) {
    return {
      open: lifecycle.overflowMode === "waitlist",
      reason: "cap_reached",
      overflowWaitlist: lifecycle.overflowMode === "waitlist",
      closedHeading: lifecycle.closedHeading || "Submissions are closed",
      closedBody: lifecycle.closedBody || "This form has reached its response limit.",
    };
  }
  return { open: true, reason: null, overflowWaitlist: false };
}

export function resolveSuccessRedirect(form) {
  const target = typeof form?.successRedirectUrl === "string" ? form.successRedirectUrl.trim() : "";
  if (!target) return null;
  if (target.includes("\\")) return null;
  // oxlint-disable-next-line no-control-regex -- intentional: WHATWG URL parsing strips these chars, enabling open redirects; rejecting them is the security boundary
  if (/[\u0000-\u0020]/.test(target)) return null;
  if (/^\/(?!\/)/.test(target)) return target.slice(0, 500);
  if (/^https:\/\//i.test(target)) {
    let host = "";
    try {
      host = new URL(target).hostname.toLowerCase();
    } catch {
      return null;
    }
    const allowlisted = normalizeDomainList(form?.successRedirectAllowlist).includes(host);
    return allowlisted ? target.slice(0, 500) : null;
  }
  return null;
}

export function interpolateRedirectUrl(form, contextMap = {}) {
  const raw = typeof form?.successRedirectUrl === "string" ? form.successRedirectUrl.trim() : "";
  if (!raw) return null;
  const interpolated = raw.replace(/\{\{([a-z0-9_.-]+)\}\}/gi, (_match, key) => {
    const lower = key.toLowerCase();
    const val = ["score", "tags"].includes(lower)
      ? (contextMap[lower] ?? "")
      : (contextMap[key] ?? contextMap[lower] ?? "");
    return encodeURIComponent(Array.isArray(val) ? val.join(",") : String(val ?? ""));
  });
  return resolveSuccessRedirect({
    successRedirectUrl: interpolated,
    successRedirectAllowlist: form?.successRedirectAllowlist,
  });
}

export async function getPublishedFormConfig(db, waitListId) {
  const row = await db.waitList.findUnique({
    where: { id: waitListId, status: "PUBLISHED" },
    select: { publishedRevision: true },
  });
  if (!row) return null;
  if (!row.publishedRevision) throw new Error("Published waitlist has no publication revision.");

  const publication = await db.waitListPublicationRevision.findUnique({
    where: {
      waitListId_revision: { waitListId, revision: row.publishedRevision },
    },
    select: { snapshot: true },
  });
  const parsed = templateSnapshotSchema.safeParse(
    sanitizeLegacySnapshotForRead(publication?.snapshot),
  );
  if (!parsed.success) throw new Error("Published waitlist has an invalid publication snapshot.");
  return { ...parsed.data.form, publicationRevision: row.publishedRevision };
}
