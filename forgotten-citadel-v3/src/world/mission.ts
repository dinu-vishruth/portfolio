import type { CourseBox } from './course.ts';
import type { Checkpoint } from '../checkpoints/checkpoints.ts';
import { GROUNDED_CENTER_HEIGHT } from '../core/config.ts';
import { traversalCourse } from '../player/traversal.ts';
import { harborReferenceCourse, STAIR_BREAK } from './harborDesign.ts';
import { workshopCourse } from './workshopLayout.ts';

export type ExpeditionCheckpoint = Checkpoint & { title: string; hint: string };
export const missionCheckpoints: ExpeditionCheckpoint[] = [
  { id: 'arrival', label: 'Harbor street', spawn: { x: -5.8, y: GROUNDED_CENTER_HEIGHT, z: 11.4 }, radius: 2,
    title: 'Find the harbor notebook', hint: 'Look for the journal on the stone bench.' },
  { id: 'stair-foot', label: 'Damaged stair', spawn: { x: -7, y: GROUNDED_CENTER_HEIGHT, z: .8 }, radius: .8,
    title: 'Find a way up', hint: 'Something long and sturdy could span these missing steps.' },
  { id: 'stair-top', label: 'Upper stair', spawn: { x: -7, y: 4 + GROUNDED_CENTER_HEIGHT, z: -12.9 }, radius: .65,
    title: 'The way is clear', hint: 'Continue to the rooftop workbench.' },
  { id: 'rooftops', label: 'Western rooftop', spawn: { x: -7, y: 5, z: -16 }, radius: 1.7,
    title: 'Cross the rooftop gap', hint: 'Climb the pale handholds at the back of this roof, then untie the rope at the pillar.' },
  { id: 'crossing', label: 'Tower crossing', spawn: { x: 3, y: 5, z: -24 }, radius: 1.5,
    title: 'Make the crossing', hint: 'Take the narrow timber bridge toward the clock tower. Walk carefully, or sprint across.' },
  { id: 'chamber', label: 'Clockwork chamber', spawn: { x: 3, y: 5, z: -35 }, radius: 1.7,
    title: 'Reach the summit', hint: 'Head through the tower and up the final stone staircase. The summit beacon marks your destination.' },
  { id: 'summit', label: 'Citadel summit', spawn: { x: 3, y: 9, z: -53 }, radius: 1.8,
    title: 'The citadel is yours', hint: 'You made it from the harbor to the summit.' },
];

const box = (id: string, position: CourseBox['position'], size: CourseBox['size'], color = '#bcaa8b'): CourseBox => ({ id, position, size, color });
const stairs = (id: string, x: number, z: number, base: number) => Array.from({ length: 20 }, (_, i) => {
  const height = (i + 1) * 0.2;
  return { ...box(`${id}-${i}`, [x, base + height / 2, z - (i + 0.5) * 0.6], [2.8, height, 0.6], i % 2 ? '#b6a180' : '#c9b797'), collision: false };
});

// Shared physical and visual surface. The thin ramp overlaps each support so
// the capsule never encounters a raised end cap at either seam.
const slope = Math.atan(1 / 3);
function harborRamp(id: string, near: number, far: number, width = 2.8, depth = .4): CourseBox {
  const z = (near + far) / 2;
  return { ...box(id, [-7, -z / 3 - depth / (2 * Math.cos(slope)), z], [width, depth, Math.hypot(near - far, (near - far) / 3)]), rotation: [slope, 0, 0], hidden: true };
}
export const placedPlank = { ...harborRamp('harbor-repair-plank', STAIR_BREAK.near + .2, STAIR_BREAK.far - .2, 1.35, .08), hidden: false, color: '#756044' };

// Identical hinged leaves stack face to face at the rack.
export const timberLeaf = [placedPlank.size[0], placedPlank.size[1], placedPlank.size[2] / 2] as const;

// Visible geometry and real collision tests share this level manifest.
// Stair visuals use continuous 18-degree collision ramps to avoid capsule snags.
// Render and test adapters both honor collision/hidden/rotation from this manifest.
export const missionCourse: CourseBox[] = [
  ...harborReferenceCourse,
  ...traversalCourse,
  box('harbor-street', [-4, -0.5, 0], [16, 1, 28], '#9d9986'),
  box('arrival-house', [-10, 2.75, 8], [3.5, 5.5, 12]),
  { ...box('arrival-awning', [-8.05, 3.2, 7.7], [1.25, .16, 3.5]), rotation: [0, 0, -.15], hidden: true },
  box('arrival-journal-bench', [-4.2, .29, 8], [1.8, .58, .75]),
  box('rooftop-workshop-desk', [-9.1, 4.45, -16], [1.65, .9, .85]),
  box('chamber-project-desk', [5.7, 4.45, -35], [1.65, .9, .85]),
  box('west-house', [-8.5, 2, -19], [5, 4, 14]),
  box('east-house', [4.5, 2, -19], [7, 4, 14], '#bfb598'),
  ...stairs('harbor-stairs', -7, 0, 0).filter((_, i) => -i * .6 > STAIR_BREAK.near || -(i + 1) * .6 < STAIR_BREAK.far),
  harborRamp('harbor-stair-lower', .6, STAIR_BREAK.near),
  harborRamp('harbor-stair-upper', STAIR_BREAK.far, -12.6),
  box('crossing-bridge-near', [3, 3.82, -26.7], [2.6, 0.36, 3.4], '#77634b'),
  box('crossing-bridge-far', [3, 3.82, -31.3], [2.6, 0.36, 3.4], '#77634b'),
  box('crossing-bridge-repaired', [3, 3.82, -29], [2.6, .36, 1.4], '#77634b'),
  box('crossing-west-rail', [1.77, 4.45, -29], [.12, .9, 8], '#77634b'),
  box('crossing-east-rail', [4.23, 4.45, -29], [.12, .9, 8], '#77634b'),
  ...workshopCourse,
  box('clock-tower', [3, 9, -58], [10, 18, 4]),
  box('summit-back', [3, 8.4, -56], [10, 0.8, 0.4]),
  box('summit-west', [-2, 8.4, -53], [0.4, 0.8, 6]),
  box('summit-east', [8, 8.4, -53], [0.4, 0.8, 6]),
  box('street-east-wall', [3.8, 0.4, 0], [0.4, .8, 28]),
  box('street-west-wall', [-11.8, 0.5, 0], [0.4, 1, 28]),
  box('west-parapet', [-10.85, 4.3, -19], [0.3, 0.6, 14]),
  box('east-parapet', [7.85, 4.3, -19], [0.3, 0.6, 14]),
  ...[-2, 8].flatMap((x, i) => [-33, -38, -50, -55].map((z, j) =>
    box(`tower-pillar-${i}-${j}`, [x, 5, z], [0.7, 10, 0.7], '#b0a185'))),
];

export const summitGate: CourseBox = { ...box('clockwork-summit-gate', [3, 5.4, -38.05], [2.8, 2.8, .22]), hidden: true };

// Legacy route markers are not rendered; retain only the actual route endpoints.
export const missionRoute: [number, number, number][] = [
  [0, 0.035, 8], [-3.5, 0.035, 6], [-7, 0.035, 2],
  [-7, 4.035, -14], [-7, 4.035, -16], [-7, 4.035, -21],
  [-7.85,4.035,-22.5],[-7.85,6.035,-24.25],[3,4.035,-24],
  [3, 4.035, -28], [3, 4.035, -31], [3, 4.035, -35],
  [3, 8.035, -51], [3, 8.035, -53],
];
