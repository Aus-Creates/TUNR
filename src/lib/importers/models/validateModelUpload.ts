import { inspectGlb } from "@/lib/importers/models/inspectGlb";
import { inspectGltf } from "@/lib/importers/models/inspectGltf";
import { isGlb } from "@/lib/uploads/fileSignatures";
import type { UploadValidationResult } from "@/lib/uploads/types";

export interface ModelUploadMetadata {
  relatedPartId?: string | null;
  unitSystem?: string | null;
  measurementConfidence?: number | null;
}

export function validateModelUpload(buffer: Buffer, extension: string, metadata: ModelUploadMetadata = {}): UploadValidationResult {
  const issues: UploadValidationResult["issues"] = [];
  const summary: Record<string, unknown> = {
    modelFormat: extension.replace(".", "").toUpperCase(),
    measurementConfidence: metadata.measurementConfidence ?? 0,
    relatedPartId: metadata.relatedPartId ?? null,
  };

  if (!metadata.unitSystem && [".glb", ".gltf", ".obj", ".stl", ".step", ".stp", ".iges", ".igs"].includes(extension)) {
    issues.push({ severity: "WARNING", code: "MODEL_UNITS_UNKNOWN", message: "Unit system is unknown. Scale and measurement confidence must be verified before fitment use." });
  }

  try {
    if (extension === ".glb") {
      if (!isGlb(buffer)) throw new Error("GLB magic header must be glTF.");
      const inspected = inspectGlb(buffer);
      Object.assign(summary, inspected, { json: undefined });
      if (inspected.version !== 2) {
        issues.push({ severity: "ERROR", code: "GLB_VERSION_UNSUPPORTED", message: "Only glTF/GLB 2.0 assets are supported." });
      }
      if (inspected.textureCount > 20 || inspected.materialCount > 40) {
        issues.push({ severity: "WARNING", code: "GLB_COMPLEX_ASSET", message: "High texture/material count may hurt web viewer performance." });
      }
    } else if (extension === ".gltf") {
      const inspected = inspectGltf(buffer);
      Object.assign(summary, inspected, { json: undefined, externalReferenceCount: inspected.externalUris.length });
      if (String(inspected.version) !== "2.0") {
        issues.push({ severity: "ERROR", code: "GLTF_VERSION_UNSUPPORTED", message: "Only glTF 2.0 JSON assets are supported." });
      }
      if (inspected.remoteUris.length) {
        issues.push({ severity: "ERROR", code: "GLTF_REMOTE_REFERENCE", message: "External HTTP/HTTPS buffers or textures are rejected and are not fetched." });
      }
      if (inspected.localUris.length) {
        issues.push({ severity: "ERROR", code: "GLTF_MULTIFILE_UNSUPPORTED", message: "Multi-file GLTF dependencies are not supported yet. Upload a single-file GLB instead." });
      }
    } else if (extension === ".obj") {
      const text = buffer.subarray(0, Math.min(buffer.length, 5000)).toString("utf8");
      if (!/(^|\n)\s*v\s+[-\d.]+\s+[-\d.]+\s+[-\d.]+/.test(text)) {
        issues.push({ severity: "ERROR", code: "OBJ_NO_VERTICES", message: "OBJ file does not contain recognizable vertex records." });
      }
      issues.push({ severity: "WARNING", code: "OBJ_VISUAL_ONLY", message: "OBJ is treated as visual geometry only and requires manual units, scale, and clearance metadata." });
    } else if (extension === ".stl") {
      const text = buffer.subarray(0, Math.min(buffer.length, 200)).toString("utf8").toLowerCase();
      if (!text.startsWith("solid") && buffer.length < 84) {
        issues.push({ severity: "ERROR", code: "STL_INVALID", message: "STL file does not look like ASCII or binary STL." });
      }
      issues.push({ severity: "WARNING", code: "STL_VISUAL_ONLY", message: "STL is treated as visual geometry only and requires manual units, scale, and clearance metadata." });
    } else if ([".step", ".stp", ".iges", ".igs"].includes(extension)) {
      issues.push({ severity: "WARNING", code: "CAD_METADATA_ONLY", message: "STEP/IGES is stored as CAD/source metadata only. Web viewer requires converted GLB/GLTF." });
    }
  } catch (error) {
    issues.push({ severity: "ERROR", code: "MODEL_PARSE_FAILED", message: error instanceof Error ? error.message : "3D model could not be inspected." });
  }

  issues.push({
    severity: "INFO",
    code: "MODEL_NOT_FITMENT_PROOF",
    message: "A validated 3D file only proves the file is safe/usable. It does not prove part fitment or engineering clearance.",
  });

  return {
    summary,
    issues,
    previewRecords: [
      {
        recordType: "MODEL_ASSET",
        externalId: metadata.relatedPartId ?? null,
        normalized: { ...summary, unitSystem: metadata.unitSystem ?? null },
        raw: { extension, sizeBytes: buffer.length },
        mappingStatus: issues.some((issue) => issue.severity === "ERROR" || issue.severity === "CRITICAL") ? "INVALID" : "READY",
      },
    ],
  };
}
