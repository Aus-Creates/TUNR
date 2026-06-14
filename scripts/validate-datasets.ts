import { datasetRegistry } from "../src/lib/datasets/datasetRegistry";
import { parts } from "../src/data/mock/parts";
import { vehicles } from "../src/data/mock/vehicles";

const issues: string[] = [];

if (!datasetRegistry.length) issues.push("Dataset registry is empty.");
if (!vehicles.length) issues.push("Vehicle mock data is empty.");
if (!parts.length) issues.push("Part mock data is empty.");
if (parts.some((part) => !part.verificationSources.length)) issues.push("Every part should expose at least one verification source.");

if (issues.length) {
  console.error(issues.join("\n"));
  process.exit(1);
}

console.log(`Validated ${datasetRegistry.length} data sources, ${vehicles.length} vehicles, and ${parts.length} parts.`);
