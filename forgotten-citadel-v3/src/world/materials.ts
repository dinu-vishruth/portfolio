import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector2, type Texture } from 'three';

export type SurfaceMaterials = ReturnType<typeof createSurfaceMaterials>;

function tile(image: HTMLImageElement, column: number, row: number, anisotropy: number) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, column * image.width / 2, row * image.height / 2, image.width / 2, image.height / 2, 0, 0, 512, 512);
  const color = new CanvasTexture(canvas); color.colorSpace = SRGBColorSpace;
  const pixels = ctx.getImageData(0, 0, 512, 512).data;
  const normalCanvas = document.createElement('canvas'); normalCanvas.width = normalCanvas.height = 512;
  const nctx = normalCanvas.getContext('2d')!; const normals = nctx.createImageData(512, 512);
  const height = (x: number, y: number) => { const at = (((y + 512) % 512) * 512 + ((x + 512) % 512)) * 4; return (pixels[at] * .21 + pixels[at + 1] * .72 + pixels[at + 2] * .07) / 255; };
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const dx = (height(x - 1, y) - height(x + 1, y)) * 2.5;
    const dy = (height(x, y - 1) - height(x, y + 1)) * 2.5;
    const length = Math.hypot(dx, dy, 1), at = (y * 512 + x) * 4;
    normals.data[at] = (dx / length * .5 + .5) * 255; normals.data[at + 1] = (dy / length * .5 + .5) * 255;
    normals.data[at + 2] = (1 / length * .5 + .5) * 255; normals.data[at + 3] = 255;
  }
  nctx.putImageData(normals, 0, 0); const normal = new CanvasTexture(normalCanvas);
  for (const map of [color, normal]) { map.wrapS = map.wrapT = RepeatWrapping; map.anisotropy = anisotropy; }
  return { map: color, normalMap: normal };
}

export function createSurfaceMaterials(image: HTMLImageElement, anisotropy = 4) {
  const stone = tile(image, 0, 0, anisotropy), roof = tile(image, 1, 0, anisotropy), wood = tile(image, 0, 1, anisotropy), paving = tile(image, 1, 1, anisotropy);
  return {
    stone: new MeshStandardMaterial({ ...stone, roughness: .92, normalScale: new Vector2(.65, .65), vertexColors: true }),
    plaster: new MeshStandardMaterial({ ...stone, color: '#ddd0ae', roughness: .98, normalScale: new Vector2(.3, .3), vertexColors: true }),
    roof: new MeshStandardMaterial({ ...roof, color: '#d9b69b', roughness: .94, normalScale: new Vector2(.6, .6), vertexColors: true }),
    wood: new MeshStandardMaterial({ ...wood, roughness: .86, normalScale: new Vector2(.45, .45), vertexColors: true }),
    paving: new MeshStandardMaterial({ ...paving, roughness: .94, normalScale: new Vector2(.55, .55), vertexColors: true }),
    green: new MeshStandardMaterial({ color: '#50614b', roughness: .92, vertexColors: true }),
    iron: new MeshStandardMaterial({ color: '#373c34', metalness: .65, roughness: .55, vertexColors: true }),
    brass: new MeshStandardMaterial({ color: '#b79553', metalness: .7, roughness: .5, vertexColors: true }),
    leaves: new MeshStandardMaterial({ color: '#526546', roughness: .95, vertexColors: true }),
    flowers: new MeshStandardMaterial({ color: '#b45c74', roughness: .9, vertexColors: true }),
    rock: new MeshStandardMaterial({ ...stone, color: '#8c9480', roughness: 1, vertexColors: true }),
    distant: new MeshStandardMaterial({ color: '#607b7d', roughness: 1, vertexColors: true }),
    paper: new MeshStandardMaterial({ color: '#e7d8af', roughness: .95, vertexColors: true }),
    glow: new MeshStandardMaterial({ color: '#f3d299', emissive: '#f2b861', emissiveIntensity: .6, roughness: .5, vertexColors: true }),
  };
}

export function disposeSurfaceMaterials(materials: SurfaceMaterials) {
  const textures = new Set<Texture>();
  for (const material of Object.values(materials)) { if (material.map) textures.add(material.map); if (material.normalMap) textures.add(material.normalMap); material.dispose(); }
  textures.forEach(texture => texture.dispose());
}
