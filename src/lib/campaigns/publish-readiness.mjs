import { brandContrastIssues } from "../color/contrast.mjs";
// Readiness and change summaries for the Builder's publish flow. Blockers stop
// a publish; warnings are shown but never block, so a founder can ship a page
// that is good enough without pretending it is perfect.
import { findUnchangedStarterCopy } from "../templates/starter-copy.mjs";
import { requiresDoubleOptIn } from "./form-rules.mjs";
import { reviewLogic } from "./logic-review.mjs";

const visibleSignupForms = (snapshot) =>
  snapshot.sections.filter(
    (section) =>
      section.visible && (section.type === "form" || (section.type === "hero" && section.showForm)),
  ).length;

const referralContent = (snapshot) => {
  const rewards = snapshot.sections.some(
    (section) => section.visible && section.type === "referralRewards",
  );
  const status = snapshot.statusPage;
  return (
    rewards ||
    status.showReferralLink ||
    status.showReferralCount ||
    status.shareChannels.length > 0
  );
};

/**
 * Collects the reasons a publish is blocked or worth a second look.
 *
 * @param {object} snapshot draft experience document
 * @param {{ publishedSnapshot?: object|null, showReferrals?: boolean, turnstileConfigured?: boolean, customerEmailSenderConnected?: boolean }} options
 */
