import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, TorusGeometry, DoubleSide, Euler, Group, Matrix4, Mesh, Quaternion, Vector3, type MeshStandardMaterial } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HARBOR_ARCH, STAIR_BREAK } from './harborDesign.ts';

export type HarborSurface = 'stone' | 'wood' | 'iron' | 'brass' | 'clay' | 'leaves' | 'paper' | 'glow';
export type HarborMaterials = Record<HarborSurface, MeshStandardMaterial>;
type Point = [number, number, number];

// Original code-authored harbor reference area. Batching is by material;
// metric UVs keep the same grain size across piers, blocks and thin trim.
export function createArtBuilder<S extends string>(materials: Record<S, MeshStandardMaterial>) {
  const batches = new Map<S, BufferGeometry[]>();
  let seed = 421;
  function add(surface: S, source: BufferGeometry, at: Point, rotation: Point = [0, 0, 0], tint = 1, pageUV = false) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    const p = g.getAttribute('position'), n = g.getAttribute('normal');
    const uv = g.getAttribute('uv') ?? new BufferAttribute(new Float32Array(p.count * 2), 2);
    const colors = new Float32Array(p.count * 3);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const value = tint * (.88 + seed / 4294967296 * .16);
    const color = new Color(value, value * .98, value * .94);
    for (let i = 0; i < p.count; i++) {
      colors.set([color.r, color.g, color.b], i * 3);
      if (!pageUV) {
        const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
        const unit = surface === 'wood' ? 1.8 : 1.45;
        uv.setXY(i, (nx > .6 ? p.getZ(i) + at[2] : p.getX(i) + at[0]) / unit, (ny > .6 ? p.getZ(i) + at[2] : p.getY(i) + at[1]) / unit);
      }
    }
    g.setAttribute('uv', uv); g.setAttribute('color', new BufferAttribute(colors, 3));
    g.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...rotation)), new Vector3(1, 1, 1)));
    const list = batches.get(surface) ?? []; list.push(g); batches.set(surface, list);
  }
  const box = (surface: S, at: Point, size: Point, rotation: Point = [0, 0, 0], tint = 1, rounded = true) => add(surface, rounded ? new RoundedBoxGeometry(...size, 1, Math.min(.035, ...size.map(v => v / 5))) : new BoxGeometry(...size), at, rotation, tint);
  const cylinder = (surface: S, at: Point, top: number, bottom: number, height: number, rotation: Point = [0, 0, 0], segments = 12) => add(surface, new CylinderGeometry(top, bottom, height, segments), at, rotation);
  function finish(name: string) {
    const group = new Group(); group.name = name;
    for (const [surface, parts] of batches) {
      const geometry = mergeGeometries(parts, false)!;
      parts.forEach(g => g.dispose());
      geometry.computeBoundingBox(); geometry.computeBoundingSphere();
      const mesh = new Mesh(geometry, materials[surface]); mesh.name = `${name}_${surface}`;
      mesh.castShadow = !['paper', 'glow', 'leaves'].includes(surface); mesh.receiveShadow = true;
      group.add(mesh);
    }
    return { group, dispose: () => group.children.forEach(object => (object as Mesh).geometry.dispose()) };
  }
  return { add, box, cylinder, finish };
}

function archStone(start: number, end: number) {
  const { inner, outer, depth } = HARBOR_ARCH;
  const corners = [
    [Math.cos(start) * inner, Math.sin(start) * inner], [Math.cos(start) * outer, Math.sin(start) * outer],
    [Math.cos(end) * outer, Math.sin(end) * outer], [Math.cos(end) * inner, Math.sin(end) * inner],
  ];
  const p: number[] = [];
  const point = (i: number, z: number) => [...corners[i], z];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  quad(point(0, depth / 2), point(1, depth / 2), point(2, depth / 2), point(3, depth / 2));
  quad(point(3, -depth / 2), point(2, -depth / 2), point(1, -depth / 2), point(0, -depth / 2));
  for (let i = 0; i < 4; i++) quad(point(i, -depth / 2), point((i + 1) % 4, -depth / 2), point((i + 1) % 4, depth / 2), point(i, depth / 2));
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); return g;
}

