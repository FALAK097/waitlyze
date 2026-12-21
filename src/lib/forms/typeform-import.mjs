// Converts a Typeform form definition (the JSON returned by Typeform's Create
// API, GET /forms/{id}) into Waitlyze's portable format. Anything that can't be
// carried over faithfully is reported instead of being silently dropped.

export class ImportError extends Error {}

const MAX_QUESTIONS = 60;

function slug(value, fallback) {
  const cleaned = String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return cleaned || fallback;
}

function plain(text, max) {
  return String(text ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function choices(field) {
  const items = field.properties?.choices;
  return Array.isArray(items) ? items.map((c) => plain(c.label, 100)).filter(Boolean) : [];
}

// A star control starts at one. Keep zero and short scales selectable.
export function scaleField(min, max) {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max <= min || max > 11)
    throw new ImportError("Check the scale limits.");
  if (min === 1 && max >= 3 && max <= 10) return { type: "rating", min, max };
  return {
    type: "select",
    options: Array.from({ length: max - min + 1 }, (_, index) => String(min + index)),
  };
}

export function linearScaleField(min, max, lowLabel, highLabel) {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max <= min || max > 11)
    throw new ImportError("Check the scale limits.");
  if (max <= 10) {
    const low = plain(lowLabel, 60);
    const high = plain(highLabel, 60);
    return {
      type: "scale",
      min,
      max,
      ...(low ? { lowLabel: low } : {}),
      ...(high ? { highLabel: high } : {}),
    };
  }
  return {
    type: "select",
    options: Array.from({ length: max - min + 1 }, (_, index) => String(min + index)),
  };
}

function convertField(field, id) {
  const base = {
    id,
    label: plain(field.title, 140),
    required: field.validations?.required === true,
  };
  const description = plain(field.properties?.description, 280);
  if (description) base.description = description;
  switch (field.type) {
    case "email":
      return { ...base, type: "email" };
    case "short_text":
      return { ...base, type: "text" };
    case "long_text":
      return { ...base, type: "textarea" };
    case "number":
      return { ...base, type: "number" };
    case "yes_no":
      return { ...base, type: "select", options: ["Yes", "No"] };
    case "dropdown":
      return {
        ...base,
        type: "select",
        options: choices(field),
        ...(field.properties?.allow_other_choice ? { allowOther: true } : {}),
        ...(field.properties?.randomize ? { randomizeOptions: true } : {}),
      };
    case "multiple_choice":
    case "picture_choice":
      return {
        ...base,
        type: field.properties?.allow_multiple_selection ? "multiselect" : "select",
        options: choices(field),
        ...(field.properties?.allow_other_choice ? { allowOther: true } : {}),
        ...(field.properties?.randomize ? { randomizeOptions: true } : {}),
      };
    case "rating": {
      const steps = Number(field.properties?.steps) || 5;
      return { ...base, ...scaleField(1, steps) };
    }
    case "opinion_scale":
      return {
        ...base,
        ...linearScaleField(
          field.properties?.start_at_one ? 1 : 0,
          (field.properties?.steps || 11) - (field.properties?.start_at_one ? 0 : 1),
          field.properties?.labels?.left,
          field.properties?.labels?.right,
        ),
      };
    case "ranking": {
      const items = choices(field);
      if (items.length < 2 || items.length > 15 || new Set(items).size !== items.length) {
        throw new ImportError("Ranking questions need 2 to 15 unique choices.");
      }
      return {
        ...base,
        type: "ranking",
        options: items,
        ...(field.properties?.randomize ? { randomizeOptions: true } : {}),
      };
    }
    case "nps":
      return { ...base, type: "nps", min: 0, max: 10 };
    case "date":
      return { ...base, type: "date" };
    case "phone_number":
      return { ...base, type: "phone" };
    case "website":
      return { ...base, type: "url" };
    case "file_upload":
      return { ...base, type: "file" };
    case "legal":
      return { ...base, type: "consent", required: base.required };
    case "statement":
      return { ...base, type: "statement", required: false };
    default:
      return null;
  }
}

const UNSUPPORTED_LABEL = {
  payment: "payment",
  matrix: "matrix",
  calendly: "scheduling",
  contact_info: "contact info",
  address: "address",
};

export function convertTypeform(definition) {
  if (!definition || typeof definition !== "object" || !Array.isArray(definition.fields))
    throw new ImportError(
      "Paste the JSON from Typeform's Create API (GET /forms/{form_id}). It should contain a fields list.",
    );

  const flat = [];
  const walk = (fields) => {
    for (const field of fields) {
      if (field?.type === "group") walk(field.properties?.fields ?? []);
      else flat.push(field);
    }
  };
  walk(definition.fields);
  if (flat.length === 0) throw new ImportError("This Typeform has no questions to import.");
  if (flat.length > MAX_QUESTIONS)
    throw new ImportError(`Waitlyze forms hold up to ${MAX_QUESTIONS} questions.`);

  const email = flat.find((field) => field?.type === "email");
  const used = new Set(["email"]);
  const questions = [];
  const skipped = [];
  flat.forEach((field, index) => {
    if (!field || typeof field.type !== "string")
      throw new ImportError("Each Typeform question needs a type.");
    if (field === email) return;
    const ref = slug(field.ref, `q${index + 1}`);
    let id = ref;
    let suffix = 1;
    while (used.has(id)) id = `${ref.slice(0, 36)}-${suffix++}`;
    const converted = convertField(field, id);
    if (!converted) {
      skipped.push(
        `“${plain(field.title, 60) || `Question ${index + 1}`}” (${
          UNSUPPORTED_LABEL[field.type] || field.type
        })`,
      );
      return;
    }
    used.add(id);
    questions.push(converted);
  });

  if (skipped.length)
    throw new ImportError(
      `These questions can't be imported yet: ${skipped.slice(0, 5).join(", ")}${
        skipped.length > 5 ? ` and ${skipped.length - 5} more` : ""
      }. Remove them from the pasted copy and try again.`,
    );

  const welcome = definition.welcome_screens?.[0];
  const thanks = definition.thankyou_screens?.[0];
  const settings = {
    collectEmail: Boolean(email),
    requireEmail: email?.validations?.required === true,
    ...(email && { label: plain(email.title, 80) || "Email" }),
    presentationMode: "conversational",
  };
  if (welcome?.title) settings.welcomeTitle = plain(welcome.title, 140);
  if (welcome?.properties?.description)
    settings.welcomeBody = plain(welcome.properties.description, 500);
  if (welcome?.properties?.button_text)
    settings.welcomeButtonText = plain(welcome.properties.button_text, 40);

  const endings = thanks?.title
    ? [
        {
          id: "thanks",
          title: plain(thanks.title, 140),
          body: plain(thanks.properties?.description, 600),
          buttonLabel: "",
          buttonUrl: "",
          showReferralCard: false,
        },
      ]
    : [];

  return { version: 1, questions, endings, settings };
}
