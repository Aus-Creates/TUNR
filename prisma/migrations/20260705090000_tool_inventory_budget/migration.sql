-- Persist user-default and build-specific tool inventories.
-- These tables are additive and do not change existing build or budget records.

CREATE TABLE "UserToolInventory" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "ownerId" TEXT NOT NULL,
  "toolsJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "UserToolInventory_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "BuildToolInventory" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "buildId" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "toolsJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "BuildToolInventory_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "BuildToolInventory_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "UserToolInventory_ownerId_key" ON "UserToolInventory"("ownerId");
CREATE UNIQUE INDEX "BuildToolInventory_buildId_key" ON "BuildToolInventory"("buildId");
CREATE INDEX "BuildToolInventory_ownerId_idx" ON "BuildToolInventory"("ownerId");
