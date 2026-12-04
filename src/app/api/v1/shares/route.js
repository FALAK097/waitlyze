import { NextResponse } from "next/server";

import { captureServerException } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma";
import { consumePublicBudget, PublicRateLimitError } from "@/lib/security/public-rate-limit.mjs";

/** Validates the waitlist and referral code, consumes the share rate budget, and records a share event. */
export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
    }
    if (!body || typeof body !== "object") {
      return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
    }
    if (typeof body?.waitListId !== "string" || !body.waitListId || body.waitListId.length > 128)
      return NextResponse.json({ message: "A valid waitlist is required." }, { status: 400 });
    if (typeof body?.code !== "string" || !body.code || body.code.length > 256)
      return NextResponse.json({ message: "A referral code is required." }, { status: 400 });
    await consumePublicBudget(prisma, {
      kind: "share",
      campaignId: body.waitListId,
      headers: request.headers,
    });
    const waitList = await prisma.waitList.findUnique({
      where: { id: body.waitListId },
      select: { id: true, status: true },
    });
    if (!waitList || waitList.status !== "PUBLISHED")
      return NextResponse.json({ message: "A valid waitlist is required." }, { status: 400 });
    const signup = await prisma.signUp.findFirst({
      where: {
        waitListId: body.waitListId,
        OR: [{ referralCode: body.code }, { uniqueUserId: body.code }],
      },
      select: { id: true },
    });
    if (!signup)
      return NextResponse.json({ message: "A valid referral code is required." }, { status: 400 });
    const share = await prisma.shareEvent.create({
      data: { waitListId: body.waitListId, code: body.code },
    });
    return NextResponse.json({ id: share.id });
  } catch (error) {
    if (error instanceof PublicRateLimitError)
      return NextResponse.json(
        { message: error.message, error: error.message },
        { status: error.status, headers: { "Retry-After": error.status === 429 ? "3600" : "60" } },
      );
    console.error("Error creating share event:", error);
    await captureServerException(error, {
      service: "api",
      route: "/api/v1/shares",
      source: "handled-route",
    });
    return NextResponse.json({ message: "Failed to record share" }, { status: 500 });
  }
}
