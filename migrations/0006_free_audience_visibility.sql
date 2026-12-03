ALTER TABLE "sign_ups" ADD COLUMN "freeAudienceVisible" BOOLEAN NOT NULL DEFAULT false;

UPDATE "sign_ups"
SET "freeAudienceVisible" = true
WHERE "id" IN (
  SELECT "id" FROM (
    SELECT signup."id",
      ROW_NUMBER() OVER (
        PARTITION BY waitlist."workspaceId"
        ORDER BY REPLACE(signup."createdAt", ' ', 'T'), signup."id"
      ) AS ordinal
    FROM "sign_ups" AS signup
    INNER JOIN "wait_lists" AS waitlist ON waitlist."id" = signup."waitListId"
  ) WHERE ordinal <= 500
);

UPDATE "sign_ups" SET "freeAudienceVisible" = true
WHERE "waitListId" IN (SELECT "id" FROM "wait_lists" WHERE "workspaceId" IS NULL);

CREATE INDEX "sign_ups_waitListId_freeAudienceVisible_createdAt_id_idx"
ON "sign_ups"("waitListId", "freeAudienceVisible", "createdAt", "id");
