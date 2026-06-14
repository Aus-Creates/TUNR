import type { SafetyRating } from "@/types/domain";
export interface NhtsaSafetyRatingRecord { VehicleId?: string | number; OverallRating?: string; OverallFrontCrashRating?: string; OverallSideCrashRating?: string; RolloverRating?: string; }
export function normalizeSafetyRating(record: NhtsaSafetyRatingRecord): SafetyRating {
  return { id: `safety-${record.VehicleId || "unknown"}`, vehicleId: String(record.VehicleId || "unknown"), overallRating: record.OverallRating, frontalCrashRating: record.OverallFrontCrashRating, sideCrashRating: record.OverallSideCrashRating, rolloverRating: record.RolloverRating, source: { source: "NHTSA_SAFETY_RATINGS", label: "NHTSA Safety Ratings", confidence: 88, lastUpdated: new Date().toISOString().slice(0, 10), evidenceCount: 1, url: "https://api.nhtsa.gov/SafetyRatings" } };
}
