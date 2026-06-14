import { datasetRegistry } from "./datasetRegistry";
export function getDataSourceStatus() { return datasetRegistry.map((entry) => ({ ...entry, health: entry.sourceType === "public" ? "available" : entry.recordsImported > 0 ? "prototype" : "not configured" })); }
