import type { Vehicle, VehicleSpecs } from "@/types/domain";

export interface VpicVehicleValues {
  VIN?: string; ModelYear?: string; Make?: string; Model?: string; Trim?: string; BodyClass?: string; VehicleType?: string; DriveType?: string; EngineModel?: string; EngineConfiguration?: string; DisplacementL?: string; FuelTypePrimary?: string; TransmissionStyle?: string; Manufacturer?: string; ErrorCode?: string; ErrorText?: string;
}

export function normalizeVpicVehicle(record: VpicVehicleValues): Vehicle {
  const year = Number(record.ModelYear || 0) || new Date().getFullYear();
  const displacement = Number(record.DisplacementL || 0) || undefined;
  return { id: `vpic-${year}-${record.Make || "unknown"}-${record.Model || "unknown"}-${record.VIN || "vin"}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"), year, make: record.Make || "Unknown make", model: record.Model || "Unknown model", trim: record.Trim || "Decoded trim unavailable", generation: "NHTSA decoded vehicle", drivetrain: record.DriveType || "Unknown drivetrain", engine: record.EngineModel || record.EngineConfiguration || (displacement ? `${displacement}L` : "Unknown engine"), transmission: record.TransmissionStyle || "Unknown transmission", bodyStyle: record.BodyClass || record.VehicleType || "Unknown body", platform: record.Manufacturer || "NHTSA vPIC", notes: "Decoded through NHTSA vPIC. This identifies vehicle attributes only and does not prove aftermarket compatibility.", specs: { displacementLiters: displacement, driveType: record.DriveType, transmissionType: record.TransmissionStyle, fuelType: record.FuelTypePrimary, matchConfidence: record.ErrorCode === "0" ? 85 : 60, source: { source: "NHTSA_VPIC", label: "NHTSA vPIC", confidence: 82, lastUpdated: new Date().toISOString().slice(0, 10), notes: "Vehicle identity data only." } }, sources: [{ source: "NHTSA_VPIC", label: "NHTSA vPIC", confidence: record.ErrorCode === "0" ? 85 : 60, lastUpdated: new Date().toISOString().slice(0, 10), evidenceCount: 1, notes: record.ErrorText }], rawSourceRecord: record };
}

export interface FuelEconomyVehicleRecord { id?: string | number; year?: string | number; make?: string; model?: string; trany?: string; drive?: string; displ?: string | number; cylinders?: string | number; fuelType?: string; comb08?: string | number; VClass?: string; }

export function normalizeFuelEconomyRecord(record: FuelEconomyVehicleRecord): VehicleSpecs {
  return { displacementLiters: Number(record.displ || 0) || undefined, cylinders: Number(record.cylinders || 0) || undefined, driveType: record.drive, transmissionType: record.trany, fuelType: record.fuelType, mpgCombined: Number(record.comb08 || 0) || undefined, source: { source: "FUELECONOMY_GOV", label: "FuelEconomy.gov enrichment", confidence: 78, lastUpdated: new Date().toISOString().slice(0, 10), notes: "Specs and emissions context only." }, matchConfidence: 72 };
}
