import { normalizeFuelEconomyRecord } from "@/lib/normalizers/normalizeVehicle";
export function importFuelEconomyCsv(csv: string) {
  const [headerLine, ...rows] = csv.trim().split(/\r?\n/);
  const headers = headerLine?.split(",") ?? [];
  const records = rows.slice(0, 250).map((row) => {
    const values = row.split(",");
    const raw = Object.fromEntries(headers.map((header, index) => [header, values[index]]));
    return { raw, specs: normalizeFuelEconomyRecord(raw) };
  });
  return { source: "FuelEconomy.gov", imported: records.length, records, notes: ["CSV import is capped for MVP cache samples."] };
}
