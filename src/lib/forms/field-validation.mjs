// Validation shared by the hosted form, the step flow, the builder preview and
// the public API, so every surface accepts and rejects the same input.

export const ADDRESS_PARTS = ["line1", "line2", "city", "region", "postalCode", "country"];
const ADDRESS_LIMITS = {
  line1: 200,
  line2: 200,
  city: 120,
  region: 120,
  postalCode: 20,
  country: 2,
};
const MAX_PATTERN_INPUT = 500;

const FORMATS = {
  letters: { test: /^[\p{L}\p{M}\s'’.-]+$/u, hint: "letters only" },
  digits: { test: /^\d+$/u, hint: "numbers only" },
  alphanumeric: { test: /^[\p{L}\p{N}]+$/u, hint: "letters and numbers only" },
};

function parseObject(raw) {
  let value = raw;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed.startsWith("{")) return null;
    try {
      value = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}

// Rejects nested quantifiers such as (a+)+ so a creator can't ship a pattern
// that stalls the server on a crafted answer.
export function isSafePattern(pattern) {
  if (typeof pattern !== "string" || !pattern || pattern.length > 120) return false;
  if (
    /[()*+?|]|\\[1-9]/.test(pattern) ||
    Array.from(pattern.matchAll(/\{([^}]*)\}/g)).some(
      (m) => !/^\d{1,3}$/.test(m[1]) || Number(m[1]) > 500,
    )
  )
    return false;
  try {
    new RegExp(pattern, "u");
    return true;
  } catch {
    return false;
  }
}

export function isValidDateOnly(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof value === "string" ? value : "");
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function checkDateLimit(value, limit, label, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  if (limit === "past" && value > today) return `“${label}” must be today or earlier.`;
  if (limit === "future" && value < today) return `“${label}” must be today or later.`;
  return null;
}

export function normalizeAddress(raw) {
  const value = parseObject(raw);
  if (!value) return null;
  const parts = {};
  for (const key of ADDRESS_PARTS) {
    const text =
      typeof value[key] === "string"
        ? value[key].trim().replace(/\s+/g, " ").slice(0, ADDRESS_LIMITS[key])
        : "";
    parts[key] = key === "country" ? text.toUpperCase() : text;
  }
  return parts;
}

// Country alone isn't an answer: it can be preselected.
export function addressIsEmpty(parts) {
  return !parts || ["line1", "line2", "city", "region", "postalCode"].every((key) => !parts[key]);
}

export function formatAddress(parts) {
  const region = [parts.region, parts.postalCode].filter(Boolean).join(" ");
  return [parts.line1, parts.line2, [parts.city, region].filter(Boolean).join(", "), parts.country]
    .filter(Boolean)
    .join(", ");
}

export function addressCountries(field) {
  return Array.isArray(field?.countries)
    ? field.countries
        .map((code) => String(code).toUpperCase())
        .filter((code) => /^[A-Z]{2}$/.test(code))
    : [];
}

export function validateAddress(field, parts) {
  const label = field.label;
  const countries = addressCountries(field);
  if (countries.length === 1 && !parts.country) parts.country = countries[0];
  if (!parts.line1) return { error: `Enter the street address for “${label}”.` };
  if (!parts.city) return { error: `Enter the city for “${label}”.` };
  if (!/^[A-Z]{2}$/.test(parts.country)) return { error: `Choose a country for “${label}”.` };
  if (countries.length > 0 && !countries.includes(parts.country))
    return { error: `“${label}” isn't available in that country.` };
  return { error: null, value: formatAddress(parts) };
}

export function normalizeDateRange(raw) {
  const value = parseObject(raw);
  if (!value) return null;
  const clean = (item) => (typeof item === "string" ? item.trim() : "");
  return { start: clean(value.start), end: clean(value.end) };
}

export function dateAvailabilityError(field, value) {
  if (field.minDate && value < field.minDate) return `Choose ${field.minDate} or later.`;
  if (field.maxDate && value > field.maxDate) return `Choose ${field.maxDate} or earlier.`;
  if (
    field.blockedDates?.includes(value) ||
    field.blockedWeekdays?.includes(new Date(value + "T00:00:00Z").getUTCDay())
  )
    return "This date is unavailable.";
  return null;
}

export function validateDate(field, value, now, context = "question") {
  if (!isValidDateOnly(value)) return `Enter a valid date for “${field.label}”.`;
  return (
    dateAvailabilityError(field, value) ||
    checkDateLimit(
      value,
      field.dateLimit ?? (context === "group-column" ? "any" : "future"),
      field.label,
      now,
    )
  );
}

export function validateDateRange(field, parts, now) {
  const { label } = field;
  if (!isValidDateOnly(parts.start) || !isValidDateOnly(parts.end))
    return { error: `Enter a start and end date for “${label}”.` };
  if (parts.end < parts.start)
    return { error: `The end date for “${label}” can't be before the start date.` };
  const limit =
    dateAvailabilityError(field, parts.start) ||
    dateAvailabilityError(field, parts.end) ||
    checkDateLimit(parts.start, field.dateLimit ?? "future", label, now) ||
    checkDateLimit(parts.end, field.dateLimit ?? "future", label, now);
  if (limit) return { error: limit };
  return { error: null, value: `${parts.start} to ${parts.end}` };
}

// Length, range, format and allowed-value presets for typed answers.
export function validatePreset(field, text) {
  const rules = field.validation;
  if (!rules || typeof rules !== "object") return null;
  const label = field.label;
  const fail = (fallback) => rules.message?.trim() || fallback;

  if (field.type === "number") {
    const number = Number(text);
    if (Number.isFinite(rules.minValue) && number < rules.minValue)
      return fail(`“${label}” must be at least ${rules.minValue}.`);
    if (Number.isFinite(rules.maxValue) && number > rules.maxValue)
      return fail(`“${label}” must be at most ${rules.maxValue}.`);
    return null;
  }

  const length = [...text].length;
  if (Number.isFinite(rules.minLength) && length < rules.minLength)
    return fail(`“${label}” needs at least ${rules.minLength} characters.`);

  const allowed = Array.isArray(rules.allowedValues) ? rules.allowedValues.filter(Boolean) : [];
  if (allowed.length > 0 && !allowed.some((item) => item.toLowerCase() === text.toLowerCase()))
    return fail(`Use one of these for “${label}”: ${allowed.slice(0, 6).join(", ")}.`);

  if (rules.format === "custom") {
    if (isSafePattern(rules.pattern)) {
      if (text.length > MAX_PATTERN_INPUT || !new RegExp(rules.pattern, "u").test(text))
        return fail(`“${label}” isn't in the expected format.`);
    }
  } else if (FORMATS[rules.format]) {
    if (!FORMATS[rules.format].test.test(text))
      return fail(`“${label}” accepts ${FORMATS[rules.format].hint}.`);
  }
  return null;
}
