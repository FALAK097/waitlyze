import {
  checkCountryRules,
  checkEmailDomainRules,
  checkFormLifecycle,
  getPublishedFormConfig,
  interpolateRedirectUrl,
  pickCustomFields,
  pickHiddenFields,
  sanitizeCustomFieldAnswers,
  validatePhoneNumber,
} from "@/lib/campaigns/form-rules.mjs";
import { getCampaignPosition } from "@/lib/campaigns/referral-position.mjs";
import { findSignupByEmail } from "@/lib/campaigns/signup-lookup.mjs";
import prisma from "@/lib/prisma";
import { TurnstileMisconfiguredError, verifyTurnstileToken } from "@/lib/security/turnstile.mjs";
import { validateSignupEmail } from "@/utils/server/email-validation.mjs";

async function findLegacyUnnormalizedSignup(waitListId, rawEmail, include = undefined) {
  const trimmed = typeof rawEmail === "string" ? rawEmail.trim() : "";
  if (!trimmed) return null;
  const rows = await prisma.$queryRaw`
    SELECT "id"
    FROM "sign_ups"
    WHERE "waitListId" = ${waitListId}
      AND "emailNormalized" IS NULL
      AND LOWER(TRIM("email")) = LOWER(${trimmed})
    LIMIT 1
  `;
  const id = rows?.[0]?.id;
  if (!id) return null;
  return prisma.signUp.findUnique({
    where: { id },
    ...(include ? { include } : {}),
  });
}

export const duplicateSignupResponse = async (waitListId, email, browserId = "") => {
  const existing =
    (await findSignupByEmail(prisma, waitListId, email, {
      referrals: true,
      referredBy: true,
    })) ??
    (await findLegacyUnnormalizedSignup(waitListId, email, { referrals: true, referredBy: true }));
  if (!existing) return null;
  const rank = await getCampaignPosition(prisma, waitListId, existing.id);
  const referrals = Array.isArray(existing.referrals) ? existing.referrals : [];
  const form = await getPublishedFormConfig(prisma, waitListId);
  const redirectUrl = interpolateRedirectUrl(form, {
    email: existing.email || "",
    phone: existing.phone || "",
  });
  const sameBrowser =
    typeof browserId === "string" && browserId !== "" && existing.uniqueUserId === browserId;
  return Response.json(
    {
      message: "You're already on this list. Here are your current details.",
      signUp: {
        id: existing.id,
        email: existing.email,
        waitListId: existing.waitListId,
        rank,
        verified: !!existing.verifiedAt,
        outcome: "returning",
        referralCount: referrals.length,
        ...(sameBrowser ? { referralCode: existing.referralCode } : {}),
        ...(redirectUrl ? { redirectUrl } : {}),
      },
    },
    { status: 200 },
  );
};

