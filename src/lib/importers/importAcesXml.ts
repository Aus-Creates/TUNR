import { validateAcesXml } from "@/lib/data-sources/aces-import";
export async function importAcesXml(xml: string) { const preview = await validateAcesXml(xml); return { source: "ACES Import", status: "preview-only", ...preview, disclaimer: "ACES support is structured for licensed or vendor-provided files." }; }
