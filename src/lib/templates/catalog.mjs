import { z } from "zod";

import { isSafePattern, isValidDateOnly } from "../forms/field-validation.mjs";
import { FORM_STARTERS } from "./form-starters.mjs";
import { TEMPLATE_IDS } from "./gallery.mjs";

const text = (max) => z.string().max(max);
const hex = z.string().regex(/^#[0-9a-f]{6}$/i, "Choose a six-digit hex color.");
// Public pages render these URLs in <img> tags. Allow only TLS, site-relative,
// or inline data URLs so a stored value can never downgrade the page to http
// or smuggle an active-content scheme.
function hasControlChar(value, includeSpace = false) {
  const maxCode = includeSpace ? 0x20 : 0x1f;
  for (let i = 0; i < value.length; i += 1) {
    if (value.charCodeAt(i) <= maxCode) return true;
  }
  return false;
}

function isSafeImageUrlValue(value) {
  return (
    value === "" ||
    (!value.includes("\\") &&
      !hasControlChar(value, true) &&
      /^(?:https:\/\/|\/(?!\/)|data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,)/i.test(value))
  );
}

function isSafeHrefValue(value) {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return (
    !trimmed.includes("\\") &&
    !hasControlChar(trimmed, false) &&
    /^(?:#|\/(?!\/)|https?:\/\/|mailto:|tel:)/i.test(trimmed)
  );
}

/**
 * Normalizes obsolete image/href URLs in already-persisted snapshots before
 * schema parsing on read paths, so legacy published pages stay available
 * while unsafe values are stripped rather than failing the whole snapshot.
 */
export function sanitizeLegacySnapshotForRead(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return snapshot;
  const clone = structuredClone(snapshot);
  if (clone.brand && typeof clone.brand === "object") {
    for (const field of ["logo", "favicon"]) {
      if (
        typeof clone.brand[field] === "string" &&
        !isSafeImageUrlValue(clone.brand[field].trim())
      ) {
        clone.brand[field] = "";
      }
    }
  }
  if (Array.isArray(clone.sections)) {
    for (const section of clone.sections) {
      if (!section || typeof section !== "object") continue;
      if (typeof section.imageUrl === "string" && !isSafeImageUrlValue(section.imageUrl.trim())) {
        section.imageUrl = "";
      }
      if (Array.isArray(section.links)) {
        for (const link of section.links) {
          if (link && typeof link.href === "string" && !isSafeHrefValue(link.href)) {
            link.href = "#";
          }
        }
      }
      if (Array.isArray(section.items)) {
        for (const item of section.items) {
          if (
            item &&
            typeof item === "object" &&
            typeof item.imageUrl === "string" &&
            !isSafeImageUrlValue(item.imageUrl.trim())
          ) {
            item.imageUrl = "";
          }
        }
      }
    }
  }
  if (Array.isArray(clone.form?.endingScreens)) {
    for (const ending of clone.form.endingScreens) {
      if (ending && typeof ending.buttonUrl === "string" && !isSafeHrefValue(ending.buttonUrl)) {
        ending.buttonUrl = "";
      }
    }
  }
  if (Array.isArray(clone.form?.customFields)) {
    for (const field of clone.form.customFields) {
      if (field && typeof field.consentUrl === "string" && !isSafeHrefValue(field.consentUrl)) {
        field.consentUrl = "";
      }
    }
  }
  return clone;
}

const imageUrl = z.string().max(500).trim().refine(isSafeImageUrlValue, {
  message: "Use an https://, site-relative, or raster data:image URL.",
});
const blockId = z
  .string()
  .min(3)
  .max(80)
  .regex(/^[a-z0-9-]+$/i);
// Builder links render as public <a href> values. Strictly allowlist safe
// schemes and reject control characters / backslashes at the trust boundary.
const href = z
  .string()
  .max(240)
  .refine(isSafeHrefValue, "Links must start with #, /, mailto:, tel:, or http(s).");
const base = { id: blockId, visible: z.boolean(), variant: z.string().min(1).max(40) };
const item = z.strictObject({ title: text(80), body: text(280) });

const navigation = z.strictObject({
  ...base,
  type: z.literal("navigation"),
  brand: text(80),
  links: z.array(z.strictObject({ label: text(40), href })).max(5),
  buttonText: text(40),
});
const heroSchema = z.strictObject({
  ...base,
  type: z.literal("hero"),
  eyebrow: text(80),
  heading: text(140),
  body: text(700),
  showForm: z.boolean(),
});
const features = z.strictObject({
  ...base,
  type: z.literal("features"),
  heading: text(120),
  items: z.array(item).min(1).max(8),
});
const steps = z.strictObject({
  ...base,
  type: z.literal("steps"),
  heading: text(120),
  items: z.array(item).min(1).max(6),
});
const logoItem = z.union([
  text(50),
  z.strictObject({ label: text(50), imageUrl: imageUrl.default("") }),
]);
const logos = z.strictObject({
  ...base,
  type: z.literal("logos"),
  heading: text(120),
  items: z.array(logoItem).min(2).max(8),
});
const stats = z.strictObject({
  ...base,
  type: z.literal("stats"),
  items: z
    .array(z.strictObject({ value: text(30), label: text(80) }))
    .min(1)
    .max(6),
});
const testimonials = z.strictObject({
  ...base,
  type: z.literal("testimonials"),
  heading: text(120),
  items: z
    .array(z.strictObject({ quote: text(360), name: text(80), role: text(100) }))
    .min(1)
    .max(6),
});
const faq = z.strictObject({
  ...base,
  type: z.literal("faq"),
  heading: text(120),
  items: z
    .array(z.strictObject({ question: text(140), answer: text(500) }))
    .min(1)
    .max(10),
});
const media = z.strictObject({
  ...base,
  type: z.literal("media"),
  heading: text(120),
  body: text(360),
  imageUrl,
  imageAlt: text(160),
});
const formBlock = z.strictObject({
  ...base,
  type: z.literal("form"),
  heading: text(120),
  body: text(360),
});
const signupCount = z.strictObject({
  ...base,
  type: z.literal("signupCount"),
  prefix: text(80),
  suffix: text(80),
});
const referralRewards = z.strictObject({
  ...base,
  type: z.literal("referralRewards"),
  heading: text(120),
  items: z
    .array(z.strictObject({ referrals: z.number().int().min(1).max(100000), reward: text(120) }))
    .min(1)
    .max(8),
});
const cta = z.strictObject({
  ...base,
  type: z.literal("cta"),
  heading: text(120),
  body: text(360),
  buttonText: text(40),
});
const footer = z.strictObject({
  ...base,
  type: z.literal("footer"),
  note: text(220),
  links: z.array(z.strictObject({ label: text(40), href })).max(6),
});
// Phase-4 rewards engine (stream A): per-waitlist points + display settings.
// Zero-config defaults preserve today's behavior (50/30/5, no offset, counts
// visible). The rewards ladder itself reuses the founder-editable
// `referralRewards` content blocks as its single source of truth.
const rewardCustomEvent = z.strictObject({
  // Builder-local stable id for React keys (never sent to the API). Optional
  // so snapshots saved before it existed still parse.
  id: z.string().max(40).optional(),
  key: z
    .string()
    .min(1)
    .max(40)
    .regex(/^[a-z0-9-]+$/i, "Use letters, numbers, or hyphens."),
  label: text(80),
  points: z.number().int().min(0).max(100000),
});
const rewardsSchema = z.strictObject({
  pointsSignup: z.number().int().min(0).max(100000).default(50),
  pointsReferral: z.number().int().min(0).max(100000).default(30),
  pointsFollow: z.number().int().min(0).max(100000).default(5),
  customEvents: z.array(rewardCustomEvent).max(12).default([]),
  positionOffset: z.number().int().min(0).max(1000000).default(0),
  hideCounts: z.boolean().default(false),
  showPoints: z.boolean().default(true),
  showProgress: z.boolean().default(true),
});

export const sectionSchema = z.discriminatedUnion("type", [
  navigation,
  heroSchema,
  logos,
  features,
  steps,
  stats,
  testimonials,
  faq,
  media,
  formBlock,
  signupCount,
  referralRewards,
  cta,
  footer,
]);

export const RADIUS_IDS = ["sharp", "soft", "round", "pill"];
const fontFamily = z
  .string()
  .min(1)
  .max(80)
  .trim()
  .regex(/^[\w -]+$/, "Use letters, numbers, spaces, or hyphens.");
const headingPx = z.preprocess(
  (value) =>
    typeof value === "string" ? ({ small: 40, medium: 48, large: 60 }[value] ?? value) : value,
  z.number().min(12).max(160).default(48),
);
const bodyPx = z.preprocess(
  (value) =>
    typeof value === "string" ? ({ small: 14, medium: 16, large: 18 }[value] ?? value) : value,
  z.number().min(12).max(160).default(16),
);
export const customFieldSchema = z.strictObject({
  id: z
    .string()
    .min(1)
    .max(40)
    .regex(/^[a-z0-9-]+$/i, "Use letters, numbers, or hyphens."),
  label: text(140),
  description: text(280).default(""),
  type: z.enum([
    "text",
    "textarea",
    "number",
    "select",
    "multiselect",
    "matrix",
    "signature",
    "checkbox",
    "consent",
    "rating",
    "nps",
    "scale",
    "ranking",
    "date",
    "time",
    "daterange",
    "group",
    "address",
    "url",
    "email",
    "phone",
    "file",
    "hidden",
    "statement",
  ]),
  required: z.boolean().default(false),
  placeholder: text(140).default(""),
  defaultValue: z
    .union([
      z.string().max(10000),
      z.number().finite(),
      z.boolean(),
      z.array(z.string().max(100)).max(40),
    ])
    .optional(),
  options: z.array(text(100)).max(40).default([]),
  matrixRows: z
    .array(z.strictObject({ id: z.string().regex(/^[a-z0-9-]{1,40}$/i), label: text(140) }))
    .min(1)
    .max(20)
    .optional(),
  matrixMultiple: z.boolean().optional(),
  allowOther: z.boolean().optional(),
  otherLabel: text(40).optional(),
  randomizeOptions: z.boolean().optional(),
  step: z.number().int().min(1).max(30).default(1),
  min: z.number().int().min(0).max(100).optional(),
  max: z.number().int().min(1).max(100).optional(),
  lowLabel: text(60).optional(),
  highLabel: text(60).optional(),
  maxLength: z.number().int().min(1).max(10000).optional(),
  privateUpload: z.boolean().optional(),
  allowedMimeTypes: z.array(z.string().max(80)).max(12).default([]),
  maxFileSizeMb: z.number().min(1).max(50).default(10),
  paramName: z.string().max(60).default(""),
  consentUrl: href.default(""),
  consentLinkLabel: text(80).default(""),
  // Address: optional list of accepted countries (ISO 3166-1 alpha-2).
  capacities: z
    .record(z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/), z.number().int().min(1).max(1000000))
    .optional(),
  optionKeys: z.array(z.string().min(1).max(60)).max(40).optional(),
  group: z
    .strictObject({
      minRows: z.number().int().min(0).max(20),
      maxRows: z.number().int().min(1).max(20),
      columns: z
        .array(
          z.strictObject({
            id: z.string().regex(/^[a-z0-9-]{1,40}$/i),
            label: text(80),
            type: z.enum(["text", "number", "date"]),
          }),
        )
        .min(1)
        .max(8),
    })
    .optional(),
  countries: z
    .array(
      z
        .string()
        .trim()
        .regex(/^[A-Za-z]{2}$/, "Use two-letter country codes."),
    )
    .max(100)
    .optional(),
  // Date and date range: limit picks to today or earlier / later.
  maxFiles: z.number().int().min(1).max(10).optional(),
  minFiles: z.number().int().min(0).max(10).optional(),
  minSelections: z.number().int().min(0).max(40).optional(),
  maxSelections: z.number().int().min(1).max(40).optional(),
  minDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  maxDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  blockedWeekdays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  blockedDates: z
    .array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .max(366)
    .optional(),
  dateLimit: z.enum(["any", "past", "future"]).optional(),
  // Plain-language presets for length, range, format and allowed values.
  validation: z
    .strictObject({
      minLength: z.number().int().min(1).max(10000).optional(),
      minValue: z.number().min(-1e9).max(1e9).optional(),
      maxValue: z.number().min(-1e9).max(1e9).optional(),
      format: z.enum(["letters", "digits", "alphanumeric", "custom"]).optional(),
      pattern: z.string().max(120).optional(),
      allowedValues: z.array(text(100)).max(100).optional(),
      message: text(140).optional(),
    })
    .optional(),
});

const hiddenFieldSchema = z.strictObject({
  id: z
    .string()
    .min(1)
    .max(40)
    .regex(/^[a-z0-9_-]+$/i, "Use letters, numbers, underscores, or hyphens."),
  paramName: z
    .string()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9_-]+$/i, "Use letters, numbers, underscores, or hyphens."),
  defaultValue: text(200).default(""),
});

