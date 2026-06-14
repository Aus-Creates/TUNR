import type { Manual } from "@/types/domain";
export function normalizeManufacturerManual(input: Partial<Manual>): Partial<Manual> {
  return { ...input, licenseStatus: input.licenseStatus ?? "UNKNOWN_LICENSE", allowedUsage: input.allowedUsage ?? "Metadata only until license and hosting permissions are verified.", sources: input.sources ?? [{ source: "MANUFACTURER_VERIFIED", label: "Manufacturer Upload", confidence: 70, lastUpdated: new Date().toISOString().slice(0, 10) }] };
}
