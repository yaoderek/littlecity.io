// The land and the shallows of the sea beyond the near sea (World 09: "the map reads as a map"). Owner: World.
//
// From above the Empire's sea is a chart of a real archipelago: island CHAINS that run in arcs (./chains.ts, set by
// hand, the way volcanic chains and drowned ridges run), each a string of islands with coasts of bays, headlands and
// spits, and round and between them SHELVES of pale shallow water, so the sea itself has shape. The same on every
// seed (the chart is hand-made: ../chart.ts); made once a page and kept.
//
// How a chain becomes land. Every column near a chain has a VALUE: the chain's strength where the column is nearest
// it (wavering along the chain, so it breaks into islands with straits between) less how far off the chain it lies
// (in the chain's half-widths), plus two sizes of noise (the bays and headlands; the coves). Above 0 is land, and how
// far above is how far inland: the ground rises a level every `rise` columns to the chain's `top`. Below 0, down to
// the chain's shelf, is shallow water (`shelf`, 0 to 255: how pale the sea is drawn there; she sails over it as over
// any water). A BANK is a chain that never breaks the water: a shoal.
//
// What it keeps clear (docs/studio/areas/world/WORLD-PLAN.md §2):
//   - the near sea (block 0,0): never touched;
//   - LANE columns either side of every block line and EDGE from the chart's edge: a district's box stays in one
//     block (src/resolve/districts.ts), and the long sails between regions stay open water. The land draws back
//     from a lane unevenly, so no coast runs along a ruled line;
//   - every wonder's box and WONDER_CLEAR round it: a wonder's own district stays its own, its light's foot and
//     her approach stay as they were.
// Then it is tidied: one-column channels and diagonal pinches filled (no boat fits them), specks and small ponds
// gone. Trees stand in groves on its grass (the world numbers them after everything else: ../empire-world.ts).
//
// Pure. No clock, no chance but the hashes here.

import { BLOCK, CHART_SIZE, EDGE, NEAR_SIZE, SLOTS, slotBox } from '../chart';
import { CHAINS, type Chain, type Ground } from './chains';

/** Raise when the land this makes changes: ../relay.ts `outerHash` folds it in, and kept Empires' outer sea is laid anew. */
export const GEOGRAPHY_VERSION = 1;

/** No land within this of a block line. */
export const LANE = 12;
/** No land within this of a wonder's box. */
export const WONDER_CLEAR = 5;

const WATER = 0, SAND = 1, GRASS = 2, ROCK = 3;

export interface Geography {
  size: number;
  /** The land's height (0 the sea) and top material (MAT), row-major; all sea in the near sea. */
  height: Uint8Array;
  material: Uint8Array;
  /** How shallow the water is (0 deep, 255 a shoal just under the surface), row-major. */
  shelf: Uint8Array;
  /** The columns a tree stands on, ascending. */
  trees: Int32Array;
}

// --- noise -----------------------------------------------------------------------------------------------------------

