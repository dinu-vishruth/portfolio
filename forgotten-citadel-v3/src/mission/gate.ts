// Transient presentation state: only the solved fact is persisted. A restored
// solve starts fully open; a new solve waits for active exploration to animate.
export const GATE_OPEN_ANGLE = -Math.PI / 2;

export function advanceGate(angle: number, solved: boolean, active: boolean, reduced: boolean, dt: number): number {
  if (!solved) return 0;
  if (!active) return angle;
  if (reduced) return GATE_OPEN_ANGLE;
  const step = Number.isFinite(dt) ? Math.max(0, Math.min(dt, .05)) : 0;
  const next = angle + (GATE_OPEN_ANGLE - angle) * (1 - Math.exp(-step * 7));
  return Math.abs(next - GATE_OPEN_ANGLE) < .005 ? GATE_OPEN_ANGLE : next;
}

// Keep the passage blocked throughout the swing, until the leaf is perpendicular
// to the entrance. Visual rotation and collision use this same angle.
export function gatePassable(angle: number): boolean {
  return angle === GATE_OPEN_ANGLE;
}
