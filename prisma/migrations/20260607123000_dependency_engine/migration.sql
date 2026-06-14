-- Generic dependency engine and before-you-buy warning persistence.

ALTER TABLE "BuildTimelineItem" ADD COLUMN "partCategory" TEXT;

CREATE TABLE "DependencyRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "triggerCategory" TEXT NOT NULL,
    "dependencyTitle" TEXT NOT NULL,
    "dependencyCategory" TEXT NOT NULL,
    "dependencyType" TEXT NOT NULL,
    "requirementLevel" TEXT NOT NULL,
    "conditionText" TEXT,
    "reason" TEXT NOT NULL,
    "confidence" INTEGER NOT NULL DEFAULT 60,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE INDEX "DependencyRule_triggerCategory_idx" ON "DependencyRule"("triggerCategory");

CREATE TABLE "WarningRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "triggerCategory" TEXT NOT NULL,
    "warningType" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "whatToCheck" TEXT NOT NULL,
    "confidence" INTEGER NOT NULL DEFAULT 55,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE INDEX "WarningRule_triggerCategory_idx" ON "WarningRule"("triggerCategory");

CREATE TABLE "BuildDependencyFinding" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buildId" TEXT NOT NULL,
    "triggerBuildItemId" TEXT NOT NULL,
    "dependencyRuleId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'MISSING',
    "userDismissReason" TEXT,
    "notes" TEXT,
    "addedTimelineItemId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BuildDependencyFinding_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuildDependencyFinding_triggerBuildItemId_fkey" FOREIGN KEY ("triggerBuildItemId") REFERENCES "BuildTimelineItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuildDependencyFinding_dependencyRuleId_fkey" FOREIGN KEY ("dependencyRuleId") REFERENCES "DependencyRule" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "BuildDependencyFinding_triggerBuildItemId_dependencyRuleId_key" ON "BuildDependencyFinding"("triggerBuildItemId", "dependencyRuleId");
CREATE INDEX "BuildDependencyFinding_buildId_status_idx" ON "BuildDependencyFinding"("buildId", "status");

CREATE TABLE "BuildPlanningWarning" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buildId" TEXT NOT NULL,
    "triggerBuildItemId" TEXT NOT NULL,
    "warningRuleId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "userDismissReason" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BuildPlanningWarning_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuildPlanningWarning_triggerBuildItemId_fkey" FOREIGN KEY ("triggerBuildItemId") REFERENCES "BuildTimelineItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuildPlanningWarning_warningRuleId_fkey" FOREIGN KEY ("warningRuleId") REFERENCES "WarningRule" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "BuildPlanningWarning_triggerBuildItemId_warningRuleId_key" ON "BuildPlanningWarning"("triggerBuildItemId", "warningRuleId");
CREATE INDEX "BuildPlanningWarning_buildId_status_idx" ON "BuildPlanningWarning"("buildId", "status");
