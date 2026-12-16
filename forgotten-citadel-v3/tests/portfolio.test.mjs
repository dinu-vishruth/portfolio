import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useGame } from '../src/game/store.ts';
import { discoveries, nearbyDiscovery } from '../src/portfolio/discoveries.ts';
import { createArchitecture } from '../src/world/architecture.ts';
import { MeshStandardMaterial, Box3, Mesh } from 'three';
import { runtime } from '../src/game/runtime.ts';
import { restoreDiscoveries } from '../src/portfolio/expedition.ts';
import { TIMBER_REST } from '../src/world/harborDesign.ts';

function approach(section) {
  const point = discoveries.find(d => d.id === section).position;
  runtime.player.position = { ...point, y: point.y + .905 };
}

test('opening journal tabs does not unlock details or mark them visited', () => {
  useGame.getState().replay();
  useGame.getState().menu();
  for (const section of ['about', 'skills', 'projects', 'contact']) {
    useGame.getState().openJournal(section);
    assert.equal(useGame.getState().journalSection, section);
    assert.equal(useGame.getState().state, 'MENU');
    assert.deepEqual(useGame.getState().unlocked, []);
    assert.deepEqual(useGame.getState().visited, []);
  }
  useGame.getState().closeJournal();
  assert.equal(useGame.getState().state, 'MENU');
});

test('quick portfolio preserves every session context and discovery/checkpoint state', () => {
  useGame.getState().replay();
  for (const state of ['MENU', 'LOADING', 'EXPLORING', 'PAUSED', 'RESPAWNING', 'COMPLETED']) {
    useGame.setState({ state, checkpoint: 'chamber', journalSection: 'skills', unlocked: ['about'], quickOpen: false });
    const before = useGame.getState();
    before.openQuick();
    assert.equal(useGame.getState().quickOpen, true);
    assert.equal(useGame.getState().state, state);
    useGame.getState().closeQuick();
    const after = useGame.getState();
    assert.equal(after.state, before.state);
    assert.equal(after.checkpoint, before.checkpoint);
    assert.equal(after.journalSection, before.journalSection);
    assert.equal(after.resetSerial, before.resetSerial);
    assert.deepEqual(after.unlocked, before.unlocked);
    assert.deepEqual(after.visited, before.visited);
  }
  useGame.getState().closeJournal(); useGame.getState().menu();
});

test('quick portfolio blocks world interaction while exposing professional content separately', () => {
  useGame.getState().replay();
  approach('about'); useGame.getState().openQuick();
  assert.equal(useGame.getState().discover('about'), false);
  assert.deepEqual(useGame.getState().unlocked, []);
  useGame.getState().closeQuick();
  assert.equal(useGame.getState().discover('about'), true);
  useGame.getState().closeJournal(); approach('skills'); useGame.getState().discover('skills');
  useGame.getState().closeJournal(); approach('projects'); useGame.getState().openQuick();
  assert.equal(useGame.getState().solveClock([0, 2, 1]), false);
  assert.equal(useGame.getState().clockSolved, false);
  useGame.getState().closeQuick(); useGame.getState().replay();
});

test('details require ordered physical discoveries and the clock cipher', () => {
  useGame.getState().replay();
  approach('skills');
  assert.equal(useGame.getState().discover('skills'), false);
  assert.deepEqual(useGame.getState().unlocked, []);
  approach('about');
  assert.equal(useGame.getState().discover('about'), true);
  useGame.getState().closeJournal();
  runtime.player.grounded=true;
  runtime.player.position={x:TIMBER_REST.position[0]-.8,y:.905,z:TIMBER_REST.position[2]};
  assert(useGame.getState().takeTimber());
  runtime.player.position={x:-7,y:2.305,z:-4.2};
  useGame.getState().togglePause();
  assert.equal(useGame.getState().finishPlank(true), true);
  useGame.getState().togglePause();
  approach('skills');
  assert.equal(useGame.getState().discover('skills'), true);
  useGame.getState().closeJournal();
  approach('projects');
  useGame.setState(s=>({mission:{...s.mission,ropeCrossed:true}}));
  assert.equal(useGame.getState().discover('projects'), false);
  assert.equal(useGame.getState().solveClock([0, 0, 0]), false);
  assert.equal(useGame.getState().solveClock([0, 2, 1, 0]), false);
  assert.equal(useGame.getState().solveClock([0, 2, 1]), true);
  assert.deepEqual(useGame.getState().unlocked, ['about', 'skills', 'projects']);
  useGame.getState().closeJournal();
  useGame.getState().skipMechanism();
  runtime.player.position = {x:3,y:4.905,z:-40};
  assert.equal(useGame.getState().enterWorkshop(),true);
  approach('contact');
  useGame.getState().complete();
  assert.deepEqual(useGame.getState().unlocked, ['about', 'skills', 'projects', 'contact']);
  assert.equal(useGame.getState().state, 'COMPLETED');
});

