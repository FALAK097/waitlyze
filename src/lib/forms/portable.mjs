import Papa from "papaparse";
import { z } from "zod";

import { reviewLogic } from "../campaigns/logic-review.mjs";
import { snapshotTemplate, templateFormSchema } from "../templates/catalog.mjs";
import { convertGoogleForm } from "./google-import.mjs";
import { convertProvider, providers } from "./import-providers.mjs";
import { convertTypeform, ImportError } from "./typeform-import.mjs";

const settings = [
  "presentationMode",
  "submissionPolicy",
  "collectEmail",
  "requireEmail",
  "collectPhone",
  "requirePhone",
  "requireConsent",
  "consentLabel",
  "welcomeTitle",
  "welcomeBody",
  "welcomeButtonText",
  "buttonText",
  "showProgressBar",
  "contactBefore",
  "stepHeaders",
  "autoAdvance",
  "calculations",
  "hiddenFields",
  "label",
  "placeholder",
  "verification",
  "doubleOptIn",
];
export function portableForm(form) {
  return {
    version: 1,
    questions: form.customFields,
    rules: form.logicRules,
    endings: form.endingScreens,
    settings: Object.fromEntries(
      settings.filter((k) => form[k] !== undefined).map((k) => [k, form[k]]),
    ),
  };
}
const definition = z.strictObject({
  version: z.literal(1),
  questions: z.array(z.unknown()).max(60),
  rules: z.array(z.unknown()).optional(),
  endings: z.array(z.unknown()).optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
});
function parseSource(format, source) {
  if (format === "json") return JSON.parse(source);
  if (format === "googleforms") return convertGoogleForm(JSON.parse(source));
  if (format === "typeform") return convertTypeform(JSON.parse(source));
  if (Object.hasOwn(providers, format)) return convertProvider(format, JSON.parse(source));
  if (format === "markdown") {
    const lines = source
      .trim()
      .split(/\r?\n/)
      .filter((l) => l.trim());
    return {
      version: 1,
      questions: lines.map((line, i) => {
        const match = line.match(/^\s*[-*]\s+(.+?)\s*$/);
        if (!match || /!\[|\]\(|<\w/.test(line)) throw Error("markdown");
        return {
          id: "q" + (i + 1),
          label: match[1].replace(/\s*\*$/, ""),
          type: "text",
          required: match[1].endsWith("*"),
        };
      }),
    };
  }
  if (format !== "csv") throw Error("format");
  const { data, errors } = Papa.parse(source.trim(), { delimiter: ",", skipEmptyLines: "greedy" });
  if (errors.length || data.shift()?.join(",") !== "label,type,required,choices")
    throw Error("csv");
  return {
    version: 1,
    questions: data.map(([label, type, required, choices, ...extra], i) => {
      if (extra.length || choices === undefined || !["yes", "no"].includes(required))
        throw Error("csv");
      return {
        id: "q" + (i + 1),
        label,
        type,
        required: required === "yes",
        options: choices ? choices.split("|").map((t) => t.trim()) : [],
      };
    }),
  };
}
export function inspectImport(format, source) {
  const fail = (...errors) => ({ valid: false, errors, questions: [] });
  if (typeof source !== "string" || !source.trim() || source.length > 128000)
    return fail("Paste a definition of up to 128,000 characters.");
  let parsed;
  try {
    parsed = definition.safeParse(parseSource(format, source));
  } catch (error) {
    return fail(
      error instanceof ImportError ? error.message : "Check the format against the example.",
    );
  }
  if (!parsed.success)
    return fail(
      "Use version 1 with 1–60 questions. Remove unsupported settings, assets, payments and credentials.",
    );
  const { questions, rules = [], endings = [], settings: options = {} } = parsed.data;
  const provider = Object.hasOwn(providers, format);
  if (!questions.length && !(provider && options.collectEmail))
    return fail("Include at least one question.");
  if (Object.keys(options).some((k) => !settings.includes(k)))
    return fail("Remove unsupported settings. Connections and credentials cannot be imported.");
  if (
    /(?:[?&](?:token|key|secret|api_key|access_token|signature)=|https?:\/\/[^/\s"]+@|#(?:resume|edit)=|!\[.*?\]\(|<img\b|data:image\/)/i.test(
      JSON.stringify(parsed.data),
    )
  )
    return fail("Remove credentials, private links and embedded assets.");
  const base = snapshotTemplate("form-blank").form;
  const result = templateFormSchema.safeParse({
    ...base,
    ...options,
    customFields: questions,
    logicRules: rules,
    endingScreens: endings,
  });
  if (!result.success)
    return fail(
      ...result.error.issues.slice(0, 10).map((issue) => {
        const [group, i] = issue.path;
        const at = Number.isInteger(i)
          ? ({ customFields: "Question", logicRules: "Rule", endingScreens: "Ending" }[group] ||
              "Item") +
            " " +
            (i + 1)
          : "Settings";
        return (
          at +
          " — " +
          (issue.code === "unrecognized_keys"
            ? "Unsupported fields. Remove assets, credentials and external settings."
            : issue.code === "invalid_value"
              ? "Unsupported type or rule. Payments cannot be imported."
              : issue.message)
        );
      }),
    );
  const form = result.data;
  const errors = reviewLogic(form)
    .filter((x) => x.blocking)
    .map((x) => x.message);
  for (const items of [rules, endings])
    if (new Set(items.map((x) => x.id)).size !== items.length)
      errors.push("Each rule and ending needs a unique ID.");
  form.customFields.forEach((q, i) => {
    if (
      !q.label.trim() ||
      q.options.some((o) => !o.trim()) ||
      new Set(q.options).size !== q.options.length
    )
      errors.push("Question " + (i + 1) + " needs a label and distinct, nonempty choices.");
  });
  if (errors.length) return fail(...errors);
  return {
    valid: true,
    errors: [],
    questions: [
      ...(provider && form.collectEmail
        ? [
            {
              id: "email",
              label: form.label,
              type: "email",
              required: form.requireEmail,
              options: [],
            },
          ]
        : []),
      ...form.customFields,
    ].map(({ id, label, type, required, options }) => ({
      id,
      label,
      type,
      required,
      options,
    })),
    rules: rules.length,
    endings: endings.length,
    form,
  };
}
export function importReport(format, source) {
  const { form, ...report } = inspectImport(format, source);
  return report;
}
