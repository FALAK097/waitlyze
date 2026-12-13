import { getPublishedFormConfig } from "@/lib/campaigns/form-rules.mjs";
import { fullChoices } from "@/lib/forms/availability.mjs";
import prisma from "@/lib/prisma";
import { consumePublicBudget, PublicRateLimitError } from "@/lib/security/public-rate-limit.mjs";
export async function GET(request) {
  const id = request.nextUrl.searchParams.get("id");
  if (!id || id.length > 128) return Response.json({}, { status: 400 });
  try {
    await consumePublicBudget(prisma, {
      kind: "formAvailability",
      campaignId: id,
      headers: request.headers,
    });
  } catch (error) {
    if (error instanceof PublicRateLimitError) return Response.json({}, { status: error.status });
    throw error;
  }
  const form = await getPublishedFormConfig(prisma, id);
  if (!form) return Response.json({}, { status: 404 });
  return Response.json(await fullChoices(prisma, id, form), {
    headers: { "Cache-Control": "no-store" },
  });
}
