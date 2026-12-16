import type { Vec3 } from '../core/config.ts';
import { STAIR_BREAK, TIMBER_REST } from '../world/harborDesign.ts';

export const missionSaveKey = 'engineers-legacy-v2';
export type MissionFacts = {
  version: 2; journalRead: boolean; plankPlaced: boolean; plankAssisted: boolean;
  skillsRead: boolean; clockSolved: boolean; checkpoint: string; clockAssisted: boolean; workshopEntered: boolean;
  timberCollected: boolean; ropeCrossed: boolean;
};
export const freshMission = (): MissionFacts => ({ version: 2, journalRead: false, plankPlaced: false, plankAssisted: false, skillsRead: false, clockSolved: false, checkpoint: 'arrival', clockAssisted: false, workshopEntered: false, timberCollected:false,ropeCrossed:false });
const checkpoints = ['arrival', 'stair-foot', 'stair-top', 'rooftops', 'crossing', 'chamber', 'summit'];
export function normalizeMission(raw: unknown): MissionFacts {
  const clean = freshMission();
  if (!raw || typeof raw !== 'object' || !('version' in raw) || raw.version !== 2) return clean;
  const data = raw as Record<string, unknown>;
  clean.journalRead = data.journalRead === true;
  clean.plankPlaced = clean.journalRead && data.plankPlaced === true;
  clean.timberCollected = clean.journalRead && (data.timberCollected === true || clean.plankPlaced);
  clean.plankAssisted = clean.plankPlaced && data.plankAssisted === true;
  clean.skillsRead = clean.plankPlaced && data.skillsRead === true;
  // Keep previously earned far-side saves; new games must actually swing/land.
  clean.ropeCrossed = clean.skillsRead && (data.ropeCrossed === true || (!('ropeCrossed' in data) && (data.clockSolved === true || ['crossing','chamber','summit'].includes(String(data.checkpoint)))));
  clean.clockSolved = clean.ropeCrossed && data.clockSolved === true;
  clean.clockAssisted = clean.clockSolved && data.clockAssisted === true;
  // Older completed summit saves retain their earned destination/contact.
  clean.workshopEntered = clean.clockSolved && (data.workshopEntered === true || data.checkpoint === 'summit');
  const index = checkpoints.indexOf(String(data.checkpoint));
  const limit = clean.clockSolved ? 6 : clean.ropeCrossed ? 5 : clean.plankPlaced ? 3 : clean.journalRead ? 1 : 0;
  clean.checkpoint = checkpoints[Math.min(Math.max(index, 0), limit)];
  return clean;
}
export function nearTimber(p:Vec3){return Math.hypot(p.x-TIMBER_REST.position[0],p.z-TIMBER_REST.position[2])<2&&Math.abs(p.y-.905)<.55;}
// Release can land on the roof edge or the adjoining bridge. Rapier can
// report support before the capsule centre moves past the lip.
export function onFarRoof(p:Vec3){
  const roof=p.x>=.75&&p.x<=8&&p.z>=-26.25&&p.z<=-11.75;
  const bridge=p.x>=1.5&&p.x<=4.5&&p.z>=-32&&p.z<=-25;
  return (roof||bridge)&&Math.abs(p.y-4.905)<.35;
}
export function restoreMission(): MissionFacts {
  try { return normalizeMission(JSON.parse(localStorage.getItem(missionSaveKey) ?? 'null')); }
  catch { return freshMission(); }
}
export function saveMission(facts: MissionFacts) {
  try { localStorage.setItem(missionSaveKey, JSON.stringify(facts)); } catch { /* Memory-only play remains available. */ }
}
export const PLACEMENT_SECONDS = 1.1;
export function nearPlank(position: Vec3) {
  return Math.abs(position.x + 7) < 1.65 && position.z > STAIR_BREAK.near - .2 && position.z < -2.3
    && Math.abs(position.y - (-position.z / 3 + .905)) < .55;
}
// The caller supplies active simulation time; no wall-clock timers own placement.
export function placementTick(elapsed: number, dt: number, active: boolean) {
  return active ? Math.min(PLACEMENT_SECONDS, elapsed + Math.max(0, Math.min(Number.isFinite(dt) ? dt : 0, .05))) : elapsed;
}
