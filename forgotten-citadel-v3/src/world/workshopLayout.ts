import type { CourseBox } from './course.ts';
import type { Vec3 } from '../core/config.ts';
export const CLOCK_DRUMS = [4.8, 5.7, 6.6].map(x => ({ x, y: 5.3, z: -34.55 }));
export const CLOCK_CRANK = { x: 7.1, y: 5.2, z: -34.55 };
export const ARTIFACTS = [
  { id: 'artifact-examly', index: 0, position: { x: 0, y: 5.1, z: -40.5 } },
  { id: 'artifact-vision', index: 1, position: { x: 0, y: 5.1, z: -44 } },
  { id: 'artifact-dealerdesk', index: 2, position: { x: 0, y: 5.1, z: -47.5 } },
] as const;
export function inWorkshop(p: Vec3) { return p.x > -1.2 && p.x < 7.4 && p.z < -39 && p.z > -50 && p.y > 4.5 && p.y < 6.2; }
const box = (id: string, position: CourseBox['position'], size: CourseBox['size'], color = '#b7a182'): CourseBox => ({ id, position, size, color });
const slope = Math.atan(1 / 3);
export const workshopCourse: CourseBox[] = [
  box('clock-floor',[3.3,3.5,-35.1],[10.4,1,6.3]),
  box('clock-west-wall', [-1.7,5.85,-35.2],[.4,3.7,6.2]),
  box('clock-east-wall', [8.3,5.85,-35.2],[.4,3.7,6.2]),
  box('clock-roof', [3.3,7.85,-35.2],[10,.3,6.2]),
  box('clock-entry-left', [-.25,5.85,-32.1],[3.3,3.7,.4]),
  box('clock-entry-right', [6.55,5.85,-32.1],[3.5,3.7,.4]),
  box('clock-entry-lintel', [3.1,7.4,-32.1],[3.6,.8,.6]),
  box('workshop-floor', [3.3, 3.5, -44.15], [10, 1, 12.3]),
  box('workshop-west-wall', [-1.7, 5.85, -44.15], [.4, 3.7, 12.3]),
  box('workshop-east-wall', [8.3, 6.65, -44.15], [.4, 5.3, 12.3]),
  box('workshop-north-wall', [1.4, 5.85, -50.1], [6.2, 3.7, .4]),
  box('workshop-roof', [1.4, 7.85, -44.15], [6.2, .3, 12.3]),
  box('workshop-front-left', [-.05, 5.85, -38.05], [3.3, 3.7, .45]),
  box('workshop-front-right', [6.35, 5.85, -38.05], [3.9, 3.7, .45]),
  box('workshop-lintel', [3, 7.6, -38.05], [3.25, 1.1, .6]),
  // Reserve the roof above x=4.5..7.5 for the stairwell. The relocated stair
  // reaches y=8 at z=-52; the balcony slab is split around that real void.
  ...Array.from({ length: 20 }, (_, i) => ({ ...box(`workshop-stair-${i}`, [6, 4 + (i + 1) * .1, -40 - (i + .5) * .6], [2.8, (i + 1) * .2, .6]), collision: false })),
  { ...box('workshop-stair-ramp', [6, 6 - .2 * Math.cos(slope), -46], [2.8, .4, Math.hypot(13.2, 4.4)]), rotation: [slope, 0, 0], hidden: true },
  box('stairwell-summit-west',[1.15,7.5,-53],[6.3,1,6]),
  box('stairwell-summit-east',[7.85,7.5,-53],[.3,1,6]),
  box('stairwell-summit-landing',[6,7.5,-54],[3.4,1,4]),
  ...ARTIFACTS.map(a => box(`workshop-station-${a.index}`, [0, 4.42, a.position.z], [1.5, .84, 1.4], '#705437')),
];