function bookPage(side: number) {
  const p: number[] = [], uv: number[] = [], indices: number[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    for (const z of [-.24, .24]) {
      p.push(side * (.012 + t * .32), .704 + Math.sin(t * Math.PI) * .023, z);
      uv.push(.5 + side * (.02 + t * .47), z < 0 ? 1 : 0);
    }
    if (i < 8) {
      const k = i * 2;
      indices.push(...(side > 0 ? [k, k + 1, k + 2, k + 1, k + 3, k + 2] : [k, k + 2, k + 1, k + 1, k + 2, k + 3]));
    }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(indices); g.computeVertexNormals(); return g;
}

export function createHarborReference(materials: HarborMaterials) {
  const { add, box, cylinder, finish } = createArtBuilder(materials);
  const { x, y, z, segments } = HARBOR_ARCH;
  // Tight mortar joints and actual wedge-shaped voussoirs make a load-bearing
  // arch silhouette, rather than disconnected boxes following a circle.
  for (const side of [-1, 1]) {
    for (let row = 0; row < 9; row++) box('stone', [x + side * 1.94, .145 + row * .289, z], [.6, .276, .72], [0, 0, 0], row % 3 === 0 ? .96 : 1.06);
    box('stone', [x + side * 1.94, .1, z], [.82, .2, .94]);
    box('stone', [x + side * 1.94, 2.55, z], [.8, .18, .94]);
    for (let row = 0; row < 5; row++) box('stone', [x + side * 2.43, .27 + row * .48, z - .06], [.4, .46, 1.05], [0, 0, 0], .94);
    box('stone', [x + side * 2.43, 2.7, z - .06], [.58, .28, 1.18]);
  }
  for (let i = 0; i < segments; i++) {
    const start = i * Math.PI / segments + .003, end = (i + 1) * Math.PI / segments - .003;
    add('stone', archStone(start, end), [x, y, z], [0, 0, 0], i === 7 ? 1.13 : 1);
  }
  // A low masonry back and cap frame the notebook without enclosing the street.
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    box('stone', [-5.3 + col * .7, .13 + row * .265, 7.4], [.68, .252, .32], [0, 0, 0], row === 0 ? .8 : .99);
  }
  // Leave the eastern end open: the bench and a longer back wall form a corner
  // trap when leaving the notebook diagonally toward the stairs.
  for (let i = 0; i < 4; i++) box('stone', [-5.45 + i * .6, 1.1, 7.4], [.585, .15, .48], [0, 0, 0], 1.06);
  for (const px of [-4.8, -3.6]) {
    box('stone', [px, .12, 8], [.42, .22, .7]);
    box('stone', [px, .35, 8], [.28, .4, .58], [0, 0, 0], .92);
  }
  // The old exported lantern is removed privately. This smaller bronze lantern
  // sits to the LEFT of the journal, preserving its sightline from the approach.
  const lantern: Point = [-4.95, .96, 8.08];
  box('iron', [lantern[0], .7, lantern[2]], [.33, .065, .33]);
  add('glow',new BoxGeometry(.237,.38,.237),lantern,[0,0,0],1,true);
  // Bronze glazing bars, rolled foot and hinged carrying ring.
  for (const y of [.76,1.15])box('brass',[lantern[0],y,lantern[2]],[.31,.027,.31],[0,0,0],.93,false);
  for(const s of [-1,1]){
    for(const direction of [-1,1]){
      box('brass',[lantern[0],.96,lantern[2]+s*.125],[.009,.452,.008],[0,0,direction*.557],.82,false);
      box('brass',[lantern[0]+s*.125,.96,lantern[2]],[.008,.452,.009],[direction*.557,0,0],.82,false);
    }
  }
  add('brass',new TorusGeometry(.074,.009,6,24),[lantern[0],1.515,lantern[2]],[0,.37,0]);
  for (const dx of [-.135, .135]) for (const dz of [-.135, .135]) box('brass', [lantern[0] + dx, lantern[1], lantern[2] + dz], [.025, .4, .025], [0, 0, 0], 1, false);
  box('iron', [lantern[0], 1.19, lantern[2]], [.36, .075, .36]);
  cylinder('iron', [lantern[0], 1.28, lantern[2]], .075, .258, .14, [0, Math.PI/4, 0], 4);
  cylinder('brass', [lantern[0], 1.4, lantern[2]], .045, .045, .13);
  for (const side of [-1, 1]) add('paper', bookPage(side), [-4.2, 0, 8], [0, 0, 0], 1, true);
  box('wood', [-4.2, .678, 8], [.73, .022, .53], [0, 0, -.015], .7);
  for (const px of [-4.54, -3.86]) for (const pz of [7.76, 8.24]) box('brass', [px, .699, pz], [.045, .012, .045], [0, 0, 0], 1, false);
  // A low supply rack belongs to the harbor, not the broken-stair solution.
  for (const px of [.7, 1.8]) for (const pz of [9.7, 11.7]) {
    box('wood', [px, .34, pz], [.12, .68, .12]);
    box('iron', [px, .08, pz], [.16, .12, .16], [0, 0, 0], .9, false);
  }
  for (const pz of [9.7,11.7]) box('wood', [1.25,.68,pz],[1.3,.14,.18]);
  box('wood',[1.25,.3,10.7],[.11,.12,2.3]);
  box('wood',[2.5,.55,9.1],[1.2,1.1,1.3]);
  for(const y of [.15,.95])box('iron',[2.5,y,9.1],[1.23,.04,1.33],[0,0,0],1,false);
  // One restrained planting cluster and scattered chips, away from walking
  // surfaces and the notebook sightline. No background-density expansion.
  for (const [px, pz] of [[-5.65, 7.1], [-3.0, 7.05]]) {
    cylinder('clay', [px, .25, pz], .25, .17, .5, [0, 0, 0], 16);
    cylinder('clay', [px, .49, pz], .28, .28, .07, [0, 0, 0], 16);
    cylinder('wood', [px, .5, pz], .23, .23, .015, [0, 0, 0], 16);
    for(let i=0;i<19;i++){
      const angle=i*2.4,spread=.22+.34*(i/19),height=.89-spread;
      const g=new BufferGeometry(),verts:number[]=[],indices:number[]=[];
      for(let j=0;j<=8;j++){
        const t=j/8,w=.078*Math.pow(Math.sin(t*Math.PI),.6);
        const y=height*t+.095*Math.sin(Math.PI*t)-.44*spread*t*t*t;
        for(const side of [-1,0,1])verts.push(side*w,y-Math.abs(side)*w*.38,t*t*spread);
        if(j<8)for(const k of [j*3,j*3+1])indices.push(k,k+1,k+3,k+1,k+4,k+3);
      }
      g.setAttribute('position',new BufferAttribute(new Float32Array(verts),3));g.setIndex(indices);g.computeVertexNormals();
      add('leaves',g,[px,.52,pz],[0,angle,.14*Math.cos(angle)],.72+(i%5)*.18);
    }
  }
  for (let i = 0; i < 8; i++) box('stone', [-9.5 - (i % 3) * .2, .04, 1.3 + i * .28], [.2 + (i % 2) * .08, .08, .16], [.04, i * 1.1, .08], .83);
  // Batch the exposed bearings with the other UV-mapped masonry. The top
  // of each course stays below the repair so boots clear the uneven joints.
  for(const z of [STAIR_BREAK.near+.12,STAIR_BREAK.far-.12]){
    for(let i=0;i<5;i++){
      const chip=Math.sin(7*i+z);
      box('stone',[-8.12+i*.56,-z/3-.27+chip*.018,z],[.55,.30,.36+chip*.04],[Math.atan(1/3),chip*.035,chip*.022],.9+chip*.09);
    }
  }
  return finish('HarborReference');
}

