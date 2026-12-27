import { createHash } from "node:crypto";

import { NextResponse } from "next/server";

import { reserveSignupVisibilitySlots } from "@/lib/billing/audience-visibility.mjs";
import { getWorkspaceEntitlements } from "@/lib/billing/plans.mjs";
import {
  getPublishedFormConfig,
  checkFormLifecycle,
  evaluateFormLogic,
  pickCustomFields,
  pickHiddenFields,
  sanitizeCustomFieldAnswers,
} from "@/lib/campaigns/form-rules.mjs";
import { privateKey, draftLifetime } from "@/lib/forms/access.mjs";
import { normalizeSignature } from "@/lib/forms/signature.mjs";
import { encryptIntegrationSecret } from "@/lib/integrations/secrets.mjs";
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
    if (
      !waitListId ||
      !uniqueUserId ||
      uniqueUserId.length > 128 ||
      resumeToken.length < 16 ||
      resumeToken.length > 128
    ) {
      return NextResponse.json({ message: "Invalid partial submission payload." }, { status: 400 });
    }

    await consumePublicBudget(prisma, {
      kind: "draft",
      campaignId: waitListId,
      headers: req.headers,
      email:
        body.share === true &&
        body.reminder === true &&
        body.discard !== true &&
        typeof body.email === "string" &&
        body.email.length <= 320
          ? body.email
          : undefined,
    });

    const waitlist = await prisma.waitList.findUnique({
      where: { id: waitListId, kind: "FORM", status: "PUBLISHED" },
      select: { id: true, workspaceId: true, kind: true, publishedRevision: true },
    });
    if (!waitlist) {
      return NextResponse.json({ message: "Project not found." }, { status: 404 });
    }

    if (body.discard === true) {
      await prisma.signUp.deleteMany({
        where: {
          waitListId,
          submissionStatus: "PARTIAL",
          resumeTokenHash: tokenDigest(resumeToken),
        },
      });
      return NextResponse.json({ discarded: true });
    }
    const [entitlements, formConfig] = await Promise.all([
      getWorkspaceEntitlements(prisma, waitlist.workspaceId),
      getPublishedFormConfig(prisma, waitListId),
    ]);

    if (!entitlements.partialSubmissions || !formConfig?.enablePartialSubmissions) {
      return NextResponse.json({ saved: false }, { status: 200 });
    }

    const count = await prisma.signUp.count({
      where: { waitListId, canceledAt: null, submissionStatus: { not: "PARTIAL" } },
    });
    if (!checkFormLifecycle(formConfig, count).open)
      return NextResponse.json({ message: "This form is closed." }, { status: 409 });
    const digest = tokenDigest(resumeToken);
    const rawEmail =
      formConfig.submissionPolicy !== "anonymous" &&
      formConfig.collectEmail !== false &&
      typeof body.email === "string"
        ? body.email.trim().slice(0, 320)
        : "";
    const normalizedEmail = rawEmail ? normalizeSignupEmail(rawEmail) : null;
    if (JSON.stringify(body).length > 128000 || body.customFields?.length > 60)
      return NextResponse.json({ message: "Draft too large." }, { status: 413 });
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
    const answers = [];
    let cells = 0;
    for (const { id, value } of raw) {
      if (!allowed.has(id) || value === "" || value == null) continue;
      const {
        type,
        label,
        group,
        options: choices,
      } = formConfig.customFields.find((f) => f.id === id);
      const invalid = () =>
        NextResponse.json({ message: "Check the draft answers." }, { status: 400 });
      if (type === "signature") {
        const signature = normalizeSignature(value, { partial: true });
        if (!signature) return invalid();
        answers.push({ id, type, label, value: signature.name, parts: signature });
        continue;
      }
      if (type === "matrix") {
        const field = formConfig.customFields.find((f) => f.id === id);
        const checked = sanitizeCustomFieldAnswers(
          { customFields: [{ ...field, required: false }] },
          [{ id, value }],
        );
        if (checked.error) return invalid();
        answers.push(...checked.answers);
        continue;
      }
      if (type === "group") {
        if (!Array.isArray(value) || value.length > group.maxRows) return invalid();
        cells += value.length * group.columns.length;
        const ids = new Set();
        for (const row of value) {
          if (
            typeof row?.id !== "string" ||
            !/^[a-z0-9-]{1,64}$/i.test(row.id) ||
            ids.has(row.id) ||
            !row.values ||
            typeof row.values !== "object" ||
            Array.isArray(row.values) ||
            Object.entries(row.values).some(
              ([key, v]) =>
                !group.columns.some((c) => c.id === key) || typeof v !== "string" || v.length > 240,
            )
          )
            return invalid();
          ids.add(row.id);
        }
        if (cells > 240) return invalid();
        answers.push({ id, type, label, value, columns: group.columns });
        continue;
      }
      if (type === "file") {
        const field = formConfig.customFields.find((f) => f.id === id);
        const checked = sanitizeCustomFieldAnswers(
          { customFields: [{ ...field, required: false }] },
          [{ id, value }],
          { waitListId },
        );
        if (checked.error) return invalid();
        answers.push(...checked.answers);
        continue;
      }
      if (type === "multiselect" || type === "ranking") {
        if (!Array.isArray(value) || value.some((v) => typeof v !== "string")) return invalid();
        if (
          type === "ranking" &&
          (new Set(value).size !== value.length || value.some((v) => !choices.includes(v)))
        )
          return invalid();
      } else if (["address", "daterange"].includes(type)) {
        if (
          typeof value !== "object" ||
          Array.isArray(value) ||
          Object.values(value).some((v) => typeof v !== "string")
        )
          return invalid();
      } else if (typeof value !== "string") return invalid();
      answers.push({
        id,
        type,
        label,
        value: ["consent", "checkbox"].includes(type) ? (value === "true" ? "yes" : "no") : value,
      });
    }
    const existing = await prisma.signUp.findFirst({
      where: { waitListId, resumeTokenHash: digest, submissionStatus: "PARTIAL" },
      select: { id: true, email: true, draftState: true, draftExpiresAt: true },
    });
    const shared = resumeToken.startsWith("draft.");
    const explicit = body.share === true && waitlist.kind === "FORM";
    if (
      (shared && !existing) ||
      (existing &&
        ((existing.draftExpiresAt && existing.draftExpiresAt <= new Date()) ||
          (existing.draftState?.revision &&
            existing.draftState.revision !== waitlist.publishedRevision)))
    )
      return NextResponse.json(
        { message: "Draft expired or the form changed. Start a new response." },
        { status: 409 },
      );
    const token = explicit ? privateKey("draft") : resumeToken;
    const reminder = explicit
      ? body.reminder === true
      : Boolean(existing?.draftState?.reminder && existing.email === rawEmail);
    if (
      reminder &&
      (!rawEmail ||
        !/^\S+@\S+\.\S+$/.test(rawEmail) ||
        formConfig.submissionPolicy === "anonymous" ||
        formConfig.collectEmail === false)
    )
      return NextResponse.json(
        { message: "Enter your email before requesting a reminder." },
        { status: 400 },
      );
    let encrypted;
    if (explicit && reminder) {
      try {
        encrypted = encryptIntegrationSecret(JSON.stringify({ token, to: rawEmail }));
      } catch {
        return NextResponse.json(
          { message: "Reminders unavailable. Save without a reminder." },
          { status: 503 },
        );
      }
    }
    const expires = existing?.draftExpiresAt || new Date(Date.now() + draftLifetime);
    let visitRevision = waitlist.publishedRevision;
    const candidateVisitRev = body.visitRevision ?? existing?.draftState?.visitRevision;
    if (
      Number.isInteger(candidateVisitRev) &&
      candidateVisitRev > 0 &&
      candidateVisitRev !== waitlist.publishedRevision
    ) {
      const storedRev = await prisma.waitListPublicationRevision.findUnique({
        where: { waitListId_revision: { waitListId, revision: candidateVisitRev } },
        select: { revision: true },
      });
      if (storedRev) visitRevision = storedRev.revision;
    }
    const data = {
      email: rawEmail,
      emailNormalized: normalizedEmail,
      customFields: answers.map((answer) => ({
        ...answer,
        sourceRevision: formConfig.publicationRevision,
      })),
      hiddenFields,
      phone: typeof body.phone === "string" ? body.phone.slice(0, 40) : null,
      resumeTokenHash: tokenDigest(token),
      draftExpiresAt: expires,
      draftState: {
        visitId:
          existing?.draftState?.visitId ||
          (typeof body.visitId === "string" && /^[a-f0-9-]{36}$/.test(body.visitId)
            ? body.visitId
            : null),
        visitRevision,
        revision: waitlist.publishedRevision,
        step: Math.max(0, Math.min(60, Number.parseInt(body.step, 10) || 0)),
        reminder,
      },
    };
    if (data.draftState.visitId)
      data.flowHash = tokenDigest(waitListId + ":" + visitRevision + ":" + data.draftState.visitId);
    let id = existing?.id;
    if (existing) {
      const updated = await prisma.signUp.updateMany({
        where: { id, submissionStatus: "PARTIAL", resumeTokenHash: digest },
        data,
      });
      if (!updated.count)
        return NextResponse.json({ message: "This draft changed." }, { status: 409 });
    } else {
      const freeAudienceVisible =
        (await reserveSignupVisibilitySlots(prisma, waitlist.workspaceId, 1)) > 0;
      const created = await prisma.signUp.create({
        data: {
          ...data,
          waitListId,
          uniqueUserId,
          freeAudienceVisible,
          submissionStatus: "PARTIAL",
        },
        select: { id: true },
      });
      id = created.id;
    }
    if (encrypted) {
      try {
        await prisma.outboxEvent.create({
          data: {
            waitListId,
            type: "DRAFT_REMINDER",
            eventKey: "draft:" + data.resumeTokenHash,
            availableAt: new Date(Date.now() + 86400000),
            payload: { id, encrypted },
          },
        });
      } catch {
        await prisma.signUp.updateMany({
          where: { id, resumeTokenHash: data.resumeTokenHash },
          data: { draftState: { ...data.draftState, reminder: false } },
        });
        return NextResponse.json(
          {
            saved: true,
            id,
            expires,
            token,
            reminder: false,
            warning: "Draft saved. We couldn’t schedule a reminder.",
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
    }
    return NextResponse.json(
      { saved: true, id, expires, reminder, ...(explicit ? { token } : {}) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof PublicRateLimitError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    return NextResponse.json({ message: "Could not save draft." }, { status: 500 });
  }
}
