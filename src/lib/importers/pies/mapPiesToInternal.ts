import type { ImportPreviewInput } from "@/lib/db/repositories/uploads.repository";

export function mapPiesPreviewToParts(previews: ImportPreviewInput[]) {
  return previews
    .filter((preview) => preview.recordType === "PIES_PRODUCT" && preview.mappingStatus === "READY")
    .map((preview) => ({
      source: "PIES_UPLOAD",
      normalized: preview.normalized,
    }));
}
