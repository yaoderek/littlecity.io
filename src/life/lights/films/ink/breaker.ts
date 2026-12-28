// The great wave as it comes to land and dies (Look 13): one section, foot to lip to back, through its whole life, so that it is never
// changed for another drawing: hollow, its lip thrown; the lip falling; broken, white water rolling over itself; run out low. Along its
// crest it is not all of one age: near the eye it is younger and lower, beyond her it has broken already. Pure. Owner: Look.

import { clamp, lerp, smooth } from './maths';

/** Fourteen points each: how far out, how high. `back` begins where `face` ends, at the lip. */
export interface Section { face: number[][]; back: number[][] }
type Points = readonly (readonly [number, number])[];

/** It peaks: steep before, long behind, its lip not yet thrown. */
const PEAK: readonly [Points, Points] = [
  [[1.9, 0], [1.35, 0.02], [0.97, 0.065], [0.7, 0.15], [0.52, 0.26], [0.4, 0.38], [0.33, 0.51], [0.285, 0.63], [0.26, 0.74], [0.24, 0.83], [0.225, 0.9], [0.205, 0.955], [0.18, 0.985], [0.14, 1]],
  [[0.14, 1], [0.07, 0.995], [-0.03, 0.97], [-0.16, 0.92], [-0.32, 0.85], [-0.5, 0.765], [-0.72, 0.66], [-0.97, 0.55], [-1.25, 0.43], [-1.57, 0.31], [-1.95, 0.2], [-2.45, 0.1], [-3, 0.02], [-3.8, -0.04]],
];
/** The lip goes over. */
const THROWN: readonly [Points, Points] = [
  [[1.9, 0], [1.3, 0.015], [0.87, 0.06], [0.56, 0.15], [0.34, 0.29], [0.2, 0.46], [0.17, 0.64], [0.21, 0.8], [0.32, 0.92], [0.48, 0.985], [0.62, 0.97], [0.71, 0.91], [0.76, 0.83], [0.77, 0.75]],
  [[0.77, 0.75], [0.83, 0.83], [0.81, 0.93], [0.7, 1.02], [0.5, 1.06], [0.24, 1.03], [-0.05, 0.94], [-0.37, 0.81], [-0.73, 0.64], [-1.15, 0.45], [-1.67, 0.27], [-2.3, 0.12], [-3, 0.02], [-3.8, -0.04]],
];
const HOLLOW: readonly [Points, Points] = [
  [[1.9, 0], [1.25, 0.012], [0.8, 0.05], [0.46, 0.135], [0.22, 0.27], [0.09, 0.44], [0.08, 0.61], [0.18, 0.77], [0.38, 0.895], [0.64, 0.955], [0.88, 0.94], [1.07, 0.86], [1.19, 0.75], [1.25, 0.63]],
  [[1.25, 0.63], [1.32, 0.75], [1.25, 0.91], [1.05, 1.03], [0.78, 1.09], [0.46, 1.08], [0.12, 0.99], [-0.25, 0.84], [-0.65, 0.65], [-1.1, 0.45], [-1.65, 0.26], [-2.3, 0.11], [-3, 0.02], [-3.8, -0.04]],
];
/** The lip comes down in front of it, thick and heavy. */
const FALLS: readonly [Points, Points] = [
  [[2.3, 0], [1.6, 0.01], [1.05, 0.04], [0.62, 0.11], [0.34, 0.23], [0.22, 0.38], [0.24, 0.54], [0.38, 0.67], [0.6, 0.74], [0.84, 0.73], [1.04, 0.62], [1.18, 0.45], [1.26, 0.24], [1.3, 0.03]],
  [[1.3, 0.03], [1.48, 0.2], [1.5, 0.44], [1.38, 0.66], [1.14, 0.84], [0.82, 0.94], [0.42, 0.96], [-0.02, 0.89], [-0.52, 0.73], [-1.05, 0.52], [-1.65, 0.32], [-2.35, 0.15], [-3.1, 0.03], [-3.9, -0.04]],
];
/** Broken: a front of white water in steps, low before, high behind. */
const BROKE: readonly [Points, Points] = [
  [[2.98, 0], [2.88, 0.07], [2.7, 0.145], [2.46, 0.205], [2.17, 0.25], [1.88, 0.3], [1.66, 0.39], [1.52, 0.52], [1.32, 0.62], [1.05, 0.67], [0.8, 0.73], [0.6, 0.86], [0.34, 0.97], [0, 1]],
  [[0, 1], [-0.3, 0.98], [-0.6, 0.92], [-0.9, 0.83], [-1.2, 0.73], [-1.5, 0.62], [-1.8, 0.51], [-2.1, 0.4], [-2.4, 0.3], [-2.7, 0.21], [-3, 0.13], [-3.35, 0.07], [-3.7, 0.02], [-4.1, -0.05]],
];
/** Run out: a long low back behind a lip of foam. */
const RUN: readonly [Points, Points] = [
  [[2.78, 0], [2.92, 0.13], [2.98, 0.27], [2.9, 0.4], [2.7, 0.5], [2.42, 0.58], [2.1, 0.65], [1.68, 0.77], [1.4, 0.8], [1.12, 0.84], [0.84, 0.88], [0.56, 0.92], [0.28, 0.96], [0, 0.97]],
  [[0, 0.97], [-0.3, 0.95], [-0.6, 0.9], [-0.9, 0.83], [-1.2, 0.75], [-1.5, 0.66], [-1.8, 0.57], [-2.1, 0.47], [-2.4, 0.37], [-2.7, 0.27], [-3, 0.18], [-3.35, 0.1], [-3.7, 0.03], [-4.1, -0.05]],
];
const LIFE = [HOLLOW, FALLS, BROKE, RUN] as const, YOUNG = [PEAK, THROWN, HOLLOW] as const;

