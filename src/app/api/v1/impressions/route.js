import { NextResponse } from "next/server";

import { captureServerException } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma";
import { consumePublicBudget, PublicRateLimitError } from "@/lib/security/public-rate-limit.mjs";
import { createImpression } from "@/services/impressions";
import { pickAttribution } from "@/utils/server/attribution.mjs";
import { isBotRequest } from "@/utils/server/bot-filter.mjs";
import { getDeviceInfo } from "@/utils/server/device";
import { getGeoInfo, getIpAddress, getTimeZone } from "@/utils/server/geo";
import { validateRequest } from "@/utils/server/validations/impression";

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
    // Bot page views are acknowledged but never stored, so conversion stats
    // stay honest. Fail-open: only an explicit bot UA is filtered.
    if (isBotRequest(request.headers))
      return NextResponse.json({ filtered: true, waitListId: body.waitListId });
    // Budget consumption and validation are independent reads/writes against
    // the request itself, so overlap their D1 round-trips. allSettled ensures a
    // rate-limit rejection still takes precedence if validation also fails.
    const [budget, validation] = await Promise.allSettled([
      consumePublicBudget(prisma, {
        kind: "impression",
        campaignId: body.waitListId,
        headers: request.headers,
      }),
      validateRequest(body),
    ]);
    if (budget.status === "rejected") throw budget.reason;
    if (validation.status === "rejected") throw validation.reason;
    if (validation.value) return validation.value;

    const { device, deviceType } = await getDeviceInfo();
    const ip = getIpAddress(request);
    const geo = getGeoInfo(request);

    if (!body.hypeSession) {
      return NextResponse.json({ message: "Unique User ID is required" }, { status: 400 });
    }

    const uniqueUserId = body.hypeSession;

    let data = {
      uniqueUserId,
      device,
      deviceType,
      waitListId: body.waitListId,
      ipAddress: ip,
      ...pickAttribution(body),
    };

    if (geo && (geo.city || geo.country || geo.timezone)) {
      const timezone = getTimeZone(geo.city, geo.country, geo.timezone);
      data = {
        ...data,
        city: geo.city,
        region: geo.region,
        country: geo.country,
        latitude: geo.latitude?.toString(),
        longitude: geo.longitude?.toString(),
        timezone,
      };
    }

    const impression = await createImpression(data);
    return NextResponse.json({ id: impression.id, waitListId: impression.waitListId });
  } catch (error) {
    if (error instanceof PublicRateLimitError)
      return NextResponse.json(
        { message: error.message, error: error.message },
        { status: error.status, headers: { "Retry-After": error.status === 429 ? "3600" : "60" } },
      );
    console.error("Error creating impression:", error);
    await captureServerException(error, {
      service: "api",
      route: "/api/v1/impressions",
      source: "handled-route",
    });
    return NextResponse.json({ message: "Failed to create impression" }, { status: 500 });
  }
}
