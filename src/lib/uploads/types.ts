import type { ImportPreviewInput, UploadIssueInput, UploadType } from "@/lib/db/repositories/uploads.repository";

export interface UploadFileInfo {
  uploadType: UploadType;
  originalFilename: string;
  declaredMimeType?: string | null;
  detectedMimeType: string;
  extension: string;
  sizeBytes: number;
  buffer: Buffer;
}

export interface UploadValidationResult {
  summary: Record<string, unknown>;
  issues: UploadIssueInput[];
  previewRecords: ImportPreviewInput[];
}

export function hasBlockingIssues(issues: UploadIssueInput[]) {
  return issues.some((issue) => issue.severity === "ERROR" || issue.severity === "CRITICAL");
}

export function hasWarnings(issues: UploadIssueInput[]) {
  return issues.some((issue) => issue.severity === "WARNING");
}
