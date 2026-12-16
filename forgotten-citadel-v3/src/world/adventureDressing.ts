import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, DoubleSide, Euler, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BELAY, ROPE, traversalCourse } from '../player/traversal.ts';

// One small shared leaf texture. The folded central rib, branching veins
// and uneven dry margins remain mipmapped during camera motion.
function bladeMap(){
  const w=96,h=192, pixels=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=2*(x+.5)/w-1, v=y/h, d=Math.abs(u);
    const ridge=Math.exp(-d*48);
    const veins=Math.pow(.5+.5*Math.cos((v-.075*d-.035*d*d)*128),9);
    const margin=Math.pow(d,9)*(.5+.5*Math.sin(v*36));
    const grain=Math.sin(x*47+y*157)*.026;
    const shade=.67+u*.12+.1*veins+.24*ridge+.09*Math.sin(v*Math.PI)+grain;
    const i=4*(x+y*w);
    pixels[i]=Math.min(255,shade*226+margin*46);
    pixels[i+1]=Math.min(255,shade*247-margin*34);
    pixels[i+2]=Math.min(255,shade*193-margin*38);
    pixels[i+3]=255;
  }
  const texture=new DataTexture(pixels,w,h);
  texture.minFilter=LinearMipmapLinearFilter;texture.magFilter=LinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;
  return texture;
}

