import { parsePiesXml } from "@/lib/importers/pies/parsePiesXml";
import type { UploadValidationResult } from "@/lib/uploads/types";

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

function productRecords(parsed: Record<string, unknown>) {
  const root = (parsed.PIES ?? parsed.Pies ?? parsed) as Record<string, unknown>;
  const products = ((root.Products as Record<string, unknown> | undefined) ?? root) as Record<string, unknown>;
  return arrayify(products.Product as Record<string, unknown> | Record<string, unknown>[] | undefined);
}

function rootVersion(parsed: Record<string, unknown>) {
  const root = (parsed.PIES ?? parsed.Pies ?? parsed) as Record<string, unknown>;
  return getValue(root, ["@_version", "@_Version", "Version", "PIESVersion"]);
}

function normalizeProduct(product: Record<string, unknown>, index: number) {
  const partNumber = getValue(product, ["PartNumber", "partNumber", "PartNo", "SKU", "ItemLevelGTIN"]);
  const brand = getValue(product, ["BrandAAIAID", "Brand", "BrandLabel", "BrandName"]);
  const category = getValue(product, ["PartTerminologyName", "Category", "ProductCategory", "ProductClass"]);
  const description = getValue(product, ["Description", "MarketingDescription", "ProductDescription"]);
  const digitalAssets = JSON.stringify(product).match(/https?:\/\/[^"\s<]+/g) ?? [];
  return {
    externalId: getValue(product, ["@_id", "ProductId", "ItemId"]) ?? partNumber ?? `product-${index + 1}`,
    partNumber,
    brand,
    category,
    description,
    digitalAssets,
  };
}

export function validatePiesXml(buffer: Buffer): UploadValidationResult {
  const issues: UploadValidationResult["issues"] = [];
  let parsed: Record<string, unknown>;

  try {
    parsed = parsePiesXml(buffer.toString("utf8"));
  } catch (error) {
    return {
      summary: { validXml: false },
      issues: [{ severity: "CRITICAL", code: "UNSAFE_OR_INVALID_XML", message: error instanceof Error ? error.message : "PIES XML could not be parsed safely." }],
      previewRecords: [],
    };
  }

  const products = productRecords(parsed);
  const normalized = products.map(normalizeProduct);
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  if (!products.length) {
    issues.push({ severity: "ERROR", code: "PIES_NO_PRODUCTS", message: "PIES upload has no product records to preview or import." });
  }

  normalized.forEach((product, index) => {
    if (!product.partNumber) {
      issues.push({ severity: "ERROR", code: "PIES_MISSING_PART_NUMBER", message: "Product record is missing a part number.", path: `Products.Product[${index}]`, rowNumber: index + 1 });
    }
    if (!product.brand) {
      issues.push({ severity: "WARNING", code: "PIES_MISSING_BRAND", message: "Product record is missing brand or brand owner fields.", path: `Products.Product[${index}]`, rowNumber: index + 1 });
    }
    if (product.partNumber) {
      const key = product.partNumber.toLowerCase();
      if (seen.has(key)) duplicates.add(key);
      seen.add(key);
    }
    if (product.digitalAssets.length) {
      issues.push({ severity: "INFO", code: "PIES_EXTERNAL_DIGITAL_ASSET", message: "Digital asset URLs were detected and stored as metadata only. They were not downloaded.", path: `Products.Product[${index}]`, rowNumber: index + 1 });
    }
  });

  if (duplicates.size) {
    issues.push({ severity: "WARNING", code: "PIES_DUPLICATE_PARTS", message: `${duplicates.size} duplicate part number(s) were found.` });
  }

  issues.push({
    severity: "WARNING",
    code: "PIES_INTERNAL_VALIDATION_ONLY",
    message: "Official PIES XSD validation not available. This file passed internal structural validation only.",
  });

  const previewRecords = normalized.map((product, index) => ({
    recordType: "PIES_PRODUCT",
    externalId: product.externalId,
    normalized: product,
    raw: products[index],
    mappingStatus: product.partNumber ? "READY" : "INVALID",
  })) as UploadValidationResult["previewRecords"];

  return {
    summary: {
      piesVersion: rootVersion(parsed) ?? null,
      productCount: products.length,
      brandCount: new Set(normalized.map((product) => product.brand).filter(Boolean)).size,
      partCount: new Set(normalized.map((product) => product.partNumber).filter(Boolean)).size,
      digitalAssetReferences: normalized.reduce((count, product) => count + product.digitalAssets.length, 0),
      importableRecords: previewRecords.filter((record) => record.mappingStatus === "READY").length,
      blockedRecords: previewRecords.filter((record) => record.mappingStatus === "INVALID").length,
      validatedProductDisclaimer: "PIES validation checks product-data structure and licensing gates. It does not prove aftermarket fitment.",
    },
    issues,
    previewRecords,
  };
}
