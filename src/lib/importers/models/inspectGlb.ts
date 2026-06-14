export function inspectGlb(buffer: Buffer) {
  if (buffer.subarray(0, 4).toString("utf8") !== "glTF") {
    throw new Error("GLB magic header must be glTF.");
  }
  const version = buffer.readUInt32LE(4);
  const length = buffer.readUInt32LE(8);
  let json: Record<string, unknown> = {};
  if (buffer.length >= 20) {
    const chunkLength = buffer.readUInt32LE(12);
    const chunkType = buffer.subarray(16, 20).toString("utf8");
    if (chunkType === "JSON" && chunkLength > 0 && buffer.length >= 20 + chunkLength) {
      json = JSON.parse(buffer.subarray(20, 20 + chunkLength).toString("utf8").trim()) as Record<string, unknown>;
    }
  }
  const meshes = Array.isArray(json.meshes) ? json.meshes : [];
  const materials = Array.isArray(json.materials) ? json.materials : [];
  const textures = Array.isArray(json.textures) ? json.textures : [];
  const nodes = Array.isArray(json.nodes) ? json.nodes : [];
  const scenes = Array.isArray(json.scenes) ? json.scenes : [];
  return {
    version,
    declaredLength: length,
    scenes: scenes.length,
    nodes: nodes.length,
    meshes: meshes.length,
    materialCount: materials.length,
    textureCount: textures.length,
    json,
  };
}
