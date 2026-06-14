import { normalizeVpicVehicle, type VpicVehicleValues } from "@/lib/normalizers/normalizeVehicle";
import type { Vehicle } from "@/types/domain";
import { fetchJson } from "./shared";

const VPIC_BASE = "https://vpic.nhtsa.dot.gov/api";
interface VpicResponse<T> { Count?: number; Message?: string; Results: T[] }

export async function decodeVin(vin: string, modelYear?: number) {
  const params = new URLSearchParams({ format: "json" });
  if (modelYear) params.set("modelyear", String(modelYear));
  return fetchJson<VpicResponse<Record<string, string>>>(`${VPIC_BASE}/vehicles/DecodeVin/${encodeURIComponent(vin)}?${params}`, "NHTSA vPIC");
}
export async function decodeVinFlat(vin: string, modelYear?: number): Promise<{ vehicle: Vehicle; raw: VpicVehicleValues }> {
  const params = new URLSearchParams({ format: "json" });
  if (modelYear) params.set("modelyear", String(modelYear));
  const data = await fetchJson<VpicResponse<VpicVehicleValues>>(`${VPIC_BASE}/vehicles/DecodeVinValues/${encodeURIComponent(vin)}?${params}`, "NHTSA vPIC");
  const raw = data.Results[0] || {};
  return { vehicle: normalizeVpicVehicle(raw), raw };
}
export async function getAllMakes() { return fetchJson<VpicResponse<{ Make_ID: number; Make_Name: string }>>(`${VPIC_BASE}/vehicles/GetAllMakes?format=json`, "NHTSA vPIC"); }
export async function getModelsForMake(make: string) { return fetchJson<VpicResponse<{ Model_Name: string }>>(`${VPIC_BASE}/vehicles/GetModelsForMake/${encodeURIComponent(make)}?format=json`, "NHTSA vPIC"); }
export async function getModelsForMakeYear(make: string, modelYear: number, vehicleType?: string) {
  const extra = vehicleType ? `&vehicleType=${encodeURIComponent(vehicleType)}` : "";
  return fetchJson<VpicResponse<{ Make_Name: string; Model_Name: string; VehicleType?: string }>>(`${VPIC_BASE}/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${modelYear}?format=json${extra}`, "NHTSA vPIC");
}
export async function getVehicleVariableList() { return fetchJson<VpicResponse<{ ID: number; Name: string }>>(`${VPIC_BASE}/vehicles/GetVehicleVariableList?format=json`, "NHTSA vPIC"); }
export async function getVehicleVariableValuesList(variable: string | number) { return fetchJson<VpicResponse<{ Id: number; Name: string }>>(`${VPIC_BASE}/vehicles/GetVehicleVariableValuesList/${encodeURIComponent(String(variable))}?format=json`, "NHTSA vPIC"); }
