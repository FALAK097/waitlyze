-- Waitlyze Projects (Waitlists + Forms) & Monthly Free Visibility Foundation
ALTER TABLE "workspaces" ADD COLUMN "monthlySignupUsageCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "workspaces" ADD COLUMN "signupUsageMonth" TEXT;

UPDATE "workspaces"
SET
  "signupUsageMonth" = strftime('%Y-%m', 'now'),
  "monthlySignupUsageCount" = COALESCE((
    SELECT COUNT(*)
    FROM "sign_ups" AS s
    INNER JOIN "wait_lists" AS w ON w."id" = s."waitListId"
    WHERE w."workspaceId" = "workspaces"."id"
      AND s."freeAudienceVisible" = 1
      AND strftime('%Y-%m', REPLACE(s."createdAt", ' ', 'T')) = strftime('%Y-%m', 'now')
  ), 0);

ALTER TABLE "wait_lists" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'WAITLIST';
ALTER TABLE "wait_lists" ADD COLUMN "presentationMode" TEXT NOT NULL DEFAULT 'LANDING_PAGE';
ALTER TABLE "wait_lists" ADD COLUMN "submissionPolicy" TEXT NOT NULL DEFAULT 'UNIQUE_EMAIL';
ALTER TABLE "wait_lists" ADD COLUMN "maxSubmissions" INTEGER;
ALTER TABLE "wait_lists" ADD COLUMN "opensAt" DATETIME;
ALTER TABLE "wait_lists" ADD COLUMN "closesAt" DATETIME;
ALTER TABLE "wait_lists" ADD COLUMN "overflowMode" TEXT NOT NULL DEFAULT 'CLOSE';

CREATE INDEX "wait_lists_workspaceId_kind_status_idx"
ON "wait_lists"("workspaceId", "kind", "status");

DROP INDEX IF EXISTS "sign_ups_waitListId_emailNormalized_key";

ALTER TABLE "sign_ups" ADD COLUMN "dedupeKey" TEXT;
ALTER TABLE "sign_ups" ADD COLUMN "submissionStatus" TEXT NOT NULL DEFAULT 'COMPLETED';
ALTER TABLE "sign_ups" ADD COLUMN "qualificationScore" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "sign_ups" ADD COLUMN "tags" JSONB;
ALTER TABLE "sign_ups" ADD COLUMN "hiddenFields" JSONB;
ALTER TABLE "sign_ups" ADD COLUMN "endingId" TEXT;
ALTER TABLE "sign_ups" ADD COLUMN "resumeTokenHash" TEXT;

UPDATE "sign_ups"
SET "dedupeKey" = "emailNormalized"
WHERE "emailNormalized" IS NOT NULL;

CREATE INDEX "sign_ups_waitListId_emailNormalized_idx"
ON "sign_ups"("waitListId", "emailNormalized");

CREATE UNIQUE INDEX "sign_ups_waitListId_dedupeKey_key"
ON "sign_ups"("waitListId", "dedupeKey");

CREATE UNIQUE INDEX "sign_ups_resumeTokenHash_key"
ON "sign_ups"("resumeTokenHash");

CREATE INDEX "sign_ups_waitListId_submissionStatus_createdAt_idx"
ON "sign_ups"("waitListId", "submissionStatus", "createdAt");
