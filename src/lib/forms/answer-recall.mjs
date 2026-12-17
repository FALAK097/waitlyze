// Only earlier visible answers and explicitly configured URL parameters are eligible.
export function recallSources(form, targetId) {
  const fields = [...(form.customFields || [])];
  if (form.presentationMode === "multistep") fields.sort((a, b) => (a.step || 1) - (b.step || 1));
  const sources = [];
  for (const field of fields) {
    if (field.id === targetId) break;
    if (["statement", "hidden", "file", "group", "address", "daterange"].includes(field.type))
      continue;
    sources.push({ id: "answer." + field.id, label: field.label || field.id });
  }
  for (const item of form.hiddenFields || []) {
    if (item.paramName)
      sources.push({ id: "url." + item.paramName, label: "URL · " + item.paramName });
  }
  return sources.filter(({ id }) => /^(answer|url)\.[\w.-]+$/.test(id));
}

export function recallText(text, form, answers, hidden, excluded, targetId) {
  if (!text?.includes("{{")) return text;
  const allowed = new Set(recallSources(form, targetId).map((item) => item.id));
  return text.replace(
    /\{\{(answer|url)\.([\w.-]+)(?:\|([^{}]*))?\}\}/g,
    (_, kind, key, fallback = "") => {
      const values = kind === "answer" ? answers : hidden;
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
