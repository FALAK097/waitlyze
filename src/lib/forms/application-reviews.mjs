import { randomUUID } from "node:crypto";

import { z } from "zod";

import { audienceVisibility } from "../billing/audience-visibility.mjs";
import { parseJsonStringArray } from "../db/sqlite-helpers.mjs";
import { reviewStates } from "./review-states.mjs";
const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export const reviewActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("cancel") }),
  z.strictObject({
    action: z.literal("review"),
    state: z.enum(reviewStates),
    version: z.number().int().min(0),
    assigneeId: z.string().max(128).nullable(),
    notes: z.string().trim().max(2000),
    editRevision: z.number().int().min(0),
  }),
]);
export async function handleApplicationReview({
  db,
  actorId,
  waitlist,
  scope,
  signupId,
  id,
  method = "GET",
  input,
}) {
  const missing = () => json({ message: "Response unavailable." }, 404);
  const { workspaceId, publishedRevision, kind } = waitlist;
  if (kind !== "FORM" || !signupId || !publishedRevision) return missing();
  const visibility = await audienceVisibility(db, workspaceId);
  const where = {
    id: signupId,
    waitListId: id,
    submissionStatus: { not: "PARTIAL" },
    ...visibility.where,
    waitList: scope,
  };
  const row = await db.signUp.findFirst({
    where,
    select: {
      review: true,
      editRevision: true,
      canceledAt: true,
      seats: { select: { fieldId: true, choiceKey: true } },
    },
  });
  if (!row) return missing();
  const publication = await db.waitListPublicationRevision.findUnique({
    where: { waitListId_revision: { waitListId: id, revision: publishedRevision } },
    select: { snapshot: true },
  });
  const form = publication?.snapshot?.form;
  const enabled = form?.enableReviews === true;
  const canCancel =
    !row.canceledAt &&
    row.seats.some((s) =>
      form?.customFields?.some((f) => f.id === s.fieldId && f.capacities?.[s.choiceKey]),
    );
  const action = method === "POST" ? reviewActionSchema.safeParse(input) : null;
  if (action && !action.success) return json({ message: "Check your review." }, 400);
  if (action?.data.action === "cancel") {
    if (!canCancel) return missing();
    const changed = await db.signUp.updateMany({
      where: { ...where, canceledAt: null },
      data: { canceledAt: new Date(), editHash: null, editUntil: null },
    });
    return changed.count ? json({ canceled: true }) : missing();
  }
  if (!enabled) return action ? missing() : json({ canCancel, canceled: !!row.canceledAt });
  const members = await db.workspaceMember.findMany({
    where: { workspaceId, role: { in: ["OWNER", "ADMIN"] } },
    select: { user: { select: { id: true, name: true, email: true } } },
  });
  const reviewers = members.map(({ user }) => ({ id: user.id, name: user.name || user.email }));
  const current = row.review || {
    state: "Unreviewed",
    notes: "",
    assigneeId: null,
    version: 0,
    history: [],
  };
  if (!action)
    return json({
      review: current,
      reviewers,
      canCancel,
      canceled: !!row.canceledAt,
      editRevision: row.editRevision,
    });
  const { state, assigneeId, notes, version, editRevision } = action.data;
  const conflict = () =>
    json({ message: "This application changed. Reload it before saving." }, 409);
  if (assigneeId && !reviewers.some((u) => u.id === assigneeId))
    return json({ message: "Choose a current reviewer." }, 400);
  if (editRevision !== row.editRevision || version !== current.version) return conflict();
  if (state === current.state && notes === current.notes && assigneeId === current.assigneeId)
    return json({ saved: true });
  const entry = {
    state,
    assigneeId,
    by: actorId,
    at: new Date().toISOString(),
    notesChanged: notes !== current.notes,
  };
  const history = JSON.stringify([...current.history, entry]);
  const nextVersion = version + 1;
  const reviewUpsert = db.$executeRaw`INSERT INTO application_reviews(signupId,state,assigneeId,notes,history,version)
 SELECT s.id,${state},${assigneeId},${notes},${history},${nextVersion}
 FROM sign_ups s JOIN wait_lists w ON w.id=s.waitListId
 WHERE s.id=${signupId} AND w.id=${id} AND w.workspaceId=${workspaceId} AND w.publishedRevision=${publishedRevision}
 AND s.editRevision=${editRevision} AND s.submissionStatus!='PARTIAL' AND (${visibility.unrestricted} OR s.freeAudienceVisible=1)
 AND EXISTS(SELECT 1 FROM workspace_members m WHERE m.workspaceId=w.workspaceId AND m.userId=${actorId} AND m.role IN ('OWNER','ADMIN'))
 AND (${assigneeId} IS NULL OR EXISTS(SELECT 1 FROM workspace_members m WHERE m.workspaceId=w.workspaceId AND m.userId=${assigneeId} AND m.role IN ('OWNER','ADMIN')))
 AND (${version}=0 OR EXISTS(SELECT 1 FROM application_reviews WHERE signupId=s.id))
 ON CONFLICT(signupId) DO UPDATE SET state=excluded.state,assigneeId=excluded.assigneeId,notes=excluded.notes,history=excluded.history,version=excluded.version
 WHERE application_reviews.version=${version}`;

  const ops = [reviewUpsert];
  if (state !== current.state && ["Approved", "Declined"].includes(state)) {
    const allSubs = await db.webhookSubscription.findMany({
      where: { waitListId: id, enabled: true },
      select: { id: true, eventTypes: true },
    });
    const subs = allSubs.filter((sub) =>
      parseJsonStringArray(sub.eventTypes).includes("response.reviewed"),
    );
    if (subs.length) {
      const now = new Date();
      const eventId = `review.${signupId}.${nextVersion}`;
      const payload = JSON.stringify({
        id: eventId,
        type: "response.reviewed",
        version: 1,
        occurredAt: now.toISOString(),
        waitlistId: id,
        data: { signupId, decision: state, version: nextVersion },
      });
      for (const sub of subs) {
        ops.push(
          db.$executeRaw`INSERT OR IGNORE INTO webhook_deliveries(id,subscriptionId,eventId,eventKey,eventType,payload,availableAt)
 SELECT ${randomUUID()},${sub.id},${eventId},${`${sub.id}:${eventId}`},${"response.reviewed"},${payload},${now}
 WHERE EXISTS(SELECT 1 FROM application_reviews WHERE signupId=${signupId} AND version=${nextVersion})`,
        );
      }
    }
  }
  const results =
    typeof db.$transaction === "function" ? await db.$transaction(ops) : [await reviewUpsert];
  if (!results[0]) return conflict();
  return json({ saved: true });
}
