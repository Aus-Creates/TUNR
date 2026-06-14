import type { LicenseStatus, UploadIssueInput, UploadType } from "@/lib/db/repositories/uploads.repository";
import type { UploadFileInfo } from "@/lib/uploads/types";
import { hasDoubleExtension } from "@/lib/uploads/sanitizeFilename";

export const licenseStatuses: LicenseStatus[] = [
  "MANUFACTURER_PROVIDED",
  "VENDOR_PROVIDED",
  "LICENSED_DATA",
  "USER_CREATED",
  "SHOP_CREATED",
  "PUBLIC_LINK_REFERENCE",
  "UNKNOWN_LICENSE",
  "RESTRICTED_DO_NOT_HOST",
];

export const allowedUsageOptions = [
  "INTERNAL_ONLY",
  "DISPLAY_METADATA_ONLY",
  "DISPLAY_FULL_CONTENT",
  "IMPORT_FITMENT",
  "IMPORT_PRODUCT_DATA",
  "USE_3D_VIEWER",
  "LINK_ONLY",
  "DO_NOT_USE",
] as const;

const blockedExtensions = new Set([".exe", ".bat", ".cmd", ".ps1", ".js", ".mjs", ".vbs", ".scr", ".dll", ".zip"]);

const policies: Record<UploadType, { extensions: string[]; maxBytes: number; requiredUsage: string }> = {
  ACES: { extensions: [".xml"], maxBytes: Number(process.env.MAX_ACES_UPLOAD_BYTES ?? 50 * 1024 * 1024), requiredUsage: "IMPORT_FITMENT" },
  PIES: { extensions: [".xml"], maxBytes: Number(process.env.MAX_PIES_UPLOAD_BYTES ?? 50 * 1024 * 1024), requiredUsage: "IMPORT_PRODUCT_DATA" },
  MANUAL: { extensions: [".pdf", ".md", ".txt"], maxBytes: Number(process.env.MAX_MANUAL_UPLOAD_BYTES ?? 100 * 1024 * 1024), requiredUsage: "DISPLAY_METADATA_ONLY" },
  MODEL_3D: { extensions: [".glb", ".gltf", ".obj", ".stl", ".step", ".stp", ".iges", ".igs"], maxBytes: Number(process.env.MAX_MODEL_UPLOAD_BYTES ?? 150 * 1024 * 1024), requiredUsage: "USE_3D_VIEWER" },
};

export function getUploadPolicy(uploadType: UploadType) {
  return policies[uploadType];
}

export function parseAllowedUsage(value: string) {
  return value
    .split(/[,\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function usageAllows(allowedUsage: string, usage: string) {
  const usages = parseAllowedUsage(allowedUsage);
  return usages.includes(usage) || usages.includes("INTERNAL_ONLY");
}

export function validateUploadPolicy(info: UploadFileInfo, metadata: { licenseStatus: LicenseStatus; allowedUsage: string; sourceName?: string | null }) {
  const issues: UploadIssueInput[] = [];
  const policy = getUploadPolicy(info.uploadType);

  if (!info.extension) {
    issues.push({ severity: "ERROR", code: "MISSING_EXTENSION", message: "Uploaded file must have a recognized extension." });
  }

  if (blockedExtensions.has(info.extension) || hasDoubleExtension(info.originalFilename)) {
    issues.push({ severity: "CRITICAL", code: "BLOCKED_EXTENSION", message: "Executable, archive, script, and suspicious double-extension uploads are blocked." });
  }

  if (!policy.extensions.includes(info.extension)) {
    issues.push({ severity: "ERROR", code: "UNSUPPORTED_EXTENSION", message: `${info.uploadType} uploads only allow: ${policy.extensions.join(", ")}.` });
  }

  if (info.sizeBytes > policy.maxBytes) {
    issues.push({ severity: "ERROR", code: "FILE_TOO_LARGE", message: `File exceeds the ${Math.round(policy.maxBytes / 1024 / 1024)} MB limit for ${info.uploadType}.` });
  }

  if (!metadata.sourceName?.trim()) {
    issues.push({ severity: "ERROR", code: "MISSING_SOURCE", message: "Source name is required before data can be trusted or imported." });
  }

  if (metadata.licenseStatus === "UNKNOWN_LICENSE") {
    issues.push({ severity: "WARNING", code: "UNKNOWN_LICENSE", message: "License is unknown. Admin review is required and full content should not be displayed." });
  }

  if (metadata.licenseStatus === "RESTRICTED_DO_NOT_HOST") {
    issues.push({ severity: "WARNING", code: "RESTRICTED_LICENSE", message: "Restricted data should be stored as metadata/link-only and not displayed as full content." });
  }

  if (!usageAllows(metadata.allowedUsage, policy.requiredUsage) && !usageAllows(metadata.allowedUsage, "DISPLAY_METADATA_ONLY")) {
    issues.push({ severity: "WARNING", code: "USAGE_LIMITED", message: `Allowed usage does not include ${policy.requiredUsage}; commit/import will be gated.` });
  }

  return issues;
}