const logicOperatorEnum = z.enum([
  "equals",
  "not_equals",
  "contains",
  "gte",
  "lte",
  "is_checked",
  "is_not_empty",
]);

const logicConditionSchema = z.strictObject({
  fieldId: z.string().min(1).max(40),
  operator: logicOperatorEnum,
  value: z.string().max(200).default(""),
  anyOf: z.array(z.string().max(200)).max(60).optional(),
});

let conditionGroupSchema = z.strictObject({
  match: z.enum(["all", "any"]),
  children: z.array(logicConditionSchema).min(1).max(8),
});
for (let depth = 0; depth < 3; depth++)
  conditionGroupSchema = z.strictObject({
    match: z.enum(["all", "any"]),
    children: z
      .array(z.union([logicConditionSchema, conditionGroupSchema]))
      .min(1)
      .max(8),
  });

export const calculationSchema = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9-]{0,39}$/),
  label: text(120),
  type: z.enum(["number", "text"]).default("number"),
  expression: z.string().min(1).max(1000),
});

export const logicRuleSchema = z.strictObject({
  id: z.string().min(1).max(40),
  fieldId: z.string().min(1).max(40),
  operator: logicOperatorEnum,
  value: z.string().max(200).default(""),
  anyOf: z.array(z.string().max(200)).max(60).optional(),
  match: z.enum(["all", "any"]).default("all"),
  conditions: z.array(logicConditionSchema).max(5).optional(),
  conditionGroup: conditionGroupSchema.optional(),
  action: z.enum([
    "show_field",
    "hide_field",
    "require_field",
    "optional_field",
    "add_points",
    "add_tag",
    "route_ending",
    "qualify",
    "disqualify",
  ]),
  targetId: z.string().max(40).default(""),
  points: z.number().int().min(-10000).max(100000).default(0),
  tag: text(40).default(""),
});
// Post-signup redirect target. Relative paths keep the visitor same-origin;
// absolute URLs must be https. Host allowlisting against
// successRedirectAllowlist happens at enforcement time, not here, so founders
// can save the pair in either order.
const redirectUrl = z
  .string()
  .max(500)
  .default("")
  .refine(
    (value) => value === "" || /^\/(?!\/)/.test(value) || /^https:\/\/\S+\.\S+/i.test(value),
    {
      message: "Use a site-relative path (/thanks) or an https:// URL.",
    },
  )
  .refine((value) => !value.includes("\\"), {
    message: "Redirect URLs can't contain backslashes.",
  })
  // oxlint-disable-next-line no-control-regex -- intentional: WHATWG URL parsing strips these chars, enabling open redirects; rejecting them is the security boundary
  .refine((value) => !/[\u0000-\u0020]/.test(value), {
    message: "Redirect URLs can't contain spaces or control characters.",
  });
export const endingScreenSchema = z.strictObject({
  id: z.string().min(1).max(40),
  title: text(140),
  body: text(600).default(""),
  buttonLabel: text(40).default(""),
  bookingOnly: z.boolean().optional(),
  buttonUrl: redirectUrl,
  showReferralCard: z.boolean().default(false),
});

const formLifecycleSchema = z.strictObject({
  maxSubmissions: z.number().int().min(1).max(1000000).nullable().default(null),
  opensAt: z.string().max(40).default(""),
  closesAt: z.string().max(40).default(""),
  overflowMode: z.enum(["close", "waitlist"]).default("close"),
  closedHeading: text(140).default("Submissions are closed"),
  closedBody: text(500).default("This form is no longer accepting new responses."),
});

// The editor stores delivery preferences in revisions. Respondents never need them.
export function publicSnapshot(snapshot) {
  const form = { ...snapshot.form };
  delete form.notifyEmails;
  delete form.notifyOwners;
  delete form.noticeFrequency;
  delete form.noticeQualifiedOnly;
  delete form.noticeDetails;
  return { ...snapshot, form };
}

