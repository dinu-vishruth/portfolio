import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BufferAttribute, BufferGeometry, Box3, Euler,MeshStandardMaterial,Mesh,Raycaster,Vector3,DoubleSide } from 'three';
import { CARRY_VOLUME } from '../src/physics/carryCollision.ts';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createHarborReference, createRepairTimber, configureHarborMaterials } from '../src/world/harborArt.ts';
import { timberLeaf,placedPlank } from '../src/world/mission.ts';
import { advanceDusk, sunDirection, lightingColor } from '../src/world/lighting.ts';
import { withoutHarborLantern, withoutOldTowerStair,withoutWestBypass } from '../src/world/harborGeometry.ts';

test('the collision volume contains every visible timber vertex, including straps and bounded grip inertia',()=>{
  const materials=Object.fromEntries(['stone','wood','iron','brass','clay','leaves','paper','glow'].map(n=>[n,new MeshStandardMaterial()]));
  const panel=createRepairTimber(materials,timberLeaf),v=new Vector3();
  try{
    for(const pitch of [-.035,0,.035])for(const roll of [-.05,0,.05]){
      const rotation=new Euler(Math.PI/2+pitch,Math.PI/2,roll);
      panel.group.traverse(o=>{if(o instanceof Mesh){const p=o.geometry.getAttribute('position');for(let i=0;i<p.count;i++){
        for(const side of [-1,1]){
          // Local coordinates of both mirrored leaves with the hinge closed.
          v.fromBufferAttribute(p,i);
          v.set(side*v.x,side*(v.y-timberLeaf[1]/2),v.z).applyEuler(rotation);
          assert(Math.abs(v.x)<=CARRY_VOLUME.halfWidth&&Math.abs(v.y)<=CARRY_VOLUME.halfHeight&&Math.abs(v.z)<=CARRY_VOLUME.halfDepth,'Visible panel corner lies outside its collision volume');
        }
      }}});
    }
  }finally{panel.dispose();Object.values(materials).forEach(m=>m.dispose());}
});

test('compressed export loses the old roof/walkway beneath the required rope gap, without changing its cache',async()=>{
  await MeshoptDecoder.ready;
  const bytes=await readFile(new URL('../public/assets/models/citadel-environment.glb',import.meta.url));
  const length=bytes.readUInt32LE(12),doc=JSON.parse(bytes.toString('utf8',20,20+length)),binary=bytes.subarray(28+length);
  function decode(id){const a=doc.accessors[id],c=doc.bufferViews[a.bufferView].extensions.EXT_meshopt_compression,data=new Uint8Array(c.count*c.byteStride);MeshoptDecoder.decodeGltfBuffer(data,c.count,c.byteStride,binary.subarray(c.byteOffset,c.byteOffset+c.byteLength),c.mode,c.filter);return data.buffer;}
  const material=new MeshStandardMaterial({side:DoubleSide}),before=[],after=[];
  try{
    for(const name of ['ENV_stone','ENV_wood']){
      const primitive=doc.meshes[doc.nodes.find(n=>n.name===name).mesh].primitives[0],source=new BufferGeometry();
      source.setAttribute('position',new BufferAttribute(new Float32Array(decode(primitive.attributes.POSITION)),3));
      const Index=doc.accessors[primitive.indices].componentType===5123?Uint16Array:Uint32Array;
      source.setIndex(new BufferAttribute(new Index(decode(primitive.indices)),1));
      const count=source.index.count,cropped=withoutWestBypass(source),again=withoutWestBypass(cropped);
      assert.equal(source.index.count,count);assert.equal(again.index.count,cropped.index.count);again.dispose();
      before.push(new Mesh(source,material));after.push(new Mesh(cropped,material));
    }
    for(const x of [-4.5,-1]){
      const ray=new Raycaster(new Vector3(x,10,-21),new Vector3(0,-1,0),0,7);
      assert(ray.intersectObjects(before).length>0,`Probe ${x} must hit the old building/walkway`);
      assert.equal(ray.intersectObjects(after).length,0,`Ghost roof/walkway in the rope gap at ${x}`);
    }
  }finally{for(const m of [...before,...after])m.geometry.dispose();material.dispose();}
});

test('reference area stays within its material/geometry budget with finite metric UVs and an aligned repair panel', () => {
  const names = ['stone', 'wood', 'iron', 'brass', 'clay', 'leaves', 'paper', 'glow'];
  const materials = Object.fromEntries(names.map(name => [name, new MeshStandardMaterial()]));
  configureHarborMaterials(materials);
  const area = createHarborReference(materials), timber = createRepairTimber(materials, timberLeaf);
  try {
    assert(area.group.children.length <= 8);
    assert.equal(timber.group.children.length, 2);
    let triangles = 0;
    for (const mesh of [...area.group.children, ...timber.group.children]) {
      const g = mesh.geometry, p = g.getAttribute('position');
      triangles += p.count / 3;
      for (const attr of ['position', 'normal', 'uv', 'color']) {
        assert.equal(g.getAttribute(attr).count, p.count);
        assert([...g.getAttribute(attr).array].every(Number.isFinite), `${mesh.name}/${attr}`);
      }
    }
    assert(triangles > 1000 && triangles < 18000, `Reference budget: ${triangles}`);
    const bounds = new Box3().setFromObject(timber.group);
    assert(bounds.min.x >= -timberLeaf[0] / 2 - .01 && bounds.max.x <= timberLeaf[0] / 2 + .01);
    assert(Math.abs(bounds.max.z - timberLeaf[2] / 2) < .01);
    assert(Math.abs(2*(bounds.max.z-bounds.min.z)-placedPlank.size[2])<.025,'Unfolded leaves cover the walking collider');
    assert(bounds.max.y < .13, 'Hardware must stay close to the tested walking surface');
    const stone = area.group.children.find(mesh => mesh.name.endsWith('_stone'));
    assert(stone.geometry.boundingBox.max.y > 4.8, 'Full entrance arch must exist');
    const pages = area.group.children.find(mesh => mesh.name.endsWith('_paper'));
    for (const ny of Array.from({ length: pages.geometry.getAttribute('normal').count }, (_, i) => pages.geometry.getAttribute('normal').getY(i))) assert(ny > .95, 'Both curved journal pages must face upward');
  } finally { area.dispose(); timber.dispose(); Object.values(materials).forEach(m => m.dispose()); }
});