const checkIfRequestIsValid = async (body, context = {}) => {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    typeof body.waitListId !== "string" ||
    !body.waitListId ||
    body.waitListId.length > 128 ||
    typeof body.hypeSession !== "string" ||
    !body.hypeSession.trim() ||
    body.hypeSession.length > 256
  ) {
    return Response.json(
      { message: "A valid project and browser identifier are required." },
      { status: 400 },
    );
  }
  if (body.email !== undefined && body.email !== null && typeof body.email !== "string") {
    return Response.json({ message: "Enter a valid email address." }, { status: 400 });
  }

  const isValidWaitList = await prisma.waitList.findUnique({
    where: {
      id: body.waitListId,
      status: "PUBLISHED",
    },
    include: {
      customDomain: {
        select: { hostname: true, status: true },
      },
    },
  });
  if (!isValidWaitList) {
    return Response.json(
      {
        message: "Invalid WaitList ID",
      },
      { status: 400 },
    );
  }

  const form = await getPublishedFormConfig(prisma, body.waitListId);
  const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
  const policy =
    form?.submissionPolicy ||
    (isValidWaitList.submissionPolicy === "ANONYMOUS_ALLOWED"
      ? "anonymous"
      : isValidWaitList.submissionPolicy === "ALLOW_MULTIPLE"
        ? "allow_multiple"
        : "unique_email");
  const emailOptional =
    policy === "anonymous" || form?.collectEmail === false || form?.requireEmail === false;

  if (!rawEmail && !emailOptional) {
    return Response.json({ message: "Email is required" }, { status: 400 });
  }
  if (rawEmail) {
    const emailError = validateSignupEmail(rawEmail);
    if (emailError) {
      return Response.json({ message: emailError }, { status: 400 });
    }
  }

  if (form) {
    const activeCount = await prisma.signUp.count({
      where: { waitListId: body.waitListId, submissionStatus: { not: "PARTIAL" } },
    });
    const lifecycle = checkFormLifecycle(form, activeCount);
    if (!lifecycle.open) {
      return Response.json(
        {
          message: lifecycle.closedBody,
          code: "FORM_CLOSED",
          heading: lifecycle.closedHeading,
          body: lifecycle.closedBody,
        },
        { status: 403 },
      );
    }

    if (rawEmail) {
      const domainError = checkEmailDomainRules(form, rawEmail);
      if (domainError) return Response.json({ message: domainError }, { status: 400 });
    }
    const countryError = checkCountryRules(form, context.country);
    if (countryError) return Response.json({ message: countryError }, { status: 400 });
    const phoneError = validatePhoneNumber(body.phone, form);
    if (phoneError) return Response.json({ message: phoneError }, { status: 400 });
    const hiddenFields = pickHiddenFields(body, form);
    const fields = sanitizeCustomFieldAnswers(form, pickCustomFields(body), { hiddenFields });
    if (fields.error) return Response.json({ message: fields.error }, { status: 400 });
    if (form.requireTurnstile) {
      if (typeof body.turnstileToken !== "string" || !body.turnstileToken) {
        return Response.json(
          { message: "Complete the verification challenge and try again." },
          { status: 400 },
        );
      }
      let verified = false;
      const allowedHostnames =
        isValidWaitList.customDomain?.status === "ACTIVE" && isValidWaitList.customDomain.hostname
          ? [isValidWaitList.customDomain.hostname]
          : [];
      try {
        verified = await verifyTurnstileToken(body.turnstileToken, {
          ip: context.ip,
          allowedHostnames,
        });
      } catch (error) {
        if (error instanceof TurnstileMisconfiguredError) {
          console.error("Turnstile misconfigured for project", body.waitListId);
          return Response.json(
            { message: "Submissions are temporarily unavailable. Please try again later." },
            { status: 500 },
          );
        }
        throw error;
      }
      if (!verified) {
        return Response.json(
          { message: "Verification challenge failed. Please try again." },
          { status: 400 },
        );
      }
    }
  }
  return { form, waitlist: isValidWaitList, policy };
};

export const validateRequest = async (body, context = {}) => {
  const checked = await checkIfRequestIsValid(body, context);
  if (checked instanceof Response) return checked;

  const { form, waitlist, policy } = checked || {};
  const effectivePolicy =
    policy ||
    form?.submissionPolicy ||
    (waitlist?.submissionPolicy === "ALLOW_MULTIPLE"
      ? "allow_multiple"
      : waitlist?.submissionPolicy === "ANONYMOUS_ALLOWED"
        ? "anonymous"
        : "unique_email");

  if (effectivePolicy !== "unique_email") return undefined;

  const normalizedEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!normalizedEmail) return undefined;

  const existing = await findSignupByEmail(prisma, body.waitListId, body.email);
  const legacy = existing ?? (await findLegacyUnnormalizedSignup(body.waitListId, body.email));
  if (
    legacy &&
    !(
      existing &&
      legacy.uniqueUserId === body.hypeSession &&
      (legacy.emailNormalized ?? legacy.email.trim().toLowerCase()) === normalizedEmail
    )
  ) {
    return duplicateSignupResponse(body.waitListId, body.email, body.hypeSession);
  }
};
