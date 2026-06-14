import { prisma } from "@/lib/db/client";
import { createModelAsset, createManualAsset } from "@/lib/db/repositories/assets.repository";
import {
  createImportCommit,
  createUploadBatch,
  getUploadBatch,
  getUploadBatchRecord,
  replaceValidationResults,
  updateUploadStatus,
  type UploadIssueInput,
  type UploadType,
} from "@/lib/db/repositories/uploads.repository";
import { stringifyJson } from "@/lib/db/json";
import { validateAcesXml } from "@/lib/importers/aces/validateAcesXml";
import { validateManualUpload } from "@/lib/importers/manuals/validateManualUpload";
import { validateModelUpload } from "@/lib/importers/models/validateModelUpload";
import { validatePiesXml } from "@/lib/importers/pies/validatePiesXml";
import { sha256Buffer } from "@/lib/uploads/hash";
import { storeUpload } from "@/lib/uploads/storage";
import { hasBlockingIssues, hasWarnings, type UploadValidationResult } from "@/lib/uploads/types";
import { allowedUsageOptions, licenseStatuses, parseAllowedUsage, usageAllows } from "@/lib/uploads/uploadPolicy";
import { validateBaseUpload } from "@/lib/uploads/validateUpload";
import type { Part } from "@/types/domain";
import { z } from "zod";

export const uploadMetadataSchema = z.object({
  sourceName: z.string().trim().min(1).max(160),
  sourceUrl: z.string().url().nullable().optional().or(z.literal("")),
  uploaderRole: z.string().max(80).default("ADMIN"),
  licenseStatus: z.enum(licenseStatuses),
  allowedUsage: z.string().min(1),
  attributionRequired: z.coerce.boolean().optional().default(false),
  commercialUseAllowed: z.coerce.boolean().nullable().optional(),
  redistributionAllowed: z.coerce.boolean().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  title: z.string().max(180).nullable().optional(),
  guideType: z.string().max(120).nullable().optional(),
  sourceType: z.string().max(120).nullable().optional(),
  relatedPartId: z.string().nullable().optional(),
  relatedVehicleId: z.string().nullable().optional(),
  unitSystem: z.string().max(40).nullable().optional(),
  measurementConfidence: z.coerce.number().int().min(0).max(100).nullable().optional(),
});

export type UploadMetadata = z.infer<typeof uploadMetadataSchema>;

export function validateAdminUploadToken(request: Request) {
  const configured = process.env.ADMIN_UPLOAD_TOKEN ?? "dev-admin-token";
  const token = request.headers.get("x-admin-upload-token");
  if (configured && token !== configured) {
    return false;
  }
  return true;
}

function mergeResults(baseIssues: UploadIssueInput[], result: UploadValidationResult): UploadValidationResult {
  const issues = [...baseIssues, ...result.issues];
  return { ...result, issues };
}

function validateByType(uploadType: UploadType, buffer: Buffer, extension: string, metadata: UploadMetadata): UploadValidationResult {
  if (uploadType === "ACES") return validateAcesXml(buffer);
  if (uploadType === "PIES") return validatePiesXml(buffer);
  if (uploadType === "MANUAL") {
    return validateManualUpload(buffer, extension, {
      title: metadata.title,
      guideType: metadata.guideType,
      sourceType: metadata.sourceType,
      licenseStatus: metadata.licenseStatus,
      allowedUsage: metadata.allowedUsage,
      sourceName: metadata.sourceName,
      uploadedBy: metadata.uploaderRole,
      relatedPartId: metadata.relatedPartId,
      relatedVehicleId: metadata.relatedVehicleId,
      sourceUrl: metadata.sourceUrl || null,
    });
  }
  return validateModelUpload(buffer, extension, {
    relatedPartId: metadata.relatedPartId,
    unitSystem: metadata.unitSystem,
    measurementConfidence: metadata.measurementConfidence,
  });
}

function validationStatus(result: UploadValidationResult) {
  if (hasBlockingIssues(result.issues)) return "INVALID" as const;
  return result.previewRecords.length ? ("PREVIEW_READY" as const) : ("VALID" as const);
}

