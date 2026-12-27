import { NextResponse } from "next/server";

import { WorkspacePlanError } from "@/lib/billing/plans.mjs";
import {
  getPublishedFormConfig,
  pickCustomFields,
  pickHiddenFields,
} from "@/lib/campaigns/form-rules.mjs";
import {
  DuplicateSignupError,
  FormClosedError,
  FraudLimitError,
  InvalidCampaignError,
} from "@/lib/campaigns/signups.mjs";
import { TurnstileVerificationError } from "@/lib/campaigns/turnstile.mjs";
import { scheduleVerificationDispatch } from "@/lib/email/dispatch-now.mjs";
import { CustomerSenderNotConnectedError } from "@/lib/email/sender-resolution.mjs";
import { fingerprintSignupDevice } from "@/lib/fraud/gates.mjs";
import { ensureImpressionForSignup } from "@/lib/impressions/record-impression.mjs";
import { captureServerException } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma";
import { summarizeSignupRewards } from "@/lib/referrals/rewards.mjs";
import { consumePublicBudget, PublicRateLimitError } from "@/lib/security/public-rate-limit.mjs";
import { createSignUp } from "@/services/sign-up";
import { pickAttribution } from "@/utils/server/attribution.mjs";
import { getDeviceInfo } from "@/utils/server/device";
import { getGeoInfo, getIpAddress, getTimeZone } from "@/utils/server/geo";
import { duplicateSignupResponse, validateRequest } from "@/utils/server/validations/sign-up";

const legacySignupResponse = (signUp, { includeReferralCode = false } = {}) => {
  // This endpoint is public. Keep the legacy fields needed by its browser
  // clients, and never serialize operational or location data from the DB row.
  const response = {
    id: signUp.id,
    email: signUp.email,
    uniqueUserId: signUp.uniqueUserId,
    waitListId: signUp.waitListId,
    rank: signUp.rank,
    verified: !!signUp.verifiedAt,
    outcome: signUp.signupOutcome || "created",
    // Fraud-suppressed submissions keep the normal success shape, but must
    // never become client-side conversion events.
    conversionEligible: signUp.signupOutcome === "created" && signUp.silent !== true,
    calculations: Object.fromEntries(
      (Array.isArray(signUp.customFields) ? signUp.customFields : [])
        .filter((entry) => entry.type === "calculated" && entry.id?.startsWith("calc."))
        .map((entry) => [entry.id.slice(5), entry.value]),
    ),
    referralCount: Array.isArray(signUp.referrals) ? signUp.referrals.length : 0,
    submissionStatus: signUp.submissionStatus || "COMPLETED",
    qualificationScore: signUp.qualificationScore ?? 0,
    tags: Array.isArray(signUp.tags) ? signUp.tags : [],
    endingId: signUp.endingId || null,
    ...(signUp.endingScreen ? { endingScreen: signUp.endingScreen } : {}),
  };
  if (includeReferralCode) response.referralCode = signUp.referralCode;
  // Rewards progress rides along for the cockpit ("X more to unlock").
  // displayRank applies the founder's position inflation; rank stays raw.
  const summary = signUp.rewardSummary;
  if (summary && typeof summary === "object") {
    response.points = summary.points ?? 0;
    response.displayRank = summary.displayPosition ?? signUp.rank ?? null;
    response.nextReward = summary.nextReward ?? null;
    response.unlockedRewards = summary.unlockedRewards ?? [];
    response.spotsToAdvance = summary.spotsToAdvance ?? 0;
    response.hideCounts = summary.hideCounts === true;
    response.showPoints = summary.showPoints !== false;
    response.showProgress = summary.showProgress !== false;
    if (signUp.totalSignups !== undefined) {
      response.totalSignups = response.hideCounts ? null : signUp.totalSignups;
    }
  }
  // Server-vetted post-signup redirect. Only present when the founder
  // configured one that passes the allowlist - the browser navigates here and
  // nowhere else, so this can never become an open redirect.
  if (typeof signUp.redirectUrl === "string" && signUp.redirectUrl)
    response.redirectUrl = signUp.redirectUrl;
  return response;
};

