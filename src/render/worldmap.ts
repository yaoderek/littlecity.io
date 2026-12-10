// The one world's flat map (The Lights, design section 13): drawn far enough back, the world gives way to a
// flat drawn chart, seen straight down and north up. Pure: the picture is worked out here as bytes (tested in
// Node); ./worldmap-pass.ts lays it over the page.
//
//   clear land and sea   in colour: grass, sand along the shore, hills a shade deeper, the sea washed blue,
//                        coasts inked
//   seen                 in pencil on parchment: the coast in graphite, land hatched lightly
//   unknown              parchment under soft cloud, nothing of what is under it (left open here: alpha 0;
//                        the pass draws it, the same inside the world and past its edge)
//   the player's lights  a small warm sun at each (lit lamps on the chart)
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
const LAMP = hex('#e8a33a');
const LAMP_RIM = hex('#b5482f');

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
  /** The player's lights (columns). */
  lights?: readonly { x: number; z: number; great?: boolean }[];
}

/** The chart as RGBA bytes, (size × MAP_SCALE) a side, row-major from the north-west corner. */
export function worldMapPixels(input: WorldMapInput): Uint8ClampedArray {
  const { size, height, bytes } = input;
  const S = MAP_SCALE, W = size * S;
  const field = mistField(size, bytes);
  const out = new Uint8ClampedArray(W * W * 4);
  const h = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? 0 : height[x + z * size]!);
  /** Land (1) or sea (0) smoothed between column middles. */
  const landAt = (x: number, z: number): number => {
    const fx = x - 0.5, fz = z - 0.5, x0 = Math.floor(fx), z0 = Math.floor(fz), tx = fx - x0, tz = fz - z0;
    const l = (xx: number, zz: number): number => (h(xx, zz) > 0 ? 1 : 0);
    const s = (t: number): number => t * t * (3 - 2 * t);
    const a = l(x0, z0) + (l(x0 + 1, z0) - l(x0, z0)) * s(tx), b = l(x0, z0 + 1) + (l(x0 + 1, z0 + 1) - l(x0, z0 + 1)) * s(tx);
    return a + (b - a) * s(tz);
  };
  /** The field at a point (columns), bilinear: [clear, seen]. */
  const at = (x: number, z: number): [number, number] => {
    const fx = Math.min(size - 1, Math.max(0, x - 0.5)), fz = Math.min(size - 1, Math.max(0, z - 0.5));
    const x0 = Math.floor(fx), z0 = Math.floor(fz), x1 = Math.min(size - 1, x0 + 1), z1 = Math.min(size - 1, z0 + 1);
    const tx = fx - x0, tz = fz - z0;
    const r = (c: number): number => {
      const v = (xx: number, zz: number): number => field[(zz * size + xx) * 4 + c]! / 255;
      return (v(x0, z0) * (1 - tx) + v(x1, z0) * tx) * (1 - tz) + (v(x0, z1) * (1 - tx) + v(x1, z1) * tx) * tz;
    };
    return [r(0), r(1)];
  };
  for (let py = 0; py < W; py++) {
    for (let px = 0; px < W; px++) {
      const x = (px + 0.5) / S, z = (py + 0.5) / S;
      const cx = Math.floor(x), cz = Math.floor(z);
      const here = h(cx, cz);
      // The coast follows the land smoothed between column middles (no stair of square columns): land
      // where that is over a half, the coast inked along the half.
      const v = landAt(x, z);
      const land = v > 0.5;
      const gx = landAt(x + 0.5 / S, z) - landAt(x - 0.5 / S, z), gz = landAt(x, z + 0.5 / S) - landAt(x, z - 0.5 / S);
      // (Distance to the half-way line in pixels: the coast an even line about a pixel and a half wide.)
      const coast = Math.abs(v - 0.5) / Math.max(1e-3, Math.hypot(gx, gz)) < 0.8;
      const shore = land && v < 0.85;
      // In colour.
      let colour: [number, number, number];
      if (land) colour = shore ? mix(SAND, GRASS, 0.15) : mix(GRASS, HILL, Math.min(1, Math.max(0, here - 1) / 4));
      else colour = mix(SEA, SEA_DEEP, noise(x * 0.06, z * 0.06) * 0.6);
      if (coast) colour = mix(colour, INK, 0.75);
      // In pencil: parchment, the land hatched lightly, the coast in graphite.
      let pencil = mix(PARCH, CLOUD, 0.25);
      if (land && (px + py) % 5 === 0) pencil = mix(pencil, GRAPHITE, 0.35);
      if (coast) pencil = mix(pencil, GRAPHITE, 0.7);
      // Unknown: left open (alpha 0); the pass lays parchment under cloud there, the same past the edge.
      const [clear, seen] = at(x, z);
      const c = mix(pencil, colour, clear);
      const o = (py * W + px) * 4;
      out[o] = c[0];
      out[o + 1] = c[1];
      out[o + 2] = c[2];
      out[o + 3] = Math.round(Math.max(clear, seen) * 255);
    }
  }
  // The lights: a small warm sun with a red rim, bigger for a great light.
  for (const l of input.lights ?? []) {
    const r = (l.great ? 2.6 : 1.4) * S;
    const cx = l.x * S, cz = l.z * S;
    for (let py = Math.floor(cz - r * 2); py <= cz + r * 2; py++) {
      for (let px = Math.floor(cx - r * 2); px <= cx + r * 2; px++) {
        if (px < 0 || py < 0 || px >= W || py >= W) continue;
        const d = Math.hypot(px + 0.5 - cx, py + 0.5 - cz);
        const a = Math.atan2(py + 0.5 - cz, px + 0.5 - cx);
        const ray = l.great && d > r * 1.15 && d < r * 1.8 && Math.abs(((a / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) > 0.38;
        const o = (py * W + px) * 4;
        let c: [number, number, number] | null = null;
        if (d < r * 0.82) c = mix(LAMP, [255, 236, 170], 1 - d / r);
        else if (d < r) c = [...LAMP_RIM];
        else if (ray) c = [...LAMP];
        if (c) {
          out[o] = c[0];
          out[o + 1] = c[1];
          out[o + 2] = c[2];
          out[o + 3] = 255;
        }
      }
    }
  }
  return out;
}
