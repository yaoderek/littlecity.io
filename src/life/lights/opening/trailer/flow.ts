// A line through points that never rests at one of them (Look 08): straight from each to the next, with every corner rounded by a bell of
// `s` seconds, reckoned exactly. It has no step, no kink and no stop but where its points hold still. Pure. Owner: Look.

export type Points = readonly (readonly [number, number])[];
export interface Stop { t: number; v: readonly number[] }

/** The area under a bell's own sum, up to `x`: 0 long before 0, `x` long after it. */
function ramp(x: number, s: number): number {
  const u = x / s;
  if (u < -5) return 0;
  if (u > 5) return x;
  const a = Math.abs(u) / Math.SQRT2, k = 1 / (1 + 0.3275911 * a), e = Math.exp(-a * a);
  const q = 0.5 * e * k * (0.254829592 + k * (-0.284496736 + k * (1.421413741 + k * (-1.453152027 + k * 1.061405429))));
  return x * (u < 0 ? q : 1 - q) + s * 0.39894228 * e;
}
/** How much of each point there is at `t`: they sum to 1. */
function shares(n: number, at: (i: number) => number, t: number, s: number): number[] {
  const w = new Array<number>(n).fill(0);
  if (n === 1) return [1];
  w[0] = 1;
  for (let i = 0; i < n - 1; i++) {
    const a = at(i), b = at(i + 1), k = (ramp(t - a, s) - ramp(t - b, s)) / (b - a);
    w[i]! -= k;
    w[i + 1]! += k;
  }
  return w;
}
export function flow(p: Points, t: number, s: number): number {
  const w = shares(p.length, (i) => p[i]![0], t, s);
  let v = 0;
  for (let i = 0; i < w.length; i++) v += w[i]! * p[i]![1];
  return v;
}
export function flows(p: readonly Stop[], t: number, s: number): number[] {
  const w = shares(p.length, (i) => p[i]!.t, t, s);
  return p[0]!.v.map((_, c) => { let v = 0; for (let i = 0; i < w.length; i++) v += w[i]! * p[i]!.v[c]!; return v; });
}
/** The larger of two, with no corner where they cross (`k`: how soft). */
export const over = (a: number, b: number, k: number): number => (a + b + Math.sqrt((a - b) ** 2 + k * k)) / 2;
