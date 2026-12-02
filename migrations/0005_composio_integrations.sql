CREATE TABLE IF NOT EXISTS "workspace_composio_connections" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "workspaceId" TEXT NOT NULL,
  "toolkitSlug" TEXT NOT NULL,
  "connectedAccountId" TEXT NOT NULL,
  "accountLabel" TEXT,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdByUserId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "workspace_composio_connections_workspaceId_fkey"
    FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "workspace_composio_connections_connectedAccountId_key"
  ON "workspace_composio_connections"("connectedAccountId");
CREATE UNIQUE INDEX IF NOT EXISTS "workspace_composio_connections_workspaceId_toolkitSlug_connectedAccountId_key"
  ON "workspace_composio_connections"("workspaceId", "toolkitSlug", "connectedAccountId");
CREATE INDEX IF NOT EXISTS "workspace_composio_connections_workspaceId_toolkitSlug_status_idx"
  ON "workspace_composio_connections"("workspaceId", "toolkitSlug", "status");

CREATE TABLE IF NOT EXISTS "composio_connection_attempts" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "workspaceId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "toolkitSlug" TEXT NOT NULL,
  "expectedAccountId" TEXT,
  "expiresAt" DATETIME NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "composio_connection_attempts_workspaceId_fkey"
    FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "composio_connection_attempts_workspaceId_userId_expiresAt_idx"
  ON "composio_connection_attempts"("workspaceId", "userId", "expiresAt");

CREATE TABLE IF NOT EXISTS "waitlist_composio_actions" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "waitListId" TEXT,
  "scopeKey" TEXT NOT NULL DEFAULT '*',
  "workspaceId" TEXT NOT NULL,
  "connectionId" TEXT NOT NULL,
  "trigger" TEXT NOT NULL,
  "toolSlug" TEXT NOT NULL,
  "arguments" JSONB NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "lastRunAt" DATETIME,
  "lastErrorCode" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "waitlist_composio_actions_waitListId_fkey"
    FOREIGN KEY ("waitListId") REFERENCES "wait_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "waitlist_composio_actions_connectionId_fkey"
    FOREIGN KEY ("connectionId") REFERENCES "workspace_composio_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "waitlist_composio_actions_workspaceId_scopeKey_connectionId_trigger_toolSlug_key"
  ON "waitlist_composio_actions"("workspaceId", "scopeKey", "connectionId", "trigger", "toolSlug");
CREATE INDEX IF NOT EXISTS "waitlist_composio_actions_workspaceId_enabled_trigger_idx"
  ON "waitlist_composio_actions"("workspaceId", "enabled", "trigger");
CREATE INDEX IF NOT EXISTS "waitlist_composio_actions_waitListId_enabled_trigger_idx"
  ON "waitlist_composio_actions"("waitListId", "enabled", "trigger");
CREATE INDEX IF NOT EXISTS "waitlist_composio_actions_workspaceId_connectionId_idx"
  ON "waitlist_composio_actions"("workspaceId", "connectionId");

DELETE FROM "composio_connection_attempts" WHERE "expiresAt" < CURRENT_TIMESTAMP;