export const templateFormSchema = z
  .strictObject({
    fields: z.tuple([z.literal("email")]).default(["email"]),
    label: text(80),
    placeholder: text(120),
    buttonText: text(40),
    layout: z.enum(["inline", "stacked"]),
    presentationMode: z
      .enum(["landing", "classic", "multistep", "conversational"])
      .default("classic"),
    submissionPolicy: z
      .enum(["unique_email", "allow_multiple", "anonymous"])
      .default("unique_email"),
    collectEmail: z.boolean().default(true),
    requireEmail: z.boolean().default(true),
    enableReviews: z.boolean().optional(),
    // Who hears about new responses. Owners are emailed unless this is false.
    notifyOwners: z.boolean().optional(),
    noticeFrequency: z.enum(["instant", "daily"]).optional(),
    noticeQualifiedOnly: z.boolean().optional(),
    noticeDetails: z.boolean().optional(),
    notifyEmails: z.array(z.string().trim().toLowerCase().email().max(254)).max(5).optional(),
    editHours: z.number().int().min(1).max(720).optional(),
    editableIds: z.array(z.string().max(40)).max(60).optional(),
    enablePartialSubmissions: z.boolean().default(false),
    contactBefore: z.string().max(40).optional(),
    stepHeaders: z
      .record(
        z.string(),
        z.object({ title: z.string().max(100), description: z.string().max(500) }),
      )
      .optional(),
    showProgressBar: z.boolean().default(true),
    autoAdvance: z.boolean().default(false),
    welcomeTitle: text(140).default(""),
    welcomeBody: text(500).default(""),
    welcomeButtonText: text(40).default("Start"),
    requireConsent: z.boolean(),
    consentLabel: text(240),
    verification: z.boolean().default(true),
    // Explicit double opt-in switch. The legacy `verification` toggle stays as
    // a fallback for snapshots saved before this setting existed; a signup
    // requires email confirmation only when BOTH are on, so every existing
    // snapshot behaves exactly as before.
    doubleOptIn: z.boolean().default(true),
    sendRespondentReceipt: z.boolean().default(false),
    // Per-form allow/block rules. Empty list = no restriction. Entries are
    // normalized (trimmed, case-folded) at enforcement time.
    allowedEmailDomains: z.array(z.string().trim().max(253)).max(50).default([]),
    blockedEmailDomains: z.array(z.string().trim().max(253)).max(50).default([]),
    allowedCountries: z.array(z.string().trim().max(8)).max(100).default([]),
    blockedCountries: z.array(z.string().trim().max(8)).max(100).default([]),
    // Turnstile bot protection. Off by default; when on, the public form
    // renders the widget and the server verifies the token before any DB
    // work. The secret stays server-side (TURNSTILE_SECRET_KEY env) - only
    // the public site key is injected from TURNSTILE_SITE_KEY when rendering
    // the hosted form, keeping environment-specific config out of drafts.
    requireTurnstile: z.boolean().default(false),
    turnstileSiteKey: z.string().trim().max(200).default(""),
    // Optional phone capture. Numbers must arrive in E.164 format (leading +
    // plus country calling code); the server rejects anything else with a 400.
    collectPhone: z.boolean().default(false),
    requirePhone: z.boolean().default(false),
    customFields: z.array(customFieldSchema).max(60).default([]),
    hiddenFields: z.array(hiddenFieldSchema).max(20).default([]),
    calculations: z.array(calculationSchema).max(20).default([]),
    logicRules: z.array(logicRuleSchema).max(50).default([]),
    endingScreens: z.array(endingScreenSchema).max(10).default([]),
    lifecycle: formLifecycleSchema.prefault({}),
    // Redirect after a successful signup. Relative paths stay same-origin;
    // absolute URLs must be https and host-allowlisted below. Empty = stay.
    successRedirectUrl: redirectUrl,
    successRedirectAllowlist: z.array(z.string().trim().max(253)).max(20).default([]),
  })
  .superRefine((form, ctx) => {
    const ids = new Set();
    form.customFields.forEach((field, index) => {
      if (ids.has(field.id.toLowerCase()))
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Custom fields need unique ids.",
          path: ["customFields", index, "id"],
        });
      ids.add(field.id.toLowerCase());
      if (field.defaultValue !== undefined) {
        const value = field.defaultValue;
        const valid =
          field.type === "select"
            ? typeof value === "string" && field.options.includes(value)
            : field.type === "multiselect"
              ? Array.isArray(value) &&
                new Set(value).size === value.length &&
                value.every((v) => field.options.includes(v))
              : field.type === "checkbox"
                ? typeof value === "boolean"
                : ["number", "rating", "nps", "scale"].includes(field.type)
                  ? typeof value === "number" &&
                    Number.isFinite(value) &&
                    (field.type === "number" ||
                      (Number.isInteger(value) &&
                        value >= (field.type === "nps" ? 0 : (field.min ?? 1)) &&
                        value <= (field.type === "nps" ? 10 : (field.max ?? 5))))
                  : ["text", "textarea", "email", "phone", "url"].includes(field.type) &&
                    typeof value === "string";
        if (!valid)
          ctx.addIssue({
            code: "custom",
            message: "Choose a default answer supported by this question.",
            path: ["customFields", index, "defaultValue"],
          });
      }

      if (
        field.type === "matrix" &&
        (!field.matrixRows?.length ||
          field.options.length < 2 ||
          new Set(field.matrixRows.map((r) => r.id)).size !== field.matrixRows.length)
      )
        ctx.addIssue({
          code: "custom",
          message: "A matrix needs unique rows and at least two choices.",
          path: ["customFields", index],
        });
      if (
        (field.minSelections ?? 0) > (field.maxSelections ?? 40) ||
        (field.minFiles ?? 0) > (field.maxFiles ?? 1)
      )
        ctx.addIssue({
          code: "custom",
          message: "The minimum cannot exceed the maximum.",
          path: ["customFields", index],
        });
      if (
        (field.minDate && !isValidDateOnly(field.minDate)) ||
        (field.maxDate && !isValidDateOnly(field.maxDate)) ||
        field.blockedDates?.some((date) => !isValidDateOnly(date)) ||
        (field.minDate && field.maxDate && field.minDate > field.maxDate)
      )
        ctx.addIssue({
          code: "custom",
          message: "Check the allowed date range and unavailable dates.",
          path: ["customFields", index],
        });

      if (
        field.type === "group" &&
        (!field.group ||
          field.group.minRows > field.group.maxRows ||
          new Set(field.group.columns.map((c) => c.id)).size !== field.group.columns.length)
      )
        ctx.addIssue({
          code: "custom",
          message: "Check the group fields and row limits.",
          path: ["customFields", index],
        });
      if (
        field.optionKeys &&
        (new Set(field.optionKeys).size !== field.options.length ||
          field.optionKeys.length !== field.options.length)
      )
        ctx.addIssue({
          code: "custom",
          message: "Each choice needs a unique key.",
          path: ["customFields", index, "optionKeys"],
        });
      if (
        field.capacities &&
        (!["select", "multiselect"].includes(field.type) ||
          new Set(field.options).size !== field.options.length ||
          Object.keys(field.capacities).some((k) => !field.optionKeys?.includes(k)))
      )
        ctx.addIssue({
          code: "custom",
          path: ["customFields", index],
          message: "Limits need a matching choice.",
        });
      const rules = field.validation;
      if (rules?.format === "custom" && !isSafePattern(rules.pattern))
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Use a simpler pattern (up to 120 characters, no repeated groups).",
          path: ["customFields", index, "validation", "pattern"],
        });
      if (
        Number.isFinite(rules?.minValue) &&
        Number.isFinite(rules?.maxValue) &&
        rules.minValue > rules.maxValue
      )
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "The minimum can't be higher than the maximum.",
          path: ["customFields", index, "validation", "minValue"],
        });
      if (["select", "multiselect"].includes(field.type) && field.options.length === 0)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `“${field.label}” needs at least one option.`,
          path: ["customFields", index, "options"],
        });
      if (field.type === "ranking") {
        if (
          field.options.some((option) => !option.trim()) ||
          field.options.some((option) => option !== option.trim()) ||
          field.options.length < 2 ||
          field.options.length > 15 ||
          new Set(field.options).size !== field.options.length
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Ranking questions need 2 to 15 unique choices.",
            path: ["customFields", index, "options"],
          });
        }
        if (field.allowOther || field.capacities) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Ranking questions do not support "Other" or per-choice limits.',
            path: ["customFields", index],
          });
        }
      }
      if (field.type === "scale") {
        const min = Number.isInteger(field.min) ? field.min : 1;
        const max = Number.isInteger(field.max) ? field.max : 5;
        if (min < 0 || max > 10 || min >= max) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Scale range must stay between 0 and 10.",
            path: ["customFields", index],
          });
        }
      }
    });
    // Country allow/block lists normalize (and silently drop) anything that
    // isn't a two-letter code - surface that here so a founder typing "USA"
    // learns the list would otherwise end up empty (no restriction at all).
    for (const key of ["allowedCountries", "blockedCountries"]) {
      const codes = Array.isArray(form[key]) ? form[key] : [];
      codes.forEach((code, codeIndex) => {
        if (!/^[A-Za-z]{2}$/.test(code))
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Use two-letter ISO country codes, such as US or DE.",
            path: [key, codeIndex],
          });
      });
    }
  });
const hostOf = (value) => {
  try {
    return new URL(value).hostname;
  } catch {
    return "";
  }
};
export const brandSchema = z.strictObject({
  headingFont: fontFamily,
  bodyFont: fontFamily,
  pageBackground: hex,
  surfaceColor: hex,
  textColor: hex,
  mutedColor: hex,
  accentColor: hex,
  buttonColor: hex,
  buttonTextColor: hex,
  inputBackground: hex,
  inputBorder: hex,
  inputTextColor: hex,
  radius: z.enum(RADIUS_IDS),
  logo: imageUrl.default(""),
  favicon: imageUrl.default(""),
  showPoweredBy: z.boolean().default(true),
  headingSize: headingPx,
  bodySize: bodyPx,
});
export const statusPageSchema = z.strictObject({
  heading: text(120),
  body: text(500),
  pendingHeading: text(120),
  pendingBody: text(500),
  toastMessage: z.string().max(200).optional(),
  showScore: z.boolean().optional(),
  scoreLabel: z.string().max(60).optional(),
  postSignupBehavior: z.enum(["confirmation", "no-change"]).default("confirmation"),
  showPosition: z.boolean(),
  showReferralLink: z.boolean(),
  showReferralCount: z.boolean(),
  shareMessage: text(280),
  shareChannels: z
    .array(
      z.enum(["x", "instagram", "linkedin", "whatsapp", "email", "facebook", "telegram", "reddit"]),
    )
    .max(8),
  showLeaderboard: z.boolean().default(true),
  socialFollows: z
    .array(
      z.strictObject({
        network: z.enum(["x", "instagram"]),
        url: z.string().max(500).default(""),
      }),
    )
    .max(2)
    .default([]),
  iconStyle: z.enum(["filled", "soft"]).default("filled"),
  layout: z.enum(["centered", "card"]).default("centered"),
});
const seoSchema = z.strictObject({
  title: text(70).default(""),
  description: text(180).default(""),
  // Deliberately a plain string (not the imageUrl validator): old published
  // snapshots may hold values that predate stricter checks, and strictObject
  // parsing must keep accepting them. Rendering sanitizes before use.
  image: z.string().max(500).default(""),
  indexable: z.boolean(),
});

const v2SnapshotSchema = z
  .strictObject({
    schemaVersion: z.union([z.literal(2), z.literal(3)]),
    templateId: z.enum(TEMPLATE_IDS),
    templateVersion: z.number().int().positive(),
    brand: brandSchema,
    sections: z.array(sectionSchema).min(1).max(24),
    form: templateFormSchema,
    statusPage: statusPageSchema,
    seo: seoSchema,
    // New key, not required: older snapshots parse with zero-config defaults
    // (prefault feeds `{}` through rewardsSchema so nested defaults apply).
    rewards: rewardsSchema.prefault({}),
  })
  .superRefine((value, ctx) => {
    const visibleForms = value.sections.filter(
      (section) => section.type === "form" && section.visible,
    ).length;
    const heroForms = value.sections.filter(
      (section) => section.type === "hero" && section.visible && section.showForm,
    ).length;
    if (visibleForms + heroForms < 1)
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Add a visible signup form before publishing.",
        path: ["sections"],
      });
    const ids = new Set();
    value.sections.forEach((section, index) => {
      if (ids.has(section.id))
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Every block needs a unique id.",
          path: ["sections", index, "id"],
        });
      ids.add(section.id);
    });
    if (/^https:\/\//i.test(value.form.successRedirectUrl)) {
      const host = hostOf(value.form.successRedirectUrl);
      const allowlisted = value.form.successRedirectAllowlist.some(
        (entry) => host && host.toLowerCase() === entry.trim().toLowerCase(),
      );
      if (!allowlisted)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Absolute redirect URLs need their host in the redirect allowlist.",
          path: ["form", "successRedirectAllowlist"],
        });
    }
  });

