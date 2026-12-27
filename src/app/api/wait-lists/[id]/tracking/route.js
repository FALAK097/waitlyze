import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import prisma from "@/lib/prisma";

const noStore = { "Cache-Control": "private, no-store" };
const ID = /^[A-Za-z0-9_-]{3,120}$/;
const json = (body, status = 200) => NextResponse.json(body, { status, headers: noStore });

export async function GET(request, { params }) {
  const access = await integrationAccess(request);
  if (access.response) return access.response;
  const { id } = await params;
  const waitList = await prisma.waitList.findFirst({
    where: { id, workspaceId: access.workspace.id },
    select: { trackingConfig: true },
  });
  return waitList
    ? json({ data: waitList.trackingConfig || {} })
    : json({ error: "Project not found." }, 404);
}

export async function PATCH(request, { params }) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body))
    return json({ error: "Enter tracking settings." }, 400);
  const waitList = await prisma.waitList.findFirst({
    where: { id, workspaceId: access.workspace.id },
    select: { id: true, trackingConfig: true },
  });
  if (!waitList) return json({ error: "Project not found." }, 404);

  const current =
    waitList.trackingConfig &&
    typeof waitList.trackingConfig === "object" &&
    !Array.isArray(waitList.trackingConfig)
      ? waitList.trackingConfig
      : {};
  const data = { ...current };
  for (const key of ["ga4", "meta", "x", "xEventId"]) {
    if (!(key in body)) continue;
    if (body[key] === null || body[key] === "") {
      delete data[key];
      continue;
    }
    if (typeof body[key] !== "string" || !ID.test(body[key].trim()))
      return json({ error: `${key} must be a valid pixel ID.` }, 400);
    data[key] = body[key].trim();
  }
  await prisma.waitList.update({ where: { id }, data: { trackingConfig: data } });
  return json({ data });
}
