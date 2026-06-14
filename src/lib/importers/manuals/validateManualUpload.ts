import type { LicenseStatus } from "@/lib/db/repositories/uploads.repository";
import { isPdf } from "@/lib/uploads/fileSignatures";
import type { UploadValidationResult } from "@/lib/uploads/types";

export interface ManualUploadMetadata {
  title?: string | null;
  guideType?: string | null;
  sourceType?: string | null;
  licenseStatus: LicenseStatus;
  allowedUsage: string;
  uploadedBy?: string | null;
  sourceName?: string | null;
  relatedPartId?: string | null;
  relatedVehicleId?: string | null;
  sourceUrl?: string | null;
}

export function validateManualUpload(buffer: Buffer, extension: string, metadata: ManualUploadMetadata): UploadValidationResult {
  const issues: UploadValidationResult["issues"] = [];
  const textHead = buffer.subarray(0, Math.min(buffer.length, 10000)).toString("utf8");
  let pageCount: number | null = null;

  if (!metadata.title?.trim()) {
    issues.push({ severity: "ERROR", code: "MANUAL_MISSING_TITLE", message: "Manual title is required." });
  }
  if (!metadata.guideType?.trim()) {
    issues.push({ severity: "ERROR", code: "MANUAL_MISSING_GUIDE_TYPE", message: "Guide type is required." });
  }
  if (!metadata.sourceName?.trim() && !metadata.uploadedBy?.trim()) {
    issues.push({ severity: "ERROR", code: "MANUAL_MISSING_UPLOADER", message: "Manual uploads require uploadedBy or sourceName metadata." });
  }
  if (!metadata.relatedPartId && !metadata.relatedVehicleId) {
    issues.push({ severity: "WARNING", code: "MANUAL_UNRELATED", message: "Relating the manual to a vehicle or part is recommended before publishing." });
  }

  if (extension === ".pdf") {
    if (!isPdf(buffer)) {
      issues.push({ severity: "ERROR", code: "PDF_BAD_MAGIC", message: "PDF upload does not start with the %PDF magic header." });
    }
    if (/\/Encrypt\b/.test(textHead)) {
      issues.push({ severity: "ERROR", code: "PDF_ENCRYPTED", message: "Encrypted or password-protected PDFs are rejected for this MVP." });
    }
    pageCount = (textHead.match(/\/Type\s*\/Page\b/g) ?? []).length || null;
    if (/\/JavaScript\b|\/JS\b/.test(textHead)) {
      issues.push({ severity: "WARNING", code: "PDF_JAVASCRIPT", message: "PDF JavaScript markers detected. File is stored only; embedded scripts are not executed." });
    }
  } else if (extension === ".md" || extension === ".txt") {
    if (/<script[\s>]/i.test(textHead)) {
      issues.push({ severity: "ERROR", code: "TEXT_SCRIPT_TAG", message: "Markdown/text previews may not contain script tags." });
    }
  }

  if (metadata.licenseStatus === "UNKNOWN_LICENSE" || metadata.licenseStatus === "RESTRICTED_DO_NOT_HOST") {
    issues.push({
      severity: "WARNING",
      code: "MANUAL_METADATA_ONLY",
      message: "Unknown or restricted license manuals should be stored as metadata/link-only unless explicit rights are provided.",
    });
  }

  return {
    summary: {
      title: metadata.title ?? null,
      guideType: metadata.guideType ?? null,
      pageCount,
      licenseStatus: metadata.licenseStatus,
      allowedUsage: metadata.allowedUsage,
      contentDisplayDisclaimer: "Manual validation stores metadata and file safety checks. Copyrighted or restricted procedures are not displayed without rights.",
    },
    issues,
    previewRecords: [
      {
        recordType: "MANUAL_ASSET",
        externalId: metadata.title ?? null,
        normalized: { ...metadata, pageCount },
        raw: { extension, sizeBytes: buffer.length },
        mappingStatus: issues.some((issue) => issue.severity === "ERROR" || issue.severity === "CRITICAL") ? "INVALID" : "READY",
      },
    ],
  };
}
