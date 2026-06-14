import type { Vehicle } from "@/types/domain";
export const ebayMotorsConfig = { clientId: process.env.EBAY_CLIENT_ID, clientSecret: process.env.EBAY_CLIENT_SECRET, devId: process.env.EBAY_DEV_ID, ruName: process.env.EBAY_RU_NAME, marketplaceId: process.env.EBAY_MARKETPLACE_ID || "EBAY_MOTORS" };
export async function searchCompatibleParts(query: string, vehicle: Vehicle) { return { status: "credentials-required", source: "Marketplace Provided", message: "eBay Motors API adapter placeholder. No scraping is performed.", query, vehicle: { year: vehicle.year, make: vehicle.make, model: vehicle.model } }; }
export async function getItemCompatibility(itemId: string) { return { status: "credentials-required", itemId, message: "Connect official eBay APIs and policy-compliant credentials." }; }
export async function getCategoryCompatibilityMetadata(categoryId: string) { return { status: "credentials-required", categoryId, message: "Marketplace compatibility remains lower confidence unless backed by evidence." }; }
export function mapEbayCompatibilityToInternalFitment(input: unknown) { return { source: "MARKETPLACE_PROVIDED", confidence: 55, raw: input }; }
