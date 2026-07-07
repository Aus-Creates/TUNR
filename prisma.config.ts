import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "prisma/config";

function loadDatabaseUrlFromDotEnv() {
  const envPath = join(process.cwd(), ".env");
  if (!existsSync(envPath)) return null;
  const match = readFileSync(envPath, "utf8").match(/^DATABASE_URL=(.+)$/m);
  return match?.[1]?.trim().replace(/^"|"$/g, "") ?? null;
}

function normalizeSqliteUrl(url: string) {
  if (url === "file:./dev.db") {
    return `file:${join(process.cwd(), "dev.db").replaceAll("\\", "/")}`;
  }
  return url;
}

const databaseUrl = normalizeSqliteUrl(process.env.DATABASE_URL ?? loadDatabaseUrlFromDotEnv() ?? "file:./dev.db");
process.env.DATABASE_URL = databaseUrl;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: databaseUrl,
  },
});
