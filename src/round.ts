/**
 * Rounds to this many decimals, and a half goes away from zero: 0.125 gives
 * 0.13 and -0.125 gives -0.13. A tiny extra, in proportion to the value, makes
 * up for the error of floating point, where `1.005 * 100` is `100.49999999999999`
 * and would round down. Never gives `-0`.
 *
 * @example
 * roundHalfAway(1.005, 2); // 1.01
 */
export function roundHalfAway(value: number, decimals: number): number {
  if (!Number.isFinite(value)) {
    return value;
  }

  const factor = 10 ** decimals;
  const rounded = Math.round(Math.abs(value) * factor * (1 + Number.EPSILON)) / factor;

  return value < 0 && rounded !== 0 ? -rounded : rounded;
}
