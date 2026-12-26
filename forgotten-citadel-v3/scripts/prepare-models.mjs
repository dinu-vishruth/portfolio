// Optimize only Vite's production copies. Keep the original art for editing and tests.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { BufferAttribute, BufferGeometry } from 'three';
import { prepareCoastGeometry } from '../src/world/harborGeometry.ts';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
});

function prepareCoast(root) {
  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    if (['ENV_leaves', 'ENV_flowers'].includes(node.getName())) {
      // Replaced by the game's procedural foliage. These batches are always hidden.
      for (const primitive of mesh.listPrimitives()) primitive.dispose();
      mesh.dispose();
      continue;
    }
    for (const primitive of mesh.listPrimitives()) {
      const source = new BufferGeometry();
      source.setAttribute('position', new BufferAttribute(primitive.getAttribute('POSITION').getArray(), 3));
      source.setIndex(new BufferAttribute(primitive.getIndices().getArray(), 1));
      const cropped = prepareCoastGeometry(node.getName(), source);
      if (cropped.index.count !== source.index.count) {
        primitive.setIndices(primitive.getIndices().clone().setArray(cropped.index.array));
      }
      cropped.dispose();
      source.dispose();
    }
  }
  for (const scene of root.listScenes()) scene.setExtras({ ...scene.getExtras(), coastPrepared: true });
}

function prepareCharacter(root) {
  // These shape keys define the character's fixed proportions. Bake the weighted
  // offsets once, keeping skeletal deformation and every animation clip intact.
  if (root.listAnimations().some(a => a.listChannels().some(c => c.getTargetPath() === 'weights'))) return;
  for (const mesh of root.listMeshes()) {
    const weights = mesh.getWeights();
    if (!weights.length || root.listNodes().some(n => n.getMesh() === mesh && n.getWeights().length)) continue;
    for (const primitive of mesh.listPrimitives()) {
      for (const [i, target] of primitive.listTargets().entries()) {
        for (const semantic of target.listSemantics()) {
          const base = primitive.getAttribute(semantic).getArray();
          const delta = target.getAttribute(semantic).getArray();
          if (base.length !== delta.length) throw new Error('Incompatible shape key: ' + semantic);
          for (let k = 0; k < base.length; k++) base[k] += delta[k] * weights[i];
        }
        target.dispose();
      }
    }
    mesh.setWeights([]);
    const extras = { ...mesh.getExtras() };
    delete extras.targetNames;
    mesh.setExtras(extras);
  }
}

for (const [file, prepare] of [['citadel-environment.glb', prepareCoast], ['adventurer.glb', prepareCharacter]]) {
  const document = await io.read('public/assets/models/' + file);
  const root = document.getRoot();
  prepare(root);
  for (const accessor of root.listAccessors()) {
    if (accessor.listParents().every(parent => parent === root)) accessor.dispose();
  }
  document.createExtension(EXTMeshoptCompression).setRequired(true);
  await io.write('dist/assets/models/' + file, document);
  console.log(file, io.lastWriteBytes, 'bytes');
}
