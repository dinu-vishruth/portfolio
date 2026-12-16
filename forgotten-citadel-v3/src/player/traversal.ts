import { GROUNDED_CENTER_HEIGHT, type Vec3 } from '../core/config.ts';
import type { MoveInput } from './movement.ts';
import type { CourseBox } from '../world/course.ts';
import { CLIMB_BEAT_SECONDS,MANTLE_SECONDS,climbLift,initialContacts,contactPlan,stepContacts,type Contacts,type ContactPlan } from './climbContacts.ts';

// Authored attachment surfaces, shared by rendering, targeting and the motor.
export const CLIMB = { x: -7.85, z: -22.72, minX: -8.5, maxX: -6.95, foot: 4 + GROUNDED_CENTER_HEIGHT, lip: 5.85, top: 6 + GROUNDED_CENTER_HEIGHT, landingZ: -24.25 };
export const ROPE = { gravity:9.81, mountSeconds:.52, gripOffset:.91, anchor: { x: -1.8, y: 11.8, z: -24.4 }, length: 6.5, initialAngle: -.72 };
// The bitter end is belayed on a roof pillar. The overhead derrick remains
// fixed while the player frees the coils and takes the rope in both hands.
export const BELAY = {
  pillar: [-6.68, 6.75, -25.32] as [number,number,number],
  knot: {x:-6.78,y:7.14,z:-24.99},
  stance: {x:-7.03,y:CLIMB.top,z:-24.53},
  seconds: 1.1,
};
export const traversalCourse: CourseBox[] = [
  { id: 'climbing-ruin', position: [-7.7, 5, -24.6], size: [2.8, 2, 2.8], color: '#8e9980' },
  { id: 'rope-pillar', position:BELAY.pillar, size:[.5,1.5,.5], color:'#aa987a' },
];
export type Traversal =
  | { kind: 'climb'; position: Vec3;phase?:number;contacts?:Contacts;plan?:ContactPlan;entry?:{from:Vec3;elapsed:number} }
  | { kind: 'mantle'; from: Vec3; elapsed: number;contacts?:Contacts }
  | { kind:'untie'; from:Vec3; elapsed:number }
  | { kind:'ready' }
  | { kind: 'mount'; from: Vec3; elapsed: number }
  | { kind: 'swing'; angle: number; omega: number };
export type TraversalStep = { traversal: Traversal | null; position: Vec3; velocity?: Vec3 };

export function swingPosition(angle: number): Vec3 {
  return { x: ROPE.anchor.x + Math.sin(angle) * ROPE.length, y: ROPE.anchor.y - Math.cos(angle) * ROPE.length, z: ROPE.anchor.z };
}
// Integrate the same pendulum for the rider and the released rope. Limit
// human input by available energy, without clamping the turning angle.
export function stepPendulum(angle:number,omega:number,drive:number,dt:number,loose=false){
  const k=ROPE.gravity/ROPE.length;
  const energy=.5*omega*omega+k*(1-Math.cos(angle));
  const effort=Math.max(0,-drive)*Math.exp(-4*angle*angle);
  const reserve=Math.max(0,1-energy/(k*(1-Math.cos(.94))));
  const drag=loose?.66:.067+Math.max(0,drive)*1.6;
  const acceleration=effort*reserve*1.18*Math.tanh(omega*5);
  const half=omega-.5*dt*k*Math.sin(angle);
  const next=(half+dt*acceleration)*Math.exp(-drag*dt);
  const a=angle+dt*(half+next)*.5;
  return {angle:a,omega:next-.5*dt*k*Math.sin(a)};
}

