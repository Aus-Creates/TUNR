import { normalizeSafetyRating, type NhtsaSafetyRatingRecord } from "@/lib/normalizers/normalizeSafetyRating";
export function importNhtsaSafety(records: NhtsaSafetyRatingRecord[]) { return { source: "NHTSA Safety Ratings", imported: records.length, records: records.map(normalizeSafetyRating) }; }
