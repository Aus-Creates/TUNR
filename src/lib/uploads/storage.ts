import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { UploadType } from "@/lib/db/repositories/uploads.repository";
import { sanitizeFilename } from "@/lib/uploads/sanitizeFilename";

const workspaceRoot = process.cwd();
const uploadRoot = path.join(workspaceRoot, "storage", "uploads");

export async function storeUpload(buffer: Buffer, originalFilename: string, uploadType: UploadType) {
  const safe = sanitizeFilename(originalFilename);
  const storedFilename = `${randomUUID()}-${safe}`;
  const typeDir = path.join(uploadRoot, uploadType.toLowerCase());
  await mkdir(typeDir, { recursive: true });
  const storagePath = path.join(typeDir, storedFilename);
  await writeFile(storagePath, buffer, { flag: "wx" });
  return { storedFilename, storagePath };
}
