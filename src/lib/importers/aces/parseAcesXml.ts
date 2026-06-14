import { XMLParser } from "fast-xml-parser";

export function assertSafeXml(xml: string) {
  if (/<!DOCTYPE/i.test(xml)) {
    throw new Error("XML DOCTYPE declarations are blocked to prevent external entity attacks.");
  }
  if (/<!ENTITY/i.test(xml)) {
    throw new Error("XML entity declarations are blocked to prevent external entity attacks.");
  }
}

export function parseAcesXml(xml: string) {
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
