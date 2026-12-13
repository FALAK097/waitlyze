ALTER TABLE sign_ups ADD COLUMN draftExpiresAt DATETIME;
ALTER TABLE sign_ups ADD COLUMN draftState JSONB;
ALTER TABLE sign_ups ADD COLUMN editHash TEXT;
ALTER TABLE sign_ups ADD COLUMN editUntil DATETIME;
ALTER TABLE sign_ups ADD COLUMN editPolicy JSONB;
ALTER TABLE sign_ups ADD COLUMN editRevision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sign_ups ADD COLUMN editHistory JSONB;
CREATE UNIQUE INDEX sign_ups_editHash_key ON sign_ups(editHash);
CREATE INDEX sign_ups_submissionStatus_draftExpiresAt_idx ON sign_ups(submissionStatus,draftExpiresAt);
CREATE TABLE response_views (
 id TEXT NOT NULL PRIMARY KEY,
 userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
 waitListId TEXT NOT NULL REFERENCES wait_lists(id) ON DELETE CASCADE ON UPDATE CASCADE,
 name TEXT NOT NULL, config JSONB NOT NULL
);
CREATE UNIQUE INDEX response_views_userId_waitListId_name_key ON response_views(userId,waitListId,name);
