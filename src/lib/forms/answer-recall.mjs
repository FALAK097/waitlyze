// Only earlier visible answers and explicitly configured URL parameters are eligible.
export function recallSources(form, targetId) {
  const fields = [...(form.customFields || [])];
  if (form.presentationMode === "multistep") fields.sort((a, b) => (a.step || 1) - (b.step || 1));
  const sources = [];
  for (const field of fields) {
    if (field.id === targetId) break;
    if (
      [
        "statement",
        "hidden",
        "file",
        "group",
        "address",
        "daterange",
        "matrix",
        "signature",
      ].includes(field.type)
    )
      continue;
    sources.push({ id: "answer." + field.id, label: field.label || field.id });
  }
  const seenParams = new Set();
  for (const item of [
    ...(form.hiddenFields || []),
    ...(form.customFields || []).filter((f) => f.type === "hidden"),
  ]) {
    const paramName = item?.paramName || (item?.type === "hidden" ? item.id : "");
    if (!paramName) continue;
    const key = paramName;
    if (seenParams.has(key)) continue;
    seenParams.add(key);
    sources.push({ id: "url." + paramName, label: "URL · " + paramName });
  }
  const hasScoring = (form.logicRules || []).some((rule) => rule.action === "add_points");
  if (!targetId || hasScoring) {
    sources.push({ id: "score", label: "Calculated · Total score" });
  }
  for (const item of form.calculations || [])
    sources.push({ id: "calc." + item.id, label: "Calculated · " + item.label });
  return sources.filter(({ id }) => /^(?:(?:answer|url|calc)\.[\w.-]+|score)$/.test(id));
}

export function recallText(text, form, answers, hidden, excluded, targetId, system = {}) {
  if (!text?.includes("{{")) return text;
  const allowed = new Set(recallSources(form, targetId).map((item) => item.id));
  return text.replace(
    /\{\{(?:(answer|url|calc)\.([\w.-]+)|(score))(?:\|([^{}]*))?\}\}/g,
    (_, kind, key, sysKey, fallback = "") => {
      if (sysKey === "score") {
        if (!allowed.has("score") || system?.score == null) return fallback;
        const n = Number(system.score);
        return Number.isFinite(n) ? String(n) : fallback;
      }
      const values =
        kind === "answer" ? answers : kind === "calc" ? system.calculations || {} : hidden;
      if (
        !allowed.has(kind + "." + key) ||
        (kind === "answer" && excluded.has(key)) ||
        !Object.hasOwn(values, key)
      )
        return fallback;
      const raw = values[key];
      const value = Array.isArray(raw)
        ? raw.filter((v) => typeof v === "string").join(", ")
        : typeof raw === "boolean"
          ? raw
            ? "Yes"
            : "No"
          : raw;
      return ["string", "number"].includes(typeof value)
        ? String(value).trim().slice(0, 200) || fallback
        : fallback;
    },
  );
}