test('one bounded daylight transition keeps the sky/key sun above the horizon and returns cleanly on reset', () => {
  let dusk = 0;
  for (let i = 0; i < 180; i++) {
    const next = advanceDusk(dusk, true, false, 1 / 60);
    assert(next >= dusk && next <= 1);
    dusk = next;
    const sun = sunDirection(dusk);
    assert(Math.abs(sun.length() - 1) < 1e-12 && sun.y > 0);
    assert([lightingColor('fog', dusk).r, lightingColor('fog', dusk).g, lightingColor('fog', dusk).b].every(Number.isFinite));
  }
  assert(dusk > .99);
  assert.equal(advanceDusk(0, true, false, 60), advanceDusk(0, true, false, .05));
  assert.equal(advanceDusk(0, true, false, NaN), 0);
  assert.equal(advanceDusk(0, true, true, 0), 1);
  assert.equal(advanceDusk(1, false, true, 0), 0);
  for (let i = 0; i < 180; i++) dusk = advanceDusk(dusk, false, false, 1 / 60);
  assert(dusk < .01);
});

test('private GLB copies remove exactly the replaced lantern, chamber floor, stair and summit slab', async () => {
  await MeshoptDecoder.ready;
  const bytes = await readFile(new URL('../public/assets/models/citadel-environment.glb', import.meta.url));
  const length = bytes.readUInt32LE(12), doc = JSON.parse(bytes.toString('utf8', 20, 20 + length)), binary = bytes.subarray(28 + length);
  function decode(id) {
    const accessor = doc.accessors[id], c = doc.bufferViews[accessor.bufferView].extensions.EXT_meshopt_compression;
    const target = new Uint8Array(c.count * c.byteStride);
    MeshoptDecoder.decodeGltfBuffer(target, c.count, c.byteStride, binary.subarray(c.byteOffset, c.byteOffset + c.byteLength), c.mode, c.filter);
    return target.buffer;
  }
  for (const name of ['ENV_iron', 'ENV_glow', 'ENV_paving']) {
    const primitive = doc.meshes[doc.nodes.find(node => node.name === name).mesh].primitives[0];
    const source = new BufferGeometry();
    source.setAttribute('position', new BufferAttribute(new Float32Array(decode(primitive.attributes.POSITION)), 3));
    const IndexArray = doc.accessors[primitive.indices].componentType === 5123 ? Uint16Array : Uint32Array;
    source.setIndex(new BufferAttribute(new IndexArray(decode(primitive.indices)), 1));
    const crop = name === 'ENV_paving' ? withoutOldTowerStair : withoutHarborLantern;
    const count = source.index.count, cropped = crop(source);
    const removed = (count - cropped.index.count) / 3;
    assert.equal(removed, name === 'ENV_iron' ? 80 : name === 'ENV_glow' ? 12 : 264, `${name}: only the replaced authored geometry`);
    assert.equal(source.index.count, count, 'Cached source must remain reusable');
    const again = crop(cropped);
    assert.equal(again.index.count, cropped.index.count, 'Cropping must be idempotent');
    source.dispose(); cropped.dispose(); again.dispose();
  }
});

import { frameBudget, sampleFrame } from '../src/game/frameBudget.ts';
import { deckShade } from '../src/world/contactShade.ts';

test('adaptive resolution responds to sustained load and restores native detail after recovery',()=>{
  const b=frameBudget('MEDIUM',1440,900,1);
  const run=(fps,n)=>{for(let i=0;i<n;i++)sampleFrame(b,1/fps);};
  assert.equal(b.dpr,1);
  sampleFrame(b,5);run(30,20);run(75,140);
  assert.equal(b.dpr,1);
  run(43,190);assert.equal(b.dpr,.8);
  run(60,240);assert.equal(b.dpr,.8);
  run(75,1200);assert.equal(b.dpr,1);
  for(const quality of ['LOW','MEDIUM','HIGH']){
    const highDpi=frameBudget(quality,1920,1080,2);
    assert(highDpi.dpr**2*1920*1080<=4200001);
    assert(highDpi.dpr>=highDpi.floor);
  }
});

test('deck contact shading uses a single transparent batch with finite vertex alpha',()=>{
  const {mesh,dispose}=deckShade();
  try{
    assert(!mesh.material.depthWrite&&!mesh.castShadow);
    const color=mesh.geometry.getAttribute('color');
    assert.equal(color.itemSize,4);
    for(let i=0;i<color.count;i++)assert(color.getW(i)>=0&&color.getW(i)<=1);
    assert(mesh.geometry.index.count/3<8000);
  }finally{dispose();}
});
