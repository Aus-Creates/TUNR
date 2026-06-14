import { vehicles as mockVehicles } from "@/data/mock/vehicles";
import { parseAcesXml } from "@/lib/importers/aces/parseAcesXml";
import type { UploadValidationResult } from "@/lib/uploads/types";
import type { Vehicle } from "@/types/domain";

function arrayify<T>(value: T | T[] | undefined | null): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function getValue(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" || typeof value === "number") return String(value);
    if (value && typeof value === "object") {
      const text = (value as Record<string, unknown>)["#text"];
      if (typeof text === "string" || typeof text === "number") return String(text);
    }
  }
  return undefined;
}

function appRecords(parsed: Record<string, unknown>) {
  const root = (parsed.ACES ?? parsed.Aces ?? parsed.Apps ?? parsed) as Record<string, unknown>;
  const apps = ((root.Apps as Record<string, unknown> | undefined) ?? root) as Record<string, unknown>;
  return arrayify(apps.App as Record<string, unknown> | Record<string, unknown>[] | undefined);
}

function rootVersion(parsed: Record<string, unknown>) {
  const root = (parsed.ACES ?? parsed.Aces ?? parsed) as Record<string, unknown>;
  return getValue(root, ["@_version", "@_Version", "Version", "ACESVersion"]);
}

function normalizeApp(app: Record<string, unknown>, index: number) {
  const base = (app.BaseVehicle ?? app.Vehicle ?? app) as Record<string, unknown>;
  const year = getValue(base, ["Year", "year", "ModelYear", "modelYear"]);
  const make = getValue(base, ["Make", "make"]);
  const model = getValue(base, ["Model", "model"]);
  const partNumber = getValue(app, ["Part", "PartNumber", "partNumber", "PartNo", "SKU"]);
  const qualifier = app.Qty || app.Qual || app.Qualifier || app.Note || app.Notes;
  return {
    externalId: getValue(app, ["@_id", "AppId", "ApplicationId"]) ?? `app-${index + 1}`,
    year,
    make,
    model,
    partNumber,
    qualifier,
  };
}

function isMappedVehicle(app: ReturnType<typeof normalizeApp>, vehicles: Vehicle[]) {
  if (!app.year || !app.make || !app.model) return false;
  return vehicles.some(
    (vehicle) =>
      String(vehicle.year) === String(app.year) &&
      vehicle.make.toLowerCase() === String(app.make).toLowerCase() &&
      vehicle.model.toLowerCase() === String(app.model).toLowerCase(),
  );
}

export function validateAcesXml(buffer: Buffer, knownVehicles: Vehicle[] = mockVehicles): UploadValidationResult {
  const issues: UploadValidationResult["issues"] = [];
  let parsed: Record<string, unknown>;

  try {
    parsed = parseAcesXml(buffer.toString("utf8"));
  } catch (error) {
    return {
      summary: { validXml: false },
      issues: [{ severity: "CRITICAL", code: "UNSAFE_OR_INVALID_XML", message: error instanceof Error ? error.message : "ACES XML could not be parsed safely." }],
      previewRecords: [],
    };
  }

  const apps = appRecords(parsed);
  const normalized = apps.map(normalizeApp);
  const duplicateKeys = new Set<string>();
  const seen = new Set<string>();

  if (!apps.length) {
    issues.push({ severity: "ERROR", code: "ACES_NO_APPLICATIONS", message: "ACES upload has no application records to preview or import." });
  }

  for (const [index, app] of normalized.entries()) {
    if (!app.partNumber) {
      issues.push({ severity: "ERROR", code: "ACES_MISSING_PART_NUMBER", message: "Application record is missing a part number.", path: `Apps.App[${index}]`, rowNumber: index + 1 });
    }
    if (!app.year || !app.make || !app.model) {
      issues.push({ severity: "WARNING", code: "ACES_BROAD_APPLICATION", message: "Application is missing year/make/model details and may be suspiciously broad.", path: `Apps.App[${index}]`, rowNumber: index + 1 });
    }
    const key = `${app.partNumber ?? "missing"}-${app.year ?? "*"}-${app.make ?? "*"}-${app.model ?? "*"}`.toLowerCase();
    if (seen.has(key)) duplicateKeys.add(key);
    seen.add(key);
  }

  if (duplicateKeys.size) {
    issues.push({ severity: "WARNING", code: "ACES_DUPLICATE_APPLICATIONS", message: `${duplicateKeys.size} duplicate part/application mapping key(s) were found.` });
  }

  issues.push({
    severity: "WARNING",
    code: "ACES_INTERNAL_VALIDATION_ONLY",
    message: "Official ACES XSD validation not available. This file passed internal structural validation only.",
  });

  const mapped = normalized.filter((app) => isMappedVehicle(app, knownVehicles)).length;
  const previewRecords = normalized.map((app, index) => {
    const missingRequired = !app.partNumber;
    const mappedVehicle = isMappedVehicle(app, knownVehicles);
    return {
      recordType: "ACES_APPLICATION",
      externalId: app.externalId,
      normalized: { ...app, mappedVehicle },
      raw: apps[index],
      mappingStatus: missingRequired ? "INVALID" : mappedVehicle ? "READY" : "NEEDS_MAPPING",
    } as const;
  });

  return {
    summary: {
      acesVersion: rootVersion(parsed) ?? null,
      appCount: apps.length,
      partNumbersFound: new Set(normalized.map((app) => app.partNumber).filter(Boolean)).size,
      mappedVehicles: mapped,
      unmappedVehicles: Math.max(normalized.length - mapped, 0),
      qualifiersFound: normalized.filter((app) => app.qualifier).length,
      recordsReady: previewRecords.filter((record) => record.mappingStatus === "READY").length,
      recordsBlocked: previewRecords.filter((record) => record.mappingStatus === "INVALID").length,
      validatedFitmentDisclaimer: "ACES upload validation checks structure and mapping quality. It does not certify engineering fitment.",
    },
    issues,
    previewRecords,
  };
}
