import { ImportError, linearScaleField, scaleField } from "./typeform-import.mjs";

export const providers = {
  googleforms: {
    name: "Google Forms",
    toolkit: "googleforms",
    tool: "GOOGLEFORMS_GET_FORM",
    argument: "formId",
  },
  typeform: {
    name: "Typeform",
    toolkit: "typeform",
    tool: "TYPEFORM_GET_FORM",
    argument: "form_id",
  },
  tally: { name: "Tally", toolkit: "tally", tool: "TALLY_GET_FORM_DETAILS", argument: "formId" },
  jotform: {
    name: "Jotform",
    toolkit: "jotform",
    tool: "JOTFORM_LIST_FORM_QUESTIONS",
    argument: "form_id",
  },
  youform: { name: "Youform" },
  fillout: {
    name: "Fillout",
    toolkit: "fillout_forms",
    tool: "FILLOUT_FORMS_GET_FORM_METADATA",
    argument: "form_id",
  },
};

export function formLink(raw) {
  let url;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname;
  const path = url.pathname;
  const patterns = [
    ["googleforms", /^docs\.google\.com$/, /^\/forms\/(?:u\/\d+\/)?d\/(?!e\/)([\w-]+)/],
    ["typeform", /(^|\.)typeform\.com$/, /^\/(?:to|form)\/([\w-]+)/],
    ["tally", /(^|\.)tally\.so$/, /^\/(?:r|embed|forms)\/([\w-]+)/],
    ["jotform", /(^|\.)jotform\.(com|eu)$/, /^\/(?:build\/|form\/)?(\d+)/],
    ["youform", /(^|\.)youform\.com$/, /^\/(?:f|forms|form)\/([\w-]+)/],
    ["fillout", /(^|\.)fillout\.com$/, /^\/(?:t|forms)\/([\w-]+)/],
  ];
  for (const [format, domain, pattern] of patterns) {
    const id = domain.test(host) && path.match(pattern)?.[1];
    if (id) return { format, id };
  }
  return null;
}

