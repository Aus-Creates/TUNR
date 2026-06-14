-- CreateTable
CREATE TABLE "FitmentClaim" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buildId" TEXT NOT NULL,
    "buildPartId" TEXT,
    "vehicleId" TEXT,
    "partId" TEXT,
    "claimText" TEXT NOT NULL,
    "claimType" TEXT NOT NULL,
    "confidenceLevel" TEXT NOT NULL DEFAULT 'LOW',
    "sourceEvidenceCount" INTEGER NOT NULL DEFAULT 0,
    "supportingEvidenceCount" INTEGER NOT NULL DEFAULT 0,
    "conflictingEvidenceCount" INTEGER NOT NULL DEFAULT 0,
    "lastVerifiedAt" DATETIME,
    "reviewerId" TEXT,
    "reviewStatus" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "conflictStatus" TEXT NOT NULL DEFAULT 'NEEDS_REVIEW',
    "whatItProves" TEXT NOT NULL,
    "whatItDoesNotProve" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FitmentClaim_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FitmentClaim_buildPartId_fkey" FOREIGN KEY ("buildPartId") REFERENCES "SavedBuildPart" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "FitmentClaim_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AdminReviewItem" (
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
    CONSTRAINT "AdminReviewItem_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AdminReviewItem_fitmentClaimId_fkey" FOREIGN KEY ("fitmentClaimId") REFERENCES "FitmentClaim" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_AdminReviewItem" ("adminNotes", "buildId", "createdAt", "decidedAt", "fitmentClaimId", "id", "partId", "reviewerId", "status", "subjectId", "subjectType", "submittedById", "summary", "title", "updatedAt", "uploadBatchId", "uploadedAssetId", "vehicleId") SELECT "adminNotes", "buildId", "createdAt", "decidedAt", "fitmentClaimId", "id", "partId", "reviewerId", "status", "subjectId", "subjectType", "submittedById", "summary", "title", "updatedAt", "uploadBatchId", "uploadedAssetId", "vehicleId" FROM "AdminReviewItem";
DROP TABLE "AdminReviewItem";
ALTER TABLE "new_AdminReviewItem" RENAME TO "AdminReviewItem";
CREATE UNIQUE INDEX "AdminReviewItem_uploadedAssetId_key" ON "AdminReviewItem"("uploadedAssetId");
CREATE TABLE "new_EvidenceSource" (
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
    CONSTRAINT "EvidenceSource_fitmentClaimId_fkey" FOREIGN KEY ("fitmentClaimId") REFERENCES "FitmentClaim" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "EvidenceSource_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "UploadedAsset" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_EvidenceSource" ("adminNotes", "assetId", "buildId", "confidenceLevel", "conflictStatus", "createdAt", "evidenceCount", "fitmentClaimId", "id", "lastVerifiedAt", "partId", "reviewedById", "sourceType", "sourceUrl", "status", "submittedById", "title", "updatedAt", "vehicleId", "whatItDoesNotProve", "whatItProves") SELECT "adminNotes", "assetId", "buildId", "confidenceLevel", "conflictStatus", "createdAt", "evidenceCount", "fitmentClaimId", "id", "lastVerifiedAt", "partId", "reviewedById", "sourceType", "sourceUrl", "status", "submittedById", "title", "updatedAt", "vehicleId", "whatItDoesNotProve", "whatItProves" FROM "EvidenceSource";
DROP TABLE "EvidenceSource";
ALTER TABLE "new_EvidenceSource" RENAME TO "EvidenceSource";
CREATE TABLE "new_UploadedAsset" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "uploadBatchId" TEXT,
    "uploadedById" TEXT,
    "assetType" TEXT NOT NULL,
    "assetPurpose" TEXT NOT NULL DEFAULT 'OTHER',
    "status" TEXT NOT NULL DEFAULT 'QUARANTINED',
    "originalFilename" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "detectedMimeType" TEXT NOT NULL,
    "licenseStatus" TEXT NOT NULL,
    "allowedUsage" TEXT NOT NULL,
    "trustedForFitment" BOOLEAN NOT NULL DEFAULT false,
    "downloadable" BOOLEAN NOT NULL DEFAULT false,
    "reviewedById" TEXT,
    "reviewedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UploadedAsset_uploadBatchId_fkey" FOREIGN KEY ("uploadBatchId") REFERENCES "UploadBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "UploadedAsset_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "UploadedAsset_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_UploadedAsset" ("allowedUsage", "assetType", "createdAt", "detectedMimeType", "fileSizeBytes", "id", "licenseStatus", "originalFilename", "sha256", "status", "storagePath", "updatedAt", "uploadBatchId", "uploadedById") SELECT "allowedUsage", "assetType", "createdAt", "detectedMimeType", "fileSizeBytes", "id", "licenseStatus", "originalFilename", "sha256", "status", "storagePath", "updatedAt", "uploadBatchId", "uploadedById" FROM "UploadedAsset";
DROP TABLE "UploadedAsset";
ALTER TABLE "new_UploadedAsset" RENAME TO "UploadedAsset";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
