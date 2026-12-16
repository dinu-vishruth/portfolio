import { mkdir, writeFile } from 'node:fs/promises';
import { MeshStandardMaterial } from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createArchitecture } from '../src/world/architecture.ts';
import { missionCourse } from '../src/world/mission.ts';

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend?.(); }
  async readAsDataURL(blob) { this.result = `data:${blob.type};base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`; this.onloadend?.(); }
};
const names = ['stone', 'plaster', 'roof', 'wood', 'paving', 'green', 'iron', 'brass', 'leaves', 'flowers', 'rock', 'distant', 'paper', 'glow'];
const materials = Object.fromEntries(names.map(name => { const material = new MeshStandardMaterial({ vertexColors: true }); material.name = name; return [name, material]; }));
const scene = createArchitecture(materials);
await mkdir('design/blender', { recursive: true });
const bytes = await new GLTFExporter().parseAsync(scene, { binary: true });
await writeFile('design/blender/citadel-source.glb', Buffer.from(bytes));
await writeFile('design/blender/collision-course.json', JSON.stringify(missionCourse, null, 2));
const triangles = scene.children.reduce((sum, mesh) => sum + mesh.geometry.getAttribute('position').count / 3, 0);
console.log(JSON.stringify({ source: 'design/blender/citadel-source.glb', bytes: bytes.byteLength, materialBatches: scene.children.length, triangles }));
