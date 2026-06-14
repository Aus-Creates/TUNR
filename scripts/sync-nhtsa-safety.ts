import { getSafetyVariants } from "../src/lib/data-sources/nhtsa-safety";
import { syncLog, writeCache } from "./utils";

export async function syncNhtsaSafety() {
  try {
    const variants = await getSafetyVariants(2014, "Honda", "Pilot");
    await writeCache("nhtsa-safety-ratings.json", variants);
    await writeCache("dataset-sync-log.json", [syncLog("NHTSA Safety Ratings", "success", variants.Results?.length || 0, ["Cached 2014 Honda Pilot safety variants."])]);
    console.log("Cached NHTSA safety rating variant records.");
  } catch (error) {
    await writeCache("dataset-sync-log.json", [syncLog("NHTSA Safety Ratings", "failed", 0, [error instanceof Error ? error.message : "Unknown error"])]);
    console.error(error);
    process.exitCode = 1;
  }
}

if (process.argv[1]?.endsWith("sync-nhtsa-safety.ts")) {
  syncNhtsaSafety();
}
