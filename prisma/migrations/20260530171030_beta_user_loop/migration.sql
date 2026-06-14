/*
  Warnings:

  - Made the column `ownerId` on table `SavedBuild` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "lastLoginAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "passwordHash" TEXT;

-- CreateTable
CREATE TABLE "AuthSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "sessionTokenHash" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuthSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MagicLinkToken" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "userId" TEXT,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "consumedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MagicLinkToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EvidenceSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "submittedById" TEXT,
    "reviewedById" TEXT,
    "buildId" TEXT,
    "vehicleId" TEXT,
    "partId" TEXT,
    "fitmentClaimId" TEXT,
    "title" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "confidenceLevel" TEXT NOT NULL DEFAULT 'LOW',
    "whatItProves" TEXT NOT NULL,
    "whatItDoesNotProve" TEXT NOT NULL,
    "evidenceCount" INTEGER NOT NULL DEFAULT 1,
    "lastVerifiedAt" DATETIME,
    "conflictStatus" TEXT NOT NULL DEFAULT 'NEEDS_REVIEW',
    "status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "sourceUrl" TEXT,
    "assetId" TEXT,
    "adminNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "EvidenceSource_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "EvidenceSource_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "EvidenceSource_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "EvidenceSource_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "UploadedAsset" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UploadedAsset" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "uploadBatchId" TEXT,
    "uploadedById" TEXT,
    "assetType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'QUARANTINED',
    "originalFilename" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "detectedMimeType" TEXT NOT NULL,
    "licenseStatus" TEXT NOT NULL,
    "allowedUsage" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UploadedAsset_uploadBatchId_fkey" FOREIGN KEY ("uploadBatchId") REFERENCES "UploadBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "UploadedAsset_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AdminReviewItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "subjectType" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "submittedById" TEXT,
    "reviewerId" TEXT,
    "uploadBatchId" TEXT,
    "uploadedAssetId" TEXT,
    "buildId" TEXT,
    "vehicleId" TEXT,
    "partId" TEXT,
    "fitmentClaimId" TEXT,
    "adminNotes" TEXT,
    "decidedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AdminReviewItem_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AdminReviewItem_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AdminReviewItem_uploadBatchId_fkey" FOREIGN KEY ("uploadBatchId") REFERENCES "UploadBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AdminReviewItem_uploadedAssetId_fkey" FOREIGN KEY ("uploadedAssetId") REFERENCES "UploadedAsset" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AdminReviewItem_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BuildShareLink" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buildId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "shareId" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "expiresAt" DATETIME,
    "lastAccessedAt" DATETIME,
    CONSTRAINT "BuildShareLink_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuildShareLink_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "subjectType" TEXT NOT NULL,
    "subjectId" TEXT,
    "metadataJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- Backfill legacy local beta builds before making ownerId required.
-- Fresh databases have no rows here; older prototype databases may have anonymous SavedBuild rows.
INSERT OR IGNORE INTO "User" ("id", "email", "name", "role", "createdAt", "updatedAt")
VALUES ('demo-user', 'demo@buildfit.local', 'BuildFit Demo Admin', 'ADMIN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

UPDATE "SavedBuild"
SET "ownerId" = 'demo-user'
WHERE "ownerId" IS NULL OR "ownerId" = '';

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_SavedBuild" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "vehicleId" TEXT,
    "vehicleSnapshotJson" TEXT NOT NULL,
    "buildGoal" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "overallConfidenceScore" INTEGER NOT NULL DEFAULT 0,
    "riskLevel" TEXT NOT NULL DEFAULT 'Medium',
    "compatibilityStatus" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "buildHealthJson" TEXT NOT NULL,
    "warningsJson" TEXT NOT NULL,
    "requiredMissingPartsJson" TEXT NOT NULL,
    "sourceSummaryJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "lastOpenedAt" DATETIME,
    CONSTRAINT "SavedBuild_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SavedBuild" ("buildGoal", "buildHealthJson", "compatibilityStatus", "createdAt", "description", "id", "lastOpenedAt", "name", "overallConfidenceScore", "ownerId", "requiredMissingPartsJson", "riskLevel", "sourceSummaryJson", "status", "updatedAt", "vehicleId", "vehicleSnapshotJson", "warningsJson") SELECT "buildGoal", "buildHealthJson", "compatibilityStatus", "createdAt", "description", "id", "lastOpenedAt", "name", "overallConfidenceScore", "ownerId", "requiredMissingPartsJson", "riskLevel", "sourceSummaryJson", "status", "updatedAt", "vehicleId", "vehicleSnapshotJson", "warningsJson" FROM "SavedBuild";
DROP TABLE "SavedBuild";
ALTER TABLE "new_SavedBuild" RENAME TO "SavedBuild";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "AuthSession_sessionTokenHash_key" ON "AuthSession"("sessionTokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "MagicLinkToken_tokenHash_key" ON "MagicLinkToken"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "AdminReviewItem_uploadedAssetId_key" ON "AdminReviewItem"("uploadedAssetId");

-- CreateIndex
CREATE UNIQUE INDEX "BuildShareLink_shareId_key" ON "BuildShareLink"("shareId");
