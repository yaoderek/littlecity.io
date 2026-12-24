// (Fighting 27b) The light going down round something dreadful: the day's own light, and every colour under it, drawn
// toward a dark storm dusk while lanterns, fire and lit windows burn on in it. Told once a frame by whoever brings it (the
// Harpooners: src/life/lights/fighting/harpooners/dread.ts); nothing told, nothing changed. Free build never tells it.
// Pure but for what was told, so it is unit-tested without a renderer.

import type { Grade, Rgb } from './grade';

/** What the light goes down to (sRGB, as a grade's): slate on what faces the sky, plum on what turns away. */
const DARK = {
  tint: [0.43, 0.42, 0.56] as Rgb,
  shade: [0.27, 0.22, 0.38] as Rgb,
  contrast: 1.75,
  sea: 0.62,
  lift: [0.035, 0.025, 0.05] as Rgb,
  ink: [0.07, 0.05, 0.11] as Rgb,
  sat: 0.86,
  cast: 0.12,
  glow: 0.92,
};

let told = 0;
/** (Fighting 30) Each who brings it, how far: the darkest of them holds. */
const by = new Map<string, number>();

/** How far the light is down: 0 the day as it is, to 1. `who` brings it. */
export function setGloom(k: number, who = 'harpooners'): void {
  if (k > 0) by.set(who, Math.min(1, k));
  else by.delete(who);
  told = 0;
  for (const v of by.values()) told = Math.max(told, v);
}
export const gloom = (): number => told;

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** (Never lighter than it was: at night the dark is the night's own, a little deeper.) */
const down = (a: Rgb, b: Rgb, k: number): Rgb => [0, 1, 2].map((i) => lerp(a[i]!, Math.min(a[i]! * 0.88, b[i]!), k)) as Rgb;

/** The grade with the light gone down by `k`. The same object back when none is. */
export function gloomGrade(g: Grade, k: number): Grade {
  if (k <= 0) return g;
  return {
    ...g,
    tint: down(g.tint, DARK.tint, k),
    shade: down(g.shade, DARK.shade, k),
    contrast: Math.max(g.contrast, lerp(g.contrast, DARK.contrast, k)),
    sea: lerp(g.sea, Math.min(g.sea, DARK.sea), k),
    lift: [0, 1, 2].map((i) => lerp(g.lift[i]!, DARK.lift[i]!, k)) as Rgb,
    ink: [0, 1, 2].map((i) => lerp(g.ink[i]!, Math.min(g.ink[i]!, DARK.ink[i]!), k)) as Rgb,
    sat: lerp(g.sat, DARK.sat, k),
    cast: lerp(g.cast, Math.min(g.cast, DARK.cast), k),
    glow: Math.max(g.glow, DARK.glow * k),
  };
}