const defaultBrand = {
  headingFont: "manrope",
  bodyFont: "hanken",
  pageBackground: "#f7f8f2",
  surfaceColor: "#ffffff",
  textColor: "#182018",
  mutedColor: "#657064",
  accentColor: "#c6fe1e",
  buttonColor: "#182018",
  buttonTextColor: "#f8faf3",
  inputBackground: "#ffffff",
  inputBorder: "#cbd2c7",
  inputTextColor: "#182018",
  radius: "soft",
  headingSize: 48,
  bodySize: 16,
  favicon: "",
};
const defaultForm = {
  fields: ["email"],
  label: "Email address",
  placeholder: "you@company.com",
  buttonText: "Join the waitlist",
  layout: "inline",
  presentationMode: "classic",
  submissionPolicy: "unique_email",
  collectEmail: true,
  requireEmail: true,
  enablePartialSubmissions: false,
  showProgressBar: true,
  welcomeTitle: "",
  welcomeBody: "",
  welcomeButtonText: "Start",
  requireConsent: false,
  consentLabel: "Send me launch updates. I can unsubscribe anytime.",
  verification: true,
  doubleOptIn: true,
  sendRespondentReceipt: false,
  allowedEmailDomains: [],
  blockedEmailDomains: [],
  allowedCountries: [],
  blockedCountries: [],
  requireTurnstile: false,
  turnstileSiteKey: "",
  collectPhone: false,
  requirePhone: false,
  customFields: [],
  hiddenFields: [],
  logicRules: [],
  endingScreens: [],
  lifecycle: {
    maxSubmissions: null,
    opensAt: "",
    closesAt: "",
    overflowMode: "close",
    closedHeading: "Submissions are closed",
    closedBody: "This form is no longer accepting new responses.",
  },
  successRedirectUrl: "",
  successRedirectAllowlist: [],
};
const defaultStatusPage = {
  heading: "You're on the list.",
  body: "We'll keep you close to the launch.",
  pendingHeading: "Check your inbox",
  pendingBody: "Confirm your email to secure your place.",
  postSignupBehavior: "confirmation",
  showPosition: true,
  showReferralLink: true,
  showReferralCount: false,
  shareMessage: "I joined the waitlist. Come with me:",
  shareChannels: ["x", "instagram", "linkedin", "whatsapp", "email"],
  iconStyle: "filled",
  layout: "centered",
};
const defaultSeo = { title: "", description: "", image: "", indexable: false };
export const templateSnapshotSchema = v2SnapshotSchema;

const makeSection = (templateId, type, index, props = {}, variant = "default") => ({
  id: `${templateId}-${type}-${index}`,
  type,
  visible: true,
  variant,
  ...props,
});
const form = (id, index = 1, props = {}) =>
  makeSection(id, "form", index, {
    heading: "Get early access",
    body: "Join the people hearing about the launch first.",
    ...props,
  });
const hero = (id, heading, body, props = {}) =>
  makeSection(
    id,
    "hero",
    0,
    { eyebrow: "EARLY ACCESS", heading, body, showForm: false, ...props },
    "split",
  );
const nav = (id, brand, links, buttonText) =>
  makeSection(id, "navigation", 0, { brand, links, buttonText });
const benefits = (id, heading, items, variant = "columns") =>
  makeSection(id, "features", 1, { heading, items }, variant);

