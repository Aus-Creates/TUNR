import { validatePiesXml } from "@/lib/data-sources/pies-import";
export async function importPiesXml(xml: string) { const preview = await validatePiesXml(xml); return { source: "PIES Import", status: "preview-only", ...preview, disclaimer: "PIES support is structured for licensed or vendor-provided files." }; }
