import type { World, RigidBody, Ball } from '@dimforge/rapier3d-compat';
import { CAMERA, type Vec3 } from '../core/config.ts';

// Unit direction. Sphere sweep protects the camera's near plane, unlike a center ray.
export function cameraClearance(world: World, sphere: Ball, origin: Vec3, direction: Vec3, distance: number, exclude?: RigidBody) {
  const hit = world.castShape(origin, { x: 0, y: 0, z: 0, w: 1 }, direction, sphere, 0, distance, true, undefined, undefined, undefined, exclude,
    collider => collider.parent()?.isFixed() ?? false);
  return hit ? Math.max(0, hit.time_of_impact - CAMERA.clearance) : distance;
}
