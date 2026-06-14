import { getRecallsByVehicle } from "../src/lib/data-sources/nhtsa-recalls";
import { syncLog, writeCache } from "./utils";

export async function syncNhtsaRecalls() {
  try {
    const recalls = await getRecallsByVehicle("Honda", "Pilot", 2014);
    await writeCache("nhtsa-recalls.json", recalls);
    await writeCache("dataset-sync-log.json", [syncLog("NHTSA Recalls", "success", recalls.length, ["Cached sample recalls for 2014 Honda Pilot."])]);
    console.log(`Cached ${recalls.length} NHTSA recall records.`);
  } catch (error) {
    await writeCache("dataset-sync-log.json", [syncLog("NHTSA Recalls", "failed", 0, [error instanceof Error ? error.message : "Unknown error"])]);
    console.error(error);
    process.exitCode = 1;
  }
}

if (process.argv[1]?.endsWith("sync-nhtsa-recalls.ts")) {
  syncNhtsaRecalls();
}
