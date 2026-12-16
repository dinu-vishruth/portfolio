import type { MissionFacts } from './progress.ts';

export type GuidanceStage = 'journal' | 'salvage' | 'repair' | 'workbench' | 'rope' | 'clock' | 'workshop' | 'summit' | 'done';
export type Guidance = { stage: GuidanceStage; tier: number };
export type GuidanceClock = { stage: GuidanceStage; elapsed: number };

export function guidanceStage(mission: MissionFacts, contact: boolean): GuidanceStage {
  return !mission.journalRead ? 'journal' : !mission.plankPlaced&&!mission.timberCollected ? 'salvage' : !mission.plankPlaced ? 'repair' : !mission.skillsRead ? 'workbench' : !mission.ropeCrossed ? 'rope' : !mission.clockSolved ? 'clock' : !mission.workshopEntered ? 'workshop' : !contact ? 'summit' : 'done';
}

export function advanceGuidance(clock: GuidanceClock, stage: GuidanceStage, dt: number, active: boolean): GuidanceClock {
  if (clock.stage !== stage) return { stage, elapsed: 0 };
  if (!active || stage === 'done') return clock;
  return { stage, elapsed: Math.min(stage==='salvage'?80:40, clock.elapsed + Math.max(0, Math.min(Number.isFinite(dt) ? dt : 0, .05))) };
}

export function timedHintTier(elapsed: number,stage?:GuidanceStage): number { const times=stage==='salvage'?[35,80]:[18,40];return elapsed >= times[1] ? 2 : elapsed >= times[0] ? 1 : 0; }

export const guidanceCopy: Record<GuidanceStage, { title: string; hints: [string, string] }> = {
  journal: { title: 'Find the harbor notebook.', hints: ['Look beside the house on your left.', 'Approach the notebook on the stone bench. Look at it and press E, or tap its prompt.'] },
  salvage: {title:'Find a way past the broken steps.',hints:['The gap needs something long and sturdy. Look around the harbor.','Search the supply corner at the sea end of the harbor street, away from the steps. Take the timber with E and bring it back.']},
  repair: { title: 'Bring the timber to the broken steps.', hints: ['Return to the damaged stair with what you found.', 'Stand below the break, look at the missing steps and press E to set down the timber.'] },
  workbench: { title: 'Inspect the rooftop workbench.', hints: ['Climb the repaired steps to the western roof.', 'The notebook is on the workbench to your left at the top of the steps. Look at it and press E.'] },
  rope: {title:'Find a way across the rooftop gap.',hints:['The old walkway is gone. The raised ruin has handholds and a rope tied to a pillar.','Climb the pale handholds at the back of the western roof with E and W. Untie the rope at the pillar with E. Press E again to swing, pump with W, then press Space over the opposite roof.']},
  clock: { title: 'Open the clock tower passage.', hints: ['Follow the timber bridge from the eastern roof to the clock tower.', 'Inspect the tower desk and read the inscription to set its three dials.'] },
  workshop: { title: 'Enter the hidden workshop.', hints: ['The stone doorway is behind the mechanism.', 'Step through the opening. The three project artifacts are on your left; the balcony stair is on your right.'] },
  summit: { title: 'Reach the coastal balcony.', hints: ['The open gate leads to the final stone staircase.', 'Climb the steps beyond the clock chamber. Contact and your resume appear when you reach the balcony.'] },
  done: { title: 'The coast is yours to explore.', hints: ['', ''] },
};
