import { Ray, QueryFilterFlags, type World } from '@dimforge/rapier3d-compat';
import type { Vec3 } from '../core/config.ts';

// Use the same solid geometry as movement. Decorative leaves, the player's
// capsule and non-solid effects cannot occlude an interaction.
export function unobstructed(world: World, eye: Vec3, target: Vec3): boolean {
  const delta = { x: target.x - eye.x, y: target.y - eye.y, z: target.z - eye.z };
  const distance = Math.hypot(delta.x, delta.y, delta.z);
  if (!Number.isFinite(distance)) return false;
  if (distance < .05) return true;
  const direction = { x: delta.x / distance, y: delta.y / distance, z: delta.z / distance };
  return world.castRay(new Ray(eye, direction), distance - .025, true, QueryFilterFlags.EXCLUDE_KINEMATIC | QueryFilterFlags.EXCLUDE_DYNAMIC | QueryFilterFlags.EXCLUDE_SENSORS) === null;
}
