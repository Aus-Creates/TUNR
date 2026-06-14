import { readFileSync } from "node:fs";
import { validateAcesXml } from "../src/lib/importers/aces/validateAcesXml";
import { validatePiesXml } from "../src/lib/importers/pies/validatePiesXml";

const [, , type, filePath] = process.argv;

if (!type || !filePath) {
  console.log("Usage: pnpm uploads:validate <aces|pies> <file>");
  process.exit(0);
}

const buffer = readFileSync(filePath);
const result = type === "aces" ? validateAcesXml(buffer) : validatePiesXml(buffer);
console.log(JSON.stringify(result, null, 2));
