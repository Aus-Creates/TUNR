import { normalizeSafetyRating, type NhtsaSafetyRatingRecord } from "@/lib/normalizers/normalizeSafetyRating";
import { fetchJson } from "./shared";
const SAFETY_BASE = "https://api.nhtsa.gov/SafetyRatings";
interface SafetyResponse<T> { Count?: number; Message?: string; Results: T[] }
export async function getSafetyModelYears() { return fetchJson<SafetyResponse<{ ModelYear: string }>>(SAFETY_BASE, "NHTSA Safety Ratings"); }
export async function getSafetyMakes(modelYear: number) { return fetchJson<SafetyResponse<{ Make: string }>>(`${SAFETY_BASE}/modelyear/${modelYear}`, "NHTSA Safety Ratings"); }
export async function getSafetyModels(modelYear: number, make: string) { return fetchJson<SafetyResponse<{ Model: string }>>(`${SAFETY_BASE}/modelyear/${modelYear}/make/${encodeURIComponent(make)}`, "NHTSA Safety Ratings"); }
export async function getSafetyVariants(modelYear: number, make: string, model: string) { return fetchJson<SafetyResponse<{ VehicleId: string; VehicleDescription: string }>>(`${SAFETY_BASE}/modelyear/${modelYear}/make/${encodeURIComponent(make)}/model/${encodeURIComponent(model)}`, "NHTSA Safety Ratings"); }
export async function getSafetyRatingByVehicleId(vehicleId: string) { const response = await fetchJson<SafetyResponse<NhtsaSafetyRatingRecord>>(`${SAFETY_BASE}/VehicleId/${encodeURIComponent(vehicleId)}`, "NHTSA Safety Ratings"); return response.Results.map(normalizeSafetyRating); }
export async function importSafetyRatingsDownload() { return { status: "placeholder", message: "Official NHTSA safety download importer placeholder." }; }