const types = {
  input: "text",
  inputtext: "text",
  textbox: "text",
  shortanswer: "text",
  shorttext: "text",
  fullname: "text",
  shorttextinput: "text",
  shorttextanswer: "text",
  textinput: "text",
  textarea: "textarea",
  longanswer: "textarea",
  longtext: "textarea",
  paragraph: "textarea",
  email: "email",
  inputemail: "email",
  emailinput: "email",
  emailaddress: "email",
  number: "number",
  inputnumber: "number",
  numberinput: "number",
  url: "url",
  inputlink: "url",
  inputurl: "url",
  urlinput: "url",
  website: "url",
  phone: "phone",
  inputphone: "phone",
  inputphonenumber: "phone",
  phonenumber: "phone",
  phoneinput: "phone",
  radio: "select",
  dropdown: "select",
  multiplechoice: "select",
  singleselect: "select",
  dropdownlist: "select",
  checkboxes: "multiselect",
  multiselect: "multiselect",
  checkboxgroup: "multiselect",
  checkboxesgroup: "multiselect",
  date: "date",
  inputdate: "date",
  datepicker: "date",
  time: "time",
  inputtime: "time",
  timepicker: "time",
  datetime: null,
  starrating: "rating",
  rating: "rating",
  opinionscale: "scale",
  linearscale: "scale",
  ranking: "ranking",
  rank: "ranking",
  fileupload: "file",
  inputfile: "file",
  multiline: "textarea",
  longtextinput: "textarea",
  signature: null,
  yesno: "yesno",
  nps: "nps",
  netpromoterscore: "nps",
  head: "statement",
  heading: "statement",
  heading1: "statement",
  heading2: "statement",
  heading3: "statement",
  text: "text",
  statement: "statement",
  sectionheader: "statement",
};
function plain(value) {
  if (Array.isArray(value)) return value.map(plain).join("");
  if (typeof value === "object" && value)
    return plain(value.text ?? value.label ?? value.value ?? value.name ?? value.html);
  return String(value ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
export function providerDefinition(format, raw) {
  const obj = raw?.data ?? raw;
  if (format === "googleforms" && Array.isArray(obj?.items))
    return { info: { title: obj.info?.title }, items: obj.items, settings: obj.settings };
  if (format === "typeform" && Array.isArray(obj?.fields))
    return {
      title: obj.title,
      fields: obj.fields,
      welcome_screens: obj.welcome_screens,
      thankyou_screens: obj.thankyou_screens,
    };
  if (format === "jotform") {
    const content = obj?.content ?? obj?.questions ?? obj;
    if (
      content &&
      typeof content === "object" &&
      Object.values(content).some((q) => q?.type?.startsWith?.("control_"))
    )
      return { content };
  }
  if (format === "youform") {
    const blocks =
      obj?.blocks ??
      obj?.fields ??
      obj?.draft?.blocks ??
      obj?.draft_fields ??
      obj?.published_fields;
    if (Array.isArray(blocks)) return { name: obj.name, blocks };
  }
  if (format === "tally" && Array.isArray(obj?.blocks))
    return { name: obj.name, blocks: obj.blocks };
  if (["tally", "fillout"].includes(format) && Array.isArray(obj?.questions))
    return { name: obj.name, questions: obj.questions };
  return null;
}

function tallyQuestions(blocks) {
  const questions = [];
  let title = "";
  const groups = new Set();
  const choiceTypes = {
    MULTIPLE_CHOICE_OPTION: "multiplechoice",
    DROPDOWN_OPTION: "dropdown",
    MULTI_SELECT_OPTION: "multiselect",
    CHECKBOX: "multiselect",
  };
  for (const block of blocks) {
    if (block.isDeleted) continue;
    const payload = block.payload ?? {};
    if (["TITLE", "LABEL"].includes(block.type)) {
      title = plain(payload.html ?? payload.title ?? payload.text);
      continue;
    }
    if (["CONDITIONAL_LOGIC", "CALCULATED_FIELDS", "CAPTCHA", "DIVIDER"].includes(block.type))
      continue;
    if (choiceTypes[block.type]) {
      const group = block.groupUuid ?? block.uuid;
      if (groups.has(group)) continue;
      groups.add(group);
      const choices = blocks.filter((b) => (b.groupUuid ?? b.uuid) === group && !b.isDeleted);
      questions.push({
        ...payload,
        type: choiceTypes[block.type],
        title,
        isRequired: choices.some((b) => b.payload?.isRequired === true),
        options: choices.map((b) => plain(b.payload?.text ?? b.payload?.html ?? b.payload?.label)),
      });
      title = "";
      continue;
    }
    questions.push({
      ...block,
      ...payload,
      title: title || plain(payload.title ?? payload.html ?? payload.text),
    });
    if (block.type !== "FORM_TITLE") title = "";
  }
  return questions;
}

export function convertProvider(format, raw) {
  const definition = providerDefinition(format, raw);
  if (!definition)
    throw new ImportError(
      "Choose a form definition from " +
        providers[format].name +
        ". Response exports cannot be imported.",
    );
  const entries = definition.content
    ? Object.values(definition.content).sort((a, b) => Number(a.order) - Number(b.order))
    : format === "tally" && definition.blocks
      ? tallyQuestions(definition.blocks)
      : (definition.blocks ?? definition.questions);
  const questions = [];
  const unsupported = [];
  const settings = {
    collectEmail: false,
    requireEmail: false,
    presentationMode: format === "youform" ? "conversational" : "classic",
  };
  let step = 1;
  for (const [index, entry] of entries.entries()) {
    if (entry?.isDeleted) continue;
    const q = { ...entry, ...entry.data, ...entry.payload };
    const rawType = String(q.type ?? q.block_type ?? "")
      .toLowerCase()
      .replace(/^control_/, "")
      .replace(/[^a-z0-9]/g, "");
    const label = plain(
      q.question ?? q.title ?? q.text ?? q.label ?? q.name ?? q.html ?? q.placeholder,
    );
    if (
      [
        "submit",
        "button",
        "formtitle",
        "welcome",
        "welcomescreen",
        "thankyou",
        "thankyoupage",
        "thankyouscreen",
        "pagebreak",
        "newpage",
      ].includes(rawType)
    ) {
      if (rawType === "pagebreak" || rawType === "newpage") {
        step++;
        settings.presentationMode = "multistep";
      }
      if (rawType === "formtitle" && !settings.welcomeTitle) settings.welcomeTitle = label;
      if (rawType.startsWith("welcome")) settings.welcomeTitle = label;
      continue;
    }
    const required = [true, 1, "1", "yes", "true", "Yes"].includes(
      q.required ??
        q.isRequired ??
        q.is_required ??
        q.properties?.required ??
        q.validations?.required,
    );
    let type = types[rawType];
    let choices =
      q.choices ?? q.options ?? q.properties?.options ?? q.properties?.choices ?? q.fields ?? [];
    if (typeof choices === "string") choices = choices.split("|");
    const options = Object.values(choices)
      .map((o) => plain(o?.label ?? o?.title ?? o?.text ?? o?.value ?? o))
      .filter(Boolean);
    if (rawType === "checkbox")
      type = format === "fillout" && !options.length ? "checkbox" : "multiselect";
    if (rawType === "text" && ["jotform", "tally"].includes(format)) type = "statement";
    if (type === "email" && !settings.collectEmail) {
      settings.collectEmail = true;
      settings.requireEmail = required;
      settings.label = label || "Email";
      continue;
    }
    if (
      !type ||
      type === "email" ||
      !label ||
      (["select", "multiselect"].includes(type) && !options.length) ||
      (type === "ranking" &&
        (options.length < 2 || options.length > 15 || new Set(options).size !== options.length))
    ) {
      unsupported.push(label || "Question " + (index + 1));
      continue;
    }
    const field = { id: "q" + (index + 1), step, type, label, required };
    if (type === "select" || type === "multiselect" || type === "ranking") field.options = options;
    const placeholder = plain(q.placeholder ?? q.properties?.placeholder);
    if (placeholder) field.placeholder = placeholder.slice(0, 120);
    if (type === "number") {
      for (const key of ["min", "max"]) {
        const number = q[key] ?? q.properties?.[key];
        if (number !== undefined && number !== "" && Number.isFinite(Number(number)))
          field[key] = Number(number);
      }
    }
    if (type === "yesno") Object.assign(field, { type: "select", options: ["Yes", "No"] });
    if (type === "rating")
      Object.assign(
        field,
        scaleField(Number(q.min ?? 1), Number(q.max ?? q.steps ?? q.maxRating ?? 5)),
      );
    if (type === "scale")
      Object.assign(
        field,
        linearScaleField(
          Number(q.min ?? 0),
          Number(q.max ?? q.steps ?? q.maxRating ?? 10),
          q.lowLabel ?? q.properties?.labels?.left,
          q.highLabel ?? q.properties?.labels?.right,
        ),
      );
    questions.push(field);
  }
  if (unsupported.length)
    throw new ImportError(
      "Review these unsupported questions or missing options before importing: " +
        unsupported.slice(0, 5).join(", ") +
        ". Edit a copy of the definition to continue.",
    );
  return { version: 1, questions, settings };
}
