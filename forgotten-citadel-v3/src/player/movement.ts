import { PLAYER, CARRY_MOTION, type Vec3, type MovementState } from '../core/config.ts';

export type Motion = {
  velocity: Vec3;
  yaw: number;
  grounded: boolean;
  coyote: number;
  jumpBuffer: number;
  landing: number;
  state: MovementState;
};
export type MoveInput = { x: number; z: number; sprint: boolean; jumpQueued: boolean; walk?:boolean;loadMass?:number;releaseGravity?:number };

export const freshMotion = (): Motion => ({ velocity: { x: 0, y: 0, z: 0 }, yaw: 0, grounded: false, coyote: 0, jumpBuffer: 0, landing: 0, state: 'IDLE' });

const approach = (value: number, goal: number, max: number) => value + Math.max(-max, Math.min(max, goal - value));

export function cameraRelative(x: number, z: number, yaw: number) {
  const length = Math.max(1, Math.hypot(x, z));
  return { x: (x * Math.cos(yaw) + z * Math.sin(yaw)) / length, z: (z * Math.cos(yaw) - x * Math.sin(yaw)) / length };
}

// Intent and gravity only. Rapier resolves the resulting displacement separately.
export function advanceMotion(m: Motion, input: MoveInput, cameraYaw: number, dt: number): Vec3 {
  m.coyote = m.grounded ? PLAYER.coyoteTime : Math.max(0, m.coyote - dt);
  const load=Math.max(0,Math.min(80,input.loadMass??0));
  const underLoad=(free:number,carrying:number)=>free/(1+load/CARRY_MOTION.load*(free/carrying-1));
  m.jumpBuffer = load>0?0:input.jumpQueued ? PLAYER.jumpBuffer : Math.max(0, m.jumpBuffer - dt);
  m.landing = Math.max(0, m.landing - dt);
  const direction = cameraRelative(input.x, input.z, cameraYaw);
  const moving = Math.hypot(direction.x, direction.z) > 0.01;
  const speed = load>0?Math.min(input.walk?1.45:PLAYER.walkSpeed,underLoad(PLAYER.walkSpeed,CARRY_MOTION.speed)):input.walk ? 1.45 : input.sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  const rate = m.grounded ? (moving ? underLoad(PLAYER.acceleration,CARRY_MOTION.acceleration) : underLoad(PLAYER.braking,CARRY_MOTION.braking)) : input.releaseGravity!==undefined?(moving?2:0):PLAYER.airAcceleration;
  // Approach the target as a vector, so diagonal acceleration equals axial acceleration.
  const dx = direction.x * speed - m.velocity.x;
  const dz = direction.z * speed - m.velocity.z;
  const scale = Math.min(1, rate * dt / (Math.hypot(dx, dz) || 1));
  m.velocity.x += dx * scale;
  m.velocity.z += dz * scale;
  // Precision movement under a two-handed load holds the current facing, so
  // the player can deliberately sidestep a long panel through a narrow opening.
  if (moving && !(load>0&&input.walk)) {
    const goal = Math.atan2(-direction.x, -direction.z);
    const turn = Math.atan2(Math.sin(goal - m.yaw), Math.cos(goal - m.yaw));
    m.yaw += turn * (1 - Math.exp(-underLoad(PLAYER.turnResponse,CARRY_MOTION.turnResponse) * dt));
  }
  if (m.jumpBuffer > 0 && m.coyote > 0) {
    m.velocity.y = PLAYER.jumpSpeed;
    m.grounded = false;
    m.coyote = 0;
    m.jumpBuffer = 0;
  } else if (m.grounded && m.velocity.y <= 0) {
    m.velocity.y = -2; // Downward probe keeps contact and snap-to-ground stable.
  } else {
    m.velocity.y = Math.max(PLAYER.terminalSpeed, m.velocity.y + (input.releaseGravity??PLAYER.gravity) * dt);
  }
  return { x: m.velocity.x * dt, y: m.velocity.y * dt, z: m.velocity.z * dt };
}

export function resolveMotion(m: Motion, actual: Vec3, desired: Vec3, grounded: boolean, dt: number) {
  const wasGrounded = m.grounded;
  m.grounded = grounded && m.velocity.y <= 0;
  if (m.grounded) {
    if (!wasGrounded) m.landing = 0.12;
    m.velocity.y = -2;
  } else if (desired.y > 0 && actual.y < desired.y - 0.001) {
    m.velocity.y = 0; // Ceiling contact cancels ascent.
  }
  // Grounded upward displacement means Rapier redirected intent up a slope or
  // step. Retain horizontal intent there: feeding the projected speed back into
  // acceleration can stall the capsule against the downward grounding probe.
  // Walls and airborne contacts still resolve hidden momentum as before.
  if (!(m.grounded && actual.y > 0.00001)) {
    m.velocity.x = approach(m.velocity.x, actual.x / dt, 100 * dt);
    m.velocity.z = approach(m.velocity.z, actual.z / dt, 100 * dt);
  }
  const speed = Math.hypot(actual.x, actual.z) / dt;
  m.state = !m.grounded ? (m.velocity.y > 0 ? 'JUMPING' : 'FALLING')
    : m.landing > 0 ? 'LANDING' : speed < 0.1 ? 'IDLE'
      : speed > PLAYER.walkSpeed + 0.2 ? 'SPRINTING' : 'WALKING';
}
