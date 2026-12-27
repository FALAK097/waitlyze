import { createHash, randomBytes, randomUUID } from "node:crypto";

import { after } from "next/server";

import { reserveSignupVisibilitySlots } from "../billing/audience-visibility.mjs";
import { isUniqueConstraintError, runAtomicSqlBatch, toSqliteIso } from "../db/sqlite-helpers.mjs";
import {
  CustomerSenderNotConnectedError,
  hasCustomerEmailSender,
  resolveTransactionalEmailSender,
} from "../email/sender-resolution.mjs";
import { createUnsubscribeToken, hashUnsubscribeToken } from "../email/unsubscribe.mjs";
import { maybeNotifySignupMilestone } from "../emails/founder-notifications.mjs";
import { editableFields, privateKey } from "../forms/access.mjs";
import { capacityConflict } from "../forms/availability.mjs";
import { FraudLimitError, evaluateSignupFraud, silentSignupShape } from "../fraud/gates.mjs";
import { queueVerifiedChatNotifications } from "../integrations/chat-notifiers.mjs";
import {
  queueDestinationReconciliation,
  queueDestinationSync,
} from "../integrations/destination-sync.mjs";
import { normalizeSignupEmail } from "../normalize-email.mjs";
import { POSTHOG_EVENTS } from "../posthog/events.mjs";
import { trackServerEvent } from "../posthog/server.mjs";
import {
  REFERRAL_CREDIT_STATUSES,
  awardPoints,
  isFarmSuspect,
  referralEventKey,
  signupEventKey,
} from "../referrals/points.mjs";
import {
  checkRewardTierUnlocks,
  displayPosition,
  getPublishedRewards,
  rewardProgress,
  summarizeSignupRewards,
} from "../referrals/rewards.mjs";
import { sanitizeLegacySnapshotForRead, templateSnapshotSchema } from "../templates/catalog.mjs";
import { enqueueWebhookEvent } from "../webhooks/delivery.mjs";
import {
  checkCountryRules,
  checkEmailDomainRules,
  checkFormLifecycle,
  getPublishedFormConfig,
  interpolateRedirectUrl,
  normalizePhoneNumber,
  pickHiddenFields,
  requiresDoubleOptIn,
  resolveSuccessRedirect,
  sanitizeCustomFieldAnswers,
  validatePhoneNumber,
} from "./form-rules.mjs";
import { MARKETING_CONSENT_COPY } from "./marketing-consent.mjs";
import {
  getCampaignPosition,
  getEligibleReferralCounts,
  getSpotsForNewSignup,
} from "./referral-position.mjs";
import { findSignupByEmail } from "./signup-lookup.mjs";
import { TurnstileVerificationError } from "./turnstile.mjs";

const normalizeEmail = normalizeSignupEmail;
const tokenDigest = (token) => createHash("sha256").update(token).digest("hex");

function resolvedSubmissionPolicy(formConfig, waitlist) {
  if (formConfig?.submissionPolicy === "anonymous") return "anonymous";
  if (formConfig?.submissionPolicy === "allow_multiple") return "allow_multiple";
  if (formConfig?.submissionPolicy === "unique_email") return "unique_email";
  if (waitlist?.submissionPolicy === "ANONYMOUS_ALLOWED") return "anonymous";
  if (waitlist?.submissionPolicy === "ALLOW_MULTIPLE") return "allow_multiple";
  return "unique_email";
}

function resolveEndingScreen(formConfig, endingId, status) {
  if (!endingId || !Array.isArray(formConfig?.endingScreens)) return null;
  const ending = formConfig.endingScreens.find((item) => item.id === endingId);
  if (ending?.bookingOnly && (status !== "QUALIFIED" || !ending.buttonUrl?.startsWith("https://")))
    return { ...ending, buttonUrl: "", buttonLabel: "" };
  return ending || null;
}

function buildRedirectContext(rawEmail, phone, hiddenFields, answers, logic) {
  const ctx = {
    email: rawEmail || "",
    phone: phone || "",
    ...(hiddenFields && typeof hiddenFields === "object" ? hiddenFields : {}),
  };
  for (const ans of answers || []) {
    if (ans?.id) ctx[ans.id] = ans.value;
  }
  ctx.score = String(logic?.bonusPoints ?? 0);
  ctx.tags = Array.isArray(logic?.tags) ? logic.tags.join(",") : "";
  return ctx;
}

async function silentRewardSummary(db, waitListId, rank) {
  const zeros = {
    points: 0,
    referrals: 0,
    position: typeof rank === "number" ? rank : null,
    displayPosition: typeof rank === "number" ? rank : null,
    spotsToAdvance: 0,
    nextReward: null,
    unlockedRewards: [],
    tiersTotal: 0,
    hideCounts: false,
    showPoints: true,
    showProgress: true,
  };
  try {
    const [{ rewards, tiers }, spots] = await Promise.all([
      getPublishedRewards(db, waitListId),
      getSpotsForNewSignup(db, waitListId),
    ]);
    const progress = rewardProgress(tiers, 0);
    return {
      ...zeros,
      displayPosition: displayPosition(rank, rewards) ?? zeros.displayPosition,
      spotsToAdvance: spots,
      nextReward: progress.next,
      unlockedRewards: progress.unlocked,
      tiersTotal: tiers.length,
      hideCounts: rewards.hideCounts,
      showPoints: rewards.showPoints,
      showProgress: rewards.showProgress,
    };
  } catch {
    return zeros;
  }
}

