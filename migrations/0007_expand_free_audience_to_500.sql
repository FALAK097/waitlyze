-- Existing databases may have applied the earlier first-100 visibility migration.
-- Reveal the first 500 surviving signups in each workspace without changing
-- the lifetime usage counter or exposing later signups.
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
    WHERE waitlist."workspaceId" IS NOT NULL
  ) WHERE ordinal <= 500
);
