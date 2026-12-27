import { NextResponse } from "next/server";

import { captureServerException } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma";
import { consumePublicBudget, PublicRateLimitError } from "@/lib/security/public-rate-limit.mjs";
import { createImpression } from "@/services/impressions";
import { pickAttribution } from "@/utils/server/attribution.mjs";
import { isBotRequest } from "@/utils/server/bot-filter.mjs";
import { getDeviceInfo } from "@/utils/server/device";
import { getGeoInfo, getIpAddress, getTimeZone } from "@/utils/server/geo";

const METADATA_FIELDS = [
  "device",
  "deviceType",
  "ipAddress",
  "city",
  "region",
  "country",
  "latitude",
  "longitude",
  "timezone",
  "referrer",
  "landingPage",
  "utmSource",
  "utmMedium",
  "utmCampaign",
  "utmTerm",
  "utmContent",
];

function isEmpty(value) {
  return value === null || value === undefined || value === "";
}

function buildImpressionData({
  waitListId,
  uniqueUserId,
  device,
  deviceType,
  ipAddress,
  geo,
  attribution,
}) {
  const data = {
    uniqueUserId,
    device: device || undefined,
    deviceType: deviceType || undefined,
    waitListId,
    ipAddress: ipAddress || undefined,
    ...attribution,
  };
  if (geo && (geo.city || geo.country || geo.region || geo.timezone)) {
    const timezone = getTimeZone(geo.city, geo.country, geo.timezone);
    data.city = geo.city || undefined;
    data.region = geo.region || undefined;
    data.country = geo.country || undefined;
    data.latitude = geo.latitude != null ? String(geo.latitude) : undefined;
    data.longitude = geo.longitude != null ? String(geo.longitude) : undefined;
    data.timezone = timezone || undefined;
  }
  return data;
}

function buildBackfillPatch(existing, incoming) {
  const patch = {};
  for (const field of METADATA_FIELDS) {
    if (isEmpty(existing[field]) && !isEmpty(incoming[field])) {
      patch[field] = incoming[field];
    }
  }
  return patch;
}

/** Finds or creates a visitor impression and backfills any blank metadata fields. */
export async function ensureImpressionForSignup(
  db,
  { waitListId, uniqueUserId, device, deviceType, ipAddress, geo, attribution },
) {
  if (!waitListId || !uniqueUserId) return null;
  const data = buildImpressionData({
    waitListId,
    uniqueUserId,
    device,
    deviceType,
    ipAddress,
    geo,
    attribution,
  });
  const existing = await db.impression.findUnique({
    where: { waitListId_uniqueUserId: { waitListId, uniqueUserId } },
  });
  if (existing) {
    const patch = buildBackfillPatch(existing, data);
    if (Object.keys(patch).length > 0) {
      return db.impression.update({
        where: { id: existing.id },
        data: patch,
      });
    }
    return existing;
  }
  return createImpression(data);
}

/** Handles impression beacons on both /api/p and /api/v1/impressions. */
export async function handleImpressionPost(request, { route = "/api/p" } = {}) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
    }
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof body.waitListId !== "string" ||
      !body.waitListId ||
      body.waitListId.length > 128
    ) {
      return NextResponse.json({ message: "A valid waitlist is required." }, { status: 400 });
    }
    if (
      typeof body.hypeSession !== "string" ||
      !body.hypeSession.trim() ||
      body.hypeSession.length > 256
    ) {
      return NextResponse.json(
        { message: "A valid waitlist and browser identifier are required." },
        { status: 400 },
      );
    }

    // Bot page views are acknowledged but never stored so conversion stats stay honest.
    if (isBotRequest(request.headers)) {
      return NextResponse.json({ filtered: true, waitListId: body.waitListId });
    }

    const waitListId = body.waitListId;
    const uniqueUserId = body.hypeSession.trim();

    const [budget, published] = await Promise.allSettled([
      consumePublicBudget(prisma, {
        kind: "impression",
        campaignId: waitListId,
        headers: request.headers,
      }),
      prisma.$queryRaw`
        SELECT "id" FROM "wait_lists"
        WHERE "id" = ${waitListId} AND "status" = 'PUBLISHED'
        LIMIT 1`,
    ]);
    if (budget.status === "rejected") throw budget.reason;
    if (published.status === "rejected") throw published.reason;
    if (!published.value?.length) {
      return NextResponse.json({ message: "Invalid WaitList ID" }, { status: 400 });
    }

    const { device, deviceType } = await getDeviceInfo();
    const ipAddress = getIpAddress(request);
    const geo = getGeoInfo(request);

    const impression = await ensureImpressionForSignup(prisma, {
      waitListId,
      uniqueUserId,
      device,
      deviceType,
      ipAddress,
      geo,
      attribution: pickAttribution(body),
    });

    return NextResponse.json({ id: impression.id, waitListId: impression.waitListId });
  } catch (error) {
    if (error instanceof PublicRateLimitError) {
      return NextResponse.json(
        { message: error.message, error: error.message },
        { status: error.status, headers: { "Retry-After": error.status === 429 ? "3600" : "60" } },
      );
    }
    console.error("Error creating impression:", error);
    await captureServerException(error, {
      service: "api",
      route,
      source: "handled-route",
    });
    return NextResponse.json({ message: "Failed to create impression" }, { status: 500 });
  }
}