async function createDerivedMetadata(uploadBatchId: string, uploadType: UploadType, result: UploadValidationResult, metadata: UploadMetadata) {
  if (hasBlockingIssues(result.issues)) return;
  if (uploadType === "ACES") {
    await prisma.acesImportMetadata.create({
      data: {
        uploadBatchId,
        acesVersion: typeof result.summary.acesVersion === "string" ? result.summary.acesVersion : null,
        appCount: Number(result.summary.appCount ?? 0),
        mappedVehicleCount: Number(result.summary.mappedVehicles ?? 0),
        unmappedVehicleCount: Number(result.summary.unmappedVehicles ?? 0),
        qualifierCount: Number(result.summary.qualifiersFound ?? 0),
        partApplicationCount: Number(result.summary.partNumbersFound ?? 0),
      },
    });
  }
  if (uploadType === "PIES") {
    await prisma.piesImportMetadata.create({
      data: {
        uploadBatchId,
        piesVersion: typeof result.summary.piesVersion === "string" ? result.summary.piesVersion : null,
        productCount: Number(result.summary.productCount ?? 0),
        brandCount: Number(result.summary.brandCount ?? 0),
        digitalAssetCount: Number(result.summary.digitalAssetReferences ?? 0),
        kitCount: 0,
        interchangeCount: 0,
      },
    });
  }
  if (uploadType === "MANUAL") {
    await createManualAsset({
      uploadBatchId,
      title: metadata.title || metadata.sourceName,
      guideType: metadata.guideType || "Install Guide",
      relatedVehicleId: metadata.relatedVehicleId ?? null,
      relatedPartId: metadata.relatedPartId ?? null,
      licenseStatus: metadata.licenseStatus,
      allowedUsage: metadata.allowedUsage,
      originalUrl: metadata.sourceUrl || null,
      pageCount: typeof result.summary.pageCount === "number" ? result.summary.pageCount : null,
      extractedMetadata: result.summary,
      safetyWarnings: [],
    });
  }
  if (uploadType === "MODEL_3D") {
    await createModelAsset({
      uploadBatchId,
      relatedPartId: metadata.relatedPartId ?? null,
      modelFormat: String(result.summary.modelFormat ?? "UNKNOWN"),
      unitSystem: metadata.unitSystem ?? null,
      triangleCount: typeof result.summary.triangleCount === "number" ? result.summary.triangleCount : null,
      materialCount: typeof result.summary.materialCount === "number" ? result.summary.materialCount : null,
      textureCount: typeof result.summary.textureCount === "number" ? result.summary.textureCount : null,
      externalReferenceCount: Number(result.summary.externalReferenceCount ?? 0),
      validationMetadata: result.summary,
      measurementConfidence: metadata.measurementConfidence ?? 0,
    });
  }
}

