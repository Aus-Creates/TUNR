import { prisma } from "@/lib/db/client";
import { parseDbJson, stringifyJson } from "@/lib/db/json";
import type { Vehicle } from "@/types/domain";

export async function upsertVehicleRecord(vehicle: Vehicle, source: unknown = { source: "MOCK_DEMO_DATA" }) {
  return prisma.vehicle.upsert({
    where: { id: vehicle.id },
    update: { snapshotJson: stringifyJson(vehicle), sourceJson: stringifyJson(source) },
    create: { id: vehicle.id, snapshotJson: stringifyJson(vehicle), sourceJson: stringifyJson(source) },
  });
}

export async function listVehicleRecords() {
  const records = await prisma.vehicle.findMany({ orderBy: { id: "asc" } });
  return records.map((record) => parseDbJson<Vehicle>(record.snapshotJson, {} as Vehicle));
}

export async function getVehicleRecord(id: string) {
  const record = await prisma.vehicle.findUnique({ where: { id } });
  return record ? parseDbJson<Vehicle>(record.snapshotJson, {} as Vehicle) : null;
}
