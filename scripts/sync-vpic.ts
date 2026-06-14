import { getAllMakes } from "../src/lib/data-sources/nhtsa-vpic";
import { syncLog, writeCache } from "./utils";

export async function syncVpic() {
  try {
    const response = await getAllMakes();
    const sample = response.Results.slice(0, 250);
    await writeCache("vehicles.json", sample);
    await writeCache("dataset-sync-log.json", [syncLog("NHTSA vPIC", "success", sample.length, ["Cached make sample only for MVP."])]);
    console.log(`Cached ${sample.length} vPIC make records.`);
  } catch (error) {
    await writeCache("dataset-sync-log.json", [syncLog("NHTSA vPIC", "failed", 0, [error instanceof Error ? error.message : "Unknown error"])]);
    console.error(error);
    process.exitCode = 1;
  }
}

if (process.argv[1]?.endsWith("sync-vpic.ts")) {
  syncVpic();
}
