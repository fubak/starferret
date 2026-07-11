export interface WingPerformance {
  handling: number;
  barrelOffsets: number[];
  rapidDamageMultiplier: number;
}

const clampIntegrity = (value: number): number => Math.max(0, Math.min(100, value));

/** Mechanical consequences shared by flight and weapon code. */
export function getWingPerformance(leftWing: number, rightWing: number): WingPerformance {
  const left = clampIntegrity(leftWing);
  const right = clampIntegrity(rightWing);
  const worseWing = Math.min(left, right);
  const leftAlive = left > 0;
  const rightAlive = right > 0;
  const barrelOffsets = leftAlive && rightAlive
    ? [-28, 28]
    : leftAlive
      ? [-28]
      : rightAlive
        ? [28]
        : [0]; // Emergency center emitter prevents a double-break soft lock.
  return {
    handling: 0.55 + 0.45 * (worseWing / 100),
    barrelOffsets,
    rapidDamageMultiplier: leftAlive && rightAlive ? 1 : leftAlive || rightAlive ? 0.62 : 0.4,
  };
}

export function wingJustBroke(previous: number, current: number): boolean {
  return previous > 0 && current <= 0;
}
