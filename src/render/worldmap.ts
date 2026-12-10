// The one world's flat map (The Lights, design section 13): drawn far enough back, the world gives way to a
// flat drawn chart, seen straight down and north up. Pure: the picture is worked out here as bytes (tested in
// Node); ./worldmap-pass.ts lays it over the page.
//
//   clear land and sea   in colour: grass, sand along the shore, hills a shade deeper, the sea washed blue,
//                        coasts inked
//   seen                 in pencil on parchment: the coast in graphite, land hatched lightly
//   unknown              parchment under soft cloud, nothing of what is under it (left open here: alpha 0;
//                        the pass draws it, the same inside the world and past its edge)
//   marks                home, each great light and the far goal: drawn by the pass (chartMarks)
//
// The three states blend over the mist's own soft field (./mist.ts), so the chart's edges are the mist's.

import { mistField } from './mist';

/** Pixels of the chart a column. */
export const MAP_SCALE = 4;

type RGB = readonly [number, number, number];
const hex = (h: string): RGB => {
  const n = Number.parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const PARCH = hex('#efe4cc');
const CLOUD = hex('#d9d3c6');
/** The unknown's parchment and cloud (the pass draws it, worldmap-pass.ts). */
export const MAP_PARCH = PARCH, MAP_CLOUD = CLOUD;
const GRAPHITE = hex('#6d6a66');
const INK = hex('#3b3631');
const SEA = hex('#a7d1f0');
const SEA_DEEP = hex('#8fc0e6');
const GRASS = hex('#b9dc94');
const HILL = hex('#a3cf80');
const SAND = hex('#f0e2b6');

const mix = (a: RGB, b: RGB, t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Value noise on a lattice, seeded: smooth, 0 to 1. */
function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const s = (v: number): number => v * v * (3 - 2 * v);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy);
}

export interface WorldMapInput {
  size: number;
  /** Ground height a column (0 the sea), row-major. */
  height: ArrayLike<number>;
  /** The mist's mask: 0 unknown, 1 seen, 2 clear. */
  bytes: Uint8Array;
  /** The player's lights (columns); the landing's fire has id 'fire'. Marked by the pass (chartMarks). */
  lights?: readonly { x: number; z: number; great?: boolean; id?: string }[];
  /** The Great Lighthouse's column, hinted on the chart. */
  goal?: { x: number; z: number };
}

/** A mark on the chart (drawn by the pass at a size in pixels): home, a great light, the far goal. */
export interface ChartMark {
  x: number;
  z: number;
  kind: 'home' | 'great' | 'goal';
}
export const MAX_MARKS = 16;

/** The marks: home (the landing's fire), each other great light, and the goal, at most MAX_MARKS. */
export function chartMarks(input: Pick<WorldMapInput, 'lights' | 'goal'>): ChartMark[] {
  const out: ChartMark[] = [];
  for (const l of input.lights ?? []) {
    if (l.id === 'fire') out.unshift({ x: l.x + 0.5, z: l.z + 0.5, kind: 'home' });
    else if (l.great) out.push({ x: l.x + 0.5, z: l.z + 0.5, kind: 'great' });
  }
  if (input.goal) out.push({ x: input.goal.x + 0.5, z: input.goal.z + 0.5, kind: 'goal' });
  // (Home and the goal are kept whatever else is dropped.)
  if (out.length > MAX_MARKS) return [...out.slice(0, MAX_MARKS - 1), out[out.length - 1]!];
  return out;
}

/**
 * Where the compass rose sits: in the corner of the world farthest from both the landing and the goal
 * (on open, unknown sea, out of the story's way), as [x, z, radius] in columns.
 */
export function roseAt(size: number, marks: readonly ChartMark[]): [number, number, number] {
  const r = Math.max(8, size * 0.055), m = r * 1.9;
  const corners: [number, number][] = [[m, m], [size - m, m], [m, size - m], [size - m, size - m]];
  const keep = marks.filter((k) => k.kind !== 'great');
  let best = corners[3]!, far = -1;
  for (const c of corners) {
    const d = keep.length ? Math.min(...keep.map((k) => Math.hypot(k.x - c[0], k.z - c[1]))) : 0;
    if (d > far) {
      far = d;
      best = c;
    }
  }
  return [best[0], best[1], r];
}

/**
 * Paints the chart a few rows at a time (so it is ready before it is asked for, art-0 fix 11, and never
 * costs one frame much): RGBA, (size × MAP_SCALE) a side, row-major from the north-west corner.
 */
