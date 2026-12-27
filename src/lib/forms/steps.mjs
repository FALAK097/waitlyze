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

/** Ordered list of visible answerable questions matching the rendered form order. */
export function formFunnelQuestions(form) {
  if (!form || typeof form !== "object") return [];
  const customFields = Array.isArray(form.customFields) ? form.customFields : [];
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

  const toQuestion = (field, pageId) => ({
    id: field.id,
    label: field.label || "Untitled question",
    type: field.type,
    required: Boolean(field.required),
    field: field.id,
    pageId,
  });

  if (["multistep", "conversational"].includes(form.presentationMode)) {
    const steps = makeFormSteps({
      customFields: customFields.filter((f) => f && f.type !== "hidden"),
      contactBefore: form.contactBefore,
      presentationMode: form.presentationMode,
      collectEmail,
      collectPhone,
      requireConsent: form.requireConsent,
    });
    const ordered = [];
    for (const step of steps) {
      if (step.kind === "contact") {
        for (const contact of contacts) ordered.push({ ...contact, pageId: step.id });
      } else {
        for (const field of step.fields) {
          if (field && field.type !== "statement") ordered.push(toQuestion(field, step.id));
        }
      }
    }
    return ordered;
  }

  const visibleFields = customFields.filter((f) => f && !["hidden", "statement"].includes(f.type));
  const mapped = visibleFields.map((field) => toQuestion(field, "page"));
  if (!contacts.length) return mapped;
  const index = Math.max(
    0,
    Math.min(visibleFields.length, contactIndex(visibleFields, "classic", form.contactBefore)),
  );
  return mapped.toSpliced(index, 0, ...contacts.map((contact) => ({ ...contact, pageId: "page" })));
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