type Point = [number, number, number];
type Surface = 'stone' | 'wood' | 'leaves';
// Original ruin and tropical vegetation, merged into three material batches.
export function createAdventureDressing(stone: Material, wood: Material) {
  let seed = 61219;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const blade=bladeMap();
  const surfaces = { stone: stone.clone(), wood: wood.clone(), leaves: new MeshStandardMaterial({ map:blade, color: '#789f56', emissive: '#203819', emissiveIntensity: .24, roughness: .86, side: DoubleSide }) };
  Object.values(surfaces).forEach(m => { (m as MeshStandardMaterial).vertexColors = true; });
  // The UV root stays pinned to its branch. Taller fronds catch more
  // breeze than the sheltered pots. Reuse the leaf draw and update one float.
  const wind={value:0};
  surfaces.leaves.onBeforeCompile=shader=>{
    shader.uniforms.windTime=wind;
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float phase=windTime*1.7+position.x*.86+position.z*.58;
      float breeze=sin(phase)+.32*sin(phase*2.6+position.y);
      float flex=uv.y*uv.y*(.018+.047*smoothstep(2.,9.,position.y));
      transformed+=vec3(breeze,.33*sin(phase+.65),.57*breeze)*flex;
    `);
  };
  const batches: Record<Surface, BufferGeometry[]> = { stone: [], wood: [], leaves: [] };
  function add(surface: Surface, geometry: BufferGeometry, at: Point, rotation: Point = [0, 0, 0], tint = 1) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (flat !== geometry) geometry.dispose();
    const p = flat.getAttribute('position'), colors = new Float32Array(p.count * 3);
    const color = new Color().setRGB(tint * (.92 + random() * .08), tint, tint * (.86 + random() * .14));
    for(let i=0;i<p.count;i++){
      // The roots of the fronds sit in shade, with more transmitted light at the tips.
      const light=surface==='leaves'?.57+.6*(flat.getAttribute('uv')?.getY(i)??.5):1;
      colors.set([color.r*light,color.g*light,color.b*light],i*3);
    }
    flat.setAttribute('color', new BufferAttribute(colors, 3));
    if (!flat.getAttribute('uv')) flat.setAttribute('uv', new BufferAttribute(new Float32Array(p.count * 2), 2));
    flat.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...rotation)), new Vector3(1, 1, 1)));
    batches[surface].push(flat);
  }
  const box = (surface: Surface, at: Point, size: Point, rotation: Point = [0, 0, 0], tint = 1) => add(surface, new BoxGeometry(...size), at, rotation, tint);
  function branch(from: Point, to: Point, radius: number, tip = radius * .65) {
    const a = new Vector3(...from), b = new Vector3(...to), d = b.clone().sub(a);
    const e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize()));
    add('wood', new CylinderGeometry(tip, radius, d.length(), 7), a.add(b).multiplyScalar(.5).toArray() as Point, [e.x, e.y, e.z], .6);
  }
  function leaf(at: Point, length: number, width: number, rotation: Point, tint = 1) {
    const p: number[] = [], indices: number[] = [],uv:number[]=[];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7, w = Math.max(.005, Math.sin(t * Math.PI) * width);
      uv.push(0,t,1,t);
      p.push(-w, Math.sin(t * Math.PI) * length * .18 - t * t * length * .3, t * length,
        w, Math.sin(t * Math.PI) * length * .18 - t * t * length * .3, t * length);
      if (i < 7) { const k = i * 2; indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(indices);g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2)); g.computeVertexNormals();
    const euler=new Euler().setFromQuaternion(new Quaternion().setFromEuler(new Euler(...rotation,'YXZ')));
    add('leaves',g,at,[euler.x,euler.y,euler.z],tint);
  }
  function frond(at: Point, length: number, yaw: number, droop: number) {
    const point = (t: number): Point => [at[0] + Math.sin(yaw) * t * length, at[1] + Math.sin(t * Math.PI) * length * .18 - t * t * length * droop, at[2] + Math.cos(yaw) * t * length];
    let previous = point(0);
    for (let i = 1; i <= 15; i++) {
      const t = i / 15, p = point(t);
      branch(previous, p, .018 * (1 - t) + .004, .005); previous = p;
      const blade = Math.sin(t * Math.PI) * length * .32 + .15;
      for (const side of [-1, 1]) leaf(p, blade, .086 * Math.sin(t * Math.PI) + .02, [.15 + t * .45, yaw + side * 1.02, side * -.28], .78 + random() * .5);
    }
  }
  // Solid climbable annex: the rendered volume matches the shared collider.
  const ruin = traversalCourse[0];
  box('stone', ruin.position, ruin.size, [0, 0, 0], .77);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    box('stone', [-8.72 + col * .65 + (row % 2) * .06, 4.24 + row * .48, -23.17], [.61, .43, .12], [0, 0, (random() - .5) * .025], .79 + random() * .2);
  }
  for (let row = 0; row < 3; row++) for (const x of [-8.35, -7.35]) {
    box('stone', [x + (row % 2) * .18, 4.75 + row * .48, -23.13], [.62, .13, .16], [0, 0, (random() - .5) * .07], 1.3);
  }
  for (const x of [-8.97, -6.43]) {
    box('stone', [x, 5, -24.6], [.26, 2, 2.8], [0, 0, 0], .92);
    for (let i = 0; i < 2; i++) box('stone', [x, 6.12 + i * .22, -25.6], [.3, .2, .45], [0, i * .09, i * .07], .86);
  }
  const [px,py,pz]=BELAY.pillar;
  for(let i=0;i<5;i++)box('stone',[px,py-.6+i*.3,pz],[.5,.296,.5],[0,.016*(i%2),0],.87+i*.035);
  for(const y of [6.09,7.44])box('stone',[px,y,pz],[.60,.16,.6],[0,0,0],1.15);
  for(const y of [6.82,7.32])box('wood',[px,y,pz],[.54,.065,.54],[0,0,0],.67);
  // A timber derrick supports the rope; the anchor has a visible load path.
  branch([-8.6, 6, -25.25], [-8.6, 13.05, -24.4], .19, .14);
  branch([-8.6, 12.8, -24.4], [ROPE.anchor.x+.5, ROPE.anchor.y + .8, -24.4], .15, .11);
  branch([-8.6, 9.3, -24.85], [-3.4, ROPE.anchor.y + .8, -24.4], .1, .075);
  for (let i = 0; i < 8; i++) box('wood', [-8.6, 11.9 + i * .045, -24.4], [.4, .025, .4], [0, i * .3, 0], .92);
  // Broken ruins and buttresses at the perimeter leave the critical route clear.
  for (const [x, base, z] of [[-11.15, 0, -3], [3.6, 0, 2], [-10.5, 4, -25.4], [7.5, 4, -35.5], [-1.2, 8, -54.8]]) {
    for (let i = 0; i < 7; i++) box('stone', [x, base + i * .395 + .2, z], [.88 - i * .022, .4, .83], [0, .025 * i, (random() - .5) * .018], .77 + random() * .2);
    box('stone', [x + .65, base + .16, z + .4], [1.2, .3, .7], [.12, .4, .1], .75);
  }
  // Broad canopy silhouettes and hanging fronds, rooted along facade edges.
  for (const [x, base, z, height] of [[-12.4, -1, 8, 10], [4.1, -1, 3, 9], [-12.3, -1, -7, 12], [9.4, -1, -15, 13], [-12, -1, -25, 12], [9, 3, -36, 10], [-3.5, 7.5, -54, 7]]) {
    const lean = (random() - .5) * 1.4, top: Point = [x + lean, base + height, z - .5];
    branch([x, base, z], [x + lean * .4, base + height * .6, z], .27, .19);
    branch([x + lean * .4, base + height * .6, z], top, .19, .12);
    for (let crown = 0; crown < 2; crown++) for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2 + crown * .4;
      frond([top[0], top[1] - crown * .2, top[2]], 2.4 + random() * 1.4, angle, .22 + crown * .17);
    }
    for (let i = 0; i < 5; i++) branch([x, base + .5, z], [x + Math.cos(i * 1.3) * 1.3, base + .05, z + Math.sin(i * 1.3) * 1.3], .075, .02);
  }
  // Small leaf clusters wrap the masonry instead of appearing as floating balls.
  for (const [x, base, z, height, side] of [[-8.25, .4, 5, 5, 1], [-10.7, 4, -24.5, 3, 0], [7.8, 4, -17, 3.4, 0], [7.6, 4, -37.5, 5, 0], [-1.7, 8.3, -55.6, 7, 0], [7.5, 8.1, -55.6, 9, 0]]) {
    for (let strand = 0; strand < 5; strand++) {
      let previous: Point = [x, base + height, z + strand * .23];
      for (let i = 1; i < 16; i++) {
        const at: Point = [x + Math.sin(i * .6 + strand) * .17 + (side ? 0 : strand * .22), base + height * (1 - i / 16), z + (side ? strand * .3 : .02)];
        branch(previous, at, .018, .012); previous = at;
        for (const direction of [-1, 1]) leaf(at, .25 + random() * .25, .09 + random() * .06, [-.65, direction * 1.25 + random(), .2], .7 + random() * .6);
      }
    }
  }
  for (const [x, y, z] of [[-8.4, 0, 3], [2.9, 0, -5], [-10.6, 4, -14], [-9.9, 4, -23], [7.2, 4, -24], [7.6, 4, -33], [-1.2, 8, -52]]) {
    for (let i = 0; i < 12; i++) leaf([x, y + .1, z], .8 + random() * .7, .16, [-.4, i * Math.PI / 6, 0], .85 + random() * .3);
  }
  // Root leaves in each retained flowerpot. A shared mesh keeps the crowns
  // inexpensive and the curved tips break up the outline from eye height.
  for(const [x,y,z,r] of [[-5.6,0,8.4,.27],[-7.9,0,4.2,.35],[-7.9,0,11,.4],[-7.8,2.97,7.9,.22],[-9.8,4,-17,.3],[-9.8,4,-14.3,.36],[7.1,4,-36,.35]]){
    for(let i=0;i<26;i++){
      const a=i*2.4,t=i/26;
      leaf([x+Math.sin(a)*r*t*.7,y+.53,z+Math.cos(a)*r*t*.7],
        r*(1.35+random()*.9),r*(.15+.14*random()),[-1.48+t*1.16,a,0],.76+.7*random());
    }
  }
  const group = new Group();
  for (const surface of ['stone', 'wood', 'leaves'] as const) {
    const geometry = mergeGeometries(batches[surface], false)!;
    batches[surface].forEach(g => g.dispose());
    const mesh = new Mesh(geometry, surfaces[surface]); mesh.name = `Adventure_${surface}`;
    mesh.castShadow = surface !== 'leaves'; mesh.receiveShadow = true; group.add(mesh);
  }
  return { group, wind, dispose: () => { group.children.forEach(object => (object as Mesh).geometry.dispose()); blade.dispose();Object.values(surfaces).forEach(m => m.dispose()); } };
}
