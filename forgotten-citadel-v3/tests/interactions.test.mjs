import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceGate, gatePassable, GATE_OPEN_ANGLE } from '../src/mission/gate.ts';
import { interactionTarget, interactionAim, targetInView } from '../src/mission/interactions.ts';
import { runtime } from '../src/game/runtime.ts';
import { discoveries } from '../src/portfolio/discoveries.ts';
import { CLIMB, ROPE } from '../src/player/traversal.ts';
import { useGame } from '../src/game/store.ts';

test('new solve waits through journal, Q, pause and inactive sessions, including reduced motion', () => {
  useGame.getState().replay();
  const game = useGame.getState();
  for (const overrides of [
    { journalSection: 'projects' }, { quickOpen: true },
    ...['MENU', 'LOADING', 'PAUSED', 'RESPAWNING', 'COMPLETED'].map(state => ({ state })),
  ]) {
    const s = { ...game, ...overrides };
    const active = s.state === 'EXPLORING' && !s.journalSection && !s.quickOpen;
    for (const reduced of [true, false]) {
      assert.equal(advanceGate(0, true, active, reduced, 60), 0);
      assert.equal(advanceGate(-.5, true, active, reduced, 60), -.5);
      assert.equal(gatePassable(advanceGate(-.5, true, active, reduced, 60)), false);
    }
  }
});

test('gate collision stays until visible completion; a long frame cannot skip the swing', () => {
  let angle = advanceGate(0, true, true, false, 60);
  assert.equal(angle, advanceGate(0, true, true, false, .05));
  assert.equal(gatePassable(angle), false);
  let steps = 1;
  while (!gatePassable(angle) && steps < 120) {
    const next = advanceGate(angle, true, true, false, 1 / 60);
    assert(next <= angle && next >= GATE_OPEN_ANGLE);
    angle = next; steps++;
  }
  assert.equal(angle, GATE_OPEN_ANGLE);
  assert(steps > 30 && steps < 90, `Unexpected active duration: ${steps} steps`);
  assert.equal(gatePassable(advanceGate(angle, true, false, false, 60)), true);
  assert.equal(advanceGate(angle, false, false, true, 0), 0, 'Reset closes even while inactive');
  assert.equal(advanceGate(0, true, true, true, 0), GATE_OPEN_ANGLE);
  for (const dt of [-1, NaN, Infinity, 0]) assert.equal(advanceGate(0, true, true, false, dt), 0);
});

const context = () => ({
  state: 'EXPLORING', level: 'MISSION', quickOpen: false, journalSection: null,
  placement: null, traversal: null, mission: { plankPlaced: false, timberCollected:true,skillsRead:true },
});

function lookAt(p, target) {
  const dx = target.x - p.x, dz = target.z - p.z;
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(p.y + .745 - target.y, Math.hypot(dx, dz)) };
}
const visible = () => true;
const select = (p, grounded, game, aim = 'about') => interactionTarget(p, grounded, game, lookAt(p, interactionAim(aim, p)), visible);

test('interaction selection follows live position and floor independently of diagnostics', () => {
  const game = context();
  for (const discovery of discoveries) {
    const p = { ...discovery.position, y: discovery.position.y + .905 };
    assert.equal(select(p, true, game, discovery.id), discovery.id);
    assert.equal(select({ ...p, y: p.y - 4 }, true, game, discovery.id), null);
    assert.equal(select({ ...p, x: p.x + 20 }, true, game, discovery.id), null);
  }
  const harbor = { x: -1.19, y: .905, z: 8 };
  assert.equal(select(harbor, true, game), null);
  assert.equal(select({ ...harbor, x: -1.21 }, true, game), 'about');
  assert.equal(select(harbor, true, game), null);
});