/** The section at `k` of its life (-1 at its peak, 0 hollow, 1 fallen, 2 broken, 3 run out), `tall` of the whole height. */
export function sectionAt(k: number, tall = 1): Section {
  const young = k < 0, life = young ? YOUNG : LIFE, c = young ? clamp(k * 2 + 2, 0, 1.999) : clamp(k, 0, 2.999), i = Math.floor(c), f = c - i, u = !young && i === 0 ? f ** 1.6 : f, a = life[i]!, b = life[i + 1]!;
  const mix = (n: 0 | 1): number[][] => a[n].map((p, j) => [lerp(p[0], b[n][j]![0], u) * lerp(1, tall, 0.4), lerp(p[1], b[n][j]![1], u) * tall]);
  // (The lip falls as what is thrown falls: out, then down.)
  return { face: mix(0), back: mix(1) };
}
export const mixSection = (a: Section, b: Section, k: number): Section => ({ face: a.face.map((p, i) => [lerp(p[0]!, b.face[i]![0]!, k), lerp(p[1]!, b.face[i]![1]!, k)]), back: a.back.map((p, i) => [lerp(p[0]!, b.back[i]![0]!, k), lerp(p[1]!, b.back[i]![1]!, k)]) });

/** The three ages of it along its crest: toward the eye, at her, beyond her; where that is (from the wall's middle) and how far each way it takes to change; how far out it reaches for its height. */
export interface Ages { at: readonly [Section, Section, Section]; age: readonly [number, number, number]; x: number; near: number; far: number; long: number; lobes: number; between: readonly [number, number, number] }
/** How much of the first and of the last of the three there is at `x` (from the wall's middle). (./glsl.ts WALL_SUM says the same.) */
export const agesAt = (a: Ages, x: number): [number, number] => [smooth(0, a.near, a.x - x), smooth(0, a.far, x - a.x)];
/** The torn front of what has broken: how much further out it is at `x`. */
export const lobeAt = (x: number, run: number): number => 0.5 * Math.sin(x * 0.41 + run * 0.5) + 0.3 * Math.sin(x * 0.93 - run * 0.8 + 1.7) + 0.2 * Math.sin(x * 1.9 + run + 0.6);
/** How ragged what has broken stands along itself: of its height, more or less at `x`. */
export const humpAt = (x: number, run: number): number => 0.55 * Math.sin(x * 0.67 + run * 0.8 + 0.4) + 0.3 * Math.sin(x * 1.43 - run * 1.2 + 2.1) + 0.15 * Math.sin(x * 2.9 + run * 1.7);
/** What of its height the land on either side leaves it. */
export const letBy = (a: Ages, x: number): number => 1 - a.between[2] * 0.97 * Math.max(smooth(a.between[1], a.between[1] + 9, x), smooth(a.between[0], a.between[0] - 9, x));