async function recordVerifiedSignup(db, signup, now) {
  const chatUnlocks = [];
  const analyticsEvents = [];
  await enqueueWebhookEvent(db, {
    waitListId: signup.waitListId,
    eventType: "signup.verified",
    signupId: signup.id,
    now,
  });
  let waitlist;
  // Destination delivery is best-effort and asynchronous. A provider outage
  // must never make verification fail or delay the public response.
  try {
    waitlist = await db.waitList.findUnique({
      where: { id: signup.waitListId },
      select: { workspaceId: true, kind: true },
    });
    if (waitlist?.workspaceId) {
      await queueDestinationSync(db, {
        workspaceId: waitlist.workspaceId,
        eventType: "signup.verified",
        eventKey: `signup.verified:${signup.id}`,
        sourceId: signup.id,
        payload: { waitListId: signup.waitListId },
      });
    }
  } catch (error) {
    console.error("Destination sync queue failed", error?.code || error?.name || "unknown");
  }
  if (waitlist?.kind === "FORM") {
    try {
      await queueDestinationSync(db, {
        workspaceId: waitlist.workspaceId,
        eventType: "form.response.created",
        eventKey: `form.response.created:${signup.id}`,
        sourceId: signup.id,
        payload: { waitListId: signup.waitListId },
      });
    } catch (error) {
      console.error("Form destination queue failed", error?.code || error?.name || "unknown");
    }
  }
  const { rewards, tiers } = await getPublishedRewards(db, signup.waitListId);
  if (!(await isFarmSuspect(db, signup.ipAddress, now))) {
    await awardPoints(db, {
      waitListId: signup.waitListId,
      signUpId: signup.id,
      kind: "SIGNUP_VERIFIED",
      points: rewards.pointsSignup,
      eventKey: signupEventKey(signup.id),
    });
    if (Number.isInteger(signup.qualificationScore) && signup.qualificationScore > 0) {
      await awardPoints(db, {
        waitListId: signup.waitListId,
        signUpId: signup.id,
        kind: "CUSTOM",
        points: signup.qualificationScore,
        eventKey: `logic.bonus:${signup.id}`,
      });
    }
    const referral = await db.referral.findUnique({
      where: { signUpId: signup.id },
      select: { id: true, referredById: true, reviewStatus: true },
    });
    const waitlistRecord = await db.waitList.findUnique({
      where: { id: signup.waitListId },
      select: { workspaceId: true },
    });
    if (referral?.referredById && REFERRAL_CREDIT_STATUSES.includes(referral.reviewStatus)) {
      await awardPoints(db, {
        waitListId: signup.waitListId,
        signUpId: referral.referredById,
        kind: "REFERRAL_CREDIT",
        points: rewards.pointsReferral,
        eventKey: referralEventKey(referral.id),
      });
      await enqueueWebhookEvent(db, {
        waitListId: signup.waitListId,
        eventType: "referral.completed",
        signupId: referral.referredById,
        extra: { referredSignupId: signup.id },
        now,
      });
      if (waitlistRecord?.workspaceId) {
        try {
          await queueDestinationSync(db, {
            workspaceId: waitlistRecord.workspaceId,
            eventType: "referral.completed",
            eventKey: `referral.completed:${referral.referredById}:${signup.id}`,
            sourceId: referral.referredById,
            payload: { waitListId: signup.waitListId, referredSignupId: signup.id },
          });
        } catch (error) {
          console.error(
            "Referral destination queue failed",
            error?.code || error?.name || "unknown",
          );
        }
      }
      const counts = await getEligibleReferralCounts(db, signup.waitListId, [
        referral.referredById,
      ]);
      const unlocked = await checkRewardTierUnlocks(db, {
        waitListId: signup.waitListId,
        referrerId: referral.referredById,
        triggeringSignupId: signup.id,
        verifiedReferrals: counts.get(referral.referredById) ?? 0,
        tiers,
        now,
      });
      const destinationTiers = tiers.filter(
        (tier) =>
          tier &&
          Number.isSafeInteger(tier.referrals) &&
          tier.referrals <= (counts.get(referral.referredById) ?? 0),
      );
      chatUnlocks.push(
        ...unlocked.map((tier) => ({
          referrerId: referral.referredById,
          count: tier.referrals,
          reward: tier.reward,
        })),
      );

      analyticsEvents.push({
        distinctId: `waitlist_${signup.waitListId}`,
        event: POSTHOG_EVENTS.REFERRAL_CONVERSION_RECEIVED,
        properties: {
          waitlist_id: signup.waitListId,
          workspace_id: waitlistRecord?.workspaceId,
          points_awarded: rewards.pointsReferral,
        },
        groups: waitlistRecord?.workspaceId ? { company: waitlistRecord.workspaceId } : {},
      });

      if (destinationTiers.length > 0) {
        for (const tier of destinationTiers) {
          if (waitlistRecord?.workspaceId) {
            try {
              await queueDestinationSync(db, {
                workspaceId: waitlistRecord.workspaceId,
                eventType: "reward.unlocked",
                eventKey: `reward.unlocked:${referral.referredById}:${tier.referrals}`,
                sourceId: referral.referredById,
                payload: {
                  waitListId: signup.waitListId,
                  reward: tier.reward,
                  referrals: tier.referrals,
                },
              });
            } catch (error) {
              console.error(
                "Reward destination queue failed",
                error?.code || error?.name || "unknown",
              );
            }
          }
          analyticsEvents.push({
            distinctId: `waitlist_${signup.waitListId}`,
            event: POSTHOG_EVENTS.REFERRAL_REWARD_UNLOCKED,
            properties: {
              waitlist_id: signup.waitListId,
              workspace_id: waitlistRecord?.workspaceId,
              referrals_required: tier.referrals,
              reward: tier.reward,
            },
            groups: waitlistRecord?.workspaceId ? { company: waitlistRecord.workspaceId } : {},
          });
        }
      }
    }
  }
  if (signup.emailNormalized) {
    try {
      await db.outboxEvent.create({
        data: {
          eventKey: `automation.trigger:signup-verified:${signup.id}`,
          type: "MARKETING_AUTOMATION_TRIGGER_REQUESTED",
          waitListId: signup.waitListId,
          payload: { signUpId: signup.id },
        },
      });
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;
    }
  }
  return { chatUnlocks, analyticsEvents };
}