function h2(x: number, z: number, s: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth noise, -1 to 1. */
function noise(x: number, z: number, s: number): number {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = h2(ix, iz, s), b = h2(ix + 1, iz, s), c = h2(ix, iz + 1, s), d = h2(ix + 1, iz + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
function fbm(x: number, z: number, s: number, octaves: number): number {
  let v = 0, amp = 0.5, f = 1, sum = 0;
  for (let o = 0; o < octaves; o++) {
    v += noise(x * f, z * f, s + o * 17) * amp;
    sum += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return v / sum;
}
const sm = (a: number, b: number, t: number): number => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// --- chains ----------------------------------------------------------------------------------------------------------

/** A chain's hand-set points rounded off (corners cut twice), with how far along each lies. */
function pathOf(c: Chain): { x: Float64Array; z: Float64Array; at: Float64Array } {
  let pts = c.pts.map(([x, z]) => [x, z] as [number, number]);
  for (let pass = 0; pass < 2 && pts.length > 2; pass++) {
    const out: [number, number][] = [];
    const n = pts.length;
    if (!c.ring) out.push(pts[0]!);
    for (let i = 0; i < (c.ring ? n : n - 1); i++) {
      const p = pts[i]!, q = pts[(i + 1) % n]!;
      out.push([p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]);
    }
    if (!c.ring) out.push(pts[n - 1]!);
    pts = out;
  }
  if (c.ring) pts.push(pts[0]!);
  const x = new Float64Array(pts.length), z = new Float64Array(pts.length), at = new Float64Array(pts.length);
  for (let i = 0; i < pts.length; i++) {
    x[i] = pts[i]![0];
    z[i] = pts[i]![1];
    at[i] = i ? at[i - 1]! + Math.hypot(x[i]! - x[i - 1]!, z[i]! - z[i - 1]!) : 0;
  }
  return { x, z, at };
}

interface Kind {
  rise: number;
  top: number;
  trees: number;
}
const KINDS: Record<Ground, Kind> = {
  // Big wooded islands: grass, beaches on some shores, pines on the hills.
  green: { rise: 3.4, top: 5, trees: 0.5 },
  // Low sand flats and bars: nothing over 2, palms few.
  sand: { rise: 7, top: 2, trees: 0.08 },
  // Low rock with grass on it (red rock, black rock): bush.
  rock: { rise: 4, top: 4, trees: 0.12 },
  // Tall rock islands: sheer.
  crag: { rise: 1.5, top: 9, trees: 0.1 },
  // Gentle grass isles: round trees.
  meadow: { rise: 4.5, top: 3, trees: 0.22 },
};

let kept: Geography | null = null;

/** The chart's geography (see the header): made once a page. */
export function geography(): Geography {
  kept ??= make(CHAINS);
  return kept;
}

/**
 * (Platform 17) The chart's geography made elsewhere, the same code on the same chains (a worker: ./soon.ts), kept
 * as if made here.
 */
export function keepGeography(g: Geography): void {
  kept ??= g;
}

/** The geography a table of chains makes (the chart's: `geography()`). */
export function make(chains: readonly Chain[]): Geography {
  const size = CHART_SIZE, N = size * size;
  // Every column is first pushed a little aside (a slow drift of up to WARP columns, worked out every fourth column
  // and read between), so a chain's line wanders and no island is a ruled sausage.
  const G = 4, gw = size / G + 1;
  const driftX = new Float32Array(gw * gw), driftZ = new Float32Array(gw * gw);
  for (let j = 0; j < gw; j++) {
    for (let i = 0; i < gw; i++) {
      const x = i * G, z = j * G;
      driftX[i + j * gw] = 13 * fbm(x / 58, z / 58, 3, 2) + 5 * noise(x / 19, z / 19, 4);
      driftZ[i + j * gw] = 13 * fbm(x / 58, z / 58, 7, 2) + 5 * noise(x / 19, z / 19, 8);
    }
  }
  const drift = (f: Float32Array, x: number, z: number): number => {
    const i = Math.floor(x / G), j = Math.floor(z / G), tx = x / G - i, tz = z / G - j, k = i + j * gw;
    const a = f[k]!, b = f[k + 1]!, c = f[k + gw]!, d = f[k + gw + 1]!;
    return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
  };
  // The value of the land (see the header), the chain it is of, and the shelf's value.
  const val = new Float32Array(N).fill(-9), of = new Int16Array(N).fill(-1), shelfV = new Float32Array(N).fill(-9);
  chains.forEach((c, ci) => {
    const { x: px, z: pz, at } = pathOf(c);
    const w = c.w, a = c.a ?? 0.6, broken = c.broken ?? 0.45, span = c.span ?? 60, shelfW = c.shelf ?? 1;
    const reach = w * (a + broken + Math.max(1.1, 0.95 * shelfW)) + 4;
    const seed = 1000 + ci * 7;
    // The chain's own box (the drift moves a column up to DRIFT), and in it each column's nearest point of the chain.
    const DRIFT = 20;
    let cx0 = size, cx1 = 0, cz0 = size, cz1 = 0;
    for (let i = 0; i < px.length; i++) {
      cx0 = Math.min(cx0, px[i]!);
      cx1 = Math.max(cx1, px[i]!);
      cz0 = Math.min(cz0, pz[i]!);
      cz1 = Math.max(cz1, pz[i]!);
    }
    const X0 = Math.max(0, Math.floor(cx0 - reach - DRIFT)), X1 = Math.min(size - 1, Math.ceil(cx1 + reach + DRIFT));
    const Z0 = Math.max(0, Math.floor(cz0 - reach - DRIFT)), Z1 = Math.min(size - 1, Math.ceil(cz1 + reach + DRIFT));
    const bw = X1 - X0 + 1, bh = Z1 - Z0 + 1;
    const far = new Float32Array(bw * bh).fill(1e9), along = new Float32Array(bw * bh);
    const qxs = new Float32Array(bw * bh), qzs = new Float32Array(bw * bh);
    for (let z = Z0; z <= Z1; z++) {
      for (let x = X0; x <= X1; x++) {
        const k = x - X0 + (z - Z0) * bw;
        qxs[k] = x + 0.5 + drift(driftX, x, z);
        qzs[k] = z + 0.5 + drift(driftZ, x, z);
      }
    }
    for (let i = 0; i + 1 < px.length; i++) {
      const ax = px[i]!, az = pz[i]!, bx = px[i + 1]!, bz = pz[i + 1]!;
      const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1e-9;
      const x0 = Math.max(X0, Math.floor(Math.min(ax, bx) - reach - DRIFT)), x1 = Math.min(X1, Math.ceil(Math.max(ax, bx) + reach + DRIFT));
      const z0 = Math.max(Z0, Math.floor(Math.min(az, bz) - reach - DRIFT)), z1 = Math.min(Z1, Math.ceil(Math.max(az, bz) + reach + DRIFT));
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          const k = x - X0 + (z - Z0) * bw;
          const qx = qxs[k]! - ax, qz = qzs[k]! - az;
          const t = Math.min(1, Math.max(0, (qx * dx + qz * dz) / len2));
          const ex = qx - dx * t, ez = qz - dz * t, d2 = ex * ex + ez * ez;
          if (d2 < far[k]!) {
            far[k] = d2;
            along[k] = at[i]! + (at[i + 1]! - at[i]!) * t;
          }
        }
      }
    }
    const total = at[at.length - 1]! || 1;
    for (let z = Z0; z <= Z1; z++) {
      for (let x = X0; x <= X1; x++) {
        if (x < NEAR_SIZE && z < NEAR_SIZE) continue;
        const kk = x - X0 + (z - Z0) * bw;
        const d = Math.sqrt(far[kk]!);
        if (d > reach) continue;
        const s = along[kk]!;
        // The chain's strength here: wavering along it, so it breaks into islands, big ones and small; an open
        // chain thins to its ends (a tail of islets), and `swell` fattens its middle.
        let p = a + broken * (1.1 * noise(s / span, ci * 3.7, seed) + 0.6 * noise(s / (span * 0.37), ci * 1.3, seed + 1));
        if (!c.ring && c.taper) {
          const u = s / total;
          p -= c.taper * (1 - Math.sin(Math.PI * Math.min(1, Math.max(0, u))));
        }
        const v = p - d / w;
        const k = x + z * size;
        if (!c.bank && v > val[k]!) {
          val[k] = v;
          of[k] = ci;
        }
        const sv = (c.bank ? Math.min(v, -0.12) : v) / shelfW;
        if (sv > shelfV[k]!) shelfV[k] = sv;
      }
    }
  });

  // What must stay water, as a drop in the value that grows toward it (so the coast draws back unevenly).
  const boxes = SLOTS.map((s) => slotBox(s));
  const keepOut = (x: number, z: number): number => {
    const lx = Math.min(x % BLOCK, BLOCK - 1 - (x % BLOCK)), lz = Math.min(z % BLOCK, BLOCK - 1 - (z % BLOCK));
    const edge = Math.min(x, z, size - 1 - x, size - 1 - z);
    const wobble = 9 * (fbm(x / 23, z / 23, 77, 2) + 1);
    let drop = 1.6 * (1 - sm(LANE - 2, LANE + 3 + wobble * 0.7, Math.min(lx, lz, edge - (EDGE - LANE))));
    for (const [x0, z0, x1, z1] of boxes) {
      const d = Math.max(x0 - x, x - (x1 - 1), z0 - z, z - (z1 - 1));
      if (d < 24) drop = Math.max(drop, 1.6 * (1 - sm(WONDER_CLEAR, WONDER_CLEAR + 10 + wobble * 0.5, d)));
    }
    return drop;
  };
  const hardOut = (x: number, z: number): boolean => {
    if (x < NEAR_SIZE && z < NEAR_SIZE) return true;
    const lx = Math.min(x % BLOCK, BLOCK - 1 - (x % BLOCK)), lz = Math.min(z % BLOCK, BLOCK - 1 - (z % BLOCK));
    if (Math.min(lx, lz) < LANE || Math.min(x, z, size - 1 - x, size - 1 - z) < EDGE) return true;
    for (const [x0, z0, x1, z1] of boxes) if (x >= x0 - WONDER_CLEAR && x < x1 + WONDER_CLEAR && z >= z0 - WONDER_CLEAR && z < z1 + WONDER_CLEAR) return true;
    return false;
  };

  const height = new Uint8Array(N), material = new Uint8Array(N), shelf = new Uint8Array(N);
  const inland = new Float32Array(N);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const k = x + z * size;
      if (shelfV[k]! < -1.6 && val[k]! < -1.6) continue;
      // Bays and headlands, and coves.
      const big = fbm(x / 26, z / 26, 11, 3), fine = fbm(x / 7.5, z / 7.5, 23, 2);
      const ci = of[k]!;
      if (ci >= 0) {
        const c = chains[ci]!;
        const rough = c.rough ?? 1;
        const v = val[k]! + rough * (0.5 * big + 0.6 * fbm(x / 44, z / 44, 19, 2) + (3 / c.w) * fine) - keepOut(x, z);
        if (v > 0 && !hardOut(x, z)) inland[k] = v * c.w;
      }
      // The shelf: wider than the land, its edge its own (a shoal may lie in a lane).
      const sv = shelfV[k]! + 0.45 * fbm(x / 37, z / 37, 67, 3) + 0.3 * big;
      shelf[k] = Math.round(255 * sm(-0.62, 0.1, sv));
    }
  }

  tidy(inland, size);

  const groves = (x: number, z: number): number => sm(-0.05, 0.4, fbm(x / 12, z / 12, 31, 2));
  const trees: number[] = [];
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const k = x + z * size, d = inland[k]!;
      if (d <= 0) continue;
      const c = chains[of[k]!]!;
      const kind = KINDS[c.ground ?? 'green'];
      const top = c.top ?? kind.top;
      const hill = 0.9 * fbm(x / 15, z / 15, 41, 2);
      const h = Math.max(1, Math.min(top, 1 + Math.floor(d / kind.rise + hill)));
      height[k] = h;
      const g = c.ground ?? 'green';
      const patch = fbm(x / 10, z / 10, 53, 2);
      let m = GRASS;
      if (g === 'sand') m = h >= 2 && patch > 0.12 ? GRASS : SAND;
      else if (g === 'rock') m = patch > -0.08 && (h >= 2 || patch > 0.25) ? ROCK : h === 1 ? SAND : GRASS;
      else if (g === 'crag') m = h >= 3 || patch > 0 ? ROCK : GRASS;
      else if (h === 1 && d < 2.4 && fbm(x / 26, z / 26, 59, 2) > 0.05) m = SAND;
      material[k] = m;
      shelf[k] = 255;
      const want = (c.trees ?? kind.trees) * (g === 'green' ? groves(x, z) * 1.5 : 1);
      if (m === GRASS && h >= (g === 'green' || g === 'crag' ? 2 : 1) && d > 1.2 && h2(x, z, 97) < want) trees.push(k);
    }
  }
  return { size, height, material, shelf, trees: Int32Array.from(trees) };
}

