import { prisma } from "@/lib/db/client";
import { stringifyJson } from "@/lib/db/json";
import type { LicenseStatus } from "@/lib/db/repositories/uploads.repository";

export interface ManualAssetInput {
  uploadBatchId: string;
  title: string;
  guideType: string;
  relatedVehicleId?: string | null;
  relatedPartId?: string | null;
  licenseStatus: LicenseStatus;
  allowedUsage: string;
  originalUrl?: string | null;
  pageCount?: number | null;
  extractedMetadata?: unknown;
  safetyWarnings?: string[];
}

export interface ModelAssetInput {
  uploadBatchId: string;
  relatedPartId?: string | null;
  modelFormat: string;
  unitSystem?: string | null;
  boundingBox?: unknown;
  triangleCount?: number | null;
  materialCount?: number | null;
  textureCount?: number | null;
  externalReferenceCount?: number;
  validationMetadata?: unknown;
  measurementConfidence?: number;
}

export function createManualAsset(input: ManualAssetInput) {
  return prisma.manualAsset.create({
    data: {
      uploadBatchId: input.uploadBatchId,
      title: input.title,
      guideType: input.guideType,
      relatedVehicleId: input.relatedVehicleId ?? null,
      relatedPartId: input.relatedPartId ?? null,
      licenseStatus: input.licenseStatus,
      allowedUsage: input.allowedUsage,
      originalUrl: input.originalUrl ?? null,
      pageCount: input.pageCount ?? null,
      extractedMetadataJson: stringifyJson(input.extractedMetadata ?? {}),
      safetyWarningsJson: stringifyJson(input.safetyWarnings ?? []),
    },
  });
}

export function createModelAsset(input: ModelAssetInput) {
  return prisma.modelAsset.create({
    data: {
      uploadBatchId: input.uploadBatchId,
      relatedPartId: input.relatedPartId ?? null,
      modelFormat: input.modelFormat,
      unitSystem: input.unitSystem ?? null,
      boundingBoxJson: input.boundingBox ? stringifyJson(input.boundingBox) : null,
      triangleCount: input.triangleCount ?? null,
      materialCount: input.materialCount ?? null,
      textureCount: input.textureCount ?? null,
      externalReferenceCount: input.externalReferenceCount ?? 0,
      validationMetadataJson: stringifyJson(input.validationMetadata ?? {}),
      measurementConfidence: input.measurementConfidence ?? 0,
    },
  });
}
