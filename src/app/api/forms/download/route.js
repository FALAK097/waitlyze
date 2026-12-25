import { GetObjectCommand } from "@aws-sdk/client-s3";

import { audienceVisibility } from "@/lib/billing/audience-visibility.mjs";
import { env } from "@/lib/env.mjs";
import prisma from "@/lib/prisma";
import { privateUploadsBucket, r2 } from "@/lib/r2";
import { campaignRouteAccess } from "@/lib/workspaces/campaign-route-access.mjs";

export async function GET(request) {
  const query = new URL(request.url).searchParams;
  const id = query.get("project");
  const response = query.get("response");
  const field = query.get("field");
  const missing = () => new Response("File unavailable.", { status: 404 });
  if (!id || !response || !field) return missing();
  const access = await campaignRouteAccess({
    request,
    id,
    permission: "viewAudience",
    select: { workspaceId: true },
  });
  if (access.response) return access.response;
  const bucket = env.R2_PRIVATE_BUCKET_NAME;
  if (!bucket || bucket === env.R2_BUCKET_NAME) return missing();
  const visibility = await audienceVisibility(prisma, access.waitlist.workspaceId);
  const row = await prisma.signUp.findFirst({
    where: {
      id: response,
      waitListId: id,
      submissionStatus: { not: "PARTIAL" },
      ...visibility.where,
    },
    select: { customFields: true },
  });
  if (!Array.isArray(row?.customFields)) return missing();
  const entry = row.customFields.find(
    (item) => item?.id === field && (item.type === "file" || item.type === "signature"),
  );
  const value = entry?.type === "signature" ? entry?.parts?.file : entry?.value;
  const file = Array.isArray(value) ? value[Number(query.get("index"))] : value;
  const prefix = "form-uploads/private/" + id + "/" + field + "/";
  if (
    typeof file?.key !== "string" ||
    !file.key.startsWith(prefix) ||
    !/^[\w-]{21}\.[a-z0-9]+$/.test(file.key.slice(prefix.length))
  )
    return missing();
  try {
    const privateBucket = privateUploadsBucket();
    const object = privateBucket
      ? await privateBucket.get(file.key)
      : await r2.send(new GetObjectCommand({ Bucket: bucket, Key: file.key }));
    if (!object) return missing();
    const body = privateBucket ? object.body : object.Body.transformToWebStream();
    const sigMime =
      entry?.type === "signature" &&
      ["image/png", "image/jpeg", "image/webp"].includes(String(file.type || "").toLowerCase())
        ? String(file.type).toLowerCase()
        : null;
    const safeName = String(file.name || "download").replace(/[^a-zA-Z0-9._-]/g, "_");
    return new Response(body, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": sigMime || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `${sigMime ? "inline" : "attachment"}; filename="${safeName}"`,
      },
    });
  } catch {
    return missing();
  }
}