export async function processUpload(uploadType: UploadType, file: File, rawMetadata: unknown, uploadedById?: string | null) {
  const metadata = uploadMetadataSchema.parse(rawMetadata);
  const buffer = Buffer.from(await file.arrayBuffer());
  const { info, issues: baseIssues } = validateBaseUpload({
    uploadType,
    originalFilename: file.name,
    declaredMimeType: file.type || null,
    buffer,
    licenseStatus: metadata.licenseStatus,
    allowedUsage: metadata.allowedUsage,
    sourceName: metadata.sourceName,
  });
  const { storedFilename, storagePath } = await storeUpload(buffer, file.name, uploadType);
  const upload = await createUploadBatch({
    uploadedById: uploadedById ?? null,
    uploadType,
    originalFilename: file.name,
    storedFilename,
    storagePath,
    fileSizeBytes: buffer.length,
    detectedMimeType: info.detectedMimeType,
    declaredMimeType: file.type || null,
    sha256: sha256Buffer(buffer),
    status: "VALIDATING",
    validationSummary: { received: true },
    sourceName: metadata.sourceName,
    sourceUrl: metadata.sourceUrl || null,
    uploaderRole: metadata.uploaderRole,
    licenseStatus: metadata.licenseStatus,
    allowedUsage: metadata.allowedUsage,
    attributionRequired: metadata.attributionRequired,
    commercialUseAllowed: metadata.commercialUseAllowed,
    redistributionAllowed: metadata.redistributionAllowed,
    notes: metadata.notes ?? null,
  });

  const specialized = validateByType(uploadType, buffer, info.extension, metadata);
  const result = mergeResults(baseIssues, specialized);
  const status = validationStatus(result);
  await replaceValidationResults(upload.id, status, result.summary, result.issues, result.previewRecords);
  await createDerivedMetadata(upload.id, uploadType, result, metadata);
  const asset = await prisma.uploadedAsset.create({
    data: {
      uploadBatchId: upload.id,
      uploadedById: uploadedById ?? null,
      assetType: uploadType,
      assetPurpose: uploadType === "MANUAL" ? "MANUAL" : uploadType === "MODEL_3D" ? "MODEL_ASSET" : "EVIDENCE_UPLOAD",
      status: status === "INVALID" ? "QUARANTINED" : "PENDING_REVIEW",
      originalFilename: file.name,
      storagePath,
      sha256: sha256Buffer(buffer),
      fileSizeBytes: buffer.length,
      detectedMimeType: info.detectedMimeType,
      licenseStatus: metadata.licenseStatus,
      allowedUsage: metadata.allowedUsage,
      trustedForFitment: false,
      downloadable: false,
    },
  });
  await prisma.adminReviewItem.create({
    data: {
      subjectType: "UPLOAD",
      subjectId: upload.id,
      status: "PENDING",
      title: `${uploadType} upload: ${file.name}`,
      summary: `${result.issues.length} validation issue(s), ${result.previewRecords.length} preview record(s). Unreviewed uploads are not trusted evidence.`,
      submittedById: uploadedById ?? null,
      uploadBatchId: upload.id,
      uploadedAssetId: asset.id,
    },
  });
  await prisma.auditLog.create({
    data: {
      actorId: uploadedById ?? null,
      action: "UPLOAD_RECEIVED",
      subjectType: "UploadBatch",
      subjectId: upload.id,
      metadataJson: stringifyJson({ uploadType, status }),
    },
  });
  return getUploadBatch(upload.id);
}

export function commitGate(issues: Pick<UploadIssueInput, "severity">[], adminOverrideWarnings = false) {
  if (issues.some((issue) => issue.severity === "ERROR" || issue.severity === "CRITICAL")) {
    return { allowed: false, reason: "ERROR_OR_CRITICAL_ISSUES" } as const;
  }
  if (issues.some((issue) => issue.severity === "WARNING") && !adminOverrideWarnings) {
    return { allowed: false, reason: "WARNING_OVERRIDE_REQUIRED" } as const;
  }
  return { allowed: true, reason: "OK" } as const;
}

export function canCommitUsage(uploadType: UploadType, allowedUsage: string) {
  if (parseAllowedUsage(allowedUsage).includes("DO_NOT_USE")) return false;
  if (uploadType === "ACES") return usageAllows(allowedUsage, "IMPORT_FITMENT");
  if (uploadType === "PIES") return usageAllows(allowedUsage, "IMPORT_PRODUCT_DATA");
  if (uploadType === "MANUAL") return usageAllows(allowedUsage, "DISPLAY_METADATA_ONLY") || usageAllows(allowedUsage, "DISPLAY_FULL_CONTENT") || usageAllows(allowedUsage, "LINK_ONLY");
  if (uploadType === "MODEL_3D") return usageAllows(allowedUsage, "USE_3D_VIEWER") || usageAllows(allowedUsage, "INTERNAL_ONLY");
  return false;
}

