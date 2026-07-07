CREATE TABLE "VehicleGenerationReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "make" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "generation" TEXT NOT NULL,
  "startYear" INTEGER NOT NULL,
  "endYear" INTEGER NOT NULL,
  "bodyStyle" TEXT,
  "engineSummary" TEXT,
  "transmissionSummary" TEXT,
  "drivetrainSummary" TEXT,
  "notes" TEXT,
  "sourceUrlsJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "VehicleYearReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "make" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "modelYear" INTEGER NOT NULL,
  "exists" BOOLEAN NOT NULL,
  "generationId" TEXT,
  "bodyStyle" TEXT,
  "trimsJson" TEXT,
  "drivetrainOptionsJson" TEXT,
  "engineOptionsJson" TEXT,
  "transmissionOptionsJson" TEXT,
  "noModelReason" TEXT,
  "notes" TEXT,
  "sourceUrlsJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "VehicleYearReference_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "VehicleGenerationReference" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "EngineReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "make" TEXT NOT NULL,
  "family" TEXT NOT NULL,
  "code" TEXT,
  "displacement" TEXT,
  "architecture" TEXT,
  "fuelSystem" TEXT,
  "horsepower" TEXT,
  "torque" TEXT,
  "modelYearsJson" TEXT NOT NULL,
  "notes" TEXT,
  "sourceUrlsJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "TransmissionReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "make" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "speeds" INTEGER,
  "code" TEXT,
  "modelYearsJson" TEXT NOT NULL,
  "notes" TEXT,
  "sourceUrlsJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "PartReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "category" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "oemPartNumber" TEXT,
  "aftermarketPartNumbersJson" TEXT NOT NULL,
  "position" TEXT,
  "notes" TEXT,
  "sourceUrlsJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "EvidenceSourceReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "url" TEXT NOT NULL,
  "evidenceType" TEXT NOT NULL,
  "publisher" TEXT,
  "retrievedAt" DATETIME,
  "licensePosture" TEXT NOT NULL,
  "notes" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "FitmentClaimReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "sourceVehicle" TEXT NOT NULL,
  "compatibleVehicleOrYearRange" TEXT NOT NULL,
  "partId" TEXT,
  "partCategory" TEXT NOT NULL,
  "partName" TEXT NOT NULL,
  "oemPartNumber" TEXT,
  "aftermarketPartNumbersJson" TEXT NOT NULL,
  "fitmentNotes" TEXT NOT NULL,
  "exclusions" TEXT,
  "confidenceLevel" TEXT NOT NULL,
  "evidenceSourceUrl" TEXT NOT NULL,
  "evidenceType" TEXT NOT NULL,
  "requiresVinCheck" BOOLEAN NOT NULL DEFAULT true,
  "requiresTrimCheck" BOOLEAN NOT NULL DEFAULT true,
  "requiresDrivetrainCheck" BOOLEAN NOT NULL DEFAULT true,
  "requiresTransmissionCheck" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "FitmentClaimReference_partId_fkey" FOREIGN KEY ("partId") REFERENCES "PartReference" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "RepairGuideReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "affectedYears" TEXT NOT NULL,
  "jobName" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "symptomsJson" TEXT NOT NULL,
  "requiredPartsJson" TEXT NOT NULL,
  "requiredToolsJson" TEXT NOT NULL,
  "torqueSpecsJson" TEXT,
  "fluidTypeCapacity" TEXT,
  "estimatedDifficulty" TEXT NOT NULL,
  "estimatedLaborTime" TEXT,
  "notesForTunr" TEXT NOT NULL,
  "sourceUrlsJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "RepairStepSummaryReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "repairGuideId" TEXT NOT NULL,
  "sequence" INTEGER NOT NULL,
  "summaryOnly" TEXT NOT NULL,
  "sourceUrl" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "RepairStepSummaryReference_repairGuideId_fkey" FOREIGN KEY ("repairGuideId") REFERENCES "RepairGuideReference" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "TorqueSpecReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "repairGuideId" TEXT,
  "component" TEXT NOT NULL,
  "specValue" TEXT,
  "unit" TEXT,
  "condition" TEXT,
  "sourceUrl" TEXT,
  "licenseStatus" TEXT NOT NULL,
  "notes" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "TorqueSpecReference_repairGuideId_fkey" FOREIGN KEY ("repairGuideId") REFERENCES "RepairGuideReference" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "MaintenanceItemReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "affectedYears" TEXT NOT NULL,
  "code" TEXT,
  "title" TEXT NOT NULL,
  "intervalLogic" TEXT NOT NULL,
  "affectedVehicleQuery" TEXT NOT NULL,
  "sourceUrl" TEXT,
  "notes" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "KnownIssueReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "modelYearRange" TEXT NOT NULL,
  "issue" TEXT NOT NULL,
  "affectedSystem" TEXT NOT NULL,
  "symptomsJson" TEXT NOT NULL,
  "severity" TEXT NOT NULL,
  "relatedPartsJson" TEXT NOT NULL,
  "sourceUrlsJson" TEXT NOT NULL,
  "warningText" TEXT NOT NULL,
  "requiresVinCheck" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "CompatibilityWarningReference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "vehicleQuery" TEXT NOT NULL,
  "warningText" TEXT NOT NULL,
  "triggerCondition" TEXT NOT NULL,
  "severity" TEXT NOT NULL,
  "sourceUrlsJson" TEXT NOT NULL,
  "requiresVinCheck" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE INDEX "VehicleGenerationReference_make_model_startYear_endYear_idx" ON "VehicleGenerationReference"("make", "model", "startYear", "endYear");
CREATE UNIQUE INDEX "VehicleYearReference_make_model_modelYear_key" ON "VehicleYearReference"("make", "model", "modelYear");
CREATE INDEX "VehicleYearReference_make_model_exists_idx" ON "VehicleYearReference"("make", "model", "exists");
CREATE INDEX "FitmentClaimReference_partCategory_confidenceLevel_idx" ON "FitmentClaimReference"("partCategory", "confidenceLevel");
CREATE UNIQUE INDEX "RepairStepSummaryReference_repairGuideId_sequence_key" ON "RepairStepSummaryReference"("repairGuideId", "sequence");