export const GET = async (req) => {
  const signUpId = req.nextUrl.searchParams.get("signUpId");
  if (!signUpId || signUpId.length > 128) {
    return NextResponse.json({ message: "Sign up ID is required" }, { status: 400 });
  }

  try {
    await consumePublicBudget(prisma, {
      kind: "status",
      campaignId: "lookup",
      headers: req.headers,
    });
  } catch (error) {
    if (error instanceof PublicRateLimitError) {
      return NextResponse.json(
        { message: error.message, error: error.message },
        { status: error.status, headers: { "Retry-After": error.status === 429 ? "3600" : "60" } },
      );
    }
    throw error;
  }

  const signUp = await prisma.signUp.findUnique({
    where: { id: signUpId, waitList: { status: "PUBLISHED" } },
    select: { id: true, waitListId: true, points: true },
  });

  if (!signUp) {
    return NextResponse.json({ message: "Sign up not found" }, { status: 404 });
  }

  const [rewardSummary, totalSignups] = await Promise.all([
    summarizeSignupRewards(prisma, signUp.waitListId, signUp),
    prisma.signUp.count({
      where: { waitListId: signUp.waitListId, submissionStatus: { not: "PARTIAL" } },
    }),
  ]);
  const hideCounts = !rewardSummary?.available || Boolean(rewardSummary.hideCounts);
  const rank = hideCounts ? null : (rewardSummary.position ?? null);
  const { available: _available, ...publicSummary } = rewardSummary || {};
  const sanitizedSummary = hideCounts
    ? { ...publicSummary, position: null, displayPosition: null, totalSignups: null }
    : { ...publicSummary, totalSignups };
  return NextResponse.json(
    {
      signUp: {
        ...signUp,
        rank,
        totalSignups: hideCounts ? null : totalSignups,
        rewardSummary: sanitizedSummary,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
};

export const POST = async (req) => {
  let body;
  try {
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
    }
    if (!body || typeof body !== "object") {
      return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
    }
    if (
      typeof body?.waitListId !== "string" ||
      !body.waitListId ||
      body.waitListId.length > 128 ||
      (body.email !== undefined &&
        body.email !== null &&
        (typeof body.email !== "string" || body.email.length > 320))
    )
      return NextResponse.json({ message: "A valid project ID is required." }, { status: 400 });
    await consumePublicBudget(prisma, {
      kind: "signup",
      campaignId: body.waitListId,
      headers: req.headers,
      email: typeof body.email === "string" ? body.email : undefined,
    });
    const { device, deviceType } = await getDeviceInfo();
    const ip = getIpAddress(req);
    const geo = getGeoInfo(req);

    // Cheap shape checks run before validateRequest so malformed values
    // (including oversized tokens) never reach external verification.
    if (body.marketingConsent !== undefined && typeof body.marketingConsent !== "boolean") {
      return NextResponse.json({ message: "Marketing consent must be a boolean" }, { status: 400 });
    }
    if (body.phone !== undefined && (typeof body.phone !== "string" || body.phone.length > 32)) {
      return NextResponse.json({ message: "Phone number is too long." }, { status: 400 });
    }
    if (
      body.turnstileToken !== undefined &&
      (typeof body.turnstileToken !== "string" || body.turnstileToken.length > 2048)
    ) {
      return NextResponse.json(
        { message: "Verification challenge failed. Please try again." },
        { status: 400 },
      );
    }
    const validator = await validateRequest(body, { country: geo?.country, ip });
    if (validator) return validator;

    // validateRequest just verified the Turnstile token when the published
    // form requires it, so record how this signup was protected downstream.
    const formConfig = await getPublishedFormConfig(prisma, body.waitListId).catch(() => null);
    const turnstileVerified = formConfig?.requireTurnstile === true;

    const hypeSession = body.hypeSession;

    if (!hypeSession) {
      return NextResponse.json({ message: "Unique User ID is required" }, { status: 400 });
    }

    const impression = await ensureImpressionForSignup(prisma, {
      waitListId: body.waitListId,
      uniqueUserId: hypeSession,
      device,
      deviceType,
      ipAddress: ip,
      geo,
      attribution: pickAttribution(body),
    }).catch(() => null);

    let data = {
      uniqueUserId: hypeSession,
      email: typeof body.email === "string" ? body.email : "",
      marketingConsent: body.marketingConsent === true,
      visitId:
        typeof body.visitId === "string" && /^[a-f0-9-]{36}$/.test(body.visitId)
          ? body.visitId
          : undefined,
      visitRevision:
        Number.isInteger(body.visitRevision) && body.visitRevision > 0
          ? body.visitRevision
          : undefined,
      offerEdit: true,
      signupProtection: turnstileVerified ? "turnstile" : "none",
      device,
      deviceType,
      deviceFingerprint: fingerprintSignupDevice({
        uniqueUserId: hypeSession,
        userAgent: req.headers.get("user-agent"),
        device,
      }),
      waitListId: body.waitListId,
      ipAddress: ip,
      impressionId: impression?.id,
      phone: typeof body.phone === "string" ? body.phone.slice(0, 32) : undefined,
      customFields: pickCustomFields(body),
      hiddenFields: pickHiddenFields(body, formConfig),
      ...(typeof body.resumeToken === "string"
        ? { resumeToken: body.resumeToken.slice(0, 128) }
        : {}),
      ...pickAttribution(body),
    };

    if (geo && (geo.city || geo.country || geo.timezone)) {
      const timezone = getTimeZone(geo.city, geo.country, geo.timezone);
      data = {
        ...data,
        city: geo.city,
        country: geo.country,
        latitude: geo.latitude?.toString(),
        longitude: geo.longitude?.toString(),
        timezone,
      };
    }

    const signUp = await createSignUp(data, body?.referralId);
    if (signUp.verificationEventKey) scheduleVerificationDispatch(signUp.verificationEventKey);
    const totalSignups = await prisma.signUp
      .count({ where: { waitListId: body.waitListId, submissionStatus: { not: "PARTIAL" } } })
      .catch(() => null);
    return NextResponse.json({
      message: "Signed up successfully",
      ...(signUp.editToken ? { editToken: signUp.editToken, editUntil: signUp.editUntil } : {}),
      signUp: legacySignupResponse({ ...signUp, totalSignups }, { includeReferralCode: true }),
    });
  } catch (error) {
    if (String(error).includes("CHOICE_FULL"))
      return NextResponse.json(
        {
          code: "CHOICE_FULL",
          message: "That choice just filled up. Choose another option to continue.",
        },
        { status: 409 },
      );
    if (error instanceof FormClosedError)
      return NextResponse.json(
        {
          message: error.body,
          code: error.code,
          heading: error.heading,
          body: error.body,
        },
        { status: error.status },
      );
    if (error instanceof WorkspacePlanError)
      return NextResponse.json(
        { message: error.message, error: error.message, code: error.code, feature: error.feature },
        { status: error.status },
      );
    if (
      error instanceof CustomerSenderNotConnectedError ||
      error?.code === "SENDER_NEEDS_ATTENTION"
    )
      return NextResponse.json(
        {
          message: "This waitlist is temporarily unable to send confirmation email.",
          error: "CUSTOMER_SENDER_NOT_CONNECTED",
        },
        { status: 503 },
      );
    if (error instanceof TurnstileVerificationError)
      return NextResponse.json(
        { message: "Complete the security check and try again." },
        { status: 403 },
      );
    if (error instanceof PublicRateLimitError)
      return NextResponse.json(
        { message: error.message, error: error.message },
        { status: error.status, headers: { "Retry-After": error.status === 429 ? "3600" : "60" } },
      );
    // Fraud IP-velocity gate: explicit 429 (fail-closed on clear abuse).
    // Fingerprint-velocity goes silent instead - the success shape above -
    // so suspected bots get no tuning signal.
    if (error instanceof FraudLimitError) {
      return NextResponse.json(
        { message: error.message, error: error.message },
        { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds ?? 3600) } },
      );
    }
    if (error instanceof DuplicateSignupError) {
      // Race path: the row committed between the pre-DB duplicate check and
      // the insert. Resolve like the validator does - position + link, 200.
      const resolved = await duplicateSignupResponse(
        body.waitListId,
        body.email,
        body?.hypeSession,
      ).catch(() => null);
      if (resolved) return resolved;
      return NextResponse.json({ message: error.message }, { status: 403 });
    }
    if (error instanceof InvalidCampaignError) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
    if (error instanceof TypeError) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
    console.error("Error in sign up route", error);
    await captureServerException(error, {
      service: "api",
      route: "/api/v1/sign_up",
      source: "handled-route",
    });
    return NextResponse.json({ message: "Failed to sign up" }, { status: 500 });
  }
};