function partFromPiesPreview(preview: { normalized: unknown }): Part | null {
  const normalized = preview.normalized as Record<string, unknown>;
  const partNumber = typeof normalized.partNumber === "string" ? normalized.partNumber : null;
  if (!partNumber) return null;
  return {
    id: `pies-${partNumber.toLowerCase().replace(/[^\w-]+/g, "-")}`,
    name: typeof normalized.description === "string" && normalized.description ? normalized.description : partNumber,
    brand: typeof normalized.brand === "string" && normalized.brand ? normalized.brand : "PIES Upload",
    partNumber,
    category: "Tools",
    subcategory: typeof normalized.category === "string" ? normalized.category : "Imported product",
    description: "Imported from validated PIES product data. Fitment is not inferred.",
    priceEstimate: 0,
    has3dModel: false,
    hasManual: false,
    compatibleVehicleIds: [],
    dimensions: {},
    interfaces: [],
    requires: [],
    conflicts: [],
    warnings: ["PIES product data does not prove vehicle fitment."],
    verificationSources: [{ source: "PIES_IMPORT", label: "PIES Import", confidence: 62, lastUpdated: new Date().toISOString().slice(0, 10), evidenceCount: 1 }],
    confidenceScore: 62,
    compatibilityStatus: "UNKNOWN",
  };
}

export async function commitImport(uploadBatchId: string, adminOverrideWarnings = false, actorId?: string | null) {
  const batch = await getUploadBatchRecord(uploadBatchId);
  if (!batch) throw new Error("Upload batch not found.");
  const gate = commitGate(batch.issues, adminOverrideWarnings);
  if (!gate.allowed) throw new Error(gate.reason);
  if (!canCommitUsage(batch.uploadType, batch.allowedUsage)) throw new Error("ALLOWED_USAGE_BLOCKS_COMMIT");

  let recordsCreated = 0;
  let recordsUpdated = 0;
  let recordsSkipped = 0;

  if (batch.uploadType === "PIES") {
    for (const preview of batch.previewRecords) {
      if (preview.mappingStatus !== "READY") {
        recordsSkipped += 1;
        continue;
      }
      const part = partFromPiesPreview({ normalized: JSON.parse(preview.normalizedJson) });
      if (!part) {
        recordsSkipped += 1;
        continue;
      }
      const existing = await prisma.partRecord.findUnique({ where: { id: part.id } });
      await prisma.partRecord.upsert({
        where: { id: part.id },
        update: { snapshotJson: stringifyJson(part), sourceJson: stringifyJson({ uploadBatchId, source: "PIES_UPLOAD" }) },
        create: { id: part.id, snapshotJson: stringifyJson(part), sourceJson: stringifyJson({ uploadBatchId, source: "PIES_UPLOAD" }) },
      });
      if (existing) recordsUpdated += 1;
      else recordsCreated += 1;
    }
  } else {
    recordsCreated = batch.previewRecords.filter((preview) => preview.mappingStatus === "READY").length;
    recordsSkipped = batch.previewRecords.filter((preview) => preview.mappingStatus !== "READY").length;
  }

  await updateUploadStatus(uploadBatchId, "COMMITTED", {
    committed: true,
    recordsCreated,
    recordsUpdated,
    recordsSkipped,
    warningOverrideUsed: hasWarnings(batch.issues) && adminOverrideWarnings,
  });
  const commit = await createImportCommit(uploadBatchId, {
    committedById: actorId ?? null,
    recordsCreated,
    recordsUpdated,
    recordsSkipped,
    commitSummary: {
      uploadType: batch.uploadType,
      warningOverrideUsed: hasWarnings(batch.issues) && adminOverrideWarnings,
      trustBoundary: "Validated upload/import source. Not engineering certification.",
    },
  });
  await prisma.auditLog.create({
    data: {
      actorId: actorId ?? null,
      action: "IMPORT_COMMITTED",
      subjectType: "UploadBatch",
      subjectId: uploadBatchId,
      metadataJson: stringifyJson({ recordsCreated, recordsUpdated, recordsSkipped }),
    },
  });
  return { commit, upload: await getUploadBatch(uploadBatchId) };
}

export async function rejectImport(uploadBatchId: string, actorId?: string | null) {
  await updateUploadStatus(uploadBatchId, "REJECTED", { rejected: true });
  await prisma.auditLog.create({
    data: {
      actorId: actorId ?? null,
      action: "IMPORT_REJECTED",
      subjectType: "UploadBatch",
      subjectId: uploadBatchId,
      metadataJson: stringifyJson({ rejected: true }),
    },
  });
  return getUploadBatch(uploadBatchId);
}

export { allowedUsageOptions };
