import type { Vec3 } from '../core/config.ts';
import { missionCheckpoints } from '../world/mission.ts';

export type Level = 'MISSION' | 'LAB';

export type Checkpoint = { id: string; label: string; spawn: Vec3; radius: number };
export const checkpoints: Checkpoint[] = [
  { id: 'courtyard', label: 'Courtyard', spawn: { x: 0, y: 1, z: 8 }, radius: 2 },
  { id: 'terrace', label: 'Upper terrace', spawn: { x: -5, y: 3.1, z: -6 }, radius: 1.5 },
];

export function levelCheckpoints(level: Level = 'LAB'): Checkpoint[] {
  return level === 'MISSION' ? missionCheckpoints : checkpoints;
}

export function checkpointById(id: string, level: Level = 'LAB') {
  const list = levelCheckpoints(level);
  return list.find(cp => cp.id === id) ?? list[0];
}

export function reachedCheckpoint(position: Vec3, current: string, grounded: boolean, level: Level = 'LAB') {
  if (!grounded) return undefined;
  const list = levelCheckpoints(level);
  // Progress only advances; walking back to the start must not overwrite the terrace.
  const index = list.findIndex(cp => cp.id === current);
  const candidates = level === 'MISSION' ? list.slice(index + 1, index + 2) : list.slice(index + 1);
  return candidates.find(cp =>
    Math.hypot(position.x - cp.spawn.x, position.z - cp.spawn.z) < cp.radius && Math.abs(position.y - cp.spawn.y) < 0.35);
}
