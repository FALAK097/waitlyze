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
    SELECT w."id" AS "waitListId", i."id" AS "impressionId"
    FROM "wait_lists" w
    LEFT JOIN "impressions" i
      ON i."waitListId" = w."id"
     AND i."uniqueUserId" = ${body.hypeSession}
    WHERE w."id" = ${body.waitListId}
      AND w."status" = 'PUBLISHED'
    LIMIT 1`;
  if (!rows.length) {
    return NextResponse.json(
      {
        message: "Invalid WaitList ID",
      },
      { status: 400 },
    );
  }
  if (rows[0].impressionId) {
    return NextResponse.json(
      {
        message: "You have already signed up!",
      },
      {
        status: 403,
      },
    );
  }
};

export const validateRequest = async (body) => checkRequest(body);
