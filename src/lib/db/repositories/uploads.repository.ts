import { prisma } from "@/lib/db/client";
import { parseDbJson, stringifyJson } from "@/lib/db/json";

export type UploadIssueSeverity = "INFO" | "WARNING" | "ERROR" | "CRITICAL";
export type UploadStatus = "RECEIVED" | "VALIDATING" | "VALID" | "INVALID" | "PREVIEW_READY" | "COMMITTED" | "REJECTED";
export type UploadType = "ACES" | "PIES" | "MANUAL" | "MODEL_3D";
export type LicenseStatus = "MANUFACTURER_PROVIDED" | "VENDOR_PROVIDED" | "LICENSED_DATA" | "USER_CREATED" | "SHOP_CREATED" | "PUBLIC_LINK_REFERENCE" | "UNKNOWN_LICENSE" | "RESTRICTED_DO_NOT_HOST";

export interface UploadIssueInput {
  severity: UploadIssueSeverity;
  code: string;
  message: string;
  path?: string | null;
  rowNumber?: number | null;
}

export interface ImportPreviewInput {
  recordType: string;
  externalId?: string | null;
  normalized: unknown;
  raw: unknown;
  mappingStatus: "READY" | "NEEDS_MAPPING" | "DUPLICATE" | "CONFLICT" | "INVALID";
}

export interface UploadBatchInput {
  uploadedById?: string | null;
  uploadType: UploadType;
  originalFilename: string;
  storedFilename: string;
  storagePath: string;
  fileSizeBytes: number;
  detectedMimeType: string;
  declaredMimeType?: string | null;
  sha256: string;
  status?: UploadStatus;
  validationSummary?: unknown;
  sourceName?: string | null;
  sourceUrl?: string | null;
  uploaderRole?: string;
  licenseStatus: LicenseStatus;
  allowedUsage: string;
  attributionRequired?: boolean;
  commercialUseAllowed?: boolean | null;
  redistributionAllowed?: boolean | null;
  notes?: string | null;
}

export async function getUploadBatchRecord(id: string) {
  return prisma.uploadBatch.findUnique({
    where: { id },
    include: {
      issues: { orderBy: { createdAt: "asc" } },
      previewRecords: { orderBy: { createdAt: "asc" } },
    },
  });
}

export function mapUploadBatch(record: NonNullable<Awaited<ReturnType<typeof getUploadBatchRecord>>>) {
  return {
    id: record.id,
    uploadType: record.uploadType,
    originalFilename: record.originalFilename,
    storedFilename: record.storedFilename,
    storagePath: record.storagePath,
    fileSizeBytes: record.fileSizeBytes,
    detectedMimeType: record.detectedMimeType,
    declaredMimeType: record.declaredMimeType,
    sha256: record.sha256,
    status: record.status,
    validationSummary: parseDbJson<Record<string, unknown>>(record.validationSummaryJson, {}),
    sourceName: record.sourceName,
    sourceUrl: record.sourceUrl,
    uploaderRole: record.uploaderRole,
    licenseStatus: record.licenseStatus,
    allowedUsage: record.allowedUsage,
    attributionRequired: record.attributionRequired,
    commercialUseAllowed: record.commercialUseAllowed,
    redistributionAllowed: record.redistributionAllowed,
    notes: record.notes,
    issues: record.issues.map((issue) => ({
      id: issue.id,
      severity: issue.severity,
      code: issue.code,
      message: issue.message,
      path: issue.path,
      rowNumber: issue.rowNumber,
      createdAt: issue.createdAt.toISOString(),
    })),
    previewRecords: record.previewRecords.map((preview) => ({
      id: preview.id,
      recordType: preview.recordType,
      externalId: preview.externalId,
      normalized: parseDbJson<unknown>(preview.normalizedJson, {}),
      raw: parseDbJson<unknown>(preview.rawJson, {}),
      mappingStatus: preview.mappingStatus,
      createdAt: preview.createdAt.toISOString(),
    })),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function createUploadBatch(input: UploadBatchInput) {
  return prisma.uploadBatch.create({
    data: {
      uploadedById: input.uploadedById ?? null,
      uploadType: input.uploadType,
      originalFilename: input.originalFilename,
      storedFilename: input.storedFilename,
      storagePath: input.storagePath,
      fileSizeBytes: input.fileSizeBytes,
      detectedMimeType: input.detectedMimeType,
      declaredMimeType: input.declaredMimeType ?? null,
      sha256: input.sha256,
      status: input.status ?? "RECEIVED",
      validationSummaryJson: stringifyJson(input.validationSummary ?? {}),
      sourceName: input.sourceName ?? null,
      sourceUrl: input.sourceUrl ?? null,
      uploaderRole: input.uploaderRole ?? "ADMIN",
      licenseStatus: input.licenseStatus,
      allowedUsage: input.allowedUsage,
      attributionRequired: input.attributionRequired ?? false,
      commercialUseAllowed: input.commercialUseAllowed ?? null,
      redistributionAllowed: input.redistributionAllowed ?? null,
      notes: input.notes ?? null,
    },
  });
}

export async function replaceValidationResults(uploadBatchId: string, status: UploadStatus, summary: unknown, issues: UploadIssueInput[], previews: ImportPreviewInput[]) {
  await prisma.$transaction([
    prisma.uploadValidationIssue.deleteMany({ where: { uploadBatchId } }),
    prisma.importPreviewRecord.deleteMany({ where: { uploadBatchId } }),
    prisma.uploadBatch.update({
      where: { id: uploadBatchId },
      data: {
        status,
        validationSummaryJson: stringifyJson(summary),
      },
    }),
    ...(issues.length
      ? [
          prisma.uploadValidationIssue.createMany({
            data: issues.map((issue) => ({
              uploadBatchId,
              severity: issue.severity,
              code: issue.code,
              message: issue.message,
              path: issue.path ?? null,
              rowNumber: issue.rowNumber ?? null,
            })),
          }),
        ]
      : []),
    ...(previews.length
      ? [
          prisma.importPreviewRecord.createMany({
            data: previews.map((preview) => ({
              uploadBatchId,
              recordType: preview.recordType,
              externalId: preview.externalId ?? null,
              normalizedJson: stringifyJson(preview.normalized),
              rawJson: stringifyJson(preview.raw),
              mappingStatus: preview.mappingStatus,
            })),
          }),
        ]
      : []),
  ]);
}

export async function getUploadBatch(id: string) {
  const record = await getUploadBatchRecord(id);
  return record ? mapUploadBatch(record) : null;
}

export async function updateUploadStatus(id: string, status: UploadStatus, summary?: unknown) {
  return prisma.uploadBatch.update({
    where: { id },
    data: {
      status,
      ...(summary ? { validationSummaryJson: stringifyJson(summary) } : {}),
    },
  });
}

export async function createImportCommit(uploadBatchId: string, input: { committedById?: string | null; recordsCreated: number; recordsUpdated: number; recordsSkipped: number; commitSummary: unknown }) {
  return prisma.importCommit.create({
    data: {
      uploadBatchId,
      committedById: input.committedById ?? null,
      recordsCreated: input.recordsCreated,
      recordsUpdated: input.recordsUpdated,
      recordsSkipped: input.recordsSkipped,
      commitSummaryJson: stringifyJson(input.commitSummary),
    },
  });
}
