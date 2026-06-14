-- Budget Reality Checker: user-entered item costs, build assumptions, and estimate snapshots.

CREATE TABLE "BuildBudgetSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buildId" TEXT NOT NULL,
    "includeLabor" BOOLEAN NOT NULL DEFAULT true,
    "includeTools" BOOLEAN NOT NULL DEFAULT true,
    "includeConsumables" BOOLEAN NOT NULL DEFAULT true,
    "conservativeMode" BOOLEAN NOT NULL DEFAULT false,
    "userOwnsTools" BOOLEAN NOT NULL DEFAULT false,
    "hasFriendHelp" BOOLEAN NOT NULL DEFAULT false,
    "worksAtShop" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BuildBudgetSettings_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "BuildBudgetSettings_buildId_key" ON "BuildBudgetSettings"("buildId");

CREATE TABLE "BuildItemBudget" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buildId" TEXT NOT NULL,
    "buildTimelineItemId" TEXT NOT NULL,
    "estimatedPartCost" INTEGER,
    "actualPartCost" INTEGER,
    "costStatus" TEXT NOT NULL DEFAULT 'ESTIMATED',
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BuildItemBudget_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuildItemBudget_buildTimelineItemId_fkey" FOREIGN KEY ("buildTimelineItemId") REFERENCES "BuildTimelineItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "BuildItemBudget_buildTimelineItemId_key" ON "BuildItemBudget"("buildTimelineItemId");
CREATE INDEX "BuildItemBudget_buildId_idx" ON "BuildItemBudget"("buildId");

CREATE TABLE "BudgetEstimate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buildId" TEXT NOT NULL,
    "listedPartsTotal" INTEGER NOT NULL,
    "maintenanceFirstTotal" INTEGER NOT NULL DEFAULT 0,
    "supportPartsMin" INTEGER NOT NULL,
    "supportPartsMax" INTEGER NOT NULL,
    "toolsMin" INTEGER NOT NULL,
    "toolsMax" INTEGER NOT NULL,
    "consumablesMin" INTEGER NOT NULL,
    "consumablesMax" INTEGER NOT NULL,
    "laborMin" INTEGER NOT NULL,
    "laborMax" INTEGER NOT NULL,
    "serviceMin" INTEGER NOT NULL,
    "serviceMax" INTEGER NOT NULL,
    "bufferMin" INTEGER NOT NULL,
    "bufferMax" INTEGER NOT NULL,
    "realisticTotalMin" INTEGER NOT NULL,
    "realisticTotalMax" INTEGER NOT NULL,
    "biggestCostDriversJson" TEXT NOT NULL,
    "missingCostsJson" TEXT NOT NULL,
    "breakdownJson" TEXT NOT NULL,
    "settingsSnapshotJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BudgetEstimate_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "BudgetEstimate_buildId_createdAt_idx" ON "BudgetEstimate"("buildId", "createdAt");