/**
 * The land tidied in place (`inland` > 0 is land): channels a boat cannot use filled, land touching only by a corner
 * joined, islands of a few columns and ponds of a few columns gone.
 */
function tidy(inland: Float32Array, size: number): void {
  const N = size * size;
  const land = (k: number): boolean => inland[k]! > 0;
  // One- and two-column channels, and corners: water with land on both sides becomes low shore.
  for (let pass = 0; pass < 2; pass++) {
    const fill: number[] = [];
    for (let z = 2; z < size - 2; z++) {
      for (let x = 2; x < size - 2; x++) {
        const k = x + z * size;
        if (land(k)) continue;
        const w = land(k - 1), e = land(k + 1), n = land(k - size), s = land(k + size);
        if ((w && (e || land(k + 2))) || (e && land(k - 2)) || (n && (s || land(k + 2 * size))) || (s && land(k - 2 * size))) fill.push(k);
        else if ((land(k - size - 1) && land(k + size + 1) && !n && !s) || (land(k - size + 1) && land(k + size - 1) && !n && !s)) fill.push(k);
      }
    }
    for (const k of fill) inland[k] = 0.5;
  }
  // Land joined only corner to corner: one of the two water corners filled.
  for (let z = 1; z < size - 1; z++) {
    for (let x = 1; x < size - 1; x++) {
      const k = x + z * size;
      if (!land(k)) continue;
      if (land(k + size + 1) && !land(k + 1) && !land(k + size)) inland[k + 1] = 0.5;
      if (land(k + size - 1) && !land(k - 1) && !land(k + size)) inland[k - 1] = 0.5;
    }
  }
  // Specks (islands under 6 columns) sink; ponds (water under 40 columns shut in by land) fill.
  const mark = new Uint8Array(N);
  const stack: number[] = [];
  for (let k0 = 0; k0 < N; k0++) {
    if (mark[k0] || !land(k0)) continue;
    const cells = [k0];
    mark[k0] = 1;
    stack.push(k0);
    while (stack.length) {
      const k = stack.pop()!;
      for (const d of [-1, 1, -size, size]) {
        const e = k + d;
        if (e < 0 || e >= N || mark[e] || !land(e)) continue;
        mark[e] = 1;
        cells.push(e);
        stack.push(e);
      }
    }
    if (cells.length < 6) for (const k of cells) inland[k] = 0;
  }
  // Open water, flooded from the chart's corner (always sea).
  const open = new Uint8Array(N);
  open[N - 1] = 1;
  stack.push(N - 1);
  while (stack.length) {
    const k = stack.pop()!, x = k % size;
    for (const d of [-1, 1, -size, size]) {
      const e = k + d;
      if (e < 0 || e >= N || open[e] || land(e) || (d === -1 && x === 0) || (d === 1 && x === size - 1)) continue;
      open[e] = 1;
      stack.push(e);
    }
  }
  for (let k0 = 0; k0 < N; k0++) {
    if (open[k0] || land(k0) || mark[k0] === 2) continue;
    if (k0 % size < NEAR_SIZE && k0 < NEAR_SIZE * size) continue;
    const cells = [k0];
    mark[k0] = 2;
    stack.push(k0);
    while (stack.length) {
      const k = stack.pop()!;
      for (const d of [-1, 1, -size, size]) {
        const e = k + d;
        if (e < 0 || e >= N || mark[e] === 2 || open[e] || land(e)) continue;
        mark[e] = 2;
        cells.push(e);
        stack.push(e);
      }
    }
    if (cells.length < 40) for (const k of cells) inland[k] = 1.5;
  }
}

export const MATS = { WATER, SAND, GRASS, ROCK } as const;