export function createRepairTimber(materials: HarborMaterials, size: readonly number[]) {
  const { box, cylinder, finish } = createArtBuilder(materials);
  const [width, height, length] = size;
  for (let i = 0; i < 3; i++) box('wood', [(i - 1) * width / 3, 0, 0], [width / 3 - .012, height, length], [0, 0, 0], .88 + i * .06);
  for (const z of [-1.05, 1.05]) {
    box('iron', [0, -height / 2 - .008, z], [width, .016, .075], [0, 0, 0], 1, false);
    for (const x of [-width * .36, width * .36]) cylinder('iron', [x, -height / 2 - .022, z], .026, .026, .018, [0, 0, 0], 8);
  }
  // Iron hinge pins at the folding edge, clear of the walking line.
  for (const side of [-1,1]) cylinder('iron', [side * width * .4, height / 2, -length / 2 + .02], .028, .028, .22, [0,0,Math.PI/2], 10);
  return finish('HarborRepairTimber');
}

export function configureHarborMaterials(materials: HarborMaterials) {
  for (const material of Object.values(materials)) material.vertexColors = true;
  materials.stone.normalScale.set(.4, .4); materials.stone.roughness = .95;
  materials.wood.normalScale.set(.55, .55); materials.wood.roughness = .88;
  materials.iron.color.set('#4b514b'); materials.iron.metalness = .55; materials.iron.roughness = .65;
  materials.leaves.side = DoubleSide;
}
