import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceMotion, freshMotion } from '../src/player/movement.ts';
import { stepPendulum, advanceTraversal, nearbyTraversal, swingPosition, CLIMB, ROPE } from '../src/player/traversal.ts';
import { useGame } from '../src/game/store.ts';
import { runtime } from '../src/game/runtime.ts';

const idle = { x: 0, z: 0, sprint: false, jumpQueued: false };
test('climb and rope targeting require the correct floor and attachment surface', () => {
  assert.equal(nearbyTraversal({ x: CLIMB.x, y: CLIMB.foot, z: CLIMB.z }), 'climb');
  assert.equal(nearbyTraversal({ x: CLIMB.x, y: .905, z: CLIMB.z }), null);
  assert.equal(nearbyTraversal({ x: -6.9, y: CLIMB.top, z: ROPE.anchor.z }), 'rope');
  assert.equal(nearbyTraversal({ x: -6.9, y: 4.905, z: ROPE.anchor.z }), null);
});
test('climbing is input driven, shimmy is bounded, and mantle lifts before crossing the wall', () => {
  let t = { kind: 'climb', position: { x: CLIMB.x, y: CLIMB.foot, z: CLIMB.z } };
  assert.deepEqual(advanceTraversal(t, idle, 1 / 60).position, t.position);
  for (let i = 0; i < 160 && t?.kind === 'climb'; i++) t = advanceTraversal(t, { ...idle, z: -1, x: 1 }, 1 / 60).traversal;
  assert.equal(t.kind, 'mantle'); assert(t.from.x <= CLIMB.maxX);
  let last;
  for (let i = 0; i < 100 && t; i++) {
    last = advanceTraversal(t, idle, 1 / 60);
    if (last.position.z < CLIMB.z - .01) assert(last.position.y >= CLIMB.top, 'Capsule must clear coping before moving inward');
    t = last.traversal;
  }
  assert.equal(t, null); assert.equal(last.position.z, CLIMB.landingZ);
  assert(last.position.y >= CLIMB.top);
});
test('pendulum conserves rope length, crosses the gap and releases with tangent momentum', () => {
  let t = { kind: 'swing', angle: ROPE.initialAngle, omega: .05 }, release;
  for (let i = 0; i < 300; i++) {
    const step = advanceTraversal(t, { ...idle, z: -1 }, 1 / 60); t = step.traversal;
    assert(Math.abs(Math.hypot(step.position.x - ROPE.anchor.x, step.position.y - ROPE.anchor.y) - ROPE.length) < 1e-9);
    if (t.angle > .5 && t.omega > 0) { release = advanceTraversal(t, { ...idle, jumpQueued: true }, 1 / 60); break; }
  }
  assert(release); assert.equal(release.traversal, null); assert(release.velocity.x > 0);
  assert(release.position.x > 1); assert.deepEqual(release.position, swingPosition(t.angle));
  const radial = { x: release.position.x - ROPE.anchor.x, y: release.position.y - ROPE.anchor.y };
  assert(Math.abs(radial.x * release.velocity.x + radial.y * release.velocity.y) < 1e-8);
});
test('pumping adds bounded energy and gravity reverses the swing without hitting a stop',()=>{
  function simulate(z){
    let angle=ROPE.initialAngle,omega=.24,peak=0,changes=0;
    for(let i=0;i<1800;i++){
      const step=stepPendulum(angle,omega,z,1/60);
      assert(Math.abs(step.omega-omega)<.06,'Velocity jumped at the turning point');
      assert(Math.abs(step.angle)<.96,'Pumping should taper away at full amplitude');
      if(step.omega*omega<0)changes++;
      angle=step.angle;omega=step.omega;peak=Math.max(angle,peak);
    }
    return {peak,changes,angle};
  }
  const passive=simulate(0),pumped=simulate(-1),braked=simulate(1);
  assert(pumped.peak>passive.peak&&pumped.changes>8);
  assert(Math.abs(braked.angle)<.01);
});

test('releasing at speed keeps the full tangent and gravity through the free-flight step',()=>{
  const t={kind:'swing',angle:.2,omega:1.06};
  const step=advanceTraversal(t,{...idle,jumpQueued:true},1/60);
  assert(Math.abs(Math.hypot(step.velocity.x,step.velocity.y)-ROPE.length*t.omega)<1e-6);
  const m={...freshMotion(),velocity:{...step.velocity}};
  advanceMotion(m,{...idle,releaseGravity:-ROPE.gravity},0,1/60);
  assert.equal(m.velocity.x,step.velocity.x);
  assert(Math.abs(m.velocity.y-step.velocity.y+ROPE.gravity/60)<1e-8);
});

test('attachment guards, Q/pause preservation and recovery/reset keep traversal transient', () => {
  const game = () => useGame.getState();
  game().replay();
  runtime.player.position = { x: CLIMB.x, y: CLIMB.foot, z: CLIMB.z }; runtime.player.grounded = true;
  for (const patch of [{ state: 'PAUSED' }, { level: 'LAB' }, { quickOpen: true }, { journalSection: 'skills' }]) {
    const before = game(); useGame.setState(patch); assert.equal(game().grabTraversal(), false); useGame.setState(before);
  }
  assert.equal(game().grabTraversal(), true); assert.equal(game().grabTraversal(), false);
  const t = game().traversal, mission = game().mission;
  game().openQuick(); assert.equal(game().traversal, t); game().closeQuick();
  game().togglePause(); assert.equal(game().traversal, t); game().togglePause();
  game().restart(); assert.equal(game().traversal, null); assert.equal(game().mission, mission);
  game().grabTraversal(); game().replay(); assert.equal(game().traversal, null);
  game().grabTraversal(); game().onRespawn(); assert.equal(game().traversal, null);
  game().replay();
});

test('the knot must be freed before pushing off, and waiting never auto-launches',()=>{
  const game=()=>useGame.getState();
  game().replay();
  runtime.player.position={x:-7.85,y:CLIMB.top,z:CLIMB.landingZ};runtime.player.grounded=true;
  assert.equal(game().grabTraversal(),false);
  useGame.setState(s=>({mission:{...s.mission,journalRead:true,timberCollected:true,plankPlaced:true,skillsRead:true}}));
  assert(game().grabTraversal());assert.equal(game().traversal.kind,'untie');
  assert.equal(game().grabTraversal(),false,'Second press too early');
  for(let i=0;i<150;i++){
    const next=advanceTraversal(game().traversal,{...idle,z:-1,jumpQueued:true},1/60);
    runtime.player.position=next.position;useGame.setState({traversal:next.traversal});
  }
  assert.equal(game().traversal.kind,'ready');
  game().openQuick();assert.equal(game().grabTraversal(),false);game().closeQuick();
  game().togglePause();assert.equal(game().grabTraversal(),false);game().togglePause();
  assert(game().grabTraversal());assert.equal(game().traversal.kind,'mount');
  assert.equal(game().mission.ropeCrossed,false);
  game().restart();assert.equal(game().traversal,null);
  assert(game().grabTraversal());assert.equal(game().traversal.kind,'untie');
  game().replay();
});

test('Space can abort reaching for the rope before the swing begins', () => {
  const from = { x: -6.9, y: CLIMB.top, z: ROPE.anchor.z };
  const step = advanceTraversal({ kind: 'mount', from, elapsed: .1 }, { ...idle, jumpQueued: true }, 1 / 60);
  assert.equal(step.traversal, null);
  assert(step.position.x > from.x && step.position.x < swingPosition(ROPE.initialAngle).x);
  assert.deepEqual(step.velocity, { x: 0, y: 0, z: 0 });
});
