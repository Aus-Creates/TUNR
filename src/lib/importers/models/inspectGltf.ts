export function inspectGltf(buffer: Buffer) {
  const json = JSON.parse(buffer.toString("utf8")) as Record<string, unknown>;
  const buffers = Array.isArray(json.buffers) ? (json.buffers as Array<Record<string, unknown>>) : [];
  const images = Array.isArray(json.images) ? (json.images as Array<Record<string, unknown>>) : [];
  const externalUris = [...buffers, ...images]
    .map((item) => (typeof item.uri === "string" ? item.uri : null))
    .filter((uri): uri is string => Boolean(uri));
  const remoteUris = externalUris.filter((uri) => /^https?:\/\//i.test(uri));
  const localUris = externalUris.filter((uri) => !/^data:/i.test(uri) && !/^https?:\/\//i.test(uri));
  return {
    version: (json.asset as Record<string, unknown> | undefined)?.version ?? null,
    nodes: Array.isArray(json.nodes) ? json.nodes.length : 0,
    meshes: Array.isArray(json.meshes) ? json.meshes.length : 0,
    materialCount: Array.isArray(json.materials) ? json.materials.length : 0,
    textureCount: Array.isArray(json.textures) ? json.textures.length : 0,
    externalUris,
    remoteUris,
    localUris,
    json,
  };
}
