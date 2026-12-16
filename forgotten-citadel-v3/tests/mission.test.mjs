import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshMission, normalizeMission, restoreMission, saveMission, nearPlank, missionSaveKey, PLACEMENT_SECONDS } from '../src/mission/progress.ts';
import { useGame } from '../src/game/store.ts';
import { runtime } from '../src/game/runtime.ts';
import { readFile } from 'node:fs/promises';
import { BufferAttribute, BufferGeometry } from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { damagedStairGeometry } from '../src/world/harborGeometry.ts';
import { TIMBER_REST } from '../src/world/harborDesign.ts';

function approachPlank() {
  useGame.getState().replay();
  useGame.setState({ quickOpen: false, level: 'MISSION' });
  runtime.player.position = { x: -4.2, y: .905, z: 8 };
  assert.equal(useGame.getState().discover('about'), true);
  useGame.getState().closeJournal();
  runtime.player.position={x:TIMBER_REST.position[0]-.8,y:.905,z:TIMBER_REST.position[2]};runtime.player.grounded=true;
  assert(useGame.getState().takeTimber());
  runtime.player.position = { x: -7, y: 2.305, z: -4.2 };
  runtime.player.grounded = true;
}

test('plank requires the journal, correct floor/range, grounded player and exploration', () => {
  approachPlank();
  for (const overrides of [{ quickOpen: true }, { journalSection: 'about' }, { state: 'PAUSED' }, { level: 'LAB' }, { mission: freshMission() }]) {
    const before = useGame.getState(); useGame.setState(overrides);
    assert.equal(useGame.getState().placePlank(), false);
    useGame.setState(before);
  }
  runtime.player.grounded = false;
  assert.equal(useGame.getState().placePlank(), false);
  runtime.player.grounded = true;
  const point = runtime.player.position;
  for (const position of [{ ...point, y: .905 }, { ...point, x: 0 }, { ...point, z: 8 }]) {
    assert.equal(nearPlank(position), false);
  }
  runtime.player.position = { ...point, y: .905 };
  assert.equal(useGame.getState().placePlank(), false);
});

test('one simulation clock pauses for Q, journal, pause and recovery; duplicate input is ignored', () => {
  approachPlank();
  const game = () => useGame.getState();
  assert.equal(game().placePlank(), true);
  assert.equal(game().placePlank(), false);
  assert.equal(game().finishPlank(), false);
  game().tickPlacement(100);
  assert.equal(game().placement, .05, 'Long frames must be bounded');
  for (const overrides of [{ quickOpen: true }, { journalSection: 'about' }, { state: 'PAUSED' }, { state: 'RESPAWNING' }, { state: 'MENU' }]) {
    const before = game(); useGame.setState(overrides); game().tickPlacement(.05);
    assert.equal(game().placement, .05); useGame.setState(before);
  }
  for (let i = 0; i < 22; i++) game().tickPlacement(.05);
  assert.equal(game().mission.plankPlaced, true);
  assert.equal(game().mission.plankAssisted, false);
  assert.equal(game().placement, null);
  const mission = game().mission;
  assert.equal(game().finishPlank(), false);
  assert.equal(game().finishPlank(true), false);
  assert.equal(game().mission, mission);
  game().restart();
  assert.equal(game().mission.plankPlaced, true);
});

test('assistance and reduced motion settle the same plank; reset cancels partial placement', () => {
  approachPlank();
  const game = () => useGame.getState();
  game().togglePause();
  assert.equal(game().finishPlank(true), true);
  assert.equal(game().mission.plankPlaced, true);
  assert.equal(game().mission.plankAssisted, true);
  approachPlank();
  game().setReducedMotion(true);
  assert.equal(game().placePlank(), true);
  assert.equal(game().mission.plankPlaced, true);
  assert.equal(game().placement, null);
  assert.equal(game().mission.plankAssisted, false);
  game().setReducedMotion(false);
  approachPlank(); game().placePlank(); game().tickPlacement(.05); game().restart();
  assert.equal(game().placement, null);
  assert.equal(game().mission.plankPlaced, false);
  game().placePlank(); game().replay();
  assert.deepEqual(game().mission, freshMission());
  assert.equal(game().placement, null);
});

test('mission save normalizes facts, unknown/future versions and unsafe checkpoints', () => {
  assert.deepEqual(normalizeMission(null), freshMission());
  assert.deepEqual(normalizeMission({ ...freshMission(), version: 3, plankPlaced: true }), freshMission());
  assert.deepEqual(normalizeMission({ version: 2, plankPlaced: true, clockSolved: true, checkpoint: 'summit' }), freshMission());
  const repaired = { ...freshMission(), journalRead: true, timberCollected:true, plankPlaced: true, plankAssisted: true, checkpoint: 'stair-top' };
  assert.deepEqual(normalizeMission(repaired), repaired);
  assert.equal(normalizeMission({ ...repaired, checkpoint: 'summit' }).checkpoint, 'rooftops');
  assert.equal(normalizeMission({ ...repaired, checkpoint: 'unknown' }).checkpoint, 'arrival');
});