export function assessPublishReadiness(snapshot, options = {}) {
  const {
    publishedSnapshot = null,
    showReferrals = true,
    turnstileConfigured = false,
    customerEmailSenderConnected = true,
  } = options;
  const blockers = [];
  const warnings = [];

  if (!snapshot) {
    return {
      blockers: [
        {
          id: "no-snapshot",
          title: "This page has no content yet",
          detail: "Add a block before publishing.",
          fix: { surface: "page", label: "Open the page" },
        },
      ],
      warnings,
    };
  }

  const standalone = options.isForm && snapshot.form?.presentationMode !== "landing";
  if (!standalone && visibleSignupForms(snapshot) === 0)
    blockers.push({
      id: "no-signup-form",
      title: "No visible form",
      detail: "Add a form block, or turn the form back on inside the hero.",
      fix: { surface: "page", panel: "blocks", label: "Add a form block" },
    });

  if (snapshot.form?.requireTurnstile && !turnstileConfigured)
    blockers.push({
      id: "turnstile-not-configured",
      title: "Turnstile needs configuration",
      detail: "Set both TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY for this deployment.",
      fix: { surface: "publish", label: "Review publish settings" },
    });

  if (requiresDoubleOptIn(snapshot.form) && !customerEmailSenderConnected)
    blockers.push({
      id: "customer-email-sender-not-connected",
      title: "Connect your email sender",
      detail:
        "Connect a sender to email confirmation links, or accept signups immediately without verifying addresses.",
      fix: { surface: "email-sender", label: "Connect your email sender" },
    });

  if (snapshot.form?.sendRespondentReceipt && !customerEmailSenderConnected)
    warnings.push({
      id: "receipt-sender-not-connected",
      title: "Email receipts need a connected sender",
      detail:
        "Respondent submission receipt emails are turned on, but no email sender is connected yet.",
      fix: { surface: "email-sender", label: "Connect your email sender" },
    });

  const starterCopy = findUnchangedStarterCopy(snapshot);
  if (!standalone && starterCopy.length > 0)
    warnings.push({
      id: "starter-copy",
      title: `Starter copy remains in ${starterCopy.length} ${
        starterCopy.length === 1 ? "place" : "places"
      }`,
      detail: `Still unchanged: ${starterCopy.map((field) => field.label).join(", ")}.`,
      fix: { surface: "page", label: "Review the copy" },
    });

  const emptyCopy = snapshot.sections.flatMap((section) => {
    if (!section.visible) return [];
    const name = section.type
      .replace(/[A-Z]/g, (char) => ` ${char.toLowerCase()}`)
      .replace(/^./, (char) => char.toUpperCase());
    return ["heading", "body"]
      .filter((field) => typeof section[field] === "string" && !section[field].trim())
      .map((field) => `${name} ${field === "heading" ? "headline" : "description"}`);
  });
  if (!standalone && emptyCopy.length > 0)
    warnings.push({
      id: "empty-copy",
      title: `${emptyCopy.length} empty ${emptyCopy.length === 1 ? "field" : "fields"} in visible blocks`,
      detail: `Nothing to read yet: ${emptyCopy.join(", ")}.`,
      fix: { surface: "page", label: "Review the copy" },
    });

  const hidden = snapshot.sections.filter((section) => !section.visible);
  if (!standalone && hidden.length > 0)
    warnings.push({
      id: "hidden-blocks",
      title: `${hidden.length} ${hidden.length === 1 ? "block is" : "blocks are"} hidden`,
      detail: "Hidden blocks stay out of the published page.",
      fix: { surface: "page", panel: "blocks", label: "Show or remove them" },
    });

  const contrast = brandContrastIssues(snapshot.brand);
  for (const issue of contrast)
    warnings.push({
      id: `contrast-${issue.id}`,
      title: `${issue.label} is hard to read`,
      detail: `Contrast is ${issue.ratio.toFixed(2)}:1, below the ${issue.required}:1 minimum.`,
      fix: { surface: "design", label: "Fix the colours" },
    });

  if (!standalone && !snapshot.seo.title.trim())
    warnings.push({
      id: "seo-title",
      title: "No page title",
      detail: "Search results and social shares fall back to the waitlist name.",
      fix: { surface: "seo", label: "Add a title" },
    });

  if (!standalone && !snapshot.seo.description.trim())
    warnings.push({
      id: "seo-description",
      title: "No page description",
      detail: "A short sentence helps people decide to join from a link.",
      fix: { surface: "seo", label: "Add a description" },
    });

  if (!standalone && !snapshot.seo.image.trim())
    warnings.push({
      id: "seo-image",
      title: "No share image",
      detail: "Links shared on social platforms show a plain preview.",
      fix: { surface: "seo", label: "Add an image" },
    });

  if (!options.isForm && !showReferrals && referralContent(snapshot))
    warnings.push({
      id: "referrals-off",
      title: "Referral content is on but referrals are off",
      detail:
        "The page mentions referrals while referral sharing is disabled in settings, so the loop never starts.",
      fix: { surface: "referrals", label: "Open referral settings" },
    });

  if (
    !options.isForm &&
    snapshot.statusPage.showReferralLink &&
    snapshot.statusPage.shareChannels.length === 0
  )
    warnings.push({
      id: "no-share-channels",
      title: "No share channels are selected",
      detail: "Visitors get a referral link but no way to share it.",
      fix: { surface: "status", label: "Pick share channels" },
    });

  // Duplicate thresholds collapse in progress math (only the first reward at
  // a threshold ever shows), so flag them before publish.
  const tierThresholds = snapshot.sections.flatMap((section) =>
    section && section.type === "referralRewards" && section.visible !== false
      ? (Array.isArray(section.items) ? section.items : [])
          .map((item) => Number(item?.referrals))
          .filter((value) => Number.isSafeInteger(value) && value >= 1)
      : [],
  );
  const duplicateThresholds = [
    ...new Set(tierThresholds.filter((value, i) => tierThresholds.indexOf(value) !== i)),
  ];
  if (duplicateThresholds.length > 0)
    warnings.push({
      id: "duplicate-reward-tiers",
      title: `Duplicate reward threshold${duplicateThresholds.length === 1 ? "" : "s"} (${duplicateThresholds.join(", ")})`,
      detail:
        "Two rewards share a referral count, so only the first is ever shown. Change one threshold.",
      fix: { surface: "page", label: "Review reward tiers" },
    });

  if (!standalone && publishedSnapshot && visibleSignupForms(publishedSnapshot) === 0)
    warnings.push({
      id: "published-without-form",
      title: "The published page has no visible form",
      detail: "Publishing replaces the live page with this draft.",
      fix: { surface: "page", panel: "blocks", label: "Add a form block" },
    });

  for (const [index, issue] of reviewLogic(snapshot.form).entries()) {
    (issue.blocking ? blockers : warnings).push({
      id: "logic-" + index,
      title: "Conditional logic",
      detail: issue.message,
      fix: { surface: "logic", label: "Review logic" },
    });
  }
  return { blockers, warnings };
}
