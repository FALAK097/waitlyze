import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

const checkRequest = async (body) => {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    typeof body.waitListId !== "string" ||
    !body.waitListId ||
    body.waitListId.length > 128 ||
    typeof body.hypeSession !== "string" ||
    !body.hypeSession.trim() ||
    body.hypeSession.length > 256
  ) {
    return Response.json(
      { message: "A valid waitlist and browser identifier are required." },
      { status: 400 },
    );
  }
  if (!body.waitListId) {
    return NextResponse.json(
      {
        message: "WaitList ID is required",
      },
      { status: 400 },
    );
  }
  const rows = await prisma.$queryRaw`
    SELECT "id"
    FROM "wait_lists"
    WHERE "id" = ${body.waitListId}
      AND "status" = 'PUBLISHED'
    LIMIT 1`;
  if (!rows.length) {
    return NextResponse.json(
      {
        message: "Invalid WaitList ID",
      },
      { status: 400 },
    );
  }
};

export const validateRequest = async (body) => checkRequest(body);
