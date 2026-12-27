import { NextResponse } from "next/server";

import {
  checkFormLifecycle,
  getPublishedFormConfig,
  sanitizeCustomFieldAnswers,
} from "@/lib/campaigns/form-rules.mjs";
import { answerMap, digest, editableFields } from "@/lib/forms/access.mjs";
import { capacityConflict, fullChoices } from "@/lib/forms/availability.mjs";
import prisma from "@/lib/prisma";
import { consumePublicBudget, PublicRateLimitError } from "@/lib/security/public-rate-limit.mjs";
import { enqueueWebhookEvent } from "@/lib/webhooks/delivery.mjs";
const json = (data, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const unavailable = () =>
  json({ message: "This link has expired or is no longer available." }, 410);
export async function POST(request) {
  const body = await request.json().catch(() => null);
  const { waitListId, token, operation } = body || {};
  if (
    typeof token !== "string" ||
    !/^(draft|edit)\.[a-f0-9]{64}$/.test(token) ||
    typeof waitListId !== "string" ||
    waitListId.length > 128
  )
    return unavailable();
  try {
    await consumePublicBudget(prisma, {
      kind: "draft",
      campaignId: waitListId,
      headers: request.headers,
    });
  } catch (error) {
    if (error instanceof PublicRateLimitError)
      return json({ message: error.message }, error.status);
    throw error;
  }
  const draft = token.startsWith("draft.");
  const now = new Date();
  const where = {
    waitListId,
    waitList: { kind: "FORM", status: "PUBLISHED" },
    ...(draft
      ? { resumeTokenHash: digest(token), submissionStatus: "PARTIAL", draftExpiresAt: { gt: now } }
      : {
          canceledAt: null,
          review: { isNot: { state: "Approved" } },
          editHash: digest(token),
          editUntil: { gt: now },
          submissionStatus: { in: ["COMPLETED", "QUALIFIED", "DISQUALIFIED"] },
        }),
  };
  const row = await prisma.signUp.findFirst({
    where,
    select: {
      id: true,
      customFields: true,
      hiddenFields: true,
      tags: true,
      draftState: true,
      draftExpiresAt: true,
      email: true,
      phone: true,
      editPolicy: true,
      editUntil: true,
      editRevision: true,
      editHistory: true,
      waitList: { select: { publishedRevision: true } },
    },
  });
  if (!row) return unavailable();
  if (operation === "discard" && draft) {
    await prisma.signUp.deleteMany({ where });
    return json({ discarded: true });
  }
  const form = await getPublishedFormConfig(prisma, waitListId);
  if (!form) return unavailable();
  const revision = row.waitList.publishedRevision;
  const answers = answerMap(row.customFields);
  if (draft) {
    const count = await prisma.signUp.count({
      where: { waitListId, canceledAt: null, submissionStatus: { not: "PARTIAL" } },
    });
    if (!form.enablePartialSubmissions || !checkFormLifecycle(form, count, now).open)
      return unavailable();
    if (row.draftState?.revision !== revision)
      return json(
        {
          message: "This form changed. Keep a copy of your earlier answers before starting again.",
          previous: row.customFields,
        },
        409,
      );
    return json({
      answers,
      hiddenFields: row.hiddenFields,
      email: row.email,
      phone: row.phone,
      visitId: row.draftState.visitId,
      step: row.draftState.step,
      expires: row.draftExpiresAt,
      reminder: row.draftState.reminder,
    });
  }
  if (
    !form.editHours ||
    !row.editPolicy ||
    row.editPolicy.revision !== revision ||
    row.editRevision >= 50
  )
    return unavailable();
  const fields = editableFields(form).filter((f) => row.editPolicy.ids.includes(f.id));
  if (!fields.length) return unavailable();
  if (operation !== "correct")
    return json({
      full: await fullChoices(prisma, waitListId, { customFields: fields }, row.id),
      ids: fields.map((f) => f.id),
      revision: row.editRevision,
      expires: row.editUntil,
      answers: Object.fromEntries(fields.map((f) => [f.id, answers[f.id] ?? null])),
    });
  const conflict = () =>
    json({ message: "This response changed. Reopen your link to review the latest answers." }, 409);
  if (body.revision !== row.editRevision) return conflict();
  if (
    !body.answers ||
    typeof body.answers !== "object" ||
    JSON.stringify(body.answers).length > 128000
  )
    return json({ message: "Check your answers." }, 400);
  const merged = form.customFields
    .filter(
      ({ id }) =>
        Object.hasOwn(answers, id) || (fields.some((f) => f.id === id) && body.answers[id] != null),
    )
    .map(({ id }) => ({
      id,
      value:
        fields.some((f) => f.id === id) && Object.hasOwn(body.answers, id)
          ? body.answers[id]
          : answers[id],
    }));
  const result = sanitizeCustomFieldAnswers(form, merged, {
    hiddenFields: row.hiddenFields || {},
    previousAnswers: answers,
  });
  if (result.error) return json({ message: result.error, errorFieldId: result.errorFieldId }, 400);
  const next = answerMap(result.answers);
  const changes = form.customFields.filter(
    (f) => JSON.stringify(next[f.id] ?? "") !== JSON.stringify(answers[f.id] ?? ""),
  );
  if (changes.some((f) => !fields.some((field) => field.id === f.id) && answers[f.id] != null))
    return json(
      { message: "This change would remove a protected answer. Contact the form owner." },
      400,
    );
  if (!changes.length) return json({ message: "No answers changed." }, 400);
  const history = {
    revision: row.editRevision + 1,
    at: now.toISOString(),
    fields: changes.map((f) => f.label),
    ids: changes.map((f) => f.id),
  };
  const { logic } = result;
  const updated = await prisma.signUp
    .updateMany({
      where: {
        ...where,
        id: row.id,
        editRevision: row.editRevision,
        waitList: { kind: "FORM", status: "PUBLISHED", publishedRevision: revision },
      },
      data: {
        customFields: result.answers,
        qualificationScore: logic.bonusPoints,
        tags: row.tags?.includes("overflow-waitlist")
          ? [...new Set([...logic.tags, "overflow-waitlist"])]
          : logic.tags,
        endingId: logic.endingId,
        submissionStatus: (() => {
          const formLogicRules = Array.isArray(form?.logicRules) ? form.logicRules : [];
          const hasDisqualifyRule = formLogicRules.some((r) => r?.action === "disqualify");
          const hasPositiveQualifyRule = formLogicRules.some(
            (r) => r?.action === "qualify" || r?.action === "add_points",
          );
          if (logic.disqualified) return "DISQUALIFIED";
          if (
            logic.qualified ||
            logic.bonusPoints > 0 ||
            (hasDisqualifyRule && !hasPositiveQualifyRule)
          ) {
            return "QUALIFIED";
          }
          return "COMPLETED";
        })(),
        editRevision: { increment: 1 },
        editHistory: [...(row.editHistory || []), history],
      },
    })
    .catch(async (error) => {
      if (await capacityConflict(error, prisma, waitListId, form, result.answers)) return null;
      throw error;
    });
  if (!updated)
    return json({ message: "That choice is full. Your original reservation is unchanged." }, 409);
  if (!updated.count) return conflict();
  await enqueueWebhookEvent(prisma, {
    waitListId,
    signupId: row.id,
    eventType: "response.updated",
    eventId: "response.updated:" + row.id + ":" + history.revision,
    extra: { revision: history.revision, changedFieldIds: history.ids },
  });
  return json(history);
}
