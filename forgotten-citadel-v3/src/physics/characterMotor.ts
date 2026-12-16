import type { World, Collider, KinematicCharacterController } from '@dimforge/rapier3d-compat';
import { PLAYER, type Vec3 } from '../core/config.ts';

export function createCharacterMotor(world: World): KinematicCharacterController {
  const controller = world.createCharacterController(PLAYER.skin);
  controller.setSlideEnabled(true);
  controller.setMaxSlopeClimbAngle(Math.PI / 4);
  controller.setMinSlopeSlideAngle(Math.PI / 3);
  controller.enableAutostep(0.22, 0.2, false);
  controller.enableSnapToGround(0.18);
  return controller;
}

export function moveCharacter(controller: KinematicCharacterController, collider: Collider, desired: Vec3) {
  controller.computeColliderMovement(collider, desired);
  const movement = controller.computedMovement();
  return { movement, grounded: controller.computedGrounded() };
}
