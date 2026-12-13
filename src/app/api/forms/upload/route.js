import { PutObjectCommand } from "@aws-sdk/client-s3";
import { nanoid } from "nanoid";
import { NextResponse } from "next/server";

import { getWorkspaceEntitlements } from "@/lib/billing/plans.mjs";
import { getPublishedFormConfig } from "@/lib/campaigns/form-rules.mjs";
import { env } from "@/lib/env.mjs";
import prisma from "@/lib/prisma";
import { privateUploadsBucket, r2 } from "@/lib/r2";
import { checkRateLimit } from "@/lib/rate-limit";
import { publicClientIdentity } from "@/lib/security/public-rate-limit.mjs";

const ALLOWED_EXTENSIONS = new Map([
  ["application/pdf", "pdf"],
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
  ["text/plain", "txt"],
  ["text/csv", "csv"],
  ["application/zip", "zip"],
  ["application/x-zip-compressed", "zip"],
  ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx"],
]);

export async function POST(req) {
  try {
    const clientIp = publicClientIdentity(req.headers);
    const allowed = await checkRateLimit(prisma, `form-upload:${clientIp}`, 20, 60 * 60 * 1000);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many uploads. Please try again later." },
        { status: 429 },
      );
    }

    const formData = await req.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json({ error: "Multipart form data is required." }, { status: 400 });
    }

    const waitListId = String(formData.get("waitListId") || "").trim();
    const fieldId = String(formData.get("fieldId") || "").trim();
    const file = formData.get("file");

    if (!waitListId || !fieldId || !(file instanceof File)) {
      return NextResponse.json({ error: "Missing form file upload fields." }, { status: 400 });
    }

    const waitlist = await prisma.waitList.findUnique({
      where: { id: waitListId, status: "PUBLISHED" },
      select: { id: true, workspaceId: true },
    });
    if (!waitlist) {
      return NextResponse.json({ error: "Form is not available for uploads." }, { status: 404 });
    }

    const [entitlements, formConfig] = await Promise.all([
      getWorkspaceEntitlements(prisma, waitlist.workspaceId),
      getPublishedFormConfig(prisma, waitListId),
    ]);

    const field = formConfig?.customFields?.find(
      (entry) => entry.id.toLowerCase() === fieldId.toLowerCase() && entry.type === "file",
    );
    if (!field) {
      return NextResponse.json({ error: "File upload field not found." }, { status: 400 });
    }

    const planMaxMb = entitlements.maxUploadMb || 10;
    const fieldMaxMb = Math.min(field.maxFileSizeMb || 10, planMaxMb);
    const maxBytes = fieldMaxMb * 1024 * 1024;
    if (file.size <= 0 || file.size > maxBytes) {
      return NextResponse.json(
        { error: `File must be smaller than ${fieldMaxMb}MB.` },
        { status: 400 },
      );
    }

    const mime = String(file.type || "").toLowerCase();
    const ext = ALLOWED_EXTENSIONS.get(mime);
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported file type. Upload PDF, PNG, JPG, WebP, CSV, TXT, DOCX, or ZIP." },
        { status: 400 },
      );
    }

    if (Array.isArray(field.allowedMimeTypes) && field.allowedMimeTypes.length > 0) {
      const matchesAllowed = field.allowedMimeTypes.some((pattern) => {
        const clean = String(pattern || "")
          .trim()
          .toLowerCase();
        if (!clean) return false;
        if (clean.endsWith("/*")) return mime.startsWith(clean.slice(0, -1));
        return mime === clean;
      });
      if (!matchesAllowed) {
        return NextResponse.json(
          { error: `File type ${mime || "unknown"} is not allowed for this question.` },
          { status: 400 },
        );
      }
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = String(file.name || `upload.${ext}`)
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 120);
    const bucket = field.privateUpload ? env.R2_PRIVATE_BUCKET_NAME : env.R2_BUCKET_NAME;
    if (!bucket || (field.privateUpload && bucket === env.R2_BUCKET_NAME))
      return NextResponse.json({ error: "Private file storage is unavailable." }, { status: 503 });
    const key = field.privateUpload
      ? `form-uploads/private/${waitListId}/${field.id}/${nanoid()}.${ext}`
      : `form-uploads/${waitListId}/${nanoid()}.${ext}`;

    const disposition = `attachment; filename="${safeName}"`;
    const privateBucket = field.privateUpload ? privateUploadsBucket() : null;
    if (privateBucket) {
      await privateBucket.put(key, buffer, {
        httpMetadata: { contentType: mime, contentDisposition: disposition },
      });
    } else {
      await r2.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: buffer,
          ContentType: mime,
          ContentDisposition: disposition,
        }),
      );
    }

    const url = field.privateUpload ? "" : `${env.NEXT_PUBLIC_R2_PUBLIC_URL}/${key}`;
    return NextResponse.json({
      key,
      url,
      name: safeName,
      size: file.size,
      type: mime,
    });
  } catch (error) {
    console.error("Form upload error:", error);
    return NextResponse.json({ error: "Could not upload file." }, { status: 500 });
  }
}
