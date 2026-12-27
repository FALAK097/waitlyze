"use server";

import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { revalidatePath } from "next/cache";

import { deleteCloudflareHostname } from "@/lib/domains/provider.mjs";
import { env } from "@/lib/env.mjs";
import { captureServerException } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma";
import { r2 } from "@/lib/r2";
import { purgePublicAsset } from "@/lib/uploads/public-cache";
import { AUDIT_ACTIONS, recordAuditEvent } from "@/lib/workspaces/audit.mjs";
import { requireCampaign } from "@/lib/workspaces/authorize";

export async function deleteWaitlist(id, confirmation) {
  try {
    const { campaign, scope, user } = await requireCampaign(id, "deleteCampaign");
    if (
      confirmation !==
      (campaign.name || (campaign.kind === "FORM" ? "Untitled form" : "Untitled waitlist"))
    )
      return { error: "Enter the project name exactly to confirm." };
    const context = await prisma.waitList.findUnique({
      where: { id },
      select: { workspaceId: true, _count: { select: { signUps: true } } },
    });
    // Clean up the Cloudflare hostname before deleting the waitlist database row.
    // Keeping the hostname reserved in custom_domains until Cloudflare cleanup
    // finishes prevents another workspace from connecting the same hostname and
    // having its fresh provider object accidentally deleted by this cleanup.
    const domain = await prisma.customDomain.findUnique({
      where: { waitListId: id },
      select: { hostname: true, providerId: true },
    });
    if (domain) {
      try {
        await deleteCloudflareHostname({
          providerId: domain.providerId,
          hostname: domain.hostname,
        });
      } catch (error) {
        console.error("Cloudflare hostname cleanup before waitlist deletion failed.");
        await captureServerException(error, { service: "actions", source: "delete-waitlist" });
      }
    }
    const result = await prisma.waitList.deleteMany({
      where: { id, name: campaign.name, ...scope },
    });
    if (!result.count)
      return { error: "Project not found or access changed. Refresh and try again." };
    revalidatePath("/projects");
    if (campaign.publicSlug) {
      revalidatePath(`/w/${campaign.publicSlug}`);
      revalidatePath(`/f/${campaign.publicSlug}`);
    }
    if (context?.workspaceId) {
      const removed = context._count.signUps;
      await recordAuditEvent(prisma, {
        workspaceId: context.workspaceId,
        userId: user.id,
        action: AUDIT_ACTIONS.WAITLIST_DELETED,
        resourceType: "waitlist",
        resourceId: id,
        resourceName:
          campaign.name || (campaign.kind === "FORM" ? "Untitled form" : "Untitled waitlist"),
        detail: removed === 1 ? "1 subscriber removed" : `${removed} subscribers removed`,
      });
    }
    if (campaign.logoKey) {
      try {
        await r2.send(
          new DeleteObjectCommand({ Bucket: env.R2_BUCKET_NAME, Key: campaign.logoKey }),
        );
        await purgePublicAsset(campaign.logoKey);
      } catch (error) {
        console.error("Deleted waitlist has a stored logo pending cleanup.");
        await captureServerException(error, { service: "actions", source: "delete-waitlist" });
      }
    }
    return { success: true };
  } catch (error) {
    await captureServerException(error, { service: "actions", source: "delete-waitlist" });
    return { error: "Could not delete this project. Refresh and try again." };
  }
}
