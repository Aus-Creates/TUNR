export function extractManualMetadata(buffer: Buffer, extension: string) {
  const text = buffer.subarray(0, Math.min(buffer.length, 20000)).toString("utf8");
  return {
    extension,
    pageCount: extension === ".pdf" ? (text.match(/\/Type\s*\/Page\b/g) ?? []).length || null : null,
    hasPdfJavascriptMarkers: /\/JavaScript\b|\/JS\b/.test(text),
  };
}
