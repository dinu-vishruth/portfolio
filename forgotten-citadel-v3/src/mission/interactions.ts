import { FIRST_PERSON, type Vec3 } from '../core/config.ts';
import { nearbyDiscovery, type JournalSection } from '../portfolio/discoveries.ts';
import { CLIMB, nearbyTraversal, BELAY } from '../player/traversal.ts';
import { nearPlank,nearTimber } from './progress.ts';
import { TIMBER_REST } from '../world/harborDesign.ts';
import { ARTIFACTS, CLOCK_CRANK, CLOCK_DRUMS } from '../world/workshopLayout.ts';

export type InteractionTarget = JournalSection | 'timber' | 'plank' | 'climb' | 'rope' | 'clock-drum-0' | 'clock-drum-1' | 'clock-drum-2' | 'clock-crank' | typeof ARTIFACTS[number]['id'] | null;
export type VisibilityQuery = (eye: Vec3, target: Vec3) => boolean;
export type InteractionView = { yaw: number; pitch: number; aspect?: number; fov?:number; eye?:Vec3 };

// Aim points sit just above the authored objects or just in front of the wall,
// so their own supporting collider does not hide the interaction.
export function interactionAim(target: Exclude<InteractionTarget, null>, position: Vec3): Vec3 {
  if (target.startsWith('clock-drum-')) return CLOCK_DRUMS[Number(target.slice(-1))];
  if (target === 'clock-crank') return CLOCK_CRANK;
  const artifact = ARTIFACTS.find(a => a.id === target); if (artifact) return artifact.position;
  switch (target) {
    case 'about': return { x: -4.2, y: .72, z: 8 };
    case 'skills': return { x: -9.1, y: 5.05, z: -16 };
    case 'projects': return { x: 5.7, y: 5.05, z: -35 };
    case 'contact': return { x: 3, y: 9.2, z: -53 };
    case 'timber': return { x: TIMBER_REST.position[0], y: TIMBER_REST.position[1] + .1, z: TIMBER_REST.position[2] };
    case 'plank': return {x:-7,y:2.02,z:-5.5};
    case 'climb': return { x: Math.max(CLIMB.minX, Math.min(CLIMB.maxX, position.x)), y: 5.3, z: -23.17 };
    case 'rope': return BELAY.knot;
  }
  return position;
}

export function targetInView(eye: Vec3, target: Vec3, view: InteractionView): boolean {
  const dx = target.x - eye.x, dy = target.y - eye.y, dz = target.z - eye.z;
  const distance = Math.hypot(dx, dy, dz);
  if (![distance, view.yaw, view.pitch].every(Number.isFinite)) return false;
  if (distance < .05) return true;
  const sy = Math.sin(view.yaw), cy = Math.cos(view.yaw), sp = Math.sin(view.pitch), cp = Math.cos(view.pitch);
  const forward = -sy * cp * dx - sp * dy - cy * cp * dz;
  const right = cy * dx - sy * dz;
  const up = -sy * sp * dx + cp * dy - cy * sp * dz;
  const aspect = view.aspect ?? 16 / 9;
  const fov=view.fov??FIRST_PERSON.fov;
  if(!Number.isFinite(fov)||fov<=0||fov>=180)return false;
  const height = forward * Math.tan(fov * Math.PI / 360) * .95;
  // Match the current viewport, including narrow portrait screens. The small
  // inset avoids an edge prompt flickering against an almost invisible object.
  return forward > 0 && Number.isFinite(aspect) && aspect > 0 && Math.abs(up) <= height && Math.abs(right) <= height * aspect;
}

export type InteractionContext = {
  state: string;
  level: string;
  quickOpen: boolean;
  journalSection: JournalSection | null;
  placement: number | null;
  traversal: unknown;
  mission: { plankPlaced: boolean; timberCollected?:boolean; skillsRead?: boolean; ropeCrossed?: boolean; clockSolved?: boolean; workshopEntered?: boolean };
};

// The prompt and the E key must agree, even where interaction ranges overlap.
// Store actions still validate live position and prerequisites at activation.
export function interactionTarget(position: Vec3, grounded: boolean, game: InteractionContext, view: InteractionView, visible: VisibilityQuery): InteractionTarget {
  if (game.state !== 'EXPLORING' || game.level !== 'MISSION' || game.quickOpen || game.journalSection || game.placement !== null || game.traversal) return null;
  const nearTraversal = grounded ? nearbyTraversal(position) : null;
  const traversal = nearTraversal==='rope'&&(!game.mission.skillsRead||game.mission.ropeCrossed)?null:nearTraversal;
  const candidates: InteractionTarget[] = [traversal, grounded && !game.mission.plankPlaced && game.mission.timberCollected && nearPlank(position) ? 'plank' : null,grounded&&!game.mission.timberCollected&&!game.mission.plankPlaced&&nearTimber(position)?'timber':null, nearbyDiscovery(position)?.id ?? null];
  const reachEye = { ...position, y: position.y + FIRST_PERSON.eyeOffset };
  const eye=view.eye??reachEye;
  const clear=(target:Vec3)=>visible(reachEye,target)&&(!view.eye||visible(eye,target));
  const special: Exclude<InteractionTarget, null>[] = [];
  if (game.mission.skillsRead && !game.mission.clockSolved) special.push('clock-drum-0','clock-drum-1','clock-drum-2','clock-crank');
  if (game.mission.workshopEntered) special.push(...ARTIFACTS.map(a => a.id));
  // Both the wheel and the plaque above it are visible parts of the crank.
  const scored = special.flatMap<{target:NonNullable<InteractionTarget>;p:Vec3}>(target => {
    const point=interactionAim(target,position);
    return target==='clock-crank'?[{target,p:point},{target,p:{...point,y:5.7}},{target,p:{x:point.x+.18,y:point.y-.12,z:point.z+.3}}]:[{target,p:point}];
  }).map(({target,p}) => {
    const dx = p.x-eye.x, dy=p.y-eye.y, dz=p.z-eye.z, length=Math.hypot(dx,dy,dz);
    const facing = (-Math.sin(view.yaw)*Math.cos(view.pitch)*dx-Math.sin(view.pitch)*dy-Math.cos(view.yaw)*Math.cos(view.pitch)*dz)/length;
    const reach=Math.hypot(p.x-reachEye.x,p.y-reachEye.y,p.z-reachEye.z);
    return { target, p, length, reach, facing };
  }).filter(c => c.reach < 3.1 && Math.abs(position.y-4.905)<.6 && c.facing > Math.cos(18*Math.PI/180)).sort((a,b)=>b.facing-a.facing);
  const control = scored.find(c => targetInView(eye,c.p,view) && clear(c.p));
  if (control) return control.target;
  return candidates.find(target => {
    if (!target) return false;
    const point = interactionAim(target, position);
    return targetInView(eye, point, view) && clear(point);
  }) ?? null;
}
