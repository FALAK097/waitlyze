const SUPPORTED = new Set([
  "text",
  "textarea",
  "number",
  "email",
  "url",
  "phone",
  "select",
  "multiselect",
  "checkbox",
  "rating",
  "scale",
  "nps",
]);

export function questionDefaults(form, supplied = {}) {
  const answers = { ...supplied };
  for (const field of form.customFields || []) {
    if (
      !SUPPORTED.has(field.type) ||
      Object.hasOwn(answers, field.id) ||
      field.defaultValue == null
    )
      continue;
    const value = field.defaultValue;
    if (field.type === "select") {
      if (typeof value === "string" && field.options.includes(value)) answers[field.id] = value;
    } else if (field.type === "multiselect") {
      if (Array.isArray(value))
        answers[field.id] = [...new Set(value.filter((item) => field.options.includes(item)))];
    } else if (field.type === "checkbox") {
      if (typeof value === "boolean") answers[field.id] = value;
    } else if (["number", "rating", "scale", "nps"].includes(field.type)) {
      if (typeof value === "number" && Number.isFinite(value)) answers[field.id] = value;
    } else if (typeof value === "string") answers[field.id] = value;
  }
  return answers;
}
