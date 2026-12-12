import { NextResponse } from "next/server";

import { getPublishedFormConfig } from "@/lib/campaigns/form-rules.mjs";
import { integrationAccess } from "@/lib/integrations/access";
import prisma from "@/lib/prisma";

export async function GET(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;
  const id = new URL(request.url).searchParams.get("projectId");
  const project =
    id &&
    (await prisma.waitList.findFirst({
      where: { id, workspaceId: access.workspace.id, status: "PUBLISHED" },
      select: { id: true },
    }));
  if (!project)
    return NextResponse.json(
      { error: "Publish the project before mapping its questions." },
      { status: 404 },
    );
  const form = await getPublishedFormConfig(prisma, project.id);
  const fields = (form?.customFields || [])
    .filter((field) => !["statement", "file", "hidden"].includes(field.type))
    .map(({ id, label }) => ({ id, label }));
  return NextResponse.json({ fields }, { headers: { "Cache-Control": "private, no-store" } });
}