const definitions = [
  {
    id: "simple",
    name: "Simple form",
    description: "A focused one-screen signup with no extra sections.",
    category: "Start fast",
    form: { buttonText: "Notify me", layout: "inline" },
    sections: [
      hero(
        "simple",
        "Something useful is taking shape.",
        "Join the waitlist and be first to know when it is ready.",
        {
          showForm: true,
          variant: "centered",
        },
      ),
    ],
  },
  {
    id: "saas",
    name: "SaaS beta",
    description: "A screenshot-led product page with proof and answers.",
    category: "Software",
    brand: {
      pageBackground: "#ffffff",
      surfaceColor: "#f2f5ff",
      textColor: "#101828",
      mutedColor: "#5b6478",
      accentColor: "#3b4bff",
      buttonColor: "#101828",
      buttonTextColor: "#ffffff",
      inputBackground: "#ffffff",
      inputBorder: "#d5dbe8",
      inputTextColor: "#101828",
      radius: "soft",
    },
    form: { buttonText: "Join the beta", layout: "inline" },
    sections: [
      nav(
        "saas",
        "Northloop",
        [
          { label: "Product", href: "#" },
          { label: "Method", href: "#" },
          { label: "Pricing", href: "#" },
        ],
        "Join beta",
      ),
      hero(
        "saas",
        "A calmer way to run your work.",
        "One place for the work your team keeps rebuilding in spreadsheets. Invite-only until spring.",
      ),
      makeSection(
        "saas",
        "media",
        1,
        {
          heading: "See it before you sign up",
          body: "A live look at the workspace your team will open every morning.",
          imageUrl: "",
          imageAlt: "",
        },
        "browser",
      ),
      makeSection("saas", "logos", 2, {
        heading: "Powering modern teams",
        items: ["Acme", "Lumen", "Hexlab", "Framely", "Osmo"],
      }),
      benefits("saas", "Why teams switch", [
        {
          title: "Cut the status meetings",
          body: "Weekly updates write themselves from the work already done.",
        },
        {
          title: "Find anything fast",
          body: "Every doc, decision and file searchable in one place.",
        },
        {
          title: "Roll out in a day",
          body: "Import from spreadsheets and invite the team before lunch.",
        },
      ]),
      makeSection("saas", "stats", 3, {
        items: [
          { value: "12 min", label: "median setup time" },
          { value: "4.9/5", label: "beta tester rating" },
          { value: "99.99%", label: "uptime guaranteed" },
        ],
      }),
      form("saas", 4, {
        heading: "Get your beta invite",
        body: "Tell us where to send your invite. Founding teams lock early pricing.",
        variant: "card",
      }),
      makeSection("saas", "faq", 5, {
        heading: "Before you join",
        items: [
          {
            question: "When does the beta open?",
            answer: "We invite new teams every Monday and email your invite the Friday before.",
          },
          {
            question: "Will it be free to try?",
            answer: "Yes. Every beta team gets three months free before choosing a plan.",
          },
          {
            question: "Can we migrate our data?",
            answer:
              "Yes. Import boards, docs and files from spreadsheets or your current tool in minutes.",
          },
        ],
      }),
    ],
  },
  {
    id: "ai",
    name: "AI product",
    description: "A dark, demo-led page for an AI launch.",
    category: "Software",
    brand: {
      headingFont: "bricolage",
      bodyFont: "figtree",
      pageBackground: "#0b0f0e",
      surfaceColor: "#151c1a",
      textColor: "#edf3ef",
      mutedColor: "#9fb3a8",
      accentColor: "#7df9c6",
      buttonColor: "#7df9c6",
      buttonTextColor: "#0b0f0e",
      inputBackground: "#151c1a",
      inputBorder: "#2e3b35",
      inputTextColor: "#edf3ef",
      radius: "round",
    },
    form: { buttonText: "Get early access", layout: "stacked" },
    sections: [
      hero(
        "ai",
        "Do the thinking that matters. Delegate the rest.",
        "A focused assistant that turns the work around your work into clear next steps.",
        {
          eyebrow: "RESEARCH PREVIEW",
          showForm: true,
        },
      ),
      makeSection(
        "ai",
        "media",
        1,
        {
          heading: "Watch it work",
          body: "Two minutes of a real workflow: inbox to action plan, no editing.",
          imageUrl: "",
          imageAlt: "",
        },
        "wide",
      ),
      benefits(
        "ai",
        "Built for the overload",
        [
          {
            title: "Triage the noise",
            body: "It reads everything and hands you the three things that matter.",
          },
          {
            title: "Draft the first pass",
            body: "Replies, summaries and plans start at eighty percent done.",
          },
          {
            title: "Keep you in charge",
            body: "Nothing sends, books or deletes without your word.",
          },
        ],
        "list",
      ),
      makeSection("ai", "stats", 2, {
        items: [
          { value: "40 hrs", label: "saved every month" },
          { value: "12", label: "integrations at launch" },
          { value: "100%", label: "your data stays yours" },
        ],
      }),
      makeSection("ai", "cta", 3, {
        heading: "Be first in when the preview opens",
        body: "Cohorts open monthly. Waitlist members choose their start date.",
        buttonText: "Claim access",
      }),
    ],
  },
  {
    id: "mobile",
    name: "Mobile app",
    description: "A playful launch page with a phone mock and tester love.",
    category: "Consumer",
    brand: {
      headingFont: "Baloo 2",
      bodyFont: "hanken",
      pageBackground: "#fdf3e7",
      surfaceColor: "#fffaf2",
      textColor: "#2a1503",
      mutedColor: "#8a6f52",
      accentColor: "#ef4b0b",
      buttonColor: "#ef4b0b",
      buttonTextColor: "#ffffff",
      inputBackground: "#fffaf2",
      inputBorder: "#e7d2b2",
      inputTextColor: "#2a1503",
      radius: "pill",
    },
    form: { buttonText: "Get early access", layout: "stacked" },
    sections: [
      hero(
        "mobile",
        "A better rhythm for every day.",
        "A thoughtful new app designed to make the small things feel easier. iOS and Android at launch.",
        {
          eyebrow: "COMING SOON",
          variant: "centered",
        },
      ),
      makeSection(
        "mobile",
        "media",
        1,
        {
          heading: "Made for the screen in your hand",
          body: "Your lists, habits and reminders in one calm place.",
          imageUrl: "",
          imageAlt: "",
        },
        "phone",
      ),
      makeSection("mobile", "stats", 2, {
        items: [
          { value: "120k", label: "on the early list" },
          { value: "4.8", label: "average tester rating" },
          { value: "32", label: "launch cities" },
        ],
      }),
      makeSection(
        "mobile",
        "testimonials",
        3,
        {
          heading: "Loved by early testers",
          items: [
            {
              quote: "It replaced three apps on my home screen in a week.",
              name: "Priya Nair",
              role: "Beta tester",
            },
            {
              quote: "The rare app my whole family actually opened daily.",
              name: "Tomás Rivera",
              role: "Beta tester",
            },
          ],
        },
        "editorial",
      ),
      makeSection("mobile", "signupCount", 4, {
        prefix: "Join",
        suffix: "people already waiting",
      }),
      form("mobile", 5, {
        heading: "Be first to download",
        body: "One message on launch day, plus a founding-member badge in the app.",
        variant: "card",
      }),
    ],
  },
  {
    id: "creator",
    name: "Creator or newsletter",
    description: "An editorial signup page with reader proof and consent.",
    category: "Audience",
    brand: {
      headingFont: "DM Serif Display",
      bodyFont: "hanken",
      pageBackground: "#faf5ea",
      surfaceColor: "#fffdf7",
      textColor: "#262015",
      mutedColor: "#7c7261",
      accentColor: "#9c2b4e",
      buttonColor: "#262015",
      buttonTextColor: "#faf5ea",
      inputBackground: "#fffdf7",
      inputBorder: "#ddd2ba",
      inputTextColor: "#262015",
      radius: "sharp",
    },
    form: {
      buttonText: "Subscribe",
      layout: "stacked",
      requireConsent: true,
      consentLabel: "Email me the weekly letter. Unsubscribe anytime.",
    },
    sections: [
      hero(
        "creator",
        "One useful idea, delivered well.",
        "Field notes for people building thoughtful products and businesses. Read by 8,000 founders.",
        {
          eyebrow: "A WEEKLY LETTER",
          variant: "centered",
        },
      ),
      benefits(
        "creator",
        "Inside every issue",
        [
          {
            title: "One tactic",
            body: "A growth or product tactic you can try the same day.",
          },
          {
            title: "One teardown",
            body: "A real landing page or funnel, taken apart line by line.",
          },
          {
            title: "One question",
            body: "Something worth arguing about with your co-founder.",
          },
        ],
        "list",
      ),
      makeSection(
        "creator",
        "testimonials",
        2,
        {
          heading: "Why readers stay",
          items: [
            {
              quote: "The rare update I save and return to. It paid for itself in a month.",
              name: "Maya Chen",
              role: "Founder, Loopwork",
            },
            {
              quote: "I forward almost every issue to my team.",
              name: "Jonas Weber",
              role: "Product lead",
            },
          ],
        },
        "editorial",
      ),
      form("creator", 3, {
        heading: "Read the next issue",
        body: "Occasional, considered, and easy to leave. Free forever.",
        variant: "card",
      }),
      makeSection("creator", "footer", 4, {
        note: "Published independently. No noise, no rented attention.",
        links: [
          { label: "Archive", href: "#" },
          { label: "About", href: "#" },
          { label: "RSS", href: "#" },
        ],
      }),
    ],
  },
  {
    id: "community",
    name: "Community",
    description: "An invite-only page with member proof and referral rewards.",
    category: "Audience",
    brand: {
      headingFont: "archivo",
      bodyFont: "hanken",
      pageBackground: "#efe8f7",
      surfaceColor: "#f8f4fd",
      textColor: "#241a33",
      mutedColor: "#6f6490",
      accentColor: "#6d28a8",
      buttonColor: "#6d28a8",
      buttonTextColor: "#ffffff",
      inputBackground: "#f8f4fd",
      inputBorder: "#d3c8ea",
      inputTextColor: "#241a33",
      radius: "round",
    },
    form: { buttonText: "Claim your invite", layout: "inline" },
    sections: [
      hero(
        "community",
        "Find the people building beside you.",
        "A small, useful community for honest conversations and practical support. No pitching, no lurking.",
        {
          eyebrow: "INVITE ONLY",
          showForm: true,
        },
      ),
      makeSection("community", "stats", 1, {
        items: [
          { value: "2.4k", label: "members and counting" },
          { value: "18", label: "cities with chapters" },
          { value: "92%", label: "stay past month one" },
        ],
      }),
      makeSection("community", "testimonials", 2, {
        heading: "Member stories",
        items: [
          {
            quote: "I found my co-founder in the introductions channel.",
            name: "Amara Okafor",
            role: "Member since 2024",
          },
          {
            quote: "The feedback circle tore my landing page apart. Sales doubled.",
            name: "Daniel Kim",
            role: "Member since 2023",
          },
        ],
      }),
      makeSection("community", "referralRewards", 3, {
        heading: "Bring a friend, both skip ahead",
        items: [
          { referrals: 1, reward: "Skip 500 places in line" },
          { referrals: 3, reward: "Founding member badge" },
          { referrals: 10, reward: "Lifetime free access" },
        ],
      }),
      form("community", 4, {
        heading: "Get your invitation",
        body: "Tell us who you are building with. Invites go out weekly.",
      }),
    ],
  },
  {
    id: "event",
    name: "Event or course",
    description: "A bold agenda page that collects interest for a live date.",
    category: "Launch",
    brand: {
      headingFont: "Space Grotesk",
      bodyFont: "figtree",
      pageBackground: "#171310",
      surfaceColor: "#231c14",
      textColor: "#f5efe4",
      mutedColor: "#b3a88f",
      accentColor: "#ffb000",
      buttonColor: "#ffb000",
      buttonTextColor: "#171310",
      inputBackground: "#231c14",
      inputBorder: "#453a2c",
      inputTextColor: "#f5efe4",
      radius: "sharp",
    },
    form: { buttonText: "Save my seat", layout: "inline" },
    sections: [
      nav(
        "event",
        "Ship It Live",
        [
          { label: "Schedule", href: "#" },
          { label: "Speakers", href: "#" },
          { label: "FAQ", href: "#" },
        ],
        "Save my seat",
      ),
      hero(
        "event",
        "Learn pricing by building it.",
        "A focused live session for people who want practical progress, not another recording. Small room, real work.",
        {
          eyebrow: "LIVE WORKSHOP · MARCH 14",
          variant: "centered",
        },
      ),
      makeSection(
        "event",
        "steps",
        1,
        {
          heading: "The schedule",
          items: [
            {
              title: "09:30 · Doors and coffee",
              body: "Meet the room and pick the pricing problem you will solve.",
            },
            {
              title: "10:00 · Frame the problem",
              body: "Choose the offer and the customer it is really for.",
            },
            {
              title: "11:30 · Build together",
              body: "Draft tiers, anchors and guarantees with live feedback.",
            },
            {
              title: "13:00 · Leave with a plan",
              body: "Walk out with tested pricing and a rollout checklist.",
            },
          ],
        },
        "timeline",
      ),
      makeSection("event", "stats", 2, {
        items: [
          { value: "120", label: "seats per session" },
          { value: "4 hrs", label: "live, no recordings" },
          { value: "30", label: "pages of workbook" },
        ],
      }),
      makeSection("event", "testimonials", 3, {
        heading: "From past sessions",
        items: [
          {
            quote: "Specific, generous and immediately useful. Worth ten times the seat.",
            name: "Lena Fischer",
            role: "Past attendee",
          },
          {
            quote: "I rewrote our pricing the same evening.",
            name: "Ravi Menon",
            role: "Past attendee",
          },
        ],
      }),
      makeSection("event", "signupCount", 4, {
        prefix: "Join",
        suffix: "people already registered",
      }),
      form("event", 5, {
        heading: "Save my seat",
        body: "One email when registration opens. No spam, no recordings.",
      }),
    ],
  },
  {
    id: "commerce",
    name: "Pre-order",
    description: "A slow-luxe product story with reservation intent.",
    category: "Commerce",
    brand: {
      headingFont: "Fraunces",
      bodyFont: "hanken",
      pageBackground: "#e9e2d2",
      surfaceColor: "#f5f1e4",
      textColor: "#1e1b14",
      mutedColor: "#71664f",
      accentColor: "#55663a",
      buttonColor: "#1e1b14",
      buttonTextColor: "#f5f1e4",
      inputBackground: "#f5f1e4",
      inputBorder: "#c9bd9e",
      inputTextColor: "#1e1b14",
      radius: "sharp",
    },
    form: { buttonText: "Reserve my spot", layout: "inline" },
    sections: [
      hero(
        "commerce",
        "Made slowly. Ready soon.",
        "A considered carry good for people who would rather buy one good thing. Numbered, guaranteed, repaired forever.",
        {
          eyebrow: "SMALL BATCH · SHIPS JUNE",
        },
      ),
      makeSection(
        "commerce",
        "media",
        1,
        {
          heading: "The product, without the theatre",
          body: "Full-grain leather, brass hardware, and stitching you can count.",
          imageUrl: "",
          imageAlt: "",
        },
        "wide",
      ),
      benefits("commerce", "Why it costs what it costs", [
        {
          title: "Cut from full grain",
          body: "One hide, one bag. No splitting, no bonded scraps.",
        },
        {
          title: "Repaired forever",
          body: "Send it back any time. We fix it and return it.",
        },
        {
          title: "Numbered by hand",
          body: "Each piece is stamped with its batch and number.",
        },
      ]),
      makeSection("commerce", "signupCount", 3, {
        prefix: "Join",
        suffix: "people waiting for batch one",
      }),
      form("commerce", 4, {
        heading: "Reserve an early place",
        body: "A $1 deposit holds your place and locks batch-one pricing.",
      }),
    ],
  },
  {
    id: "developer",
    name: "Developer tool",
    description: "A docs-first page with the workflow, proof and access contract.",
    category: "Software",
    brand: {
      headingFont: "IBM Plex Mono",
      bodyFont: "Inter",
      pageBackground: "#f4f4f5",
      surfaceColor: "#ffffff",
      textColor: "#101014",
      mutedColor: "#63666f",
      accentColor: "#101014",
      buttonColor: "#101014",
      buttonTextColor: "#ffffff",
      inputBackground: "#ffffff",
      inputBorder: "#d9dade",
      inputTextColor: "#101014",
      radius: "sharp",
    },
    form: { buttonText: "Request access", layout: "inline" },
    sections: [
      nav(
        "developer",
        "querybase",
        [
          { label: "Docs", href: "#" },
          { label: "API", href: "#" },
          { label: "Changelog", href: "#" },
        ],
        "Request access",
      ),
      hero(
        "developer",
        "Less glue code. More product.",
        "A developer tool for the repetitive edges between idea and production. Bring your stack; keep your workflow.",
        {
          eyebrow: "V0.9 · SOC 2 TYPE II",
        },
      ),
      makeSection("developer", "logos", 1, {
        heading: "Built on open standards",
        items: ["Postgres", "Redis", "S3", "OAuth", "Stripe"],
      }),
      makeSection(
        "developer",
        "steps",
        2,
        {
          heading: "A smaller path to production",
          items: [
            {
              title: "Connect",
              body: "Bring the stack you already use. No agents on your machines.",
            },
            { title: "Configure", body: "Keep the decisions explicit and versioned in one file." },
            { title: "Ship", body: "Deploy without another bespoke integration." },
          ],
        },
        "timeline",
      ),
      makeSection("developer", "stats", 3, {
        items: [
          { value: "2 min", label: "to first request" },
          { value: "0", label: "new services to host" },
          { value: "100%", label: "portable, MIT-licensed core" },
        ],
      }),
      makeSection("developer", "faq", 4, {
        heading: "Straight answers",
        items: [
          {
            question: "Does it run in our VPC?",
            answer: "Yes. The control plane is hosted, execution stays in your cloud account.",
          },
          {
            question: "Which languages are supported?",
            answer: "TypeScript, Python and Go clients ship today, with Rust in beta.",
          },
          {
            question: "What does it cost during beta?",
            answer:
              "Free while in beta. Usage-based pricing starts at launch, and beta users keep 50% off.",
          },
        ],
      }),
      form("developer", 5, {
        heading: "Request access",
        body: "Invite-only while we harden the edges. Tell us your stack.",
      }),
    ],
  },
  {
    id: "podcast",
    name: "Podcast launch",
    description: "A trailer-led page that turns listeners into subscribers.",
    category: "Audience",
    brand: {
      headingFont: "Sora",
      bodyFont: "Inter",
      pageBackground: "#0e0e12",
      surfaceColor: "#1a1a21",
      textColor: "#f4f2f7",
      mutedColor: "#a7a3b8",
      accentColor: "#ff3b30",
      buttonColor: "#ff3b30",
      buttonTextColor: "#ffffff",
      inputBackground: "#1a1a21",
      inputBorder: "#3a3a46",
      inputTextColor: "#f4f2f7",
      radius: "round",
    },
    form: { buttonText: "Notify me", layout: "inline" },
    sections: [
      hero(
        "podcast",
        "Conversations worth queuing for.",
        "Long, unhurried interviews with the people building the future. New episodes every Tuesday.",
        {
          eyebrow: "A NEW SHOW · EPISODE ZERO SOON",
          variant: "centered",
        },
      ),
      makeSection(
        "podcast",
        "media",
        1,
        {
          heading: "Hear the trailer",
          body: "Ninety seconds that explain why this show exists. Plug in.",
          imageUrl: "",
          imageAlt: "",
        },
        "wide",
      ),
      benefits(
        "podcast",
        "Every episode",
        [
          {
            title: "One guest",
            body: "Founders, researchers and misfits with something real to say.",
          },
          {
            title: "One idea",
            body: "A single question, followed until it breaks open.",
          },
          {
            title: "One takeaway",
            body: "What to try, read or steal before next Tuesday.",
          },
        ],
        "list",
      ),
      makeSection(
        "podcast",
        "testimonials",
        2,
        {
          heading: "Early listeners",
          items: [
            {
              quote: "I finished the trailer and immediately sent it to three people.",
              name: "Sam Okafor",
              role: "Beta listener",
            },
            {
              quote: "The rare interview show that lets answers breathe.",
              name: "Elena Petrova",
              role: "Beta listener",
            },
          ],
        },
        "editorial",
      ),
      makeSection("podcast", "signupCount", 3, {
        prefix: "Join",
        suffix: "listeners already queued",
      }),
      form("podcast", 4, {
        heading: "Get episode zero",
        body: "First episode lands in your inbox Tuesday. No spam, unsubscribe anytime.",
      }),
    ],
  },
  {
    id: "restaurant",
    name: "Restaurant opening",
    description: "A seasonal opening page with tastings, seats and a list.",
    category: "Local",
    brand: {
      headingFont: "DM Serif Display",
      bodyFont: "hanken",
      pageBackground: "#eef2e4",
      surfaceColor: "#f8faf2",
      textColor: "#1d2b1f",
      mutedColor: "#66785f",
      accentColor: "#b3541e",
      buttonColor: "#1d2b1f",
      buttonTextColor: "#f8faf2",
      inputBackground: "#f8faf2",
      inputBorder: "#cfd6bf",
      inputTextColor: "#1d2b1f",
      radius: "soft",
    },
    form: { buttonText: "Save my table", layout: "inline" },
    sections: [
      hero(
        "restaurant",
        "Fire, seasonality, and twelve seats.",
        "A wood-fired neighborhood kitchen. Five courses, one seating, no substitutions and no regrets.",
        {
          eyebrow: "OPENING THIS FALL · MAPLE STREET",
          variant: "centered",
        },
      ),
      makeSection(
        "restaurant",
        "media",
        1,
        {
          heading: "The room",
          body: "Twelve seats around an open hearth. Dinner, up close.",
          imageUrl: "",
          imageAlt: "",
        },
        "browser",
      ),
      benefits(
        "restaurant",
        "The idea",
        [
          {
            title: "Wood-fired",
            body: "Everything touches oak fire before it touches the plate.",
          },
          {
            title: "Eleven farms",
            body: "The menu is whatever arrived that morning.",
          },
          {
            title: "Natural wine",
            body: "Low-intervention bottles, poured generously.",
          },
        ],
        "list",
      ),
      makeSection("restaurant", "stats", 2, {
        items: [
          { value: "12", label: "seats a night" },
          { value: "5", label: "courses, no choices" },
          { value: "11", label: "farm partners" },
        ],
      }),
      makeSection("restaurant", "testimonials", 3, {
        heading: "From the tastings",
        items: [
          {
            quote: "The best meal I've had outside San Sebastián.",
            name: "Marta Vidal",
            role: "Tasting guest",
          },
          {
            quote: "We booked the opening month twice.",
            name: "James Park",
            role: "Tasting guest",
          },
        ],
      }),
      makeSection("restaurant", "signupCount", 4, {
        prefix: "Join",
        suffix: "neighbors on the list",
      }),
      form("restaurant", 5, {
        heading: "Save my table",
        body: "First seatings go to the list. One email when reservations open.",
      }),
    ],
  },
  {
    id: "fitness",
    name: "Fitness program",
    description: "A high-energy cohort page with proof and a start date.",
    category: "Consumer",
    brand: {
      headingFont: "Anton",
      bodyFont: "Inter",
      pageBackground: "#ffffff",
      surfaceColor: "#f4f4f4",
      textColor: "#111111",
      mutedColor: "#616161",
      accentColor: "#e11d2e",
      buttonColor: "#111111",
      buttonTextColor: "#ffffff",
      inputBackground: "#ffffff",
      inputBorder: "#d9d9d9",
      inputTextColor: "#111111",
      radius: "sharp",
    },
    form: { buttonText: "Claim my spot", layout: "inline" },
    sections: [
      hero(
        "fitness",
        "Stronger in 28 days.",
        "Twenty minutes a day. No gym, no guesswork. Coaching, food rules and a group that notices.",
        {
          eyebrow: "COHORT 8 · 28 DAYS",
          showForm: true,
        },
      ),
      makeSection("fitness", "stats", 1, {
        items: [
          { value: "28", label: "days, start to finish" },
          { value: "20 min", label: "a day, no gym" },
          { value: "4.9", label: "average cohort rating" },
        ],
      }),
      benefits("fitness", "Built for busy people", [
        {
          title: "Train anywhere",
          body: "Bodyweight and one dumbbell. Living room approved.",
        },
        {
          title: "Eat without math",
          body: "Three rules, endless meals. No counting, no apps.",
        },
        {
          title: "Recover on purpose",
          body: "Sleep and steps tracked gently, never judged.",
        },
      ]),
      makeSection("fitness", "testimonials", 2, {
        heading: "Cohort 7 results",
        items: [
          {
            quote: "Down 6 kilos and up three pull-ups. The group chat carried me.",
            name: "Dana Cole",
            role: "Cohort 7",
          },
          {
            quote: "First program I finished in ten years of trying.",
            name: "Marcus Reid",
            role: "Cohort 7",
          },
        ],
      }),
      makeSection("fitness", "signupCount", 3, {
        prefix: "Join",
        suffix: "already in for Monday",
      }),
      form("fitness", 4, {
        heading: "Start Monday",
        body: "Cohort 8 begins Monday. Tell us where to send the plan.",
      }),
    ],
  },
  {
    id: "nonprofit",
    name: "Nonprofit cause",
    description: "A community cause page with transparent impact and rewards.",
    category: "Community",
    brand: {
      headingFont: "DM Serif Display",
      bodyFont: "Inter",
      pageBackground: "#e7f0f4",
      surfaceColor: "#ffffff",
      textColor: "#0d2733",
      mutedColor: "#5b7a8a",
      accentColor: "#0e7c8a",
      buttonColor: "#0d2733",
      buttonTextColor: "#ffffff",
      inputBackground: "#ffffff",
      inputBorder: "#c3d5de",
      inputTextColor: "#0d2733",
      radius: "soft",
    },
    form: { buttonText: "Join the planting", layout: "inline" },
    sections: [
      hero(
        "nonprofit",
        "One thousand trees for the east side.",
        "We're planting a pocket forest with the people who live next to it. Funded by neighbors, planted by volunteers.",
        {
          eyebrow: "A COMMUNITY PROJECT",
          variant: "centered",
        },
      ),
      makeSection("nonprofit", "stats", 1, {
        items: [
          { value: "1,000", label: "trees to plant" },
          { value: "42", label: "volunteers signed up" },
          { value: "6", label: "blocks to green" },
        ],
      }),
      benefits(
        "nonprofit",
        "Where the money goes",
        [
          {
            title: "Saplings",
            body: "Native oaks and maples from two local nurseries.",
          },
          {
            title: "Watering",
            body: "Two summers of care until roots take hold.",
          },
          {
            title: "Stewardship",
            body: "A paid local crew keeps the grove thriving.",
          },
        ],
        "list",
      ),
      makeSection(
        "nonprofit",
        "testimonials",
        2,
        {
          heading: "Neighbors",
          items: [
            {
              quote: "My kids will climb these trees. That's the whole pitch.",
              name: "Rosa Jimenez",
              role: "Block captain",
            },
            {
              quote: "Finally, a project that asks us before it starts.",
              name: "David Chen",
              role: "Volunteer",
            },
          ],
        },
        "editorial",
      ),
      makeSection("nonprofit", "referralRewards", 3, {
        heading: "Grow it together",
        items: [
          { referrals: 1, reward: "Name a tree" },
          { referrals: 5, reward: "Join planting day" },
          { referrals: 20, reward: "Founders' grove plaque" },
        ],
      }),
      form("nonprofit", 4, {
        heading: "Plant with us",
        body: "One email a month: planting days, progress photos, and where your tree went.",
      }),
    ],
  },
  {
    id: "blank",
    name: "Blank page",
    description: "Start with only the essential hero and signup form.",
    category: "Start fast",
    sections: [
      hero(
        "blank",
        "Your launch starts here.",
        "Write one clear sentence about what you are building.",
        {
          variant: "centered",
        },
      ),
      form("blank", 1),
    ],
  },
  {
    id: "form-blank",
    kind: "FORM",
    name: "Blank form",
    description: "Start with your own questions.",
    category: "Forms",
    form: {
      buttonText: "Submit",
      layout: "stacked",
      presentationMode: "classic",
      submissionPolicy: "allow_multiple",
      collectEmail: true,
      requireEmail: true,
      verification: false,
      doubleOptIn: false,
      customFields: [],
    },
    statusPage: {
      heading: "Thank you",
      body: "Your response has been received.",
      showPosition: false,
      showReferralLink: false,
      showReferralCount: false,
      showLeaderboard: false,
    },
    sections: [form("form-blank", 0, { heading: "", body: "" })],
  },
  {
    id: "form-beta-application",
    kind: "FORM",
    name: "Beta application",
    description: "Conversational one-question-at-a-time application with automatic VIP scoring.",
    category: "Forms · Applications",
    form: {
      buttonText: "Submit application",
      layout: "stacked",
      presentationMode: "conversational",
      submissionPolicy: "unique_email",
      collectEmail: true,
      requireEmail: true,
      verification: false,
      doubleOptIn: false,
      welcomeTitle: "Apply for early access",
      welcomeBody: "Takes 60 seconds. Tell us about your team and what you are building.",
      welcomeButtonText: "Start application",
      customFields: [
        {
          id: "full-name",
          label: "What is your name?",
          description: "So we know who to address invites to.",
          type: "text",
          required: true,
          placeholder: "Alex Rivera",
          step: 1,
        },
        {
          id: "role",
          label: "Which best describes your role?",
          type: "select",
          required: true,
          options: ["Founder / Executive", "Product / Engineering", "Growth / Marketing", "Other"],
          step: 1,
        },
        {
          id: "team-size",
          label: "How big is your team?",
          type: "select",
          required: true,
          options: ["Just me", "2–10", "11–50", "50+"],
          step: 1,
        },
        {
          id: "use-case",
          label: "What problem are you hoping to solve first?",
          type: "textarea",
          required: true,
          placeholder: "Describe your workflow or current tool stack...",
          step: 1,
        },
      ],
      logicRules: [
        {
          id: "vip-team-size",
          fieldId: "team-size",
          operator: "equals",
          value: "50+",
          action: "add_points",
          points: 100,
          targetId: "",
          tag: "",
        },
        {
          id: "vip-tag",
          fieldId: "team-size",
          operator: "equals",
          value: "50+",
          action: "add_tag",
          tag: "Enterprise",
          points: 0,
          targetId: "",
        },
        {
          id: "vip-ending",
          fieldId: "team-size",
          operator: "equals",
          value: "50+",
          action: "route_ending",
          targetId: "ending-vip",
          points: 0,
          tag: "",
        },
      ],
      endingScreens: [
        {
          id: "ending-vip",
          title: "Fast-tracked for priority onboarding",
          body: "Your team size qualifies you for priority concierge setup. You have been placed near the top of the invite queue.",
          buttonLabel: "",
          buttonUrl: "",
          showReferralCard: false,
        },
      ],
    },
    statusPage: {
      heading: "Application received",
      body: "Thanks for applying. We review new cohorts every Tuesday and will email your invite link soon.",
      showPosition: false,
      showReferralLink: false,
      showReferralCount: false,
      showLeaderboard: false,
    },
    sections: [
      form("form-beta-application", 0, {
        heading: "Apply for early access",
        body: "Answer four quick questions so we can tailor onboarding for your team.",
      }),
    ],
  },
  {
    id: "form-lead-qualification",
    kind: "FORM",
    name: "Lead qualification",
    description: "Multi-step B2B discovery form with budget branching and UTM hidden fields.",
    category: "Forms · Lead Gen",
    form: {
      buttonText: "Request demo",
      layout: "stacked",
      presentationMode: "multistep",
      submissionPolicy: "allow_multiple",
      collectEmail: true,
      requireEmail: true,
      verification: false,
      doubleOptIn: false,
      hiddenFields: [{ id: "campaign", paramName: "utm_campaign", defaultValue: "organic" }],
      customFields: [
        {
          id: "company-url",
          label: "Company website",
          type: "url",
          required: true,
          placeholder: "https://acme.com",
          step: 1,
        },
        {
          id: "goals",
          label: "Which workflows do you want to automate?",
          type: "multiselect",
          required: true,
          options: ["Lead capture", "Customer onboarding", "Product feedback", "Waitlist launches"],
          step: 1,
        },
        {
          id: "timeline",
          label: "Target rollout date",
          type: "date",
          required: false,
          step: 2,
        },
        {
          id: "budget",
          label: "Monthly software budget",
          type: "select",
          required: true,
          options: ["Under $500", "$500 – $2,000", "$2,000+"],
          step: 2,
        },
      ],
      logicRules: [
        {
          id: "enterprise-tag",
          fieldId: "budget",
          operator: "equals",
          value: "$2,000+",
          action: "add_tag",
          tag: "High Intent",
          points: 0,
          targetId: "",
        },
      ],
    },
    statusPage: {
      heading: "Request received",
      body: "Our team has your details and will reply within one business day.",
      showPosition: false,
      showReferralLink: false,
      showReferralCount: false,
      showLeaderboard: false,
    },
    sections: [
      form("form-lead-qualification", 0, {
        heading: "Tell us about your team",
        body: "Share your goals so we can match you with the right rollout plan.",
      }),
    ],
  },
  {
    id: "form-nps-feedback",
    kind: "FORM",
    name: "NPS & feedback survey",
    description: "Conversational 0–10 NPS score + star rating with anonymous responses allowed.",
    category: "Forms · Surveys",
    form: {
      buttonText: "Send feedback",
      layout: "stacked",
      presentationMode: "conversational",
      submissionPolicy: "anonymous",
      collectEmail: true,
      requireEmail: false,
      verification: false,
      doubleOptIn: false,
      label: "Email (optional — only if you'd like a reply)",
      placeholder: "you@company.com",
      customFields: [
        {
          id: "nps-score",
          label: "How likely are you to recommend us to a friend or colleague?",
          description: "",
          type: "nps",
          required: true,
          min: 0,
          max: 10,
          step: 1,
        },
        {
          id: "experience-rating",
          label: "How would you rate our onboarding so far?",
          type: "rating",
          required: true,
          min: 1,
          max: 5,
          step: 1,
        },
        {
          id: "detractor-reason",
          label: "What is the single most important thing we could improve?",
          type: "textarea",
          required: false,
          placeholder: "Be completely candid...",
          step: 1,
        },
      ],
      logicRules: [
        {
          id: "promoter-tag",
          fieldId: "nps-score",
          operator: "gte",
          value: "9",
          action: "add_tag",
          tag: "Promoter",
          points: 0,
          targetId: "",
        },
        {
          id: "detractor-tag",
          fieldId: "nps-score",
          operator: "lte",
          value: "6",
          action: "add_tag",
          tag: "Detractor",
          points: 0,
          targetId: "",
        },
      ],
    },
    statusPage: {
      heading: "Thank you for the feedback",
      body: "Every score and note goes straight to the product team.",
      showPosition: false,
      showReferralLink: false,
      showReferralCount: false,
      showLeaderboard: false,
    },
    sections: [
      form("form-nps-feedback", 0, {
        heading: "Quick 30-second check-in",
        body: "Help us shape what we build next.",
      }),
    ],
  },
  {
    id: "form-contact",
    kind: "FORM",
    name: "Contact & inquiry",
    description: "Clean classic contact form allowing repeat submissions with topic routing.",
    category: "Forms · Website",
    form: {
      buttonText: "Send message",
      layout: "stacked",
      presentationMode: "classic",
      submissionPolicy: "allow_multiple",
      collectEmail: true,
      requireEmail: true,
      verification: false,
      doubleOptIn: false,
      customFields: [
        {
          id: "name",
          label: "Your name",
          type: "text",
          required: true,
          placeholder: "Jordan Lee",
          step: 1,
        },
        {
          id: "topic",
          label: "What can we help with?",
          type: "select",
          required: true,
          options: ["Product question", "Partnership", "Press / media", "Billing & support"],
          step: 1,
        },
        {
          id: "message",
          label: "Message",
          type: "textarea",
          required: true,
          placeholder: "How can we help?",
          step: 1,
        },
      ],
    },
    statusPage: {
      heading: "Message sent",
      body: "We received your note and will reply soon.",
      showPosition: false,
      showReferralLink: false,
      showReferralCount: false,
      showLeaderboard: false,
    },
    sections: [
      form("form-contact", 0, {
        heading: "Get in touch",
        body: "Send us a note and the right person will get back to you.",
      }),
    ],
  },
  {
    id: "form-event-registration",
    kind: "FORM",
    name: "Event registration",
    description: "Multi-step RSVP form with seat limit and automatic overflow waitlist fallback.",
    category: "Forms · Events",
    form: {
      buttonText: "Reserve my seat",
      layout: "stacked",
      presentationMode: "multistep",
      submissionPolicy: "unique_email",
      collectEmail: true,
      requireEmail: true,
      verification: false,
      doubleOptIn: false,
      lifecycle: {
        maxSubmissions: 150,
        opensAt: "",
        closesAt: "",
        overflowMode: "waitlist",
        closedHeading: "Live seats are full — join the waitlist",
        closedBody: "If a spot opens up or we add a replay session, you will be first to hear.",
      },
      customFields: [
        {
          id: "attendee-name",
          label: "Full name",
          type: "text",
          required: true,
          placeholder: "Sam Patel",
          step: 1,
        },
        {
          id: "sessions",
          label: "Which sessions are you joining?",
          type: "multiselect",
          required: true,
          options: ["Keynote", "Live Q&A workshop", "Networking mixer"],
          step: 1,
        },
        {
          id: "attendance-mode",
          label: "Attending in person or remote?",
          type: "select",
          required: true,
          options: ["In person", "Livestream"],
          step: 2,
        },
      ],
    },
    statusPage: {
      heading: "You are registered",
      body: "We saved your seat and look forward to seeing you there.",
      showPosition: false,
      showReferralLink: false,
      showReferralCount: false,
      showLeaderboard: false,
    },
    sections: [
      form("form-event-registration", 0, {
        heading: "Reserve your spot",
        body: "Limited to 150 seats. Automatic overflow waitlist turns on if capacity is reached.",
      }),
    ],
  },
  {
    id: "form-job-application",
    kind: "FORM",
    name: "Job application",
    description:
      "Multi-step candidate intake with portfolio link and direct Cloudflare R2 resume upload.",
    category: "Forms · Recruiting",
    form: {
      buttonText: "Submit application",
      layout: "stacked",
      presentationMode: "multistep",
      submissionPolicy: "unique_email",
      collectEmail: true,
      requireEmail: true,
      verification: false,
      doubleOptIn: false,
      customFields: [
        {
          id: "candidate-name",
          label: "Full name",
          type: "text",
          required: true,
          placeholder: "Taylor Kim",
          step: 1,
        },
        {
          id: "portfolio-url",
          label: "LinkedIn, GitHub, or portfolio URL",
          type: "url",
          required: true,
          placeholder: "https://github.com/username",
          step: 1,
        },
        {
          id: "resume",
          label: "Resume / CV (PDF)",
          type: "file",
          required: true,
          allowedMimeTypes: ["application/pdf"],
          maxFileSizeMb: 10,
          step: 2,
        },
        {
          id: "why-us",
          label: "What makes you excited about this role?",
          type: "textarea",
          required: true,
          placeholder: "Share one project you are proud of...",
          step: 2,
        },
      ],
    },
    statusPage: {
      heading: "Application submitted",
      body: "Thank you for applying. Our hiring team reviews every submission personally.",
      showPosition: false,
      showReferralLink: false,
      showReferralCount: false,
      showLeaderboard: false,
    },
    sections: [
      form("form-job-application", 0, {
        heading: "Apply to join the team",
        body: "Share your background and attach your resume below.",
      }),
    ],
  },
];

