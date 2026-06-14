import type { ImportPreviewInput } from "@/lib/db/repositories/uploads.repository";

export function mapAcesPreviewToFitment(previews: ImportPreviewInput[]) {
  return previews
    .filter((preview) => preview.recordType === "ACES_APPLICATION" && preview.mappingStatus === "READY")
    .map((preview) => ({
      source: "ACES_UPLOAD",
      confidenceSource: "manufacturer/vendor provided fitment",
      normalized: preview.normalized,
    }));
}
