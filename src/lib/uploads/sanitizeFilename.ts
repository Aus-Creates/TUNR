export function sanitizeFilename(filename: string) {
  const name = filename.trim().replace(/\\/g, "/").split("/").pop() || "upload";
  return name
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 120)
    .toLowerCase();
}

export function fileExtension(filename: string) {
  const sanitized = sanitizeFilename(filename);
  const index = sanitized.lastIndexOf(".");
  return index >= 0 ? sanitized.slice(index).toLowerCase() : "";
}

export function hasDoubleExtension(filename: string) {
  const sanitized = sanitizeFilename(filename);
  const parts = sanitized.split(".");
  if (parts.length < 3) return false;
  const last = `.${parts.at(-1) ?? ""}`;
  const previous = `.${parts.at(-2) ?? ""}`;
  const executable = new Set([".exe", ".bat", ".cmd", ".ps1", ".js", ".mjs", ".vbs", ".scr", ".dll"]);
  return executable.has(last) || ([".pdf", ".xml", ".gltf", ".glb", ".txt", ".md"].includes(previous) && executable.has(last));
}
