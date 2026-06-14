import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { validateAcesXml } from "@/lib/importers/aces/validateAcesXml";
import { validateManualUpload } from "@/lib/importers/manuals/validateManualUpload";
import { validateModelUpload } from "@/lib/importers/models/validateModelUpload";
import { validatePiesXml } from "@/lib/importers/pies/validatePiesXml";
import { prisma } from "@/lib/db/client";
import { commitGate, canCommitUsage } from "@/lib/services/uploads.service";
import { detectMimeType } from "@/lib/uploads/fileSignatures";
import { validateBaseUpload } from "@/lib/uploads/validateUpload";

const fixtures = path.join(process.cwd(), "tests", "fixtures", "uploads");
const fixture = (name: string) => readFileSync(path.join(fixtures, name));

afterAll(async () => {
  await prisma.$disconnect();
});

describe("upload validation", () => {
  it("rejects ACES XML with DOCTYPE", () => {
    const result = validateAcesXml(fixture("invalid-aces-doctype.xml"));
    expect(result.issues.some((issue) => issue.code === "UNSAFE_OR_INVALID_XML" && issue.severity === "CRITICAL")).toBe(true);
  });

  it("marks ACES XML with missing application records invalid", () => {
    const result = validateAcesXml(fixture("invalid-aces-empty.xml"));
    expect(result.issues.some((issue) => issue.code === "ACES_NO_APPLICATIONS" && issue.severity === "ERROR")).toBe(true);
  });

  it("marks PIES XML with missing part number invalid", () => {
    const result = validatePiesXml(fixture("invalid-pies-missing-part-number.xml"));
    expect(result.issues.some((issue) => issue.code === "PIES_MISSING_PART_NUMBER" && issue.severity === "ERROR")).toBe(true);
  });

  it("rejects manual PDF with wrong magic bytes", () => {
    const result = validateManualUpload(fixture("fake.pdf"), ".pdf", {
      title: "Fake PDF",
      guideType: "Manufacturer Install PDF",
      licenseStatus: "MANUFACTURER_PROVIDED",
      allowedUsage: "DISPLAY_METADATA_ONLY",
      sourceName: "Fixture",
    });
    expect(result.issues.some((issue) => issue.code === "PDF_BAD_MAGIC")).toBe(true);
  });

  it("rejects GLB with wrong magic header", () => {
    const result = validateModelUpload(fixture("invalid.glb"), ".glb", { unitSystem: "mm" });
    expect(result.issues.some((issue) => issue.code === "MODEL_PARSE_FAILED" || issue.code === "GLB_VERSION_UNSUPPORTED")).toBe(true);
  });

  it("rejects GLTF with external HTTP buffer reference", () => {
    const result = validateModelUpload(fixture("external-reference.gltf"), ".gltf", { unitSystem: "mm" });
    expect(result.issues.some((issue) => issue.code === "GLTF_REMOTE_REFERENCE" && issue.severity === "ERROR")).toBe(true);
  });

  it("rejects upload with blocked extension", () => {
    const buffer = Buffer.from("evil");
    const result = validateBaseUpload({
      uploadType: "MANUAL",
      originalFilename: "manual.pdf.exe",
      declaredMimeType: detectMimeType(buffer, "manual.pdf.exe"),
      buffer,
      licenseStatus: "MANUFACTURER_PROVIDED",
      allowedUsage: "DISPLAY_METADATA_ONLY",
      sourceName: "Fixture",
    });
    expect(result.issues.some((issue) => issue.code === "BLOCKED_EXTENSION" && issue.severity === "CRITICAL")).toBe(true);
  });

  it("does not allow import commit with error or critical issues", () => {
    expect(commitGate([{ severity: "ERROR" }], true).allowed).toBe(false);
    expect(commitGate([{ severity: "CRITICAL" }], true).allowed).toBe(false);
  });

  it("requires explicit admin override for warnings", () => {
    expect(commitGate([{ severity: "WARNING" }], false)).toEqual({ allowed: false, reason: "WARNING_OVERRIDE_REQUIRED" });
    expect(commitGate([{ severity: "WARNING" }], true)).toEqual({ allowed: true, reason: "OK" });
  });

  it("enforces license and allowedUsage gates", () => {
    expect(canCommitUsage("ACES", "DISPLAY_METADATA_ONLY")).toBe(false);
    expect(canCommitUsage("ACES", "IMPORT_FITMENT")).toBe(true);
    expect(canCommitUsage("PIES", "IMPORT_PRODUCT_DATA")).toBe(true);
    expect(canCommitUsage("MODEL_3D", "DO_NOT_USE")).toBe(false);
  });
});