export class DuplicateSignupError extends Error {
  constructor() {
    super("You have already signed up!");
    this.name = "DuplicateSignupError";
  }
}

export class InvalidCampaignError extends Error {
  constructor() {
    super("Invalid WaitList ID");
    this.name = "InvalidCampaignError";
  }
}

export class FormClosedError extends Error {
  constructor({ closedHeading, closedBody, reason } = {}) {
    super(closedBody || closedHeading || "Submissions are closed.");
    this.name = "FormClosedError";
    this.code = "FORM_CLOSED";
    this.status = 403;
    this.heading = closedHeading || "Submissions are closed";
    this.body = closedBody || "This form is no longer accepting new responses.";
    this.reason = reason || "closed";
  }
}

export { FraudLimitError };

function phoneForStorage(formConfig, phone) {
  if (!formConfig?.collectPhone && !formConfig?.requirePhone) return null;
  const value = normalizePhoneNumber(phone);
  return value || null;
}

export async function createCampaignSignup(
  db,
  input,
  referralId,
  { now = new Date(), verificationTtlMs = 24 * 60 * 60 * 1000 } = {},
) {
  if (
    typeof input?.waitListId !== "string" ||
    !input.waitListId ||
    typeof input.uniqueUserId !== "string" ||
    !input.uniqueUserId.trim() ||
    input.uniqueUserId.length > 256
  ) {
    throw new TypeError("Project ID and unique user ID are required.");
  }
  if (input.email !== undefined && input.email !== null && typeof input.email !== "string") {
    throw new TypeError("A valid email address is required.");
  }
  if (typeof input.email === "string" && input.email.length > 320) {
    throw new TypeError("A valid email address is required.");
  }
  if (input.marketingConsent !== undefined && typeof input.marketingConsent !== "boolean") {
    throw new TypeError("Marketing consent must be a boolean.");
  }

  let signUp;
  let resolvedKind = "WAITLIST";
  let resolvedPolicy = "unique_email";
  let formConfigRef = null;
  let reservedWorkspace;
  let flowHash;
  let candidateAnswers;

  try {
    const waitlist = await db.waitList.findUnique({
      where: { id: input.waitListId },
      select: {
        id: true,
        workspaceId: true,
        status: true,
        kind: true,
        submissionPolicy: true,
        showReferrals: true,
        publishedRevision: true,
        fraudMode: true,
        workspace: { select: { id: true } },
      },
    });
    if (!waitlist || (waitlist.workspaceId && !waitlist.workspace)) {
      throw new InvalidCampaignError();
    }
    resolvedKind = waitlist.kind || "WAITLIST";
    const workspaceId = waitlist.workspaceId;
    if (waitlist.status !== "PUBLISHED") throw new InvalidCampaignError();
    if (!waitlist.publishedRevision) {
      throw new TypeError("Published form configuration is invalid.");
    }
    const publication = await db.waitListPublicationRevision.findUnique({
      where: {
        waitListId_revision: {
          waitListId: input.waitListId,
          revision: waitlist.publishedRevision,
        },
      },
      select: { snapshot: true },
    });
    const publishedSnapshot = templateSnapshotSchema.safeParse(
      sanitizeLegacySnapshotForRead(publication?.snapshot),
    );
    if (!publishedSnapshot.success) {
      throw new TypeError("Published form configuration is invalid.");
    }

    const formConfig = {
      ...publishedSnapshot.data.form,
      publicationRevision: waitlist.publishedRevision,
    };
    formConfigRef = formConfig;
    const policy = resolvedSubmissionPolicy(formConfig, waitlist);
    resolvedPolicy = policy;
    const rawEmail = typeof input.email === "string" ? input.email.trim() : "";
    const emailOptional =
      policy === "anonymous" ||
      formConfig.collectEmail === false ||
      formConfig.requireEmail === false;

    let emailNormalized = null;
    if (rawEmail) {
      emailNormalized = normalizeEmail(rawEmail);
      if (!emailNormalized || !/^\S+@\S+\.\S+$/.test(emailNormalized)) {
        throw new TypeError("A valid email address is required.");
      }
    } else if (!emailOptional) {
      throw new TypeError("A valid email address is required.");
    }

    const activeSubmissions = await db.signUp.count({
      where: {
        waitListId: input.waitListId,
        canceledAt: null,
        submissionStatus: { not: "PARTIAL" },
      },
    });
    const lifecycle = checkFormLifecycle(formConfig, activeSubmissions, now);
    if (!lifecycle.open) {
      throw new FormClosedError(lifecycle);
    }

    if (rawEmail) {
      const domainError = checkEmailDomainRules(formConfig, rawEmail);
      if (domainError) throw new TypeError(domainError);
    }
    const countryError = checkCountryRules(formConfig, input.country);
    if (countryError) throw new TypeError(countryError);
    const phoneError = validatePhoneNumber(input.phone, formConfig);
    if (phoneError) throw new TypeError(phoneError);

    const hiddenFields = pickHiddenFields(input, formConfig);
    const fieldsResult = sanitizeCustomFieldAnswers(formConfig, input.customFields, {
      waitListId: input.waitListId,
      hiddenFields,
    });
    if (fieldsResult.error) throw new TypeError(fieldsResult.error);

    candidateAnswers = fieldsResult.answers;
    const logic = fieldsResult.logic;
    const tags = [...logic.tags];
    if (lifecycle.overflowWaitlist && !tags.includes("overflow-waitlist")) {
      tags.push("overflow-waitlist");
    }

    const requiresTurnstile = formConfig.requireTurnstile;
    if (requiresTurnstile && input.signupProtection !== "turnstile")
      throw new TurnstileVerificationError();
    const requiresVerification = Boolean(emailNormalized) && requiresDoubleOptIn(formConfig);

    const existing =
      policy === "unique_email" && emailNormalized
        ? await findSignupByEmail(db, input.waitListId, rawEmail, {
            referrals: true,
            referredBy: true,
          })
        : null;

    const redirectContext = buildRedirectContext(
      rawEmail,
      input.phone,
      hiddenFields,
      fieldsResult.answers,
      logic,
    );
    const pipedRedirectUrl = interpolateRedirectUrl(formConfig, redirectContext);

    if (existing) {
      if (existing.uniqueUserId === input.uniqueUserId) {
        if (existing.verifiedAt) {
          await queueDestinationReconciliation(db, {
            waitListId: input.waitListId,
            signupId: existing.id,
            now,
          }).catch(() => {});
        }
        signUp = {
          ...existing,
          signupOutcome: "returning",
          redirectUrl: pipedRedirectUrl,
          endingScreen: resolveEndingScreen(
            formConfig,
            existing.endingId,
            existing.submissionStatus,
          ),
        };
      } else {
        throw new DuplicateSignupError();
      }
    } else {
      if (requiresVerification) {
        const verificationSender = await resolveTransactionalEmailSender(db, {
          workspaceId,
          waitListId: input.waitListId,
        });
        if (!verificationSender) throw new CustomerSenderNotConnectedError();
      }

      const fraud = await evaluateSignupFraud(db, {
        fraudMode: waitlist.fraudMode,
        ipAddress: input.ipAddress,
        deviceFingerprint:
          typeof input.deviceFingerprint === "string" && input.deviceFingerprint
            ? input.deviceFingerprint
            : null,
        now,
      });
      if (fraud.action === "limit") throw new FraudLimitError();
      if (fraud.action === "silent") {
        const count = await db.signUp.count({
          where: { waitListId: input.waitListId, submissionStatus: { not: "PARTIAL" } },
        });
        const rank = Number(count) + 1;
        signUp = silentSignupShape({
          waitListId: input.waitListId,
          email: rawEmail,
          emailNormalized,
          uniqueUserId: input.uniqueUserId,
          rank: Number.isSafeInteger(rank) && rank > 0 ? rank : null,
        });
      } else {
        const dedupeKey = policy === "unique_email" && emailNormalized ? emailNormalized : null;
        const formLogicRules = Array.isArray(formConfig?.logicRules) ? formConfig.logicRules : [];
        const hasDisqualifyRule = formLogicRules.some((r) => r?.action === "disqualify");
        const hasPositiveQualifyRule = formLogicRules.some(
          (r) => r?.action === "qualify" || r?.action === "add_points",
        );
        const submissionStatus = logic.disqualified
          ? "DISQUALIFIED"
          : logic.qualified ||
              logic.bonusPoints > 0 ||
              (hasDisqualifyRule && !hasPositiveQualifyRule)
            ? "QUALIFIED"
            : "COMPLETED";

        let flowRevision = waitlist.publishedRevision;
        if (
          resolvedKind === "FORM" &&
          input.visitId &&
          Number.isInteger(input.visitRevision) &&
          input.visitRevision > 0 &&
          input.visitRevision !== waitlist.publishedRevision
        ) {
          const visitRev = await db.waitListPublicationRevision.findUnique({
            where: {
              waitListId_revision: { waitListId: input.waitListId, revision: input.visitRevision },
            },
            select: { revision: true },
          });
          if (visitRev) flowRevision = visitRev.revision;
        }
        flowHash =
          resolvedKind === "FORM" && input.visitId
            ? tokenDigest(input.waitListId + ":" + flowRevision + ":" + input.visitId)
            : null;
        const editable =
          resolvedKind === "FORM" && formConfig.editHours && input.offerEdit === true
            ? editableFields(formConfig)
            : [];
        const editToken = editable.length ? privateKey("edit") : null;
        const editAccess = editToken
          ? {
              editHash: tokenDigest(editToken),
              editUntil: new Date(now.getTime() + formConfig.editHours * 3600000),
              editPolicy: { revision: waitlist.publishedRevision, ids: editable.map((f) => f.id) },
            }
          : {};
        let createdSignup = null;
        if (typeof input.resumeToken === "string" && input.resumeToken.length >= 16) {
          const partial = await db.signUp.findFirst({
            where: {
              waitListId: input.waitListId,
              resumeTokenHash: tokenDigest(input.resumeToken),
              submissionStatus: "PARTIAL",
            },
            select: {
              id: true,
              freeAudienceVisible: true,
              impressionId: true,
              draftState: true,
              draftExpiresAt: true,
            },
          });
          if (
            input.resumeToken.startsWith("draft.") &&
            (!partial ||
              !formConfig.enablePartialSubmissions ||
              partial.draftState?.revision !== waitlist.publishedRevision ||
              !partial.draftExpiresAt ||
              partial.draftExpiresAt <= now)
          )
            throw new TypeError("Draft unavailable. Reopen the link or start again.");
          if (
            partial?.draftState?.revision &&
            partial.draftState.revision !== waitlist.publishedRevision
          )
            throw new TypeError("This form changed. Review your answers and start again.");
          if (partial && partial.draftExpiresAt && partial.draftExpiresAt <= now)
            throw new TypeError("Draft expired. Start again.");
          if (partial) {
            if (partial.draftState?.visitId) {
              let partialFlowRevision = flowRevision;
              const draftVisitRev = partial.draftState?.visitRevision;
              if (
                Number.isInteger(draftVisitRev) &&
                draftVisitRev > 0 &&
                draftVisitRev !== flowRevision
              ) {
                const storedRev = await db.waitListPublicationRevision.findUnique({
                  where: {
                    waitListId_revision: { waitListId: input.waitListId, revision: draftVisitRev },
                  },
                  select: { revision: true },
                });
                if (storedRev) partialFlowRevision = storedRev.revision;
              }
              flowHash = tokenDigest(
                input.waitListId + ":" + partialFlowRevision + ":" + partial.draftState.visitId,
              );
            }
            const partialUpdateData = {
              email: rawEmail,
              emailNormalized,
              dedupeKey,
              submissionStatus,
              submittedAt: now,
              qualificationScore: logic.bonusPoints,
              tags: tags.length ? tags : null,
              hiddenFields: Object.keys(hiddenFields).length ? hiddenFields : null,
              endingId: logic.endingId || null,
              ...editAccess,
              flowHash,
              resumeTokenHash: null,
              draftState: null,
              draftExpiresAt: null,
              ...(partial.impressionId || input.impressionId
                ? { impressionId: partial.impressionId || input.impressionId }
                : {}),
              ...(typeof input.deviceFingerprint === "string" && input.deviceFingerprint
                ? { deviceFingerprint: input.deviceFingerprint.slice(0, 128) }
                : {}),
              ...(input.device ? { device: input.device } : {}),
              ...(input.deviceType ? { deviceType: input.deviceType } : {}),
              ...(input.city ? { city: input.city } : {}),
              ...(input.country ? { country: input.country } : {}),
              ...(input.timezone ? { timezone: input.timezone } : {}),
              ...(input.ipAddress ? { ipAddress: input.ipAddress } : {}),
              ...(input.latitude ? { latitude: input.latitude } : {}),
              ...(input.longitude ? { longitude: input.longitude } : {}),
              ...(input.referrer ? { referrer: input.referrer } : {}),
              ...(input.landingPage ? { landingPage: input.landingPage } : {}),
              ...(input.utmSource ? { utmSource: input.utmSource } : {}),
              ...(input.utmMedium ? { utmMedium: input.utmMedium } : {}),
              ...(input.utmCampaign ? { utmCampaign: input.utmCampaign } : {}),
              ...(input.utmTerm ? { utmTerm: input.utmTerm } : {}),
              ...(input.utmContent ? { utmContent: input.utmContent } : {}),
              phone: phoneForStorage(formConfig, input.phone),
              customFields: fieldsResult.answers,
              verifiedAt: requiresVerification ? null : now,
              ...(input.marketingConsent === true ? { marketingConsentAt: now } : {}),
            };
            createdSignup = requiresVerification
              ? await db.signUp.update({
                  where: {
                    id: partial.id,
                    submissionStatus: "PARTIAL",
                    resumeTokenHash: tokenDigest(input.resumeToken),
                  },
                  data: partialUpdateData,
                })
              : await persistSignupWithReconciliation(db, {
                  updateWhere: {
                    id: partial.id,
                    submissionStatus: "PARTIAL",
                    resumeTokenHash: tokenDigest(input.resumeToken),
                  },
                  updateData: partialUpdateData,
                  waitListId: input.waitListId,
                  now,
                });
          }
        }

        if (!createdSignup) {
          const freeAudienceVisible =
            (await reserveSignupVisibilitySlots(db, workspaceId, 1, now)) > 0;
          reservedWorkspace = workspaceId;
          const signupData = {
            ...(!requiresVerification ? { id: randomUUID() } : {}),
            ...editAccess,
            flowHash,
            uniqueUserId: input.uniqueUserId,
            email: rawEmail,
            emailNormalized,
            dedupeKey,
            submissionStatus,
            submittedAt: now,
            qualificationScore: logic.bonusPoints,
            tags: tags.length ? tags : null,
            hiddenFields: Object.keys(hiddenFields).length ? hiddenFields : null,
            endingId: logic.endingId || null,
            waitListId: input.waitListId,
            freeAudienceVisible,
            deviceFingerprint:
              typeof input.deviceFingerprint === "string" && input.deviceFingerprint
                ? input.deviceFingerprint.slice(0, 128)
                : null,
            impressionId: input.impressionId || null,
            device: input.device || null,
            deviceType: input.deviceType || null,
            city: input.city || null,
            country: input.country || null,
            timezone: input.timezone || null,
            ipAddress: input.ipAddress || null,
            latitude: input.latitude || null,
            longitude: input.longitude || null,
            referrer: input.referrer || null,
            landingPage: input.landingPage || null,
            utmSource: input.utmSource || null,
            utmMedium: input.utmMedium || null,
            utmCampaign: input.utmCampaign || null,
            utmTerm: input.utmTerm || null,
            utmContent: input.utmContent || null,
            phone: phoneForStorage(formConfig, input.phone),
            customFields: fieldsResult.answers,
            verifiedAt: requiresVerification ? null : now,
            ...(input.marketingConsent === true ? { marketingConsentAt: now } : {}),
          };
          createdSignup = requiresVerification
            ? await db.signUp.create({ data: signupData })
            : await persistSignupWithReconciliation(db, {
                createData: signupData,
                waitListId: input.waitListId,
                now,
              });
        }

        reservedWorkspace = null;
        candidateAnswers = null;
        await enqueueWebhookEvent(db, {
          waitListId: input.waitListId,
          eventType: "signup.created",
          signupId: createdSignup.id,
          now,
        });

        if (input.marketingConsent === true && emailNormalized) {
          const token = createUnsubscribeToken(createdSignup.id, input.waitListId);
          await db.signUp.update({
            where: { id: createdSignup.id },
            data: { unsubscribeTokenHash: hashUnsubscribeToken(token) },
          });
          await db.marketingConsentEvent.create({
            data: {
              waitListId: input.waitListId,
              signUpId: createdSignup.id,
              action: "OPTED_IN",
              source: "PUBLIC_SIGNUP",
              consentText: MARKETING_CONSENT_COPY,
              createdAt: now,
            },
          });
        }

        if (waitlist.showReferrals && referralId && referralId !== input.uniqueUserId) {
          const referredBy =
            (await db.signUp.findFirst({
              where: { referralCode: referralId, waitListId: input.waitListId },
              select: { id: true, uniqueUserId: true },
            })) ??
            (await db.signUp.findFirst({
              where: { uniqueUserId: referralId, waitListId: input.waitListId },
              select: { id: true, uniqueUserId: true },
            }));
          if (referredBy) {
            const sameBrowser = referredBy.uniqueUserId === input.uniqueUserId;
            await db.referral.create({
              data: {
                signUpId: createdSignup.id,
                referredById: referredBy.id,
                ...(sameBrowser
                  ? { reviewStatus: "NEEDS_REVIEW", reviewReason: "same_browser" }
                  : {}),
              },
            });
          }
        }

        let verificationEventKey;
        let chatUnlocks = [];
        let analyticsEvents = [];
        if (requiresVerification) {
          const token = randomBytes(32).toString("base64url");
          const verification = await db.signUpVerification.create({
            data: {
              signUpId: createdSignup.id,
              tokenHash: tokenDigest(token),
              expiresAt: new Date(now.getTime() + verificationTtlMs),
            },
          });
          verificationEventKey = `signup.verify:${verification.id}`;
          await db.outboxEvent.create({
            data: {
              eventKey: verificationEventKey,
              type: "SIGNUP_VERIFICATION_REQUESTED",
              waitListId: input.waitListId,
              payload: {
                signUpId: createdSignup.id,
                waitListId: input.waitListId,
                email: createdSignup.email,
                token,
              },
            },
          });
        } else {
          const verifiedResult = await recordVerifiedSignup(db, createdSignup, now);
          chatUnlocks = verifiedResult.chatUnlocks;
          analyticsEvents = verifiedResult.analyticsEvents;
        }

        if (formConfig.sendRespondentReceipt && rawEmail && !requiresVerification) {
          await queueReceipt(db, createdSignup.id, input.waitListId, workspaceId);
        }

        const created = await db.signUp.findUnique({
          where: { id: createdSignup.id },
          include: { referrals: { select: { id: true } } },
        });
        signUp = {
          ...created,
          editToken,
          verificationEventKey,
          chatUnlocks,
          analyticsEvents,
          signupOutcome: "created",
          redirectUrl: pipedRedirectUrl,
          endingScreen: resolveEndingScreen(
            formConfig,
            created?.endingId,
            created?.submissionStatus,
          ),
        };
      }
    }
  } catch (error) {
    if (reservedWorkspace)
      await db.workspace.updateMany({
        where: {
          id: reservedWorkspace,
          signupUsageMonth: now.toISOString().slice(0, 7),
          monthlySignupUsageCount: { gt: 0 },
        },
        data: { monthlySignupUsageCount: { decrement: 1 }, signupUsageCount: { decrement: 1 } },
      });
    const isCapError =
      formConfigRef?.lifecycle?.maxSubmissions &&
      (String(error).includes("FORM_CAP_REACHED") ||
        error?.code === "P2003" ||
        /constraint/i.test(String(error)));
    const isUnique = isUniqueConstraintError(error);
    if (
      flowHash &&
      isUnique &&
      (await db.signUp.findUnique({ where: { flowHash }, select: { id: true } }))
    ) {
      throw new TypeError("This response was already submitted.");
    }
    const committed =
      (isUnique ||
        (resolvedPolicy === "unique_email" &&
          (isCapError || String(error).includes("CHOICE_FULL")))) &&
      typeof input.email === "string" &&
      input.email.trim()
        ? await findSignupByEmail(db, input.waitListId, input.email, {
            referrals: { select: { id: true } },
          })
        : null;
    if (committed && input.uniqueUserId && committed.uniqueUserId === input.uniqueUserId) {
      const cfg = formConfigRef || (await getPublishedFormConfig(db, input.waitListId));
      signUp = {
        ...committed,
        signupOutcome: "returning",
        redirectUrl: resolveSuccessRedirect(cfg),
        endingScreen: resolveEndingScreen(cfg, committed.endingId, committed.submissionStatus),
      };
    } else {
      if (isCapError) {
        const count = await db.signUp.count({
          where: {
            waitListId: input.waitListId,
            canceledAt: null,
            submissionStatus: { not: "PARTIAL" },
          },
        });
        const lifecycle = checkFormLifecycle(formConfigRef, count, now);
        if (!lifecycle.open) throw new FormClosedError(lifecycle);
      }
      if (
        candidateAnswers &&
        (await capacityConflict(error, db, input.waitListId, formConfigRef, candidateAnswers))
      )
        throw new Error("CHOICE_FULL");
      if (!isUnique) throw error;
      if (committed) throw new DuplicateSignupError();
      throw error;
    }
  }

  let rank;
  let rewardSummary = null;
  if (signUp.silent) {
    rank = signUp.rank;
    rewardSummary = await silentRewardSummary(db, input.waitListId, signUp.rank);
  } else {
    [rank, rewardSummary] = await Promise.all([
      getCampaignPosition(db, input.waitListId, signUp.id),
      summarizeSignupRewards(db, input.waitListId, signUp).catch(() => null),
    ]);
  }
  if (signUp?.signupOutcome === "created" && !signUp.silent) {
    if (!signUp.verificationEventKey)
      after(() => {
        queueVerifiedChatNotifications(db, {
          waitListId: input.waitListId,
          signUpId: signUp.id,
          unlocks: signUp.chatUnlocks,
        });
        for (const event of signUp.analyticsEvents || []) {
          trackServerEvent(event).catch(() => {});
        }
      });
    after(() => maybeNotifySignupMilestone(db, input.waitListId, { signupId: signUp.id }));
  }
  const { chatUnlocks: _chatUnlocks, analyticsEvents: _analyticsEvents, ...publicSignUp } = signUp;
  return { ...publicSignUp, rank, rewardSummary };
}

