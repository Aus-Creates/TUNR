import { createMaintenanceScan as createMaintenanceScanRecord, listMaintenanceScans as listMaintenanceScanRecords } from "@/lib/db/repositories/maintenanceScans.repository";
import { maintenanceScanAnswersSchema, type MaintenanceScanAnswers } from "@/lib/maintenance/maintenanceScanner";
import { getBuild } from "@/lib/services/builds.service";

export const maintenanceScanInputSchema = maintenanceScanAnswersSchema;

export async function listMaintenanceScans(buildId: string, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  return listMaintenanceScanRecords(buildId);
}

export async function createMaintenanceScan(buildId: string, payload: MaintenanceScanAnswers, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  const input = maintenanceScanInputSchema.parse(payload);
  return createMaintenanceScanRecord(buildId, input);
}