test('one prompt selects the same priority as E and excludes transient attachments', () => {
  const game = context();
  const plank = { x: -7, y: 2.305, z: -4.2 };
  assert.equal(select(plank, true, game, 'plank'), 'plank');
  assert.equal(select(plank, false, game, 'plank'), null);
  assert.equal(select(plank, true, { ...game, mission: { plankPlaced: true } }, 'plank'), null);
  const climb = { x: CLIMB.x, y: CLIMB.foot, z: CLIMB.z };
  assert.equal(select(climb, true, game, 'climb'), 'climb');
  assert.equal(select(climb, false, game, 'climb'), null);
  assert.equal(select({ x: -6.9, y: CLIMB.top, z: ROPE.anchor.z }, true, game, 'rope'), 'rope');
  for (const overrides of [
    { state: 'PAUSED' }, { state: 'MENU' }, { level: 'LAB' }, { quickOpen: true },
    { journalSection: 'about' }, { placement: 0 }, { traversal: { kind: 'climb' } },
  ]) {
    for (const p of [plank, climb, { x: -4.2, y: .905, z: 8 }]) {
      assert.equal(select(p, true, { ...game, ...overrides }), null);
    }
  }
});

test('view targeting respects front/back, vertical look and narrow portrait bounds', () => {
  const eye = { x: 0, y: 1.65, z: 0 }, view = { yaw: 0, pitch: 0, aspect: 16 / 9 };
  assert.equal(targetInView(eye, { x: 0, y: 1.65, z: -2 }, view), true);
  assert.equal(targetInView(eye, { x: 0, y: 1.65, z: 2 }, view), false);
  assert.equal(targetInView(eye, { x: 0, y: 4, z: -2 }, view), false);
  assert.equal(targetInView(eye, { x: 1, y: 1.65, z: -2 }, view), true);
  assert.equal(targetInView(eye, { x: 1, y: 1.65, z: -2 }, { ...view, aspect: 390 / 844 }), false);
  assert.equal(targetInView(eye, { x: 0, y: 1.65, z: -2 }, { ...view, yaw: NaN }), false);
});

test('occluded or offscreen notebooks produce no prompt and do not invoke a visibility query unnecessarily', () => {
  const p = { x: -2, y: .905, z: 8 }, point = interactionAim('about', p);
  let queries = 0;
  const blocked = () => { queries++; return false; };
  const facing = lookAt(p, point);
  assert.equal(interactionTarget(p, true, context(), facing, blocked), null);
  assert.equal(queries, 1);
  assert.equal(interactionTarget(p, true, context(), { ...facing, yaw: facing.yaw + Math.PI }, blocked), null);
  assert.equal(queries, 1, 'Do not cast for offscreen objects');
});

test('keyboard and prompt activation both revalidate current view, visibility and expected object', () => {
  useGame.getState().replay();
  useGame.setState({ level: 'MISSION', quickOpen: false });
  runtime.player.position = { x: -2, y: .905, z: 8 };
  runtime.player.grounded = true;
  Object.assign(runtime.look, lookAt(runtime.player.position, interactionAim('about', runtime.player.position)));
  const oldQuery = runtime.interactionVisible;
  try {
    runtime.interactionVisible = () => false;
    assert.equal(useGame.getState().interact(), false);
    assert.equal(useGame.getState().interact('about'), false);
    runtime.interactionVisible = visible;
    assert.equal(useGame.getState().interact('skills'), false);
    runtime.look.yaw += Math.PI;
    assert.equal(useGame.getState().interact('about'), false, 'A stale button must reject turning away');
    runtime.look.yaw -= Math.PI;
    assert.deepEqual(useGame.getState().unlocked, []);
    assert.equal(useGame.getState().interact('about'), true);
    assert.deepEqual(useGame.getState().unlocked, ['about']);
    useGame.getState().closeJournal();
    runtime.player.position.x = 10;
    assert.equal(useGame.getState().interact('about'), false, 'Recheck distance when a prompt is clicked');
  } finally { runtime.interactionVisible = oldQuery; useGame.getState().replay(); }
});
