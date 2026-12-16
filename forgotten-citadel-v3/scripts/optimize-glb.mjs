import { readFile, writeFile } from 'node:fs/promises';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// The Blender exporter retains PNG/JPEG fallbacks even when WebP is selected.
// This app targets WebP-capable browsers, so require that extension explicitly,
// remove unused fallbacks and repack only referenced binary views.
await MeshoptDecoder.ready;
for (const filename of ['citadel-environment.glb', 'explorer.glb']) {
  const path = `public/assets/models/${filename}`, input = await readFile(path);
  const jsonLength = input.readUInt32LE(12), json = JSON.parse(input.toString('utf8', 20, 20 + jsonLength));
  const bin = input.subarray(28 + jsonLength), keepImages = new Set();
  for (const texture of json.textures ?? []) {
    const webp = texture.extensions?.EXT_texture_webp;
    if (webp) { delete texture.source; keepImages.add(webp.source); json.extensionsRequired = [...new Set([...(json.extensionsRequired ?? []), 'EXT_texture_webp'])]; }
    else if (texture.source !== undefined) keepImages.add(texture.source);
  }
  const images = [], imageMap = new Map();
  for (const [i, image] of (json.images ?? []).entries()) if (keepImages.has(i)) { imageMap.set(i, images.length); images.push(image); }
  for (const texture of json.textures ?? []) {
    if (texture.source !== undefined) texture.source = imageMap.get(texture.source);
    if (texture.extensions?.EXT_texture_webp) texture.extensions.EXT_texture_webp.source = imageMap.get(texture.extensions.EXT_texture_webp.source);
  }
  if (json.images) json.images = images;
  const keepViews = new Set();
  for (const accessor of json.accessors ?? []) {
    if (accessor.bufferView !== undefined) keepViews.add(accessor.bufferView);
    if (accessor.sparse) { keepViews.add(accessor.sparse.indices.bufferView); keepViews.add(accessor.sparse.values.bufferView); }
  }
  for (const image of images) keepViews.add(image.bufferView);
  const viewMap = new Map(), views = [], chunks = []; let length = 0;
  function copy(offset, count) { const padding = (4 - length % 4) % 4; if (padding) { chunks.push(Buffer.alloc(padding)); length += padding; } const start = length; chunks.push(bin.subarray(offset, offset + count)); length += count; return start; }
  for (const [i, view] of json.bufferViews.entries()) if (keepViews.has(i)) {
    viewMap.set(i, views.length); views.push(view);
    if (view.buffer === 0) view.byteOffset = copy(view.byteOffset ?? 0, view.byteLength);
    const compressed = view.extensions?.EXT_meshopt_compression;
    if (compressed) {
      if (compressed.buffer !== 0) throw new Error('Unexpected external compressed buffer');
      compressed.byteOffset = copy(compressed.byteOffset ?? 0, compressed.byteLength);
    }
  }
  json.bufferViews = views;
  for (const accessor of json.accessors ?? []) {
    if (accessor.bufferView !== undefined) accessor.bufferView = viewMap.get(accessor.bufferView);
    if (accessor.sparse) { accessor.sparse.indices.bufferView = viewMap.get(accessor.sparse.indices.bufferView); accessor.sparse.values.bufferView = viewMap.get(accessor.sparse.values.bufferView); }
  }
  for (const image of images) image.bufferView = viewMap.get(image.bufferView);
  const binary = Buffer.concat([...chunks, Buffer.alloc((4 - length % 4) % 4)]);
  json.buffers[0].byteLength = binary.length;
  // Decode every compressed stream before overwriting the runtime artifact.
  for (const view of views) {
    const c = view.extensions?.EXT_meshopt_compression;
    if (c) MeshoptDecoder.decodeGltfBuffer(new Uint8Array(c.count * c.byteStride), c.count, c.byteStride, binary.subarray(c.byteOffset, c.byteOffset + c.byteLength), c.mode, c.filter);
  }
  let text = JSON.stringify(json); text += ' '.repeat((4 - Buffer.byteLength(text) % 4) % 4);
  const jsonBuffer = Buffer.from(text), header = Buffer.alloc(20), binHeader = Buffer.alloc(8);
  header.writeUInt32LE(0x46546c67); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + jsonBuffer.length + binary.length, 8); header.writeUInt32LE(jsonBuffer.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
  binHeader.writeUInt32LE(binary.length); binHeader.writeUInt32LE(0x004e4942, 4);
  const output = Buffer.concat([header, jsonBuffer, binHeader, binary]); await writeFile(path, output);
  console.log(JSON.stringify({ file: filename, before: input.length, after: output.length, allMeshoptStreamsDecoded: true }));
}
