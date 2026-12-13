import { makeFormSteps } from "../campaigns/form-rules.mjs";
export function formPages(form) {
  const { presentationMode } = form;
  const fields = form.customFields.filter((f) => f.type !== "hidden");
  if (!["multistep", "conversational"].includes(presentationMode))
    return [{ id: "page", label: "Form", field: fields[0]?.id }];
  return makeFormSteps({
    customFields: fields,
    presentationMode,
    collectEmail: form.submissionPolicy !== "anonymous" && form.collectEmail !== false,
    collectPhone: form.collectPhone || form.requirePhone,
    requireConsent: form.requireConsent,
  }).map((step) => ({
    id: step.id,
    label:
      step.kind === "contact"
        ? "Contact details"
        : step.kind === "group"
          ? "Page " + step.fields[0].step
          : step.fields[0].label,
    field: step.fields[0]?.id,
  }));
}
