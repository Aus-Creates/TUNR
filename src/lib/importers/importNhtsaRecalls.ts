import { normalizeRecall, type NhtsaRecallRecord } from "@/lib/normalizers/normalizeRecall";
export function importNhtsaRecalls(records: NhtsaRecallRecord[]) { return { source: "NHTSA Recalls", imported: records.length, records: records.map(normalizeRecall) }; }
