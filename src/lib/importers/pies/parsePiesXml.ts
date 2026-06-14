export { assertSafeXml } from "@/lib/importers/aces/parseAcesXml";

import { XMLParser } from "fast-xml-parser";
import { assertSafeXml } from "@/lib/importers/aces/parseAcesXml";

export function parsePiesXml(xml: string) {
  assertSafeXml(xml);
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    allowBooleanAttributes: true,
    processEntities: false,
    trimValues: true,
  });
  return parser.parse(xml) as Record<string, unknown>;
}