export function nearbyTraversal(p: Vec3): 'climb' | 'rope' | null {
  if (p.x > CLIMB.minX - .3 && p.x < CLIMB.maxX + .3 && Math.abs(p.z - CLIMB.z) < .85 && Math.abs(p.y - CLIMB.foot) < .55) return 'climb';
  if (p.x > -8.1 && p.x < -6.3 && p.z > BELAY.knot.z && Math.hypot(p.x-BELAY.knot.x,p.z-BELAY.knot.z)<1.75 && Math.abs(p.y - CLIMB.top) < .55) return 'rope';
  return null;
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

// One fixed simulation step. Pausing is owned by Player, never wall-clock timers.
export function advanceTraversal(t: Traversal, input: MoveInput, rawDt: number): TraversalStep {
  const dt = clamp(Number.isFinite(rawDt) ? rawDt : 0, 0, .05);
  if (t.kind === 'climb') {
    if (input.jumpQueued) {
      if (t.position.y >= CLIMB.lip - .2) return { traversal: { kind: 'mantle', from: t.position, elapsed: 0,contacts:t.contacts }, position: t.position };
      return { traversal: null, position: t.position, velocity: { x: 0, y: 3.5, z: 3 } };
    }
    if(t.entry){
      const elapsed=Math.min(.30,t.entry.elapsed+dt),f=smooth(elapsed/.30),from=t.entry.from;
      const position={x:mix(from.x,clamp(from.x,CLIMB.minX,CLIMB.maxX),f),y:mix(from.y,CLIMB.foot,f),z:mix(from.z,CLIMB.z,f)};
      return {position,traversal:{...t,position,contacts:initialContacts(position.x),entry:elapsed<.30?{from,elapsed}:undefined}};
    }
    const phase=t.phase??0,moving=Math.max(Math.abs(input.x),Math.abs(input.z)),nextPhase=phase+moving*dt/CLIMB_BEAT_SECONDS;
    if(moving<.01)return {position:t.position,traversal:t};
    const lift=climbLift(nextPhase)-climbLift(phase);
    const position = { x: clamp(t.position.x + input.x*lift*.14, CLIMB.minX, CLIMB.maxX), y: clamp(t.position.y-input.z*lift*.42,CLIMB.foot,CLIMB.lip),z:CLIMB.z };
    const prior=t.contacts??initialContacts(t.position.x),cycle=Math.floor(phase);
    const plan=t.plan?.cycle===cycle?t.plan:contactPlan(cycle,prior,t.position,input);
    const contacts=stepContacts(prior,plan,Math.min(1,nextPhase-cycle));
    if (position.y >= CLIMB.lip && input.z < -.1) return { traversal: { kind: 'mantle', from: position, elapsed: 0,contacts }, position };
    if (input.z > .1 && t.position.y <= CLIMB.foot) return { traversal: null, position, velocity: { x: 0, y: 0, z: .8 } };
    return { traversal: { kind: 'climb', position,phase:nextPhase,contacts,plan }, position };
  }
  if (t.kind === 'mantle') {
    const elapsed = Math.min(MANTLE_SECONDS, t.elapsed + dt), f = elapsed / MANTLE_SECONDS;
    // Lift the entire capsule above the coping BEFORE moving over the wall.
    const position = { x: t.from.x, y: mix(t.from.y, CLIMB.top + .06, smooth(Math.min(1, f / .6))) - .06*smooth(Math.max(0,(f-.82)/.18)), z: mix(t.from.z, CLIMB.landingZ, smooth(Math.max(0, (f - .6) / .4))) };
    return { traversal: elapsed >= MANTLE_SECONDS ? null : { ...t, elapsed }, position, ...(elapsed >= MANTLE_SECONDS ? { velocity: { x: 0, y: 0, z: 0 } } : {}) };
  }
  if(t.kind==='untie'){
    const elapsed=Math.min(BELAY.seconds,t.elapsed+dt),f=smooth(Math.min(1,elapsed/.48));
    const to=BELAY.stance;
    const position={x:mix(t.from.x,to.x,f),y:mix(t.from.y,to.y,f),z:mix(t.from.z,to.z,f)};
    return {position,traversal:elapsed>=BELAY.seconds?{kind:'ready'}:{...t,elapsed}};
  }
  if(t.kind==='ready')return {position:BELAY.stance,traversal:t};
  if (t.kind === 'mount') {
    const elapsed=Math.min(ROPE.mountSeconds,t.elapsed+dt),u=elapsed/ROPE.mountSeconds;
    const to=swingPosition(ROPE.initialAngle),f=smooth(u),omega=.24;
    // A push off the lip, then a catch at the rope's tangent velocity.
    const tangent=u*u*(u-1)*ROPE.mountSeconds*ROPE.length*omega;
    const position={
      x:mix(t.from.x,to.x,f)+Math.cos(ROPE.initialAngle)*tangent,
      y:mix(t.from.y,to.y,f)+Math.sin(ROPE.initialAngle)*tangent+.09*Math.sin(Math.PI*u)**2,
      z:mix(t.from.z,to.z,f),
    };
    if (input.jumpQueued) return { traversal: null, position, velocity: { x: 0, y: 0, z: 0 } };
    return { traversal: elapsed >= ROPE.mountSeconds ? { kind: 'swing', angle: ROPE.initialAngle, omega } : { ...t, elapsed }, position };
  }
  if (input.jumpQueued) {
    // Preserve the pendulum's tangent, rather than teleporting to a landing.
    const speed = ROPE.length * t.omega;
    return { traversal: null, position: swingPosition(t.angle), velocity: { x: Math.cos(t.angle) * speed, y: Math.sin(t.angle) * speed, z: 0 } };
  }
  const {angle,omega}=stepPendulum(t.angle,t.omega,input.z,dt);
  return { traversal: { kind: 'swing', angle, omega }, position: swingPosition(angle) };
}
