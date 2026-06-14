import { normalizeFuelEconomyRecord, type FuelEconomyVehicleRecord } from "@/lib/normalizers/normalizeVehicle";
import { fetchJson, fetchXml, safeArray } from "./shared";
const FUEL_BASE = "https://www.fueleconomy.gov/ws/rest";
type MenuItem = { text?: string; value?: string };
type MenuResponse = { menuItems?: { menuItem?: MenuItem | MenuItem[] } };
async function fuelMenu(url: string) {
  try { const json = await fetchJson<MenuResponse>(url, "FuelEconomy.gov"); return safeArray(json.menuItems?.menuItem); }
  catch { const xml = await fetchXml<MenuResponse>(url, "FuelEconomy.gov"); return safeArray(xml.menuItems?.menuItem); }
}
export async function getFuelEconomyYears() { return fuelMenu(`${FUEL_BASE}/vehicle/menu/year`); }
export async function getFuelEconomyMakes(year: number) { return fuelMenu(`${FUEL_BASE}/vehicle/menu/make?year=${year}`); }
export async function getFuelEconomyModels(year: number, make: string) { return fuelMenu(`${FUEL_BASE}/vehicle/menu/model?year=${year}&make=${encodeURIComponent(make)}`); }
export async function getFuelEconomyOptions(year: number, make: string, model: string) { return fuelMenu(`${FUEL_BASE}/vehicle/menu/options?year=${year}&make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`); }
export async function getVehicleRecord(vehicleId: string) { const raw = await fetchJson<FuelEconomyVehicleRecord>(`${FUEL_BASE}/vehicle/${encodeURIComponent(vehicleId)}`, "FuelEconomy.gov"); return { raw, specs: normalizeFuelEconomyRecord(raw) }; }
export async function getVehicleEmissions(vehicleId: string) { return fetchXml<Record<string, unknown>>(`${FUEL_BASE}/vehicle/emissions/${encodeURIComponent(vehicleId)}`, "FuelEconomy.gov"); }
export async function downloadVehicleCsv() { return fetch("https://www.fueleconomy.gov/feg/epadata/vehicles.csv", { headers: { "User-Agent": "GraphiteGaragePrototype/0.1" } }); }
export async function importVehicleCsv() { return { status: "placeholder", message: "CSV importer architecture is present." }; }