test('reload preserves durable repair/checkpoint without inferring facts from legacy pages; storage failure remains playable', () => {
  const memory = new Map([['forgotten-citadel-discoveries-v1', '["about","skills","projects","contact"]']]);
  try {
    globalThis.localStorage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
    assert.deepEqual(restoreMission(), freshMission());
    const repaired = { ...freshMission(), journalRead: true, timberCollected:true, plankPlaced: true, checkpoint: 'stair-top' };
    saveMission(repaired);
    assert.deepEqual(restoreMission(), repaired);
    assert.equal(memory.get('forgotten-citadel-discoveries-v1'), '["about","skills","projects","contact"]');
    memory.set(missionSaveKey, '{'); assert.deepEqual(restoreMission(), freshMission());
    globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
    assert.deepEqual(restoreMission(), freshMission());
    assert.doesNotThrow(() => saveMission(repaired));
    approachPlank(); useGame.getState().togglePause();
    assert.equal(useGame.getState().finishPlank(true), true);
  } finally { delete globalThis.localStorage; }
});

test('completed summit saves restore Contact even when the page cache is missing or corrupt', async () => {
  const completed = { ...freshMission(), journalRead: true, timberCollected:true, plankPlaced: true, skillsRead: true, ropeCrossed:true, clockSolved: true, checkpoint: 'summit' };
  const caches = [null, '{', '["about"]', '["contact"]'];
  try {
    for (const [index, cache] of caches.entries()) {
      const memory = new Map([[missionSaveKey, JSON.stringify(completed)]]);
      if (cache !== null) memory.set('forgotten-citadel-discoveries-v1', cache);
      globalThis.localStorage = { getItem: key => memory.get(key) ?? null };
      const { useGame: restored } = await import(`../src/game/store.ts?summit-recovery-${index}`);
      assert.deepEqual(restored.getState().unlocked, ['about', 'skills', 'projects', 'contact']);
      assert.equal(restored.getState().checkpoint, 'summit');
      assert.equal(restored.getState().state, 'MENU');
      assert.deepEqual(restored.getState().visited, [], 'Restoring earned pages must not mark them read this session');
      assert.deepEqual(restored.getState().mission, { ...completed, workshopEntered: true });
    }
  } finally { delete globalThis.localStorage; }
});

test('Contact recovery requires a validated summit checkpoint, not merely a solved clock', async () => {
  const solved = { ...freshMission(), journalRead: true, timberCollected:true, plankPlaced: true, skillsRead: true, ropeCrossed:true, clockSolved: true };
  const saves = [
    { save: { ...solved, checkpoint: 'chamber' }, pages: ['about', 'skills', 'projects'], checkpoint: 'chamber' },
    { save: { ...solved, clockSolved: false, checkpoint: 'summit' }, pages: ['about', 'skills'], checkpoint: 'chamber' },
    { save: { ...solved, journalRead: false, checkpoint: 'summit' }, pages: [], checkpoint: 'arrival' },
    { save: { ...solved, version: 3, checkpoint: 'summit' }, pages: [], checkpoint: 'arrival' },
  ];
  try {
    for (const [index, { save, pages, checkpoint }] of saves.entries()) {
      globalThis.localStorage = { getItem: key => key === missionSaveKey ? JSON.stringify(save) : null };
      const { useGame: restored } = await import(`../src/game/store.ts?unearned-contact-${index}`);
      assert.deepEqual(restored.getState().unlocked, pages);
      assert.equal(restored.getState().checkpoint, checkpoint);
    }
  } finally { delete globalThis.localStorage; }
});

test('the actual compressed environment loses only the broken stair faces; source export remains reusable', async () => {
  await MeshoptDecoder.ready;
  const bytes = await readFile(new URL('../public/assets/models/citadel-environment.glb', import.meta.url));
  const length = bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.toString('utf8', 20, 20 + length));
  const binary = bytes.subarray(28 + length);
  const paving = doc.meshes[doc.nodes.find(node => node.name === 'ENV_paving').mesh].primitives[0];
  function decode(accessorId) {
    const accessor = doc.accessors[accessorId];
    const view = doc.bufferViews[accessor.bufferView];
    const c = view.extensions.EXT_meshopt_compression;
    const data = new Uint8Array(c.count * c.byteStride);
    MeshoptDecoder.decodeGltfBuffer(data, c.count, c.byteStride, binary.subarray(c.byteOffset, c.byteOffset + c.byteLength), c.mode, c.filter);
    return data.buffer;
  }
  const source = new BufferGeometry();
  source.setAttribute('position', new BufferAttribute(new Float32Array(decode(paving.attributes.POSITION)), 3));
  source.setIndex(new BufferAttribute(new Uint32Array(decode(paving.indices)), 1));
  const originalCount = source.index.count;
  const damaged = damagedStairGeometry(source);
  const removed = (originalCount - damaged.index.count) / 3;
  assert.equal(removed, 98, 'Eight 12-face treads and the adjoining exposed end face');
  assert.equal(source.index.count, originalCount, 'Loader cache must not be mutated');
  assert.equal(damagedStairGeometry(damaged).index.count, damaged.index.count, 'Safe after a future regenerated export');
  source.dispose(); damaged.dispose();
});
