import { ImportError, linearScaleField, scaleField } from "./typeform-import.mjs";

export function convertGoogleForm(definition) {
  if (!Array.isArray(definition?.items))
    throw new ImportError("Paste the Google Forms definition with its items list.");
  const questions = [];
  const unsupported = [];
  let step = 1;
  for (const [index, item] of definition.items.entries()) {
    if (item.pageBreakItem) step++;
    const q = item.questionItem?.question;
    const field = {
      id: "g" + (item.itemId || index + 1),
      label: item.title || "",
      description: item.description || "",
      required: q?.required === true,
      step,
    };
    if (item.pageBreakItem && !item.title && !item.description) continue;
    if (item.textItem || item.pageBreakItem) {
      field.type = "statement";
      if (!field.label) {
        field.label = field.description;
        field.description = "";
      }
    } else if (q?.textQuestion) field.type = q.textQuestion.paragraph ? "textarea" : "text";
    else if (q?.choiceQuestion) {
      const options = Array.isArray(q.choiceQuestion.options) ? q.choiceQuestion.options : [];
      field.type = q.choiceQuestion.type === "CHECKBOX" ? "multiselect" : "select";
      field.options = options.filter((o) => !o?.isOther && o?.value).map((o) => o.value);
      if (options.some((o) => o?.isOther)) field.allowOther = true;
      if (q.choiceQuestion.shuffle === true) field.randomizeOptions = true;
    } else if (q?.dateQuestion && !q.dateQuestion.includeTime && q.dateQuestion.includeYear)
      field.type = "date";
    else if (q?.timeQuestion && !q.timeQuestion.duration) field.type = "time";
    else if (q?.ratingQuestion)
      Object.assign(field, scaleField(1, q.ratingQuestion.ratingScaleLevel));
    else if (q?.scaleQuestion) {
      Object.assign(
        field,
        linearScaleField(
          q.scaleQuestion.low ?? 0,
          q.scaleQuestion.high,
          q.scaleQuestion.lowLabel,
          q.scaleQuestion.highLabel,
        ),
      );
    } else {
      unsupported.push(item.title || "Item " + (index + 1));
      continue;
    }
    questions.push(field);
  }
  if (unsupported.length)
    throw new ImportError(
      "Unsupported items: " +
        unsupported.slice(0, 5).join(", ") +
        ". Remove them from the pasted copy and try again.",
    );
  const email = ["VERIFIED", "RESPONDER_INPUT"].includes(definition.settings?.emailCollectionType);
  return {
    version: 1,
    questions,
    settings: {
      collectEmail: email,
      requireEmail: email,
      presentationMode: step > 1 ? "multistep" : "classic",
    },
  };
}
