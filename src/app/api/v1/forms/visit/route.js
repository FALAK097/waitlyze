import { z } from "zod";

import { digest } from "@/lib/forms/access.mjs";
import { allowedVisitSteps } from "@/lib/forms/steps.mjs";
import prisma from "@/lib/prisma";
import { consumePublicBudget, PublicRateLimitError } from "@/lib/security/public-rate-limit.mjs";
import { sanitizeLegacySnapshotForRead, templateSnapshotSchema } from "@/lib/templates/catalog.mjs";
const visit = z.strictObject({
  waitListId: z.string().min(1).max(128),
  revision: z.number().int().positive(),
  visitId: z.uuid(),
  step: z.string().min(1).max(128),
});
export async function POST(request) {
  const parsed = visit.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { waitListId, revision, visitId, step } = parsed.data;
  try {
    await consumePublicBudget(prisma, {
      kind: "formVisit",
      campaignId: waitListId,
      headers: request.headers,
    });
  } catch (error) {
    if (error instanceof PublicRateLimitError) return new Response(null, { status: error.status });
    throw error;
  }
  const revRow = await prisma.waitListPublicationRevision.findFirst({
    where: {
      waitListId,
      revision,
      waitList: { kind: "FORM", status: "PUBLISHED" },
    },
    select: { snapshot: true },
  });
  const parsedSnapshot = revRow
    ? templateSnapshotSchema.safeParse(sanitizeLegacySnapshotForRead(revRow.snapshot))
    : null;
  const form = parsedSnapshot?.success ? parsedSnapshot.data.form : null;
  if (!form || !allowedVisitSteps(form).has(step)) return new Response(null, { status: 409 });
  const id = digest(waitListId + ":" + revision + ":" + visitId);
  const now = new Date().toISOString();
  const reached = JSON.stringify({ [step]: 1 });
  await prisma.$executeRaw`INSERT INTO form_visits (id,waitListId,revision,reached,lastStep,startedAt,updatedAt)
 VALUES (${id},${waitListId},${revision},${reached},${step},${now},${now})
 ON CONFLICT(id) DO UPDATE SET reached=json_patch(form_visits.reached,excluded.reached),lastStep=excluded.lastStep,updatedAt=excluded.updatedAt`;
  return new Response(null, { status: 204 });
}
