import { createHash, randomBytes } from "node:crypto";
export const digest = (value) => createHash("sha256").update(value).digest("hex");
export const privateKey = (kind) => kind + "." + randomBytes(32).toString("hex");
export const draftLifetime = 7 * 86400000;

export function editableFields(form) {
  return form.customFields.filter(
    (f) =>
      form.editableIds?.includes(f.id) &&
      !["statement", "file", "consent", "hidden", "signature", "payment"].includes(f.type),
  );
}
export function answerMap(entries) {
  return Object.fromEntries(
    (entries || []).map((e) => [
      e.id,
      e.parts ??
        (["checkbox", "consent"].includes(e.type)
          ? e.value === "yes"
          : ["rating", "nps", "scale"].includes(e.type) && e.value !== ""
            ? Number(e.value)
            : e.value),
    ]),
  );
}
