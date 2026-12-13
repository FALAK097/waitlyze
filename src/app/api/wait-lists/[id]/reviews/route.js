import { z } from "zod";

import { audienceVisibility } from "@/lib/billing/audience-visibility.mjs";
import { reviewStates } from "@/lib/forms/review-states.mjs";
import prisma from "@/lib/prisma";
import { enqueueWebhookEvent } from "@/lib/webhooks/delivery.mjs";
import { campaignRouteAccess } from "@/lib/workspaces/campaign-route-access.mjs";
const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const actions = z.discriminatedUnion("action", [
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
async function handle(request, { params }) {
  const { id } = await params;
  const signupId = request.nextUrl.searchParams.get("response");
  const access = await campaignRouteAccess({
    request,
    id,
    permission: "manageAudience",
    select: { kind: true, workspaceId: true, publishedRevision: true },
  });
  if (access.response) return access.response;
  const missing = () => json({ message: "Response unavailable." }, 404);
  const { workspaceId, publishedRevision, kind } = access.waitlist;
  if (kind !== "FORM" || !signupId || !publishedRevision) return missing();
  const visibility = await audienceVisibility(prisma, workspaceId);
  const where = {
    id: signupId,
    waitListId: id,
    submissionStatus: { not: "PARTIAL" },
    ...visibility.where,
    waitList: access.scope,
  };
  const row = await prisma.signUp.findFirst({
    where,
    select: {
      review: true,
      editRevision: true,
      canceledAt: true,
      seats: { select: { fieldId: true, choiceKey: true } },
    },
  });
  if (!row) return missing();
  const publication = await prisma.waitListPublicationRevision.findUnique({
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
  const action =
    request.method === "POST" ? actions.safeParse(await request.json().catch(() => null)) : null;
  if (action && !action.success) return json({ message: "Check your review." }, 400);
  if (action?.data.action === "cancel") {
    if (!canCancel) return missing();
    const changed = await prisma.signUp.updateMany({
      where: { ...where, canceledAt: null },
      data: { canceledAt: new Date(), editHash: null, editUntil: null },
    });
    return changed.count ? json({ canceled: true }) : missing();
  }
  if (!enabled) return action ? missing() : json({ canCancel, canceled: !!row.canceledAt });
  const members = await prisma.workspaceMember.findMany({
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
    by: access.user.id,
    at: new Date().toISOString(),
    notesChanged: notes !== current.notes,
  };
  const history = JSON.stringify([...current.history, entry]);
  const changed =
    await prisma.$executeRaw`INSERT INTO application_reviews(signupId,state,assigneeId,notes,history,version)
 SELECT s.id,${state},${assigneeId},${notes},${history},${version + 1}
 FROM sign_ups s JOIN wait_lists w ON w.id=s.waitListId
 WHERE s.id=${signupId} AND w.id=${id} AND w.workspaceId=${workspaceId} AND w.publishedRevision=${publishedRevision}
 AND s.editRevision=${editRevision} AND s.submissionStatus!='PARTIAL' AND (${visibility.unrestricted} OR s.freeAudienceVisible=1)
 AND EXISTS(SELECT 1 FROM workspace_members m WHERE m.workspaceId=w.workspaceId AND m.userId=${access.user.id} AND m.role IN ('OWNER','ADMIN'))
 AND (${assigneeId} IS NULL OR EXISTS(SELECT 1 FROM workspace_members m WHERE m.workspaceId=w.workspaceId AND m.userId=${assigneeId} AND m.role IN ('OWNER','ADMIN')))
 AND (${version}=0 OR EXISTS(SELECT 1 FROM application_reviews WHERE signupId=s.id))
 ON CONFLICT(signupId) DO UPDATE SET state=excluded.state,assigneeId=excluded.assigneeId,notes=excluded.notes,history=excluded.history,version=excluded.version
 WHERE application_reviews.version=${version}`;
  if (!changed) return conflict();
  if (state !== current.state && ["Approved", "Declined"].includes(state))
    await enqueueWebhookEvent(prisma, {
      waitListId: id,
      signupId,
      eventType: "response.reviewed",
      eventId: "review." + signupId + "." + (version + 1),
      extra: { decision: state, version: version + 1 },
    });
  return json({ saved: true });
}
export { handle as GET, handle as POST };