definitions.push(
  ...FORM_STARTERS.map((item) => ({
    id: item.id,
    kind: "FORM",
    name: item.name,
    description: item.description,
    category: item.category,
    form: {
      buttonText: "Submit",
      layout: "stacked",
      presentationMode: item.mode,
      submissionPolicy: item.anonymous ? "anonymous" : "allow_multiple",
      collectEmail: !item.anonymous,
      requireEmail: !item.anonymous,
      verification: false,
      doubleOptIn: false,
      stepHeaders: item.stepHeaders,
      customFields: item.questions,
      logicRules: item.logicRules ?? [],
      endingScreens: item.endingScreens ?? [],
    },
    statusPage: {
      heading: "Thank you",
      body: "Your response has been received.",
      showPosition: false,
      showReferralLink: false,
      showReferralCount: false,
      showLeaderboard: false,
      shareChannels: [],
    },
    sections: [form(item.id, 0, { heading: item.name, body: item.description })],
  })),
);

function deepFreeze(value) {
  for (const child of Object.values(value))
    if (child && typeof child === "object") deepFreeze(child);
  return Object.freeze(value);
}
// Form starters use distinct, accessible visual identities as well as different questions.
const formStyles = {
  "form-blank": ["#f7f8f2", "#ffffff", "#182018", "#59635b", "#c6fe1e", "soft"],
  "form-beta-application": ["#edf5ff", "#ffffff", "#16324f", "#52667b", "#175cd3", "soft"],
  "form-contact": ["#f2f7f3", "#ffffff", "#193d2d", "#536c5d", "#256346", "rounded"],
  "form-lead-qualification": ["#f2f7f3", "#ffffff", "#193d2d", "#536c5d", "#256346", "soft"],
  "form-nps-feedback": ["#fff8ee", "#ffffff", "#51391e", "#7b6a55", "#a94d0c", "rounded"],
  "form-event-registration": ["#f0f8fa", "#ffffff", "#173f49", "#557780", "#08758b", "soft"],
  "form-job-application": ["#f2f4f8", "#ffffff", "#273650", "#637087", "#345487", "soft"],
};
Object.assign(formStyles, {
  "form-customer-feedback": ["#f4f8ed", "#ffffff", "#2c3c20", "#637155", "#557323", "soft"],
  "form-feature-request": ["#f7f8f2", "#ffffff", "#182018", "#59635b", "#c6fe1e", "soft"],
  "form-bug-report": ["#fff3f3", "#ffffff", "#572525", "#866262", "#b42318", "soft"],
  "form-client-intake": ["#f2f7ff", "#ffffff", "#263c5a", "#5d7089", "#2452a1", "soft"],
  "form-volunteer-application": ["#faf6e9", "#ffffff", "#493d24", "#796d52", "#805b13", "soft"],
  "form-research-survey": ["#eff8f8", "#ffffff", "#234342", "#5f7775", "#0c6b68", "soft"],
  "form-launch-quiz": ["#f7f8f2", "#ffffff", "#182018", "#59635b", "#c6fe1e", "soft"],
});
const formPalette = Object.values(formStyles);
let formStyleIndex = 0;
for (const template of definitions) {
  if (template.kind !== "FORM") continue;
  const [background, surface, text, muted, accent, radius] =
    formStyles[template.id] || formPalette[++formStyleIndex % formPalette.length];
  template.brand = {
    ...template.brand,
    pageBackground: background,
    surfaceColor: surface,
    textColor: text,
    mutedColor: muted,
    accentColor: accent,
    buttonColor: text,
    buttonTextColor: "#ffffff",
    inputBackground: surface,
    inputTextColor: text,
    inputBorder: muted,
    radius: radius === "rounded" ? "soft" : radius,
    headingSize: 32,
    bodySize: 16,
    headingFont: formStyleIndex % 2 ? "figtree" : "manrope",
  };
}

