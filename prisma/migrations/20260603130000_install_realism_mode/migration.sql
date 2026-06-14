-- Install Realism Mode: generic install difficulty profiles plus user install choices.
-- These profiles are not vehicle-specific repair instructions or fitment confirmation.

CREATE TABLE "InstallProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "partCategory" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "diyScore" INTEGER NOT NULL,
    "estimatedHoursMin" INTEGER NOT NULL,
    "estimatedHoursMax" INTEGER NOT NULL,
    "requiredToolsJson" TEXT NOT NULL,
    "requiredSkillsJson" TEXT NOT NULL,
    "commonProblemsJson" TEXT NOT NULL,
    "safetyNotesJson" TEXT NOT NULL,
    "shopRecommended" BOOLEAN NOT NULL DEFAULT false,
    "postInstallServicesJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE UNIQUE INDEX "InstallProfile_partCategory_key" ON "InstallProfile"("partCategory");

CREATE TABLE "BuildItemInstallPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buildId" TEXT NOT NULL,
    "buildTimelineItemId" TEXT NOT NULL,
    "installProfileId" TEXT NOT NULL,
    "userInstallChoice" TEXT NOT NULL DEFAULT 'NOT_SURE',
    "userNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BuildItemInstallPlan_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuildItemInstallPlan_buildTimelineItemId_fkey" FOREIGN KEY ("buildTimelineItemId") REFERENCES "BuildTimelineItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuildItemInstallPlan_installProfileId_fkey" FOREIGN KEY ("installProfileId") REFERENCES "InstallProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "BuildItemInstallPlan_buildTimelineItemId_key" ON "BuildItemInstallPlan"("buildTimelineItemId");
CREATE INDEX "BuildItemInstallPlan_buildId_idx" ON "BuildItemInstallPlan"("buildId");
