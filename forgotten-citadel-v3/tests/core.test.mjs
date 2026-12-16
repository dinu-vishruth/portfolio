import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from '../src/game/runtime.ts';
import { PLAYER, FIXED_STEP } from '../src/core/config.ts';
import { advanceMotion, freshMotion, resolveMotion, cameraRelative } from '../src/player/movement.ts';
import { checkpointById, reachedCheckpoint } from '../src/checkpoints/checkpoints.ts';
import { useGame } from '../src/game/store.ts';

const input = (overrides = {}) => ({ x: 0, z: 0, sprint: false, jumpQueued: false, ...overrides });
const step = (m, command, grounded = true, yaw = 0) => {
  const desired = advanceMotion(m, command, yaw, FIXED_STEP);
  resolveMotion(m, desired, desired, grounded, FIXED_STEP);
  return desired;
};
const close = (a, b, tolerance = 0.001) => assert(Math.abs(a - b) < tolerance, `${a} should equal ${b}`);

test('W follows the camera heading through four quadrants', () => {
  for (const [yaw, x, z] of [[0, 0, -1], [Math.PI / 2, -1, 0], [Math.PI, 0, 1], [-Math.PI / 2, 1, 0]]) {
    const result = cameraRelative(0, -1, yaw);
    close(result.x, x); close(result.z, z);
  }
});

test('diagonal input has the same speed as axial input', () => {
  for (const yaw of [0, 0.4, 2]) {
    const d = cameraRelative(1, -1, yaw);
    close(Math.hypot(d.x, d.z), 1);
  }
});

test('walk and sprint accelerate smoothly to configured speeds, then brake', () => {
  const m = freshMotion(); m.grounded = true;
  step(m, input({ z: -1 }));
  assert(-m.velocity.z > 0 && -m.velocity.z < PLAYER.walkSpeed);
  for (let i = 0; i < 60; i++) step(m, input({ z: -1 }));
  close(-m.velocity.z, PLAYER.walkSpeed); assert.equal(m.state, 'WALKING');
  for (let i = 0; i < 60; i++) step(m, input({ z: -1, sprint: true }));
  close(-m.velocity.z, PLAYER.sprintSpeed); assert.equal(m.state, 'SPRINTING');
  for (let i = 0; i < 30; i++) step(m, input());
  close(m.velocity.z, 0); assert.equal(m.state, 'IDLE');
});

test('turning takes multiple steps and takes the shortest path', () => {
  const m = freshMotion(); m.grounded = true; m.yaw = Math.PI - 0.05;
  advanceMotion(m, input({ z: -1 }), Math.PI + 0.05, FIXED_STEP);
  assert(m.yaw > Math.PI - 0.05 && m.yaw < Math.PI + 0.05);
});

test('jump reaches a bounded apex, falls, and cannot double jump', () => {
  const m = freshMotion(); m.grounded = true;
  let height = 0, apex = 0;
  let desired = advanceMotion(m, input({ jumpQueued: true }), 0, FIXED_STEP);
  resolveMotion(m, desired, desired, false, FIXED_STEP);
  close(m.velocity.y, PLAYER.jumpSpeed);
  height += desired.y;
  for (let i = 0; i < 90; i++) {
    const before = m.velocity.y;
    desired = advanceMotion(m, input({ jumpQueued: i === 10 }), 0, FIXED_STEP);
    if (i === 10) assert(m.velocity.y < before, 'Airborne jump must not add velocity');
    resolveMotion(m, desired, desired, false, FIXED_STEP);
    height += desired.y; apex = Math.max(apex, height);
  }
  assert(apex > 1.2 && apex < 1.5);
  assert(height < -9); assert.equal(m.state, 'FALLING');
});

test('jump buffer survives until the next grounded step', () => {
  const m = freshMotion(); m.velocity.y = -2;
  let desired = advanceMotion(m, input({ jumpQueued: true }), 0, FIXED_STEP);
  resolveMotion(m, { ...desired, y: 0 }, desired, true, FIXED_STEP);
  desired = advanceMotion(m, input(), 0, FIXED_STEP);
  assert(desired.y > 0); close(m.velocity.y, PLAYER.jumpSpeed);
});

