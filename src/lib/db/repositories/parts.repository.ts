import { prisma } from "@/lib/db/client";
import { parseDbJson, stringifyJson } from "@/lib/db/json";
import type { Part } from "@/types/domain";

export async function upsertPartRecord(part: Part, source: unknown = { source: "MOCK_DEMO_DATA" }) {
  return prisma.partRecord.upsert({
    where: { id: part.id },
    update: { snapshotJson: stringifyJson(part), sourceJson: stringifyJson(source) },
    create: { id: part.id, snapshotJson: stringifyJson(part), sourceJson: stringifyJson(source) },
  });
}

export async function listPartRecords() {
  const records = await prisma.partRecord.findMany({ orderBy: { id: "asc" } });
  return records.map((record) => parseDbJson<Part>(record.snapshotJson, {} as Part));
}

export async function getPartRecord(id: string) {
  const record = await prisma.partRecord.findUnique({ where: { id } });
  return record ? parseDbJson<Part>(record.snapshotJson, {} as Part) : null;
}
