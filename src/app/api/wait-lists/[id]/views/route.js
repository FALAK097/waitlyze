import { NextResponse } from "next/server";
import { z } from "zod";

import prisma from "@/lib/prisma";
import { campaignRouteAccess } from "@/lib/workspaces/campaign-route-access.mjs";
const json = (data, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const view = z.object({
  name: z.string().trim().min(1).max(60),
  config: z.object({
    query: z.string().max(120),
    filter: z.enum([
      "all",
      "partial",
      "completed",
      "qualified",
      "disqualified",
      "failed",
      "pending",
      "verified",
    ]),
    columns: z.array(z.string().max(40)).max(60),
    extra: z.partialRecord(
      z.enum([
        "mine",
        "question",
        "answer",
        "min",
        "max",
        "score",
        "maxScore",
        "tag",
        "from",
        "until",
      ]),
      z.string().max(300),
    ),
  }),
});
async function handle(request, { params }) {
  const { id } = await params;
  const body = request.method === "POST" ? await request.json().catch(() => null) : null;
  const access = await campaignRouteAccess({
    request,
    id,
    permission: body?.revoke ? "manageAudience" : "viewAudience",
    select: { id: true, kind: true },
  });
  if (access.response) return access.response;
  if (access.waitlist.kind !== "FORM") return json({}, 404);
  const where = { waitListId: id, userId: access.user.id };
  if (typeof body?.revoke === "string" && body.revoke) {
    await prisma.signUp.updateMany({
      where: { id: body.revoke, waitListId: id },
      data: { editHash: null, editUntil: null, editPolicy: null },
    });
    return json({ ok: true });
  }
  if (request.method === "POST") {
    const parsed = view.safeParse(body);
    if (!parsed.success) return json({ error: "Check the name and filters." }, 400);
    const { name, config } = parsed.data;
    await prisma.responseView.upsert({
      where: { userId_waitListId_name: { ...where, name } },
      update: { config },
      create: { ...where, name, config },
    });
  }
  if (request.method === "DELETE")
    await prisma.responseView.deleteMany({
      where: { ...where, id: new URL(request.url).searchParams.get("view") || "" },
    });
  return json(
    await prisma.responseView.findMany({
      where,
      select: { id: true, name: true, config: true },
      orderBy: { name: "asc" },
    }),
  );
}
export { handle as GET, handle as POST, handle as DELETE };
