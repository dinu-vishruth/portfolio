import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceGuidance, guidanceStage, timedHintTier } from '../src/mission/guidance.ts';
import { freshMission } from '../src/mission/progress.ts';
import { useGame } from '../src/game/store.ts';

test('required mission beats include the timber search and rope crossing', () => {
  const mission = freshMission();
  assert.equal(guidanceStage(mission, false), 'journal');
  for (const [fact, stage] of [['journalRead', 'salvage'],['timberCollected','repair'], ['plankPlaced', 'workbench'], ['skillsRead', 'rope'],['ropeCrossed','clock'], ['clockSolved', 'workshop'], ['workshopEntered','summit']]) {
    mission[fact] = true;
    assert.equal(guidanceStage(mission, false), stage);
  }
  assert.equal(guidanceStage(mission, true), 'done');
});

test('progressive hint time freezes during inactive intervals, resets per beat and bounds long frames', () => {
  const clock = { stage: 'journal', elapsed: 17.99 };
  assert.equal(advanceGuidance(clock, 'journal', 60, false), clock);
  assert.equal(timedHintTier(clock.elapsed), 0);
  const first = advanceGuidance(clock, 'journal', 60, true);
  assert(Math.abs(first.elapsed - 18.04) < 1e-9);
  assert.equal(timedHintTier(first.elapsed), 1);
  assert.deepEqual(advanceGuidance(first, 'repair', 60, true), { stage: 'repair', elapsed: 0 });
  assert.equal(timedHintTier(advanceGuidance({ stage: 'clock', elapsed: 39.99 }, 'clock', .05, true).elapsed), 2);
  for (const dt of [-1, NaN, Infinity]) assert.equal(advanceGuidance(clock, 'journal', dt, true).elapsed, clock.elapsed);
});

test('requested hints are immediate, bounded and never grant discoveries or modify checkpoints', () => {
  const game = () => useGame.getState();
  game().replay(); useGame.setState({ quickOpen: false, level: 'MISSION' });
  const before = game();
  for (let i = 0; i < 4; i++) game().requestHint();
  assert.deepEqual(game().guidance, { stage: 'journal', tier: 2 });
  assert.equal(game().mission, before.mission);
  assert.deepEqual(game().unlocked, []);
  assert.equal(game().checkpoint, before.checkpoint);
  const serial = game().guidanceSerial;
  game().replay();
  assert.deepEqual(game().guidance, { stage: 'journal', tier: 0 });
  assert.equal(game().guidanceSerial, serial + 1);
});

test('reading, Q, pause, placement and traversal reject requests without advancing hints', () => {
  useGame.getState().replay(); useGame.setState({ quickOpen: false, level: 'MISSION' });
  for (const overrides of [{ state: 'PAUSED' }, { journalSection: 'about' }, { quickOpen: true }, { placement: 0 }, { traversal: { kind: 'climb' } }]) {
    const before = useGame.getState(); useGame.setState(overrides);
    useGame.getState().requestHint();
    assert.deepEqual(useGame.getState().guidance, before.guidance);
    useGame.setState(before);
  }
});
