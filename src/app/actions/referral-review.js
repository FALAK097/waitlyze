"use server";

import { revalidatePath } from "next/cache";

import { resolveReferralReview as resolve } from "@/lib/campaigns/referral-review.mjs";
import { captureServerException } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma";
import { requireCampaign } from "@/lib/workspaces/authorize";

export async function resolveReferralReview(waitListId, referralId, status, resolution) {
  try {
    const { user } = await requireCampaign(waitListId, "manageAudience");
    await resolve(prisma, { waitListId, referralId, status, resolution, reviewedById: user.id });
    revalidatePath(`/waitlists/${waitListId}/subscribers`);
    revalidatePath(`/waitlists/${waitListId}`);
    return { success: true };
  } catch (error) {
    if (error instanceof TypeError) return { error: error.message };
    await captureServerException(error, { service: "actions", source: "referral-review" });
    return { error: "Could not resolve this referral. Refresh the list and try again." };
  }
}
