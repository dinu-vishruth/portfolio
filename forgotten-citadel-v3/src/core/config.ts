export const FIXED_STEP = 1 / 60;
export const PLAYER = {
  radius: 0.32,
  halfHeight: 0.56,
  skin: 0.025,
  walkSpeed: 3.95,
  sprintSpeed: 6.2,
  acceleration: 36,
  braking: 40,
  turnResponse: 26,
  airAcceleration: 6,
  gravity: -24,
  jumpSpeed: 8,
  terminalSpeed: -28,
  coyoteTime: 0.1,
  jumpBuffer: 0.12,
  killHeight: -9,
} as const;

// A two-handed load stays slower than free movement without making a long
// return trip or a direction change feel unresponsive. These are motor tuning
// values; the prop is still driven by authored contacts, not simulated mass.
export const CARRY_MOTION = { load:42, speed:2.5, acceleration:16, braking:23, turnResponse:14 } as const;

export const GROUNDED_CENTER_HEIGHT = PLAYER.halfHeight + PLAYER.radius + PLAYER.skin;

export const FIRST_PERSON = { eyeOffset: .745, fov: 72, sensitivity: .0022, minPitch: -1.25, maxPitch: 1.25 } as const;

export type ViewMode = 'THIRD_PERSON' | 'FIRST_PERSON';
export const THIRD_PERSON = { fov:60, sensitivity:.0022, minPitch:-.45, maxPitch:1.1,
  distance:3.3, minDistance:1.45, maxDistance:5.5, shoulder:.32, pivotHeight:.48, radius:.24 } as const;

export const CAMERA = {
  initialYaw: 0,
  initialPitch: 0.26,
  minPitch: -0.2,
  maxPitch: 1.05,
  sensitivity: 0.004,
  minDistance: 2.2,
  maxDistance: 8,
  initialDistance: 5.2,
  radius: 0.24,
  clearance: 0.07,
} as const;

export type Vec3 = { x: number; y: number; z: number };
export type MovementState = 'IDLE' | 'WALKING' | 'SPRINTING' | 'JUMPING' | 'FALLING' | 'LANDING' | 'CLIMBING' | 'SWINGING';

export const QUALITY = {
  LOW: { dpr: 1, shadows: false, shadowSize: 512 },
  MEDIUM: { dpr: 1.5, shadows: true, shadowSize: 1024 },
  HIGH: { dpr: 2, shadows: true, shadowSize: 2048 },
} as const;