const catalog = definitions.map(
  ({
    id,
    kind = "WAITLIST",
    name,
    description,
    category,
    sections,
    brand = {},
    form: formOverride = {},
    statusPage: statusPageOverride = {},
  }) =>
    deepFreeze({
      id,
      kind,
      name,
      description,
      category,
      snapshot: templateSnapshotSchema.parse({
        schemaVersion: 2,
        templateId: id,
        templateVersion: 1,
        brand: { ...defaultBrand, ...brand },
        sections,
        form: {
          ...defaultForm,
          ...formOverride,
          lifecycle: {
            ...defaultForm.lifecycle,
            ...formOverride.lifecycle,
          },
        },
        statusPage: { ...defaultStatusPage, ...statusPageOverride },
        seo: defaultSeo,
      }),
    }),
);

export const BLOCK_TYPES = [
  {
    type: "hero",
    label: "Hero",
    category: "Essentials",
    description: "Headline, intro, and signup form above the fold.",
  },
  {
    type: "form",
    label: "Form",
    category: "Essentials",
    description: "Email signup form anywhere on the page.",
  },
  {
    type: "navigation",
    label: "Navigation",
    category: "Structure",
    description: "Top bar with your brand and links.",
  },
  {
    type: "features",
    label: "Benefits",
    category: "Content",
    description: "Grid of benefits your product delivers.",
  },
  {
    type: "steps",
    label: "Steps",
    category: "Content",
    description: "Numbered flow from sign-up to launch.",
  },
  {
    type: "logos",
    label: "Logos",
    category: "Proof",
    description: "Customer or press logos for social proof.",
  },
  {
    type: "stats",
    label: "Numbers",
    category: "Proof",
    description: "Key numbers in a bold three-up row.",
  },
  {
    type: "testimonials",
    label: "Testimonials",
    category: "Proof",
    description: "Quotes from people who back you.",
  },
  {
    type: "faq",
    label: "Questions",
    category: "Content",
    description: "Expandable answers to common questions.",
  },
  {
    type: "media",
    label: "Media",
    category: "Content",
    description: "Image next to supporting copy.",
  },
  {
    type: "signupCount",
    label: "Signup count",
    category: "Growth",
    description: "Live count of joined signups.",
  },
  {
    type: "referralRewards",
    label: "Referral rewards",
    category: "Growth",
    description: "Rewards for referred signups.",
  },
  {
    type: "cta",
    label: "Call to action",
    category: "Essentials",
    description: "Closing pitch with a jump-to-form button.",
  },
  {
    type: "footer",
    label: "Footer",
    category: "Structure",
    description: "Footer note and links at the bottom.",
  },
];

