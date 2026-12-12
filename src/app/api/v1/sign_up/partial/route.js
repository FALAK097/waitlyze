import { createHash } from "node:crypto";

import { NextResponse } from "next/server";

import { reserveSignupVisibilitySlots } from "@/lib/billing/audience-visibility.mjs";
import { getWorkspaceEntitlements } from "@/lib/billing/plans.mjs";
import {
  getPublishedFormConfig,
  evaluateFormLogic,
  pickCustomFields,
  pickHiddenFields,
} from "@/lib/campaigns/form-rules.mjs";
import { normalizeSignupEmail } from "@/lib/normalize-email.mjs";
import prisma from "@/lib/prisma";
import { consumePublicBudget, PublicRateLimitError } from "@/lib/security/public-rate-limit.mjs";

const tokenDigest = (token) => createHash("sha256").update(token).digest("hex");

export async function POST(req) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
    }
    const waitListId = typeof body.waitListId === "string" ? body.waitListId.trim() : "";
    const uniqueUserId = typeof body.hypeSession === "string" ? body.hypeSession.trim() : "";
    const resumeToken = typeof body.resumeToken === "string" ? body.resumeToken.trim() : "";
    if (!waitListId || !uniqueUserId || resumeToken.length < 16 || resumeToken.length > 128) {
      return NextResponse.json({ message: "Invalid partial submission payload." }, { status: 400 });
    }

    await consumePublicBudget(prisma, {
      kind: "signup",
      campaignId: waitListId,
      headers: req.headers,
      email: typeof body.email === "string" && body.email.length <= 320 ? body.email : undefined,
    });

    const waitlist = await prisma.waitList.findUnique({
      where: { id: waitListId, status: "PUBLISHED" },
      select: { id: true, workspaceId: true },
    });
    if (!waitlist) {
      return NextResponse.json({ message: "Project not found." }, { status: 404 });
    }

    const [entitlements, formConfig] = await Promise.all([
      getWorkspaceEntitlements(prisma, waitlist.workspaceId),
      getPublishedFormConfig(prisma, waitListId),
    ]);

    if (!entitlements.partialSubmissions || !formConfig?.enablePartialSubmissions) {
      return NextResponse.json({ saved: false }, { status: 200 });
    }

    const digest = tokenDigest(resumeToken);
    const rawEmail = typeof body.email === "string" ? body.email.trim().slice(0, 320) : "";
    const normalizedEmail = rawEmail ? normalizeSignupEmail(rawEmail) : null;
    const raw = pickCustomFields(body) || [];
    const hiddenFields = pickHiddenFields(body, formConfig);

    const { hiddenFieldIds } = evaluateFormLogic(formConfig, raw, hiddenFields);
    const allowed = new Set(
      formConfig.customFields
        .filter(
          (field) => !hiddenFieldIds.has(field.id) && !["hidden", "statement"].includes(field.type),
        )
        .map((field) => field.id),
    );
    const answers = raw.filter((entry) => allowed.has(entry.id));
    const existing = await prisma.signUp.findFirst({
      where: { waitListId, resumeTokenHash: digest, submissionStatus: "PARTIAL" },
      select: { id: true },
    });

    if (existing) {
      await prisma.signUp.update({
        where: { id: existing.id },
        data: {
          email: rawEmail,
          emailNormalized: normalizedEmail,
          customFields: answers,
          hiddenFields: Object.keys(hiddenFields).length ? hiddenFields : null,
        },
      });
      return NextResponse.json({ saved: true, id: existing.id });
    }

    const freeAudienceVisible =
      (await reserveSignupVisibilitySlots(prisma, waitlist.workspaceId, 1)) > 0;
    const created = await prisma.signUp.create({
      data: {
        waitListId,
        uniqueUserId,
        email: rawEmail,
        emailNormalized: normalizedEmail,
        dedupeKey: null,
        submissionStatus: "PARTIAL",
        resumeTokenHash: digest,
        freeAudienceVisible,
        customFields: answers,
        hiddenFields: Object.keys(hiddenFields).length ? hiddenFields : null,
      },
      select: { id: true },
    });

    return NextResponse.json({ saved: true, id: created.id }, { status: 201 });
  } catch (error) {
    if (error instanceof PublicRateLimitError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    return NextResponse.json({ message: "Could not save draft." }, { status: 500 });
  }
}