export function chartPainter(input: WorldMapInput): { readonly out: Uint8ClampedArray; step(rows: number): boolean } {
  const { size, height, bytes } = input;
  const S = MAP_SCALE, W = size * S;
  const field = mistField(size, bytes);
  const out = new Uint8ClampedArray(W * W * 4);
  // Land (1) or sea (0) a column, and the field's clear and seen as 0 to 1.
  const land = new Float32Array(size * size), clearF = new Float32Array(size * size), seenF = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    land[i] = height[i]! > 0 ? 1 : 0;
    clearF[i] = field[i * 4]! / 255;
    seenF[i] = field[i * 4 + 1]! / 255;
  }
  const l = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? 0 : land[x + z * size]!);
  const sm = (t: number): number => t * t * (3 - 2 * t);
  /** Land (1) or sea (0) smoothed between column middles. */
  const landAt = (x: number, z: number): number => {
    const fx = x - 0.5, fz = z - 0.5, x0 = Math.floor(fx), z0 = Math.floor(fz), tx = sm(fx - x0), tz = sm(fz - z0);
    const a00 = l(x0, z0), a10 = l(x0 + 1, z0), a01 = l(x0, z0 + 1), a11 = l(x0 + 1, z0 + 1);
    const a = a00 + (a10 - a00) * tx, b = a01 + (a11 - a01) * tx;
    return a + (b - a) * tz;
  };
  /** A field (clear or seen) at a point (columns), bilinear. */
  const fieldAt = (f: Float32Array, x: number, z: number): number => {
    const fx = Math.min(size - 1, Math.max(0, x - 0.5)), fz = Math.min(size - 1, Math.max(0, z - 0.5));
    const x0 = Math.floor(fx), z0 = Math.floor(fz), x1 = Math.min(size - 1, x0 + 1), z1 = Math.min(size - 1, z0 + 1);
    const tx = fx - x0, tz = fz - z0;
    return (f[x0 + z0 * size]! * (1 - tx) + f[x1 + z0 * size]! * tx) * (1 - tz) + (f[x0 + z1 * size]! * (1 - tx) + f[x1 + z1 * size]! * tx) * tz;
  };
  const pencilBase = mix(PARCH, CLOUD, 0.25);
  let row = 0;
  return {
    out,
    step(rows) {
      const end = Math.min(W, row + rows);
      for (let py = row; py < end; py++) {
        for (let px = 0; px < W; px++) {
          const x = (px + 0.5) / S, z = (py + 0.5) / S;
          const o = (py * W + px) * 4;
          const clear = fieldAt(clearF, x, z), seen = fieldAt(seenF, x, z);
          const a = Math.max(clear, seen);
          if (a <= 0) {
            out[o + 3] = 0;
            continue;
          }
          const here = height[Math.floor(x) + Math.floor(z) * size]!;
          // The coast follows the land smoothed between column middles (no stair of square columns): land
          // where that is over a half, the coast inked along the half.
          const v = landAt(x, z);
          const isLand = v > 0.5;
          const gx = landAt(x + 0.5 / S, z) - landAt(x - 0.5 / S, z), gz = landAt(x, z + 0.5 / S) - landAt(x, z - 0.5 / S);
          // (Distance to the half-way line in pixels: the coast an even line about a pixel and a half wide.)
          const coast = Math.abs(v - 0.5) / Math.max(1e-3, Math.hypot(gx, gz)) < 0.8;
          const shore = isLand && v < 0.85;
          // In colour.
          let colour: [number, number, number];
          if (isLand) colour = shore ? mix(SAND, GRASS, 0.15) : mix(GRASS, HILL, Math.min(1, Math.max(0, here - 1) / 4));
          else colour = mix(SEA, SEA_DEEP, noise(x * 0.06, z * 0.06) * 0.6);
          if (coast) colour = mix(colour, INK, 0.75);
          // In pencil: parchment, the land hatched lightly, the coast in graphite.
          let pencil: [number, number, number] = [pencilBase[0], pencilBase[1], pencilBase[2]];
          if (isLand && (px + py) % 5 === 0) pencil = mix(pencil, GRAPHITE, 0.35);
          if (coast) pencil = mix(pencil, GRAPHITE, 0.7);
          // Unknown: left open (alpha 0); the pass draws it, the same past the edge.
          const c = mix(pencil, colour, clear);
          out[o] = c[0];
          out[o + 1] = c[1];
          out[o + 2] = c[2];
          out[o + 3] = Math.round(a * 255);
        }
      }
      row = end;
      return row >= W;
    },
  };
}

/** The chart as RGBA bytes, (size × MAP_SCALE) a side, row-major from the north-west corner, all at once. */
export function worldMapPixels(input: WorldMapInput): Uint8ClampedArray {
  const p = chartPainter(input);
  p.step(input.size * MAP_SCALE);
  return p.out;
}
