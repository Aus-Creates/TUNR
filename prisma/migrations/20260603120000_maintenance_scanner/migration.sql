-- Adds user-reported maintenance readiness scans.
-- These records are not diagnostics, fitment proof, or safety certification.

CREATE TABLE "MaintenanceScan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buildId" TEXT NOT NULL,
    "hasCheckEngineLight" BOOLEAN,
    "hasOverheating" BOOLEAN,
    "hasOilLeak" BOOLEAN,
    "hasCoolantLeak" BOOLEAN,
    "hasRoughIdle" BOOLEAN,
    "hasMisfire" BOOLEAN,
    "hasBrakeIssue" BOOLEAN,
    "hasSuspensionNoise" BOOLEAN,
    "hasTransmissionIssue" BOOLEAN,
    "tireCondition" TEXT NOT NULL DEFAULT 'UNSURE',
    "lastOilChangeStatus" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "lastBrakeServiceStatus" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "lastCoolantServiceStatus" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "hasRustConcern" BOOLEAN,
    "hasElectricalIssue" BOOLEAN,
    "resultStatus" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "keyIssuesJson" TEXT NOT NULL,
    "recommendedNextStepsJson" TEXT NOT NULL,
    "answeredQuestionCount" INTEGER NOT NULL DEFAULT 0,
    "skippedQuestionCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MaintenanceScan_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "MaintenanceScan_buildId_createdAt_idx" ON "MaintenanceScan"("buildId", "createdAt");