test('journal navigation and recovery preserve discoveries; replay resets them', () => {
  useGame.getState().start(); useGame.getState().ready();
  useGame.getState().setCheckpoint('chamber');
  useGame.getState().openJournal('projects');
  useGame.getState().closeJournal();
  assert.equal(useGame.getState().checkpoint, 'chamber');
  assert.equal(useGame.getState().state, 'EXPLORING');
  useGame.getState().restart();
  assert.equal(useGame.getState().unlocked.length, 4);
  assert.equal(useGame.getState().state, 'EXPLORING');
  useGame.getState().replay();
  assert.deepEqual(useGame.getState().unlocked, []);
});

test('remote, menu and movement-lab interactions cannot unlock chapters', () => {
  useGame.getState().replay();
  runtime.player.position = { x: 30, y: .905, z: 30 };
  assert.equal(useGame.getState().discover('about'), false);
  approach('about');
  useGame.getState().menu();
  assert.equal(useGame.getState().discover('about'), false);
  useGame.getState().start('LAB'); useGame.getState().ready();
  assert.equal(useGame.getState().discover('about'), false);
  useGame.getState().start('MISSION'); useGame.getState().ready();
  approach('contact'); useGame.getState().complete();
  assert.equal(useGame.getState().unlocked.includes('contact'), false);
  assert.equal(useGame.getState().state, 'EXPLORING');
});

test('discovery saves tolerate corrupt storage and restore only contiguous chapters', () => {
  try {
    globalThis.localStorage = { getItem: () => '["contact","about","projects"]' };
    assert.deepEqual(restoreDiscoveries(), ['about']);
    globalThis.localStorage.getItem = () => 'invalid';
    assert.deepEqual(restoreDiscoveries(), []);
    globalThis.localStorage.getItem = () => '["about","skills","projects","contact"]';
    assert.equal(restoreDiscoveries().length, 4);
  } finally { delete globalThis.localStorage; }
});

test('discoveries are local to the correct floor, not triggered from underneath', () => {
  for (const discovery of discoveries) {
    const standing = { ...discovery.position, y: discovery.position.y + .905 };
    assert.equal(nearbyDiscovery(standing)?.id, discovery.id);
    assert.equal(nearbyDiscovery({ ...standing, y: standing.y - 4 }), undefined);
    assert.equal(nearbyDiscovery({ ...standing, x: standing.x + 20 }), undefined);
  }
});

test('detailed architecture assembles into bounded material batches with valid geometry', () => {
  const names = ['stone', 'plaster', 'roof', 'wood', 'paving', 'green', 'iron', 'brass', 'leaves', 'flowers', 'rock', 'distant', 'paper', 'glow'];
  const materials = Object.fromEntries(names.map(name => [name, new MeshStandardMaterial({ vertexColors: true })]));
  const scene = createArchitecture(materials);
  let triangles = 0;
  assert(scene.children.length <= names.length, 'Static details must be batched, not thousands of draw calls');
  for (const mesh of scene.children) {
    assert(mesh instanceof Mesh);
    const p = mesh.geometry.getAttribute('position');
    triangles += p.count / 3;
    assert.equal(mesh.geometry.getAttribute('uv').count, p.count);
    assert.equal(mesh.geometry.getAttribute('normal').count, p.count);
    assert.equal(mesh.geometry.getAttribute('color').count, p.count);
    for (const component of p.array) assert(Number.isFinite(component), 'Geometry cannot contain NaN or infinite positions');
    mesh.geometry.dispose();
  }
  assert(triangles > 20000 && triangles < 250000, `${triangles} triangles`);
  const bounds = new Box3().setFromObject(scene);
  assert(bounds.min.z < -55 && bounds.max.y > 18);
  Object.values(materials).forEach(material => material.dispose());
});
