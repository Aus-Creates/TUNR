export function detectMimeType(buffer: Buffer, filename: string) {
  const extension = filename.toLowerCase().split(".").pop() ?? "";
  if (buffer.subarray(0, 4).toString("utf8") === "%PDF") return "application/pdf";
  if (buffer.subarray(0, 4).toString("utf8") === "glTF") return "model/gltf-binary";
  const head = buffer.subarray(0, 256).toString("utf8").trimStart();
  if (head.startsWith("<?xml") || head.startsWith("<ACES") || head.startsWith("<PIES")) return "application/xml";
  if (head.startsWith("{") && extension === "gltf") return "model/gltf+json";
  if (extension === "md") return "text/markdown";
  if (extension === "txt") return "text/plain";
  if (extension === "obj") return "model/obj";
  if (extension === "stl") return "model/stl";
  if (["step", "stp"].includes(extension)) return "model/step";
  if (["iges", "igs"].includes(extension)) return "model/iges";
  return "application/octet-stream";
}

export function isPdf(buffer: Buffer) {
  return buffer.subarray(0, 4).toString("utf8") === "%PDF";
}

export function isGlb(buffer: Buffer) {
  return buffer.subarray(0, 4).toString("utf8") === "glTF";
}
