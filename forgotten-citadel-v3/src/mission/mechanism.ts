export const REVEAL_SECONDS = 8;
export type ClockCode = [number, number, number];
export type Mechanism = { elapsed: number; opened: boolean };
export const freshMechanism = (solved = false): Mechanism => ({ elapsed: solved ? REVEAL_SECONDS : 0, opened: solved });
export function advanceMechanism(state: Mechanism, solved: boolean, active: boolean, reduced: boolean, dt: number): Mechanism {
  if (!solved) return state.elapsed === 0 && !state.opened ? state : freshMechanism();
  if (!active || state.opened) return state;
  const step = Number.isFinite(dt) ? Math.max(0, Math.min(dt, .05)) : 0;
  const elapsed = reduced ? REVEAL_SECONDS : Math.min(REVEAL_SECONDS, state.elapsed + step);
  return { elapsed, opened: elapsed >= REVEAL_SECONDS };
}
const smooth = (t: number) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
export const CRANK_SECONDS = 1.15;
export function crankAngle(elapsed:number,accepted:boolean){
  const t=Math.min(1,Math.max(0,elapsed/CRANK_SECONDS));
  return accepted?-Math.PI*2*smooth((t-.08)/.84):-.36*Math.sin(Math.PI*t);
}

export function mechanismPose(time: number) {
  const t = Math.max(0, Math.min(REVEAL_SECONDS, time));
  return { lift: 3.1 * smooth((t - 2.4) / 4.4), gear: Math.min(t, 7.4) * 1.7,
    bell: t > 2 ? Math.sin((t - 2) * 8) * Math.exp(-(t - 2) * 1.1) * .22 : 0,
    dust: t > 1.2 && t < 3.6 ? Math.sin((t - 1.2) / 2.4 * Math.PI) : 0 };
}