test('coyote jump works briefly after walking off an edge, but expires', () => {
  const m = freshMotion(); m.grounded = true;
  step(m, input(), false);
  advanceMotion(m, input({ jumpQueued: true }), 0, FIXED_STEP);
  close(m.velocity.y, PLAYER.jumpSpeed);
  const expired = freshMotion(); expired.grounded = true;
  for (let i = 0; i < 12; i++) step(expired, input(), false);
  advanceMotion(expired, input({ jumpQueued: true }), 0, FIXED_STEP);
  assert(expired.velocity.y < 0);
});

test('ceiling collision cancels ascent and gravity reaches terminal speed', () => {
  const m = freshMotion(); m.velocity.y = 7;
  const desired = advanceMotion(m, input(), 0, FIXED_STEP);
  resolveMotion(m, { x: 0, y: 0, z: 0 }, desired, false, FIXED_STEP);
  close(m.velocity.y, 0);
  for (let i = 0; i < 300; i++) step(m, input(), false);
  close(m.velocity.y, PLAYER.terminalSpeed);
});

test('checkpoint advances only when standing on the terrace and never regresses', () => {
  const terrace = checkpointById('terrace');
  assert.equal(reachedCheckpoint(terrace.spawn, 'courtyard', false), undefined);
  assert.equal(reachedCheckpoint({ ...terrace.spawn, y: 0.9 }, 'courtyard', true), undefined);
  assert.equal(reachedCheckpoint(terrace.spawn, 'courtyard', true)?.id, 'terrace');
  assert.equal(reachedCheckpoint(checkpointById('courtyard').spawn, 'terrace', true), undefined);
  assert.equal(checkpointById('missing').id, 'courtyard');
});

test('fixed timestep yields identical intent for different render frame groupings', () => {
  const simulate = frames => {
    const m = freshMotion(); m.grounded = true; let x = 0;
    for (const steps of frames) for (let i = 0; i < steps; i++) x += step(m, input({ x: 1 })).x;
    return x;
  };
  close(simulate(Array(60).fill(1)), simulate(Array(30).fill(2)));
  close(simulate(Array(60).fill(1)), simulate(Array(15).fill(4)));
});

test('mission lifecycle keeps checkpoints through pause/recovery and resets on replay or level switch', () => {
  const game = () => useGame.getState();
  game().start();
  assert.equal(game().level, 'MISSION');
  assert.equal(game().checkpoint, 'arrival');
  assert.equal(game().state, 'LOADING');
  game().ready();
  useGame.setState(s => ({ mission: { ...s.mission, journalRead: true, timberCollected:true, plankPlaced: true, skillsRead: true, ropeCrossed:true, clockSolved: true, workshopEntered: true }, clockSolved: true }));
  game().setCheckpoint('chamber');
  game().togglePause();
  assert.equal(game().state, 'PAUSED');
  game().restart();
  assert.equal(game().state, 'EXPLORING');
  assert.equal(game().checkpoint, 'chamber');
  game().onRespawn();
  assert.equal(game().respawns, 1);
  assert.equal(game().checkpoint, 'chamber');
  game().setCheckpoint('summit');
  useGame.setState({ state: 'EXPLORING', unlocked: ['about', 'skills', 'projects'] });
  runtime.player.position = { x: 3, y: 8.905, z: -53 };
  game().complete();
  game().togglePause();
  assert.equal(game().state, 'COMPLETED');
  const serial = game().resetSerial;
  game().replay();
  assert.equal(game().checkpoint, 'arrival');
  assert.equal(game().respawns, 0);
  assert.equal(game().resetSerial, serial + 1);
  assert.equal(game().state, 'EXPLORING');
  game().menu();
  game().start('LAB');
  assert.equal(game().checkpoint, 'courtyard');
  assert.equal(game().level, 'LAB');
  assert.equal(game().debugVisible, true);
  game().menu();
});
