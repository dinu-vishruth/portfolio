import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Group, IcosahedronGeometry, Matrix4, Mesh, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { SurfaceMaterials } from './materials';
import { missionCourse } from './mission.ts';

type Point = [number, number, number];
type Surface = keyof SurfaceMaterials;

// Original modular environment. Static surfaces are batched by material, leaving
// simple gameplay colliders independent of ornamental detail and future GLBs.
export function createArchitecture(materials: SurfaceMaterials) {
  const group = new Group(); group.name = 'Citadel_Environment';
  const batches = new Map<Surface, BufferGeometry[]>();
  let seed = 7461;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const matrix = new Matrix4(), quaternion = new Quaternion(), position = new Vector3(), scale = new Vector3(1, 1, 1);
  function add(surface: Surface, geometry: BufferGeometry, at: Point, rotation: Point = [0, 0, 0], tint = .9 + random() * .15) {
    const pos = geometry.getAttribute('position'), normal = geometry.getAttribute('normal'), uv = geometry.getAttribute('uv');
    const colors = new Float32Array(pos.count * 3), color = new Color(tint, tint * (.99 + random() * .02), tint * (.96 + random() * .04));
    for (let i = 0; i < pos.count; i++) {
      colors.set([color.r, color.g, color.b], i * 3);
      if (uv && (geometry instanceof BoxGeometry || geometry instanceof RoundedBoxGeometry)) {
        const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i));
        const unit = surface === 'wood' ? 2 : surface === 'roof' ? 3 : 3.8;
        uv.setXY(i, ((nx > .6 ? pos.getZ(i) : pos.getX(i)) + at[0]) / unit, ((ny > .6 ? pos.getZ(i) : pos.getY(i)) + at[2]) / unit);
      }
    }
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    if (!geometry.getAttribute('uv')) geometry.setAttribute('uv', new BufferAttribute(new Float32Array(pos.count * 2), 2));
    quaternion.setFromEuler(new Euler(...rotation)); matrix.compose(position.set(...at), quaternion, scale);
    geometry.applyMatrix4(matrix);
    // Non-indexed geometry permits mixing boxes, bevels, cylinders and foliage.
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (flat !== geometry) geometry.dispose();
    const list = batches.get(surface) ?? []; list.push(flat); batches.set(surface, list);
  }
  const box = (surface: Surface, at: Point, size: Point, rotation: Point = [0, 0, 0], bevel = false) => add(surface, bevel ? new RoundedBoxGeometry(...size, 1, .025) : new BoxGeometry(...size), at, rotation);
  const cylinder = (surface: Surface, at: Point, radius: number, height: number, rotation: Point = [0, 0, 0], top = radius, segments = 12) => add(surface, new CylinderGeometry(top, radius, height, segments), at, rotation);
  const beam = (surface: Surface, from: Point, to: Point, width: number) => {
    const start = new Vector3(...from), end = new Vector3(...to), delta = end.clone().sub(start);
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), delta.clone().normalize()), e = new Euler().setFromQuaternion(q);
    box(surface, start.add(end).multiplyScalar(.5).toArray() as Point, [width, delta.length(), width], [e.x, e.y, e.z]);
  };
  function roof(at: Point, width: number, depth: number, detailed = false) {
    const rise = width * .22, angle = Math.atan2(rise, width / 2), length = Math.hypot(width / 2, rise);
    // Close both ends with actual masonry, rather than leaving a sky-lit hole
    // between the roof slopes. Keep the gable in the existing stone batch.
    for (const end of [-1, 1]) {
      const gable = new BufferGeometry();
      const vertices = [-width / 2, 0, 0, width / 2, 0, 0, 0, rise, 0];
      if (end < 0) vertices.splice(0, 6, width / 2, 0, 0, -width / 2, 0, 0);
      gable.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3));
      gable.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, width / 3.8, 0, width / 7.6, rise / 3.8]), 2));
      gable.computeVertexNormals();
      add('stone', gable, [at[0], at[1], at[2] + end * depth / 2]);
    }
    for (const side of [-1, 1]) {
      box('roof', [at[0] + side * width / 4, at[1] + rise / 2, at[2]], [length + .22, .18, depth + .5], [0, 0, -side * angle]);
      box('wood', [at[0] + side * width / 2, at[1] - .1, at[2]], [.14, .23, depth + .5]);
      if (detailed) {
        for (let z = -depth / 2; z <= depth / 2; z += .34) {
          beam('roof', [at[0], at[1] + rise + .13, at[2] + z],
            [at[0] + side * (width / 2 + .12), at[1] + .09, at[2] + z], .075);
        }
      }
    }
    cylinder('roof', [at[0], at[1] + rise + .04, at[2]], .13, depth + .5, [Math.PI / 2, 0, 0]);
  }
  function window(at: Point, rotation = 0, width = .9, height = 1.35) {
    const pivot = new Vector3(...at);
    const local = (x: number, y: number, z: number): Point => new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), rotation).add(pivot).toArray() as Point;
    box('iron', local(0, 0, 0), [width, height, .07], [0, rotation, 0]);
    for (const side of [-1, 1]) {
      box('green', local(side * width * .28, 0, .07), [width * .43, height - .08, .08], [0, rotation, 0]);
      for (let j = 0; j < 7; j++) box('green', local(side * width * .28, -height * .39 + j * height * .125, .13), [width * .41, .045, .05], [0, rotation, 0]);
      box('stone', local(side * (width / 2 + .07), 0, .01), [.14, height + .2, .19], [0, rotation, 0]);
    }
    box('stone', local(0, -height / 2 - .05, .12), [width + .36, .16, .38], [0, rotation, 0], true);
    box('stone', local(0, height / 2 + .08, .03), [width + .3, .16, .23], [0, rotation, 0]);
  }
  function doorway(at: Point, rotation = 0) {
    const pivot = new Vector3(...at);
    const local = (x: number, y: number, z: number): Point => new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), rotation).add(pivot).toArray() as Point;
    box('wood', local(0, .85, 0), [1.2, 1.7, .12], [0, rotation, 0]);
    add('wood', new CylinderGeometry(.6, .6, .12, 24, 1, false, -Math.PI / 2, Math.PI), local(0, 1.7, 0), [Math.PI / 2, 0, rotation]);
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) box('stone', local(side * .73, .18 + i * .34, .04), [.25, .32, .3], [0, rotation, 0], true);
    for (let i = 0; i <= 10; i++) {
      const angle = i * Math.PI / 10;
      box('stone', local(Math.cos(angle) * .73, 1.7 + Math.sin(angle) * .73, .04), [.24, .27, .3], [0, rotation, angle - Math.PI / 2], true);
    }
    cylinder('brass', local(.3, 1, .12), .045, .07, [Math.PI / 2, 0, 0]);
  }
  function lantern(at: Point) {
    box('iron', [at[0], at[1] + .38, at[2]], [.08, .28, .08]);
    box('glow', at, [.22, .34, .22]);
    for (const x of [-.14, .14]) for (const z of [-.14, .14]) box('iron', [at[0] + x, at[1], at[2] + z], [.025, .4, .025]);
    box('iron', [at[0], at[1] - .22, at[2]], [.36, .07, .36]);
    add('iron', new ConeGeometry(.29, .18, 4), [at[0], at[1] + .24, at[2]], [0, Math.PI / 4, 0]);
  }
  function pot(at: Point, radius = .3, flowers = false) {
    cylinder('roof', [at[0], at[1] + .28, at[2]], radius * .7, .56, [0, 0, 0], radius);
    add('roof', new TorusGeometry(radius, .04, 5, 16), [at[0], at[1] + .55, at[2]], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) {
      const x = at[0] + (random() - .5) * radius * 1.9, z = at[2] + (random() - .5) * radius * 1.9, y = at[1] + .6 + random() * .45;
      beam('leaves', [at[0], at[1] + .5, at[2]], [x, y, z], .02);
      const foliage = new SphereGeometry(flowers ? .075 : .15, 8, 5);
      foliage.scale(1, flowers ? .7 : .18, flowers ? .8 : .48);
      add(flowers ? 'flowers' : 'leaves', foliage, [x, y, z], [random() * 2, random() * 5, random() * 2]);
    }
  }
  function notebook(at: Point, desk = true) {
    if (desk) {
      box('wood', [at[0], at[1] + .83, at[2]], [1.65, .13, .85], [0, 0, 0], true);
      for (const x of [-.65, .65]) for (const z of [-.27, .27]) box('wood', [at[0] + x, at[1] + .4, at[2] + z], [.1, .8, .1]);
      box('wood', [at[0], at[1] + .24, at[2] + .05], [1.4, .08, .1]);
    }
    const y = at[1] + (desk ? .96 : .64);
    box('wood', [at[0], y - .03, at[2]], [.69, .055, .49], [0, 0, -.06]);
    for (const side of [-1, 1]) {
      box('paper', [at[0] + side * .17, y, at[2]], [.32, .055, .44], [0, 0, -side * .08]);
      for (let line = 0; line < 7; line++) box('wood', [at[0] + side * .17, y + .041, at[2] - .15 + line * .045], [.22 - random() * .04, .003, .004]);
    }
    lantern([at[0] + .62, y + .25, at[2] + .1]);
    cylinder('brass', [at[0] - .6, y + .05, at[2]], .14, .04);
  }
  function railing(from: Point, to: Point) {
    const start = new Vector3(...from), end = new Vector3(...to), distance = start.distanceTo(end), count = Math.ceil(distance / 1.6);
    for (let i = 0; i <= count; i++) {
      const p = start.clone().lerp(end, i / count);
      box('wood', [p.x, p.y + .45, p.z], [.11, .9, .11]);
    }
    beam('wood', [from[0], from[1] + .85, from[2]], [to[0], to[1] + .85, to[2]], .07);
    beam('wood', [from[0], from[1] + .43, from[2]], [to[0], to[1] + .43, to[2]], .04);
  }
  // Course surfaces keep their exact tested footprint and elevations.
  for (const item of missionCourse) {
    if (item.hidden || /arrival-house|journal-bench|workshop-desk|project-desk|clock-tower|crossing-.*-rail/.test(item.id)) continue;
    const surface: Surface = /bridge|walkway/.test(item.id) ? 'wood' : /ground|street$|summit$|chamber$|stairs/.test(item.id) ? 'paving' : 'stone';
    box(surface, item.position, item.size, item.rotation);
  }
  // Individual shallow, beveled flagstones break up the near-camera surface.
  // Their top stays on the existing floor plane; the tested collider is intact.
  for (let row = 0; row < 22; row++) for (let column = 0; column < 12; column++) {
    const x = -7.8 + column * .93 + (row % 2 ? .45 : 0), z = 13.3 - row * .7;
    if (x < 3.4) box('paving', [x, -.04, z], [.9, .085, .67], [0, 0, 0], true);
  }
  // Simple rope-topped coastal balustrade opens an ocean view to the right.
  for (let z = 13; z > -14; z -= 2) {
    box('stone', [3.8, .67, z], [.48, 1.34, .48], [0, 0, 0], true);
    box('stone', [3.8, 1.38, z], [.6, .12, .6], [0, 0, 0], true);
    if (z > -12) beam('wood', [3.8, 1.17, z], [3.8, 1.17, z - 2], .055);
  }
  // Street-side facade and a small roofed house establish human scale at arrival.
  box('stone', [-10, 2.75, 8], [3, 5.5, 12]); roof([-10, 5.5, 8], 3.3, 12, true);
  doorway([-8.47, .02, 6.8], Math.PI / 2);
  for (const z of [3.8, 10.2, 12]) { window([-8.46, 3.75, z], Math.PI / 2); window([-8.46, 1.5, z], Math.PI / 2, .8, 1.1); }
  for (let i = 0; i < 16; i++) box('stone', [-8.43, .16 + i * .34, 2.07], [.18, .3, .32], [0, 0, 0], true);
  for (const y of [0.12, 2.7, 5.4]) box('stone', [-8.42, y, 8], [.2, .18, 12.2]);
  box('wood', [-7.95, 2.9, 7.8], [1, .12, 2.3]); railing([-7.5, 2.94, 6.7], [-7.5, 2.94, 8.9]);
  for (const z of [5.3, 9.6]) { beam('iron', [-8.4, 2.6, z], [-7.9, 2.6, z], .05); lantern([-7.9, 2.2, z]); }
  // A shallow timber canopy adds depth around the harbor door. The lowest
  // edge clears a standing explorer; a matching overhead collider handles jumps.
  box('wood', [-8.05, 3.2, 7.7], [1.25, .11, 3.5], [0, 0, -.15]);
  for (const z of [6.05, 9.35]) {
    beam('wood', [-8.38, 2.5, z], [-7.5, 3.08, z], .10);
    box('wood', [-8.38, 2.95, z], [.10, .9, .12]);
  }
  for (let z = 6.05; z < 9.4; z += .25) {
    beam('roof', [-8.65, 3.4, z], [-7.4, 3.21, z], .075);
  }
  pot([-7.9, 0, 4.2], .35, true); pot([-7.9, 0, 11], .4); pot([-7.8, 2.97, 7.9], .22, true);
  // Arrival bench and the field notebook; this is a real object in the world.
  box('stone', [-4.2, .5, 8], [1.8, .15, .75], [0, 0, 0], true);
  for (const x of [-4.8, -3.6]) box('stone', [x, .23, 8], [.25, .46, .55]);
  notebook([-4.2, 0, 8], false); pot([-5.6, 0, 8.4], .27, true);
  // Rooftop buildings: dressed facade, quoins, shutters, terrace tiles and eaves.
  for (const house of [{ x: -7, width: 8, depth: 14 }, { x: 4.5, width: 7, depth: 14 }]) {
    const left = house.x - house.width / 2, right = house.x + house.width / 2;
    for (const z of [-12.02, -25.98]) {
      for (const x of [house.x - 2, house.x, house.x + 2]) window([x, 2, z], z < -20 ? Math.PI : 0, .85, 1.3);
      box('stone', [house.x, 3.88, z], [house.width + .28, .2, .25]);
    }
    for (const x of [left, right]) {
      for (const z of [-14, -18, -23]) window([x + (x < house.x ? -.03 : .03), 2, z], x < house.x ? -Math.PI / 2 : Math.PI / 2);
      for (const z of [-12.05, -25.95]) for (let i = 0; i < 11; i++) box('stone', [x, .18 + i * .34, z], [.3 + i % 2 * .15, .3, .33], [0, 0, 0], true);
      box('wood', [x, 3.65, -19], [.15, .15, 14.2]);
    }
    for (let z = -12.5; z > -26; z -= 1.6) box('wood', [house.x, 3.7, z], [house.width + .4, .14, .12]);
  }
  notebook([-9.1, 4, -16]); pot([-9.8, 4, -17], .3, true); pot([-9.8, 4, -14.3], .36);
  // The missing middle planks are a real gap in the matching collision course.
  for (let i = 0; i < 20; i++) {
    const z = -25.2 - i * .4;
    if (z < -28.3 && z > -29.7) continue;
    box('wood', [3, 4.025, z], [2.56, .04, .025]);
  }
  for (const z of [-28.35, -29.65]) for (const x of [2.05, 2.5, 3.6]) {
    box('wood', [x, 4.02, z], [.18, .07, .25], [0, .15, .04]);
  }
  railing([1.77, 4, -25], [1.77, 4, -33]); railing([4.23, 4, -25], [4.23, 4, -33]);
  for (const x of [1.65, 4.35]) for (const z of [-25.5, -32.5]) box('wood', [x, 5.5, z], [.18, 3, .18]);
  beam('wood', [1.4, 7.1, -25.5], [4.6, 7.1, -25.5], .22);
  beam('wood', [1.7, 6, -25.5], [2.8, 7.1, -25.5], .15);
  // Tower chamber has a portfolio desk among large original clockwork forms.
  notebook([5.7, 4, -35]); pot([7.1, 4, -36], .35);
  for (const x of [-2, 8]) {
    box('stone', [x, 7.1, -35], [.5, .35, 6.5]);
    for (const z of [-33, -38]) for (let i = 0; i < 14; i++) box('stone', [x, .35 + i * .65, z], [.82, .15, .82], [0, 0, 0], true);
  }
  for (const [y, z, radius] of [[6.3, -34.3, 1], [7.8, -36.1, 1.35], [5.6, -37, .7]]) {
    const x = -1.5;
    add('brass', new TorusGeometry(radius, .09, 6, 36), [x, y, z], [0, Math.PI / 2, 0]);
    cylinder('iron', [x, y, z], .2, .45, [0, 0, Math.PI / 2]);
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      box('brass', [x, y + Math.sin(angle) * radius, z + Math.cos(angle) * radius], [.2, .18, .2], [angle, 0, 0]);
    }
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5;
      beam('brass', [x, y, z], [x, y + Math.sin(angle) * radius, z + Math.cos(angle) * radius], .08);
    }
  }
  // The landmark tower rises behind the summit terrace, visible from the harbor.
  box('stone', [3, 9, -58], [10, 18, 4]);
  for (const y of [8.2, 11, 16.8, 18]) box('stone', [3, y, -55.9], [10.4, .3, .35], [0, 0, 0], true);
  for (const x of [-1.75, 7.75]) for (let i = 0; i < 24; i++) box('stone', [x, i * .7 + 1.1, -55.85], [.65 + i % 2 * .2, .25, .45]);
  for (const x of [0, 6]) { window([x, 15.6, -55.92], 0, 1.2, 1.8); doorway([x, 8.1, -55.89]); }
  roof([3, 18.1, -58], 10.8, 5, true);
  for (const z of [-51, -54.5]) { lantern([-1.6, 9.2, z]); lantern([7.6, 9.2, z]); }
  // Ivy is concentrated at edges, keeping the route itself readable.
  // Branching vines hug the arrival facade, with hanging growth below the
  // eaves. Leave the doorway and notebook clear and add no gameplay colliders.
  for (const z of [2.5, 5.6, 9, 13.5]) {
    for (let branch = 0; branch < 3; branch++) {
      let previous: Point = [-8.26, .35, z];
      const height = 3.5 + random() * 1.7;
      for (let i = 1; i <= 16; i++) {
        const y = .35 + i / 16 * height;
        const zz = z + Math.sin(i * .38 + branch) * .24 + branch * .19;
        const current: Point = [-8.25 + Math.sin(i * .6) * .04, y, zz];
        beam('wood', previous, current, .018);
        previous = current;
        for (const side of [-1, 1]) {
          const leaf = new SphereGeometry(.12 + random() * .045, 7, 4);
          leaf.scale(.23, .85, 1);
          add(i % 7 === 0 ? 'flowers' : 'leaves', leaf,
            [current[0] + .04, y - .05, zz + side * (.12 + random() * .1)],
            [side * .5, random() * .6, side * .35]);
        }
      }
    }
  }
  for (const [x, base, z] of [[-8.3, 0, 11.5], [-10.8, 4, -17.5], [7.8, 4, -36.8], [7.7, 8, -55.7]]) {
    // A wall trellis and continuous stems ground the hanging foliage.
    for (let j = 0; j < 8; j++) {
      const y = base + j * .48;
      beam('wood', [x + Math.sin(y * 3) * .18, y, z], [x + Math.sin((y + .48) * 3) * .18, y + .48, z], .025);
    }
    for (const offset of [-.27, .27]) box('wood', [x + offset, base + 1.8, z - .08], [.035, 3.6, .035]);
    for (let y = .5; y < 3.6; y += .6) box('wood', [x, base + y, z - .08], [.6, .035, .035]);
    for (let i = 0; i < 65; i++) {
      const y = base + random() * 3.7;
      const xx = x + Math.sin(y * 3) * .18 + (random() - .5) * .6;
      const leaf = new SphereGeometry(.06 + random() * .12, 8, 5); leaf.scale(1, .2, .55);
      add(i % 12 === 0 ? 'flowers' : 'leaves', leaf, [xx, y, z + (random() - .5) * .45], [random() * 3, random() * 5, random() * 3]);
    }
  }
  // Below-route cliffs and distant houses are scenery, never extra gameplay.
  // Faded cloth standards hang from the clock tower's masonry brackets.
  for (const x of [-1.2, 7.2]) {
    beam('iron', [x, 12, -55.7], [x, 12, -55.15], .055);
    box('flowers', [x, 10.65, -55.15], [.7, 2.6, .025]);
    box('brass', [x - .29, 10.65, -55.13], [.025, 2.4, .015]);
    box('brass', [x + .29, 10.65, -55.13], [.025, 2.4, .015]);
  }
  // Broad, overlapping headlands connect the coastal settlement. Their upper
  // surfaces meet the house foundations and their bases extend below the sea.
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    const headland = new IcosahedronGeometry(1, 2);
    headland.scale(17 + random() * 5, 12, 22);
    add('rock', headland, [side * (43 + Math.sin(i * .8) * 9), -16, 18 - i * 20], [0, side * .15, 0]);
  }
  for (let i = 0; i < 30; i++) {
    const x = i % 2 ? 7 + random() * 4 : -13 - random() * 4;
    const z = 14 - i * 2.2;
    const radius = 3.8 + random() * 2;
    const rock = new IcosahedronGeometry(radius, 1);
    rock.scale(.8, 1.7, 1.15); add('rock', rock, [x, -radius * 1.7 - 1.2, z], [0, random() * 5, 0]);
  }
  for (let i = 0; i < 45; i++) {
    const x = (i % 2 ? 1 : -1) * (32 + random() * 23), z = 25 - random() * 120;
    const width = 3 + random() * 4, depth = 3 + random() * 5, height = 3 + random() * 8;
    // Background houses sit on coastal rock shelves at y=-6; their bases must
    // reach below the water instead of ending visibly in mid-air.
    const foundation = new CylinderGeometry(1, 1.18, 10, 10, 1, false);
    foundation.scale(width / 2 + 1.5, 1, depth / 2 + 1.5);
    add('rock', foundation, [x, -11, z]);
    box('plaster', [x, height / 2 - 6, z], [width, height, depth]); roof([x, height - 6, z], width, depth);
    if (i % 3 === 0) window([x, height - 7.2, z + depth / 2 + .02]);
  }
  for (let i = 0; i < 9; i++) {
    const mountain = new IcosahedronGeometry(15 + random() * 18, 1); mountain.scale(1.5, .65 + random(), 1);
    add('distant', mountain, [-110 + i * 30, -5, -190 - random() * 30], [0, random() * 4, 0], .8);
  }
  for (const [surface, geometries] of batches) {
    const merged = mergeGeometries(geometries, false);
    geometries.forEach(geometry => geometry.dispose());
    if (!merged) throw new Error(`Could not assemble ${surface} surfaces`);
    merged.computeBoundingSphere(); const mesh = new Mesh(merged, materials[surface]);
    mesh.name = `Citadel_${surface}`; mesh.castShadow = !['glow', 'leaves', 'flowers'].includes(surface); mesh.receiveShadow = true; group.add(mesh);
  }
  return group;
}