export function createSection(type, id = `block-${crypto.randomUUID()}`) {
  const common = { id, type, visible: true, variant: "default" };
  const values = {
    navigation: { brand: "Your product", links: [], buttonText: "Join the waitlist" },
    hero: {
      eyebrow: "EARLY ACCESS",
      heading: "A clear promise belongs here.",
      body: "Explain what you are building and who it helps.",
      showForm: false,
    },
    features: {
      heading: "Why it matters",
      items: [
        { title: "First benefit", body: "Say what this gives the visitor." },
        { title: "Second benefit", body: "Say what changes for them." },
        { title: "Third benefit", body: "Say why they should trust it." },
      ],
    },
    steps: {
      heading: "How it works",
      items: [
        { title: "Join", body: "Reserve your place." },
        { title: "Hear first", body: "Get the important updates." },
        { title: "Get access", body: "Be part of the first group." },
      ],
    },
    logos: { heading: "Built with people from", items: ["Northstar", "Acme", "Studio"] },
    stats: {
      items: [
        { value: "100+", label: "people waiting" },
        { value: "3", label: "early cohorts" },
      ],
    },
    testimonials: {
      heading: "What people say",
      items: [
        { quote: "Add an honest quote from a real person.", name: "Customer name", role: "Role" },
      ],
    },
    faq: {
      heading: "Questions",
      items: [
        { question: "When will it launch?", answer: "Share the most useful answer you can today." },
      ],
    },
    media: {
      heading: "Show the product",
      body: "Add context for the image.",
      imageUrl: "",
      imageAlt: "",
    },
    form: { heading: "Get early access", body: "Join the people hearing about the launch first." },
    signupCount: { prefix: "Join", suffix: "people waiting" },
    referralRewards: {
      heading: "Invite friends. Move forward.",
      items: [
        { referrals: 1, reward: "Move up the queue" },
        { referrals: 3, reward: "Priority access" },
      ],
    },
    cta: {
      heading: "Be there from the beginning.",
      body: "Join the waitlist for launch updates.",
      buttonText: "Join the waitlist",
    },
    footer: { note: "Built with care. Updates only when they matter.", links: [] },
  };
  if (!values[type]) throw new Error("Choose an available block.");
  return sectionSchema.parse({ ...common, ...values[type] });
}

export function listTemplates() {
  return structuredClone(catalog);
}
export function snapshotTemplate(id) {
  const template = catalog.find((entry) => entry.id === id);
  if (!template) throw new Error("Choose an available template.");
  return structuredClone(template.snapshot);
}
