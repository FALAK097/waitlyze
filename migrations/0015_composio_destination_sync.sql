CREATE TABLE IF NOT EXISTS "integration_destinations" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "workspaceId" TEXT NOT NULL,
  "connectionId" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "eventTypes" JSONB NOT NULL DEFAULT '[]',
  "fieldMapping" JSONB NOT NULL DEFAULT '{}',
  "settings" JSONB NOT NULL DEFAULT '{}',
  "lastTestedAt" DATETIME,
  "lastErrorCode" TEXT,
  "createdByUserId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "integration_destinations_workspaceId_fkey"
    FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "integration_destinations_connectionId_fkey"
    FOREIGN KEY ("connectionId") REFERENCES "workspace_composio_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "integration_destinations_workspaceId_name_key"
  ON "integration_destinations"("workspaceId", "name");
CREATE INDEX IF NOT EXISTS "integration_destinations_workspaceId_provider_status_idx"
  ON "integration_destinations"("workspaceId", "provider", "status");
CREATE INDEX IF NOT EXISTS "integration_destinations_connectionId_status_idx"
  ON "integration_destinations"("connectionId", "status");

CREATE TABLE IF NOT EXISTS "integration_deliveries" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "destinationId" TEXT NOT NULL,
  "eventKey" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "sourceId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "availableAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lockedAt" DATETIME,
  "processedAt" DATETIME,
  "providerRecordId" TEXT,
  "lastErrorCode" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "integration_deliveries_destinationId_fkey"
    FOREIGN KEY ("destinationId") REFERENCES "integration_destinations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "integration_deliveries_destinationId_eventKey_key"
  ON "integration_deliveries"("destinationId", "eventKey");
CREATE INDEX IF NOT EXISTS "integration_deliveries_destinationId_createdAt_idx"
  ON "integration_deliveries"("destinationId", "createdAt");
CREATE INDEX IF NOT EXISTS "integration_deliveries_status_availableAt_idx"
  ON "integration_deliveries"("status", "availableAt");
