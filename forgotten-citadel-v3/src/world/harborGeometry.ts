import { STAIR_BREAK } from './harborDesign.ts';
import type { BufferGeometry } from 'three';

// Apply the same cuts to the production export and the dev server's source GLB.
export function prepareCoastGeometry(name: string, source: BufferGeometry) {
  let geometry = source;
  if (name === 'ENV_paving') {
    const damaged = damagedStairGeometry(source);
    geometry = withoutOldTowerStair(damaged);
    damaged.dispose();
  }
  if (name === 'ENV_iron' || name === 'ENV_glow') geometry = withoutHarborLantern(source);
  const result = withoutWestBypass(geometry);
  if (geometry !== source) geometry.dispose();
  return result;
}

// Both the old authored export and a future regenerated export are supported:
// only complete faces belonging to the missing treads are removed.
export function damagedStairGeometry(source: BufferGeometry) {
  const geometry = source.clone();
  const positions = geometry.getAttribute('position');
  const kept: number[] = [];
  const count = geometry.index?.count ?? positions.count;
  for (let i = 0; i < count; i += 3) {
    const indices = [0, 1, 2].map(j => geometry.index?.getX(i + j) ?? i + j);
    // Meshopt's quantized positions differ by several millimetres from the
    // authored endpoints. Keep the tolerance far below the 20 cm tread rise.
    const missing = indices.every(j => positions.getX(j) >= -8.41 && positions.getX(j) <= -5.59
      && positions.getZ(j) >= STAIR_BREAK.far - .01 && positions.getZ(j) <= STAIR_BREAK.near + .01
      && positions.getY(j) >= -.01 && positions.getY(j) <= -STAIR_BREAK.far / 3 + .01);
    if (!missing) kept.push(...indices);
  }
  geometry.setIndex(kept);
  return geometry;
}

// Remove only the exported bench lantern, which hides the notebook from the
// eastern approach. Apply to private iron/glow geometry, never the loader cache.
export function withoutHarborLantern(source: BufferGeometry) {
  const geometry = source.clone(), positions = geometry.getAttribute('position');
  const kept: number[] = [], count = geometry.index?.count ?? positions.count;
  for (let i = 0; i < count; i += 3) {
    const indices = [0, 1, 2].map(j => geometry.index?.getX(i + j) ?? i + j);
    const lantern = indices.every(j => positions.getX(j) >= -3.94 && positions.getX(j) <= -3.22
      && positions.getY(j) >= .6 && positions.getY(j) <= 1.47
      && positions.getZ(j) >= 7.7 && positions.getZ(j) <= 8.5);
    if (!lantern) kept.push(...indices);
  }
  geometry.setIndex(kept); return geometry;
}

export function withoutOldTowerStair(source: BufferGeometry) {
  const geometry = source.clone(), p = geometry.getAttribute('position'), kept: number[] = [];
  for (let i=0; i<(geometry.index?.count ?? p.count); i+=3) {
    const ids=[0,1,2].map(j=>geometry.index?.getX(i+j) ?? i+j);
    const stairs=ids.every(j=>p.getX(j)>1.58&&p.getX(j)<4.42&&p.getZ(j)>-50.02&&p.getZ(j)<-37.98&&p.getY(j)>3.98&&p.getY(j)<8.02);
    const summit=ids.every(j=>p.getX(j)>-2.02&&p.getX(j)<8.02&&p.getZ(j)>-56.02&&p.getZ(j)<-49.98&&p.getY(j)>6.98&&p.getY(j)<8.02);
    const chamber=ids.every(j=>p.getX(j)>-2.02&&p.getX(j)<8.02&&p.getZ(j)>-38.02&&p.getZ(j)<-31.98&&p.getY(j)>2.98&&p.getY(j)<4.02);
    if (!stairs&&!summit&&!chamber) kept.push(...ids);
  }
  geometry.setIndex(kept); return geometry;
}

// Replace the old western building and its cross-gap walkway on private copies.
// The rebuilt roof ends at x=-6, leaving seven metres to the eastern building.
export function withoutWestBypass(source: BufferGeometry) {
  const geometry=source.clone(), p=geometry.getAttribute('position'), kept:number[]=[];
  for(let i=0;i<(geometry.index?.count??p.count);i+=3){
    const ids=[0,1,2].map(j=>geometry.index?.getX(i+j)??i+j);
    const building=ids.every(j=>p.getX(j)>-11.7&&p.getX(j)<-2.5&&p.getY(j)>-.03&&p.getY(j)<4.16&&p.getZ(j)>-26.6&&p.getZ(j)<-11.5);
    const walkway=ids.every(j=>p.getX(j)>-3.23&&p.getX(j)<1.23&&p.getY(j)>3.61&&p.getY(j)<4.03&&p.getZ(j)>-22.43&&p.getZ(j)<-19.57);
    if(!building&&!walkway)kept.push(...ids);
  }
  geometry.setIndex(kept);return geometry;
}
