import { contactIndex, makeFormSteps } from "../campaigns/form-rules.mjs";

export function formPages(form) {
  const { presentationMode } = form;
  const fields = form.customFields.filter((f) => f.type !== "hidden");
  if (!["multistep", "conversational"].includes(presentationMode))
    return [{ id: "page", label: "Form", field: fields[0]?.id }];
  return makeFormSteps({
    customFields: fields,
    contactBefore: form.contactBefore,
    presentationMode,
    collectEmail: form.submissionPolicy !== "anonymous" && form.collectEmail !== false,
    collectPhone: form.collectPhone || form.requirePhone,
    requireConsent: form.requireConsent,
  }).map((step) => ({
    id: step.id,
    label:
      form.stepHeaders?.[step.id]?.title ||
      (step.kind === "contact"
        ? "Contact details"
        : step.kind === "group"
          ? "Page " + step.fields[0].step
          : step.fields[0].label),
    field: step.fields[0]?.id,
  }));
}

/** Ordered list of visible answerable questions for the Tally-style drop-offs funnel. */
export function formFunnelQuestions(form) {
  if (!form || typeof form !== "object") return [];
  const customFields = Array.isArray(form.customFields) ? form.customFields : [];
  const questions = customFields
    .filter((f) => f && !["hidden", "statement"].includes(f.type))
    .map((f) => ({
      id: f.id,
      label: f.label || "Untitled question",
      type: f.type,
      required: Boolean(f.required),
      field: f.id,
    }));

  const collectEmail = form.submissionPolicy !== "anonymous" && form.collectEmail !== false;
  const collectPhone = Boolean(form.collectPhone || form.requirePhone);
  const contacts = [];
  if (collectEmail) {
    contacts.push({
      id: "email",
      label: form.label || "Email",
      type: "email",
      required: form.requireEmail !== false,
      field: null,
    });
  }
  if (collectPhone) {
    contacts.push({
      id: "phone",
      label: form.phoneLabel || "Phone",
      type: "phone",
      required: Boolean(form.requirePhone),
      field: null,
    });
  }
  if (!contacts.length) return questions;

  const mode = ["multistep", "conversational"].includes(form.presentationMode)
    ? form.presentationMode
    : "classic";
  const index = Math.max(
    0,
    Math.min(questions.length, contactIndex(questions, mode, form.contactBefore)),
  );
  return questions.toSpliced(index, 0, ...contacts);
}

/** Set of valid step IDs accepted by POST /api/v1/forms/visit. */
export function allowedVisitSteps(form) {
  const allowed = new Set();
  for (const page of formPages(form)) {
    if (page?.id) allowed.add(page.id);
  }
  for (const question of formFunnelQuestions(form)) {
    if (question?.id) allowed.add(question.id);
  }
  return allowed;
}
