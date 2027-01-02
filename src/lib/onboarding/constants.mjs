export const ONBOARDING_STEPS = Object.freeze(["workspace", "template", "attribution", "connect"]);

export const ONBOARDING_STEP_META = Object.freeze([
  { id: "workspace", label: "Workspace" },
  { id: "template", label: "Template" },
  { id: "attribution", label: "Source" },
  { id: "connect", label: "Connect" },
]);

export const ACQUISITION_SOURCES = Object.freeze([
  { id: "x", label: "X (Twitter)" },
  { id: "google", label: "Google / Search" },
  { id: "ai_assistant", label: "ChatGPT / Claude / Perplexity" },
  { id: "reddit", label: "Reddit" },
  { id: "youtube", label: "YouTube" },
  { id: "github", label: "GitHub / Open Source" },
  { id: "word_of_mouth", label: "Friend / Colleague" },
  { id: "directory", label: "Product Hunt / Directory" },
  { id: "other", label: "Other" },
]);

export const ACQUISITION_SOURCE_IDS = new Set(ACQUISITION_SOURCES.map((source) => source.id));

export function normalizeSlugInput(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 48);
}

export const PROVISIONING_CLAIM_PREFIX = "connect_provisioning:";
export const PROVISIONING_CLAIM_TTL_MS = 30_000;

export function isConnectOnboardingStep(step) {
  return (
    step === "connect" ||
    step === "connect_provisioned" ||
    (typeof step === "string" && step.startsWith(PROVISIONING_CLAIM_PREFIX))
  );
}

export function parseProvisioningClaimTimestamp(step) {
  if (typeof step !== "string" || !step.startsWith(PROVISIONING_CLAIM_PREFIX)) return null;
  const ms = Number(step.slice(PROVISIONING_CLAIM_PREFIX.length));
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

export function slugify(value) {
  return normalizeSlugInput(value).replace(/-+$/g, "");
}
