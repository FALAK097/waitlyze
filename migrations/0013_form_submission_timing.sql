-- Completion timestamps are recorded prospectively, including resumed drafts.
-- Historical createdAt values can describe draft creation and are not backfilled.
ALTER TABLE sign_ups ADD COLUMN submittedAt DATETIME;
