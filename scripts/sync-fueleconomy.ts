import { getFuelEconomyYears } from "../src/lib/data-sources/fueleconomy";
import { syncLog, writeCache } from "./utils";

export async function syncFuelEconomy() {
  try {
    const years = await getFuelEconomyYears();
    await writeCache("fueleconomy-vehicles.json", { years: years.slice(0, 60) });
    await writeCache("dataset-sync-log.json", [syncLog("FuelEconomy.gov", "success", years.length, ["Cached menu year records. Large vehicle CSV stays server-side."])]);
    console.log(`Cached ${years.length} FuelEconomy year menu records.`);
  } catch (error) {
    await writeCache("dataset-sync-log.json", [syncLog("FuelEconomy.gov", "failed", 0, [error instanceof Error ? error.message : "Unknown error"])]);
    console.error(error);
    process.exitCode = 1;
  }
}

if (process.argv[1]?.endsWith("sync-fueleconomy.ts")) {
  syncFuelEconomy();
}
