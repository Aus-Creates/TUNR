import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const cacheDir = path.join(process.cwd(), "data", "cache");

export async function writeCache(fileName: string, data: unknown) {
  await mkdir(cacheDir, { recursive: true });
  await writeFile(path.join(cacheDir, fileName), JSON.stringify(data, null, 2));
}

export function syncLog(source: string, status: string, recordsImported: number, notes?: string[]) {
  return {
    source,
    status,
    recordsImported,
    notes: notes || [],
    syncedAt: new Date().toISOString(),
  };
}
