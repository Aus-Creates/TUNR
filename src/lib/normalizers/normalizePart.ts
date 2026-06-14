import type { Part } from "@/types/domain";
export function normalizePiesProductToPart(product: Record<string, unknown>): Partial<Part> {
  return { id: String(product.id || product.partNumber || "pies-product").toLowerCase().replace(/[^a-z0-9]+/g, "-"), name: String(product.name || product.partNumber || "PIES product"), brand: String(product.brand || "Manufacturer"), partNumber: String(product.partNumber || "UNKNOWN"), description: String(product.description || "Imported PIES product metadata placeholder."), compatibilityStatus: "UNKNOWN", confidenceScore: 60 };
}
