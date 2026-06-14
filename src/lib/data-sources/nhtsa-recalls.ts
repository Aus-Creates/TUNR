import { normalizeRecall, type NhtsaRecallRecord } from "@/lib/normalizers/normalizeRecall";
import { fetchJson } from "./shared";
const RECALL_BASE = "https://api.nhtsa.gov/recalls";
const PRODUCTS_BASE = "https://api.nhtsa.gov/products/vehicle";
interface RecallResponse<T> { Count?: number; Message?: string; results?: T[]; Results?: T[] }
export async function getRecallsByVehicle(make: string, model: string, modelYear: number) { const params = new URLSearchParams({ make, model, modelYear: String(modelYear) }); const response = await fetchJson<RecallResponse<NhtsaRecallRecord>>(`${RECALL_BASE}/recallsByVehicle?${params}`, "NHTSA Recalls"); return (response.results || response.Results || []).map(normalizeRecall); }
export async function getRecallsByCampaignNumber(campaignNumber: string) { const response = await fetchJson<RecallResponse<NhtsaRecallRecord>>(`${RECALL_BASE}/campaignNumber?campaignNumber=${encodeURIComponent(campaignNumber)}`, "NHTSA Recalls"); return (response.results || response.Results || []).map(normalizeRecall); }
export async function getRecallModelYears() { return fetchJson<RecallResponse<{ modelYear: number }>>(`${PRODUCTS_BASE}/modelYears?issueType=r`, "NHTSA Recalls"); }
export async function getRecallMakes(modelYear: number) { return fetchJson<RecallResponse<{ make: string }>>(`${PRODUCTS_BASE}/makes?modelYear=${modelYear}&issueType=r`, "NHTSA Recalls"); }
export async function getRecallModels(modelYear: number, make: string) { return fetchJson<RecallResponse<{ model: string }>>(`${PRODUCTS_BASE}/models?modelYear=${modelYear}&make=${encodeURIComponent(make)}&issueType=r`, "NHTSA Recalls"); }
export async function downloadRecallFlatFiles() { return { status: "placeholder", message: "Use the latest official NHTSA datasets page URL when syncing." }; }
export async function importRecallZip() { return { status: "placeholder", message: "ZIP importer placeholder." }; }
