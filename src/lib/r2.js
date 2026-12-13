import { S3Client } from "@aws-sdk/client-s3";
import { getCloudflareContext } from "@opennextjs/cloudflare";

import { env } from "@/lib/env.mjs";

export const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  },
});

export function privateUploadsBucket() {
  try {
    return getCloudflareContext().env.WAITLYZE_PRIVATE_UPLOADS || null;
  } catch {
    return null;
  }
}
