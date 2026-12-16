import { Color, Vector3 } from 'three';

export const LIGHT_PALETTE = {
  day: { fog: '#b1ced0', zenith: '#357fa6', sun: '#ffe6cc', sky: '#b4dbfa', ground: '#89918c', cloudLight: '#fff1df', cloudShade: '#8298ab' },
  dusk: { fog: '#bd9186', zenith: '#555c88', sun: '#ffb07c', sky: '#b2b7cf', ground: '#675248', cloudLight: '#ffb780', cloudShade: '#6d657e' },
} as const;

export function advanceDusk(dusk: number, summit: boolean, reduced: boolean, dt: number): number {
  const target = summit ? 1 : 0;
  if (reduced) return target;
  const step = Number.isFinite(dt) ? Math.max(0, Math.min(.05, dt)) : 0;
  return dusk + (target - dusk) * (1 - Math.exp(-step * 2));
}

export function sunDirection(dusk: number, result = new Vector3()): Vector3 {
  const t = Math.max(0, Math.min(1, dusk)), azimuth = .92 - 2.32 * t;
  return result.set(Math.sin(azimuth), .6 - .43 * t, Math.cos(azimuth)).normalize();
}

export function lightingColor(key: keyof typeof LIGHT_PALETTE.day, dusk: number, result = new Color()): Color {
  return result.set(LIGHT_PALETTE.day[key]).lerp(new Color(LIGHT_PALETTE.dusk[key]), dusk);
}
