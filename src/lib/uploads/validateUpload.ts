import type { LicenseStatus, UploadType } from "@/lib/db/repositories/uploads.repository";
import { detectMimeType } from "@/lib/uploads/fileSignatures";
import { fileExtension } from "@/lib/uploads/sanitizeFilename";
import { validateUploadPolicy } from "@/lib/uploads/uploadPolicy";
import type { UploadFileInfo } from "@/lib/uploads/types";

export interface UploadMetadataInput {
  uploadType: UploadType;
  originalFilename: string;
  declaredMimeType?: string | null;
  buffer: Buffer;
  licenseStatus: LicenseStatus;
  allowedUsage: string;
  sourceName?: string | null;
}

export function buildUploadFileInfo(input: UploadMetadataInput): UploadFileInfo {
  return {
    uploadType: input.uploadType,
    originalFilename: input.originalFilename,
    declaredMimeType: input.declaredMimeType,
    detectedMimeType: detectMimeType(input.buffer, input.originalFilename),
    extension: fileExtension(input.originalFilename),
    sizeBytes: input.buffer.length,
    buffer: input.buffer,
  };
}

export function validateBaseUpload(input: UploadMetadataInput) {
  const info = buildUploadFileInfo(input);
  const issues = validateUploadPolicy(info, {
    licenseStatus: input.licenseStatus,
    allowedUsage: input.allowedUsage,
    sourceName: input.sourceName,
  });
  return { info, issues };
}
