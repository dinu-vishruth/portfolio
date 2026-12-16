// Validate the actual compressed asset through the same loader/decoder as the
// browser. Run after Blender export and optimize-glb.mjs.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const bytes = await readFile('public/assets/models/explorer.glb');
const model = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '',
);
// Allow compression quantization, roughly 0.06 degrees for a quaternion.
const seamTolerance = .0005;
const clips = [];
for (const name of ['Idle', 'Walk', 'Run', 'Jump', 'Fall']) {
  const clip = model.animations.find(c => c.name === name);
  assert(clip && clip.duration > 0 && clip.tracks.length > 0, `Missing animation: ${name}`);
  const looping = ['Idle', 'Walk', 'Run'].includes(name);
  let maxSeam = 0, moving = false;
  for (const track of clip.tracks) {
    assert([...track.values].every(Number.isFinite), `${name} has non-finite values`);
    const stride = track.getValueSize();
    for (let i = 0; i < track.values.length; i++) {
      if (Math.abs(track.values[i] - track.values[i % stride]) > .001) moving = true;
    }
    if (looping) for (let i = 0; i < stride; i++) {
      maxSeam = Math.max(maxSeam, Math.abs(track.values[i] - track.values[track.values.length - stride + i]));
    }
  }
  if (looping) {
    assert(moving, `${name} must animate, not hold a static pose`);
    assert(maxSeam < seamTolerance, `${name} has a loop seam: ${maxSeam}`);
  }
  clips.push({ name, duration: clip.duration, tracks: clip.tracks.length, maxSeam: looping ? maxSeam : null });
}
let skinVertices = 0;
model.scene.traverse(object => {
  if (!object.isSkinnedMesh) return;
  assert(object.skeleton.bones.length >= 15, 'Explorer needs the full limb rig');
  const weights = object.geometry.getAttribute('skinWeight');
  for (let i = 0; i < weights.count; i++) {
    const total = weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i);
    assert(Math.abs(total - 1) < .002, `Invalid skin weights at ${i}: ${total}`);
  }
  skinVertices += weights.count;
});
assert(skinVertices > 0, 'Explorer must have an actual skinned mesh');
const result = { passed: true, seamTolerance, skinVertices, clips };
await mkdir('design/review/character-pass', { recursive: true });
await writeFile('design/review/character-pass/animation-validation.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