async function queueReceipt(db, signUpId, waitListId, workspaceId) {
  if (!(await hasCustomerEmailSender(db, { workspaceId, waitListId }))) return;
  try {
    await db.outboxEvent.create({
      data: {
        eventKey: `form.receipt:${signUpId}`,
        type: "FORM_SUBMISSION_RECEIPT_REQUESTED",
        waitListId,
        payload: { signUpId, waitListId },
      },
    });
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
  }
}

async function persistSignupWithReconciliation(
  db,
  { createData, updateWhere, updateData, waitListId, now },
) {
  const signupId = createData?.id || updateWhere?.id;
  const signupWrite = createData
    ? db.signUp.create({ data: createData })
    : db.signUp.update({ where: updateWhere, data: updateData });
  const [signup] = await db.$transaction([
    signupWrite,
    db.outboxEvent.create({
      data: {
        eventKey: `destination.reconcile:${signupId}`,
        type: "DESTINATION_SYNC_RECONCILE_REQUESTED",
        waitListId,
        availableAt: now,
        payload: { signupId, waitListId },
      },
    }),
  ]);
  return signup;
}

export async function verifyCampaignSignup(db, token, { now = new Date() } = {}) {
  if (typeof token !== "string" || token.length < 32 || token.length > 128) return false;
  const verification = await db.signUpVerification.findUnique({
    where: { tokenHash: tokenDigest(token) },
    select: {
      id: true,
      signUpId: true,
      expiresAt: true,
      usedAt: true,
      signUp: {
        select: {
          id: true,
          waitListId: true,
          ipAddress: true,
          emailNormalized: true,
          qualificationScore: true,
          waitList: { select: { workspaceId: true, kind: true } },
        },
      },
    },
  });
  if (
    !verification ||
    verification.usedAt ||
    verification.expiresAt <= now ||
    !verification.signUp
  ) {
    return false;
  }

  const signup = verification.signUp;
  let shouldQueueReceipt = false;
  if (signup.waitList?.kind === "FORM" && signup.emailNormalized) {
    const config = await getPublishedFormConfig(db, signup.waitListId);
    if (config?.sendRespondentReceipt) {
      shouldQueueReceipt = await hasCustomerEmailSender(db, {
        workspaceId: signup.waitList.workspaceId,
        waitListId: signup.waitListId,
      });
    }
  }

  const nowIso = toSqliteIso(now);
  const receiptKey = `form.receipt:${signup.id}`;
  const statements = [
    {
      sql: `UPDATE "sign_up_verifications"
            SET "usedAt" = ?
            WHERE "id" = ? AND "usedAt" IS NULL AND julianday("expiresAt") > julianday(?)`,
      params: [nowIso, verification.id, nowIso],
    },
    {
      sql: `UPDATE "sign_ups"
            SET "verifiedAt" = ?
            WHERE "id" = ? AND "verifiedAt" IS NULL
              AND EXISTS (SELECT 1 FROM "sign_up_verifications" WHERE "id" = ? AND "usedAt" = ?)`,
      params: [nowIso, verification.signUpId, verification.id, nowIso],
    },
    ...(shouldQueueReceipt
      ? [
          {
            sql: `INSERT INTO "outbox_events"
                    ("id", "eventKey", "type", "payload", "status", "attempts", "availableAt", "createdAt", "waitListId")
                  SELECT ?, ?, 'FORM_SUBMISSION_RECEIPT_REQUESTED', ?, 'PENDING', 0, ?, ?, ?
                  WHERE EXISTS (SELECT 1 FROM "sign_up_verifications" WHERE "id" = ? AND "usedAt" = ?)
                  ON CONFLICT("eventKey") DO NOTHING`,
            params: [
              randomUUID(),
              receiptKey,
              JSON.stringify({ signUpId: signup.id, waitListId: signup.waitListId }),
              nowIso,
              nowIso,
              signup.waitListId,
              verification.id,
              nowIso,
            ],
          },
        ]
      : []),
    {
      sql: `INSERT INTO "outbox_events"
              ("id", "eventKey", "type", "payload", "status", "attempts", "availableAt", "createdAt", "waitListId")
            SELECT ?, ?, 'DESTINATION_SYNC_RECONCILE_REQUESTED', ?, 'PENDING', 0, ?, ?, ?
            WHERE EXISTS (SELECT 1 FROM "sign_up_verifications" WHERE "id" = ? AND "usedAt" = ?)
            ON CONFLICT("eventKey") DO NOTHING`,
      params: [
        randomUUID(),
        `destination.reconcile:${signup.id}`,
        JSON.stringify({ signupId: signup.id, waitListId: signup.waitListId }),
        nowIso,
        nowIso,
        signup.waitListId,
        verification.id,
        nowIso,
      ],
    },
  ];
  const [claimResult] = await runAtomicSqlBatch(db, statements);
  if (claimResult.changes !== 1) return false;

  const { chatUnlocks, analyticsEvents } = await recordVerifiedSignup(db, signup, now);
  await queueVerifiedChatNotifications(db, {
    waitListId: signup.waitListId,
    signUpId: signup.id,
    unlocks: chatUnlocks,
  });
  for (const event of analyticsEvents || []) {
    trackServerEvent(event).catch(() => {});
  }
  return true;
}
