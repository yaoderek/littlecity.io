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

/** (Slice 08) A storm's: the same dark, blue-grey, no plum in it; and its cloud (lit, shaded, its rim). */
const SLATE = { tint: [0.37, 0.43, 0.53] as Rgb, shade: [0.2, 0.24, 0.33] as Rgb, lift: [0.025, 0.035, 0.05] as Rgb, ink: [0.05, 0.065, 0.1] as Rgb, sat: 0.72, cast: 0 };
export const SLATE_CLOUD = { lit: [0.5, 0.56, 0.65] as Rgb, shade: [0.33, 0.38, 0.47] as Rgb, rim: [0.55, 0.6, 0.68] as Rgb };

let told = 0, slate = 0, cloud = 0;
/** (Fighting 30) Each who brings it, how far: the darkest of them holds. */
const by = new Map<string, { k: number; slate: boolean; cloud: number }>();

/** How far the light is down: 0 the day as it is, to 1. `who` brings it; `storm`: slate blue-grey, as
 * under a storm; `over`: how far its cloud and its water's colour have come (lightning lights them, never sends them away). */
export function setGloom(k: number, who = 'harpooners', storm = false, over = k): void {
  if (k > 0) by.set(who, { k: Math.min(1, k), slate: storm, cloud: storm ? Math.min(1, over) : 0 });
  else by.delete(who);
  told = 0;
  let blue = 0;
  cloud = 0;
  for (const v of by.values()) {
    told = Math.max(told, v.k);
    cloud = Math.max(cloud, v.cloud);
    if (v.slate) blue = Math.max(blue, v.k);
  }
  slate = told > 0 ? blue / told : 0;
}
let doused = 0;
/** (Fighting 50) Her own lamps go out with it (0 burning to 1 out): the Angler's dark. */
export function douseLamps(k: number): void {
  doused = Math.min(1, Math.max(0, k));
}
export const lampsOut = (): number => doused;
/** How far a storm's cloud has come (0 to 1). */
export const stormCloud = (): number => cloud;
/** The sea under it, as the mist's veil lies on it (render/mist.ts mistTone). */
export const SLATE_SEA: Rgb = [0.42, 0.53, 0.74];
export const gloom = (): number => told;

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** (Never lighter than it was: at night the dark is the night's own, a little deeper.) */
const down = (a: Rgb, b: Rgb, k: number): Rgb => [0, 1, 2].map((i) => lerp(a[i]!, Math.min(a[i]! * 0.88, b[i]!), k)) as Rgb;

const lum = (c: Rgb): number => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
/** A storm's colour in the light of `a`: its own hue at any hour (a dusk's plum never gets into it), no lighter than `a` was. */
export const slateIn = (a: Rgb, b: Rgb): Rgb => {
  const k = Math.min(1, (lum(a) * 0.88) / lum(b));
  return [b[0] * k, b[1] * k, b[2] * k];
};
const both = (a: Rgb, dark: Rgb, blue: Rgb, storm: number, k: number): Rgb => {
  const d = down(a, dark, 1), s = slateIn(a, blue);
  return [0, 1, 2].map((i) => lerp(a[i]!, lerp(d[i]!, s[i]!, storm), k)) as Rgb;
};

/** The grade with the light gone down by `k`. The same object back when none is. */
export function gloomGrade(g: Grade, k: number, storm = slate): Grade {
  if (k <= 0) return g;
  const to = (a: Rgb, b: Rgb): Rgb => [0, 1, 2].map((i) => lerp(a[i]!, b[i]!, storm)) as Rgb, lift = to(DARK.lift, SLATE.lift), ink = to(DARK.ink, SLATE.ink);
  return {
    ...g,
    tint: both(g.tint, DARK.tint, SLATE.tint, storm, k),
    shade: both(g.shade, DARK.shade, SLATE.shade, storm, k),
    contrast: Math.max(g.contrast, lerp(g.contrast, DARK.contrast, k)),
    sea: lerp(g.sea, Math.min(g.sea, DARK.sea), k),
    lift: [0, 1, 2].map((i) => lerp(g.lift[i]!, lift[i]!, k)) as Rgb,
    ink: [0, 1, 2].map((i) => lerp(g.ink[i]!, Math.min(g.ink[i]!, ink[i]!), k)) as Rgb,
    sat: lerp(g.sat, lerp(DARK.sat, SLATE.sat, storm), k),
    // (No sun under a storm, nor in its lightning.)
    cast: lerp(lerp(g.cast, Math.min(g.cast, DARK.cast), k), SLATE.cast, storm * Math.min(1, k * 4)),
    glow: Math.max(g.glow, DARK.glow * k),
  };
}
