// The land and the water of the sea beyond the near sea (World 09 "the map reads as a map"; World 10 "a real world").
// Owner: World.
//
// From above the Empire's sea is a real place: a few great landmasses and big islands with their archipelagos, each
// land's SPINE a mountain range (./chains.ts, set by hand as a geographer would), the ground falling from its crest
// through hills and valleys to a coastal plain and on under the water over a shelf to the deep. The same on every
// seed (the chart is hand-made: ../chart.ts); made once a page (in a worker: ./soon.ts) and kept.
//
// How. Every column has an ELEVATION in levels (0 the sea's surface; the deep DEEP under it):
//   the ranges    each spine point says its crest and how far its ground runs to the sea; a column's elevation is
//                 the highest any range gives it, falling as (1 - u)² with u its distance over that half-width (a
//                 steep crest, a long gentle plain), then under the sea a shelf (`shelf` half-widths) and a slope down
//                 to the deep. A spine with a crest under 0 is a bank. The whole chart is first pushed about by a slow
//                 drift, so no spine is a ruled line;
//   the detail    noise at four scales, in levels: on a plain a level moves the coast far (bays, headlands, islets
//                 off the capes, a coast broken at every scale); on a mountain it is nothing, so the ranges carry
//                 ridged noise of their own (spurs and gullies);
//   the valleys   lines of a noise's zero, cut down into the ground (deeper the higher it is): where a valley reaches
//                 the coast it drowns, a ria's inlet or, in the high ranges, a fjord;
//   the names     every named peak (./chains.ts PEAKS) is raised a little, every pass lowered;
//   the ridges    (World 17) last of all, a new Empire's high ranges are raised anew as sharp ridge lines, no coast
//                 or water moved (./ridges.ts); an Empire begun before keeps the land as it was (`Land`);
//   the places    each region's place (ANCHORS) is given a coast: low ground behind it, open water before it.
// The height of a column is its elevation rounded up, 1 to TOP (RIDGE_TOP with the ridges); its ground follows its range's (green, sand, rock,
// crag, meadow), its height and how steep it is (bare rock on the high and steep ground). The water's depth is the
// SHELF (0 the deep, 255 at the surface): the map and the sea draw it in bands.
//
// (World 15) It is made on the chart as DESIGNED (the near sea in block (0,0), as ./chains.ts is written) and each
// block is then moved whole to where it lies (../chart.ts ARRANGE): the Rubik's-cube turn. So a block's land is
// exactly as it was designed, wherever it lies; what reads the chart as it lies (the wonders' slots, the lookouts)
// is read back onto the design, and the chart's edge is looked up where each column will lie. Where a block now
// meets another than it was designed beside (or the near sea), its shallows deepen away toward that side, so no
// straight line shows in the water where the two meet.
//
// What it keeps clear (docs/studio/areas/world/WORLD-PLAN.md §2):
//   - the near sea: never touched;
//   - LANE columns either side of every block line, and EDGE from the chart's edge: a district's box stays in one
//     block (src/resolve/districts.ts), and the sails between regions stay open. The land falls toward a lane
//     unevenly, so where a land crosses a block line it narrows to two capes and a strait;
//   - every wonder's box and WONDER_CLEAR round it: a wonder's own district stays its own, its light's foot and
//     her approach stay as they were.
// Then it is tidied: one-column channels and diagonal pinches filled (no boat fits them), specks and small ponds
// gone. Trees stand in groves on its grass (the world numbers them after everything else: ../empire-world.ts).
//
// Pure. No clock, no chance but the hashes here.

import { ARRANGE, arranged, BLOCK, CHART_SIZE, designed, EDGE, NEAR_AT, NEAR_SIZE, SLOTS, slotBox } from '../chart';
import { TOWERS } from '../towers';
import { remadeIsles } from '../isles/far';
import type { LaidIsle } from '../isles/lay';
import { DESIGN, type Design, type Ground, type Karst, type Range } from './chains';
import { raiseRidges, RIDGE_TOP } from './ridges';

/**
 * Which land is made: 4, the land of every Empire begun on landing 7 (its mountains broad domes of steps); 5 (World 17),
 * a new Empire's: the same coasts, rivers and water to the column, the mountains raised anew with sharp ridges
 * (./ridges.ts). An Empire keeps the land it was begun on for good (../empire-world.ts `landOf` its landing), so 4 is
 * never changed again (nor 5; 6, World 23: the coasts of 5 to the column, the ordinary islands remade, ../isles/far.ts): to change the land, add a version and a landing with it. ../relay.ts `outerHash` folds it in.
 */
export type Land = 4 | 5 | 6;

/** No land within this of a block line. */
export const LANE = 10;
/** No land within this of a wonder's box. */
export const WONDER_CLEAR = 5;
/** The highest ground (levels). */
export const TOP = 16;
/** The deep sea's elevation under the surface (levels): the shelf's 0. */
export const DEEP = 9;
/** The shelf's outer edge (levels under the surface): past it the slope to the deep. */
export const SHELF_EDGE = 3.2;

/** The columns a beach looks at for water (dx, dz pairs). */
const BEACH = [2, 0, -2, 0, 0, 2, 0, -2, 1, 1, -1, 1, 1, -1, -1, -1];
const WATER = 0,
  SAND = 1,
  GRASS = 2,
  ROCK = 3,
  /** A river's water (src/terrain/terrain2.ts MAT_RIVER: the ground's mesh draws it flowing). */
  MAT_RIVER = 4;

/** (World 15) The near sea's first column and row on the chart as designed (where ARRANGE takes it from). */
const NEAR_D = designed(NEAR_AT.x, NEAR_AT.z);
const inNearD = (x: number, z: number): boolean => x >= NEAR_D[0] && z >= NEAR_D[1] && x < NEAR_D[0] + NEAR_SIZE && z < NEAR_D[1] + NEAR_SIZE;

export interface Geography {
  size: number;
  /** The land's height (0 the sea) and top material (MAT), row-major, on the chart as it lies; all sea in the near sea. */
  height: Uint8Array;
  material: Uint8Array;
  /** How shallow the water is (0 the deep, 255 just under the surface), row-major. */
  shelf: Uint8Array;
  /** The columns a tree stands on, ascending. */
  trees: Int32Array;
  /** (World 23, land 6) What stands on the ordinary islands. */
  isles?: LaidIsle[];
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
  const ix = Math.floor(x),
    iz = Math.floor(z),
    fx = x - ix,
    fz = z - iz;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10),
    v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = h2(ix, iz, s),
    b = h2(ix + 1, iz, s),
    c = h2(ix, iz + 1, s),
    d = h2(ix + 1, iz + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
function fbm(x: number, z: number, s: number, octaves: number): number {
  let v = 0,
    amp = 0.5,
    f = 1,
    sum = 0;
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

// --- the ranges ------------------------------------------------------------------------------------------------------

/** A range's spine rounded off (corners cut twice), each point's crest, half-width and distance along carried. */
function spineOf(r: Range): {
  x: Float64Array;
  z: Float64Array;
  h: Float64Array;
  w: Float64Array;
  s: Float64Array;
} {
  let pts = r.pts.map((p) => [...p] as number[]);
  const lerp = (p: number[], q: number[], t: number): number[] => p.map((v, i) => v + (q[i]! - v) * t);
  for (let pass = 0; pass < 2 && pts.length > 2; pass++) {
    const out: number[][] = [];
    const n = pts.length;
    if (!r.ring) out.push(pts[0]!);
    for (let i = 0; i < (r.ring ? n : n - 1); i++) {
      const p = pts[i]!,
        q = pts[(i + 1) % n]!;
      out.push(lerp(p, q, 0.25), lerp(p, q, 0.75));
    }
    if (!r.ring) out.push(pts[n - 1]!);
    pts = out;
  }
  if (r.ring) pts.push(pts[0]!);
  const pick = (i: number) => Float64Array.from(pts, (p) => p[i]!);
  const x = pick(0),
    z = pick(1),
    s = new Float64Array(pts.length);
  for (let i = 1; i < pts.length; i++) s[i] = s[i - 1]! + Math.hypot(x[i]! - x[i - 1]!, z[i]! - z[i - 1]!);
  return { x, z, h: pick(2), w: pick(3), s };
}

/**
 * A range's elevation at `u` half-widths `w` from its spine, its crest `h` (levels): over the land (1 - u)² of
 * the crest, then under the sea a shelf (`shelf` half-widths, a few columns to a few dozen) and a slope to the deep.
 */
function profile(u: number, h: number, w: number, shelf: number): number {
  if (h <= 0) return h + (-DEEP - h) * sm(0.45, 1.5, u);
  if (u < 1) return h * (1 - u) * (1 - u);
  // The shore's shallows (a level), the shelf's gentle floor (to SHELF_EDGE), then the slope to the deep.
  const out = (u - 1) * w,
    sw = Math.min(44, Math.max(4, shelf * w));
  return -1.2 * sm(0, Math.min(6, sw * 0.3), out) - (SHELF_EDGE - 1.2) * sm(sw * 0.2, sw, out) - (DEEP - SHELF_EDGE) * sm(sw, sw + 8 + 0.2 * w, out);
}

interface Kind {
  /** Bare rock from this height up, and on steep ground from `steep` up. */
  rock: number;
  steep: number;
  trees: number;
}
const KINDS: Record<Ground | 'karst', Kind> = {
  // Wooded hills: grass, beaches on the gentle shores, woods in groves, bare tops on the highest.
  green: { rock: 11, steep: 5, trees: 0.3 },
  // Sand flats, bars and keys: palms few, grass on the higher.
  sand: { rock: 99, steep: 99, trees: 0.05 },
  // Black rock with grass in its hollows.
  rock: { rock: 6, steep: 3, trees: 0.07 },
  // (World 10b) Karst towers: green on their tops (the woods cling there), rock on the screes at their feet.
  karst: { rock: 99, steep: 99, trees: 0.5 },
  // Red rock: the Red Sails' caldera.
  red: { rock: 4, steep: 2, trees: 0.06 },
  // Tall bare rock: crags, towers, skerries.
  crag: { rock: 4, steep: 2, trees: 0.07 },
  // Gentle grass country: round trees here and there.
  meadow: { rock: 10, steep: 6, trees: 0.1 },
};

const kept = new Map<Land, Geography>();

/** The chart's geography (see the header), a land of it: made once a page. */
export function geography(land: Land = 5): Geography {
  let g = kept.get(land);
  if (!g) kept.set(land, (g = make(DESIGN, land)));
  return g;
}

/**
 * (Platform 17) The chart's geography made elsewhere, the same code on the same design (a worker: ./soon.ts), kept
 * as if made here.
 */
export function keepGeography(g: Geography, land: Land): void {
  if (!kept.has(land)) kept.set(land, g);
}

/** The geography a design makes (the chart's: `geography()`). */
export function make(design: Design = DESIGN, land: Land = 5): Geography {
  const size = CHART_SIZE,
    N = size * size;
  const ranges = design.ranges;
  // The broad shape is worked out every G columns and read between (it is smooth); the fine detail every column.
  const G = 2,
    gw = size / G + 1,
    GN = gw * gw;
  const qx = new Float32Array(GN),
    qz = new Float32Array(GN);
  for (let j = 0; j < gw; j++) {
    for (let i = 0; i < gw; i++) {
      const x = i * G,
        z = j * G,
        k = i + j * gw;
      // A drift at three scales: the spines wander, the coasts wander on them, and the coves on those.
      qx[k] = x + 9 * fbm(x / 110, z / 110, 3, 2) + 6 * fbm(x / 41, z / 41, 4, 2) + 3 * noise(x / 15, z / 15, 5);
      qz[k] = z + 9 * fbm(x / 110, z / 110, 7, 2) + 6 * fbm(x / 41, z / 41, 8, 2) + 3 * noise(x / 15, z / 15, 9);
    }
  }
  // Each range's elevation; a point's the highest, and which range gave it.
  // (Worked out every second grid point, CG columns apart, and read between below: the ranges are smooth.)
  const CG = G * 2, cw = (gw - 1) / 2 + 1;
  const cbase = new Float32Array(cw * cw).fill(-DEEP), cown = new Int16Array(cw * cw).fill(-1), ccrest = new Float32Array(cw * cw);
  ranges.forEach((r, ri) => {
    const sp = spineOf(r);
    const shelf = r.shelf ?? 0.9;
    // A land is not as wide all along, nor on both sides: it swells and narrows (a bulge, a neck, a peninsula).
    const big = sp.w.reduce((a, b) => Math.max(a, b), 0) >= 12 && !r.ring;
    for (let s = 0; s + 1 < sp.x.length; s++) {
      const ax = sp.x[s]!,
        az = sp.z[s]!,
        bx = sp.x[s + 1]!,
        bz = sp.z[s + 1]!;
      const ah = sp.h[s]!,
        bh = sp.h[s + 1]!,
        aw = sp.w[s]!,
        bwid = sp.w[s + 1]!,
        as = sp.s[s]!,
        bs = sp.s[s + 1]!;
      const wmax = Math.max(aw, bwid) * (big ? 1.6 : 1);
      const reach = ah <= 0 || bh <= 0 ? wmax * 1.6 + 24 : wmax + Math.min(44, Math.max(4, shelf * wmax)) + 8 + 0.2 * wmax + 24;
      const dx = bx - ax,
        dz = bz - az,
        len2 = dx * dx + dz * dz || 1e-9;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach) / CG)),
        i1 = Math.min(cw - 1, Math.ceil((Math.max(ax, bx) + reach) / CG));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach) / CG)),
        j1 = Math.min(cw - 1, Math.ceil((Math.max(az, bz) + reach) / CG));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const k = i + j * cw, q = 2 * i + 2 * j * gw;
          const px = qx[q]! - ax,
            pz = qz[q]! - az;
          const t = Math.min(1, Math.max(0, (px * dx + pz * dz) / len2));
          const ex = px - dx * t, ez = pz - dz * t, d = Math.sqrt(ex * ex + ez * ez);
          const hh = ah + (bh - ah) * t, sf = shelf * (hh > 8 ? 0.55 : 1);
          let ww = aw + (bwid - aw) * t;
          if (big) {
            // (At its widest it would not be the highest here: no need to know how wide it is.)
            if (profile(d / (ww * 1.6), hh, ww * 1.6, sf) <= cbase[k]!) continue;
            const along = as + (bs - as) * t, side = px * dz - pz * dx > 0 ? 1 : -1;
            ww *= 1 + 0.42 * noise(along / 46, side * 3.1 + ri * 0.71, 71) + 0.18 * noise(along / 17, side * 5.3 + ri * 0.37, 73);
          }
          const e = profile(d / ww, hh, ww, sf);
          if (e > cbase[k]!) {
            cbase[k] = e;
            cown[k] = ri;
            ccrest[k] = hh;
          }
        }
      }
    }
  });
  // Read between: the elevation smoothly, the range it is of and its crest from the nearest.
  const base = new Float32Array(GN), own = new Int16Array(GN), crest = new Float32Array(GN);
  for (let j = 0; j < gw; j++) {
    for (let i = 0; i < gw; i++) {
      const ci = Math.min(cw - 2, i >> 1), cj = Math.min(cw - 2, j >> 1), tx = i / 2 - ci, tz = j / 2 - cj, c = ci + cj * cw;
      const a = cbase[c]!, b = cbase[c + 1]!, d = cbase[c + cw]!, e = cbase[c + cw + 1]!;
      const k = i + j * gw;
      base[k] = a + (b - a) * tx + (d - a) * tz + (a - b - d + e) * tx * tz;
      const n = Math.round(ci + tx) + Math.round(cj + tz) * cw;
      own[k] = cown[n]!;
      crest[k] = ccrest[n]!;
    }
  }
  // A bank (a spine wholly under the water) is moved little: it stays a shoal, its cays its own.
  const calms = ranges.map((r) => r.calm ?? (r.pts.every((p) => p[2] <= 0) ? 0.4 : Math.min(1, 0.35 + Math.max(...r.pts.map((p) => p[3])) / 30)));
  // The broad detail: the coast's big bays, the ranges' spurs and gullies, the valleys.
  const elev = new Float32Array(GN);
  // (World 10b) Where the valleys run (the valley's noise over its width: 0 down a valley's middle, ±1 its sides, 9
  // no valley) and the range's ground there before any detail: the rivers are laid down their middles (below).
  const vline = new Float32Array(GN).fill(9),
    vbase = new Float32Array(GN);
  for (let j = 0; j < gw; j++) {
    for (let i = 0; i < gw; i++) {
      const k = i + j * gw,
        x = i * G,
        z = j * G;
      let b = base[k]!;
      // Under the water the floor falls faster off some coasts than others (a steep shore with hardly a shallow, a
      // broad bank), slowly changing along them: no coast wears the same ring of shallows as every other.
      if (b < 0) b = Math.max(-DEEP, b * (0.75 + 0.9 * (0.5 + 0.5 * noise(x / 64, z / 64, 17))));
      if (b <= -DEEP + 0.01) {
        elev[k] = -DEEP + 1.2 * fbm(x / 80, z / 80, 61, 2);
        continue;
      }
      const r = own[k]! >= 0 ? ranges[own[k]!]! : null;
      // The coast's bays and headlands at every scale (a coast is fractal): on the plains and the shelf a level of
      // this moves the shore far; on the mountains it is nothing.
      // (Less of it out in the deep, so the open sea stays open; seamounts and banks only now and then.)
      const calm = r ? calms[own[k]!]! : 1;
      const amp = (0.35 + 0.65 * sm(-DEEP + 0.5, -3, b)) * calm;
      let e =
        b + amp * (3.6 * noise(x / 150, z / 150, 11) + 3.4 * noise(x / 73, z / 73, 12) + 2.8 * noise(x / 36, z / 36, 13) + 1.9 * noise(x / 18, z / 18, 14));
      // Islets off the coasts: knolls on the shelf that break the water, many small for every big one.
      const off = sm(-DEEP + 2, -SHELF_EDGE, b) * (1 - sm(0, 3, b));
      if (off > 0) e += off * 7 * Math.max(0, noise(x / 12, z / 12, 15) - 0.15) * (0.55 + 0.45 * noise(x / 55, z / 55, 16));
      // Spurs and gullies on the mountains: ridged noise, as much as the ground is high.
      const m = sm(2, 9, b);
      if (m > 0) {
        const rx = qx[k]!,
          rz = qz[k]!;
        let rid = 0,
          amp = 0.55,
          f = 1 / 34;
        for (let o = 0; o < 3; o++) {
          const n = 1 - Math.abs(noise(rx * f, rz * f, 90 + o));
          rid += n * n * amp;
          amp *= 0.5;
          f *= 2.1;
        }
        e += m * Math.max(4, crest[k]!) * 0.7 * (rid - 0.42);
      }
      // Valleys: where a slow noise crosses zero, cut down; deepest in the high ground, drowned at the coast.
      const vk = r ? (r.valleys ?? 1) : 0;
      if (vk > 0 && b > -2) {
        const fv = fbm(qx[k]! / 118, qz[k]! / 118, 47, 3),
          v = Math.abs(fv);
        const cut = 1 - sm(0.0, 0.075 + 0.02 * vk, v);
        if (cut > 0) e -= cut * vk * (1.1 + 0.42 * Math.max(0, b));
        vline[k] = fv / (0.075 + 0.02 * vk);
        vbase[k] = b;
      }
      elev[k] = e;
    }
  }
  // The named peaks raised, the passes lowered.
  const bump = (cx: number, cz: number, r: number, f: (e: number, w: number) => number): void => {
    for (let j = Math.max(0, Math.floor((cz - r) / G)); j <= Math.min(gw - 1, Math.ceil((cz + r) / G)); j++) {
      for (let i = Math.max(0, Math.floor((cx - r) / G)); i <= Math.min(gw - 1, Math.ceil((cx + r) / G)); i++) {
        const d = Math.hypot(i * G - cx, j * G - cz) / r;
        if (d < 1) elev[i + j * gw] = f(elev[i + j * gw]!, (1 - d * d) ** 2);
      }
    }
  };
  for (const p of design.peaks) if (!p.karst) bump(p.x, p.z, 11, (e, w) => e + 3.5 * w);
  for (const p of design.passes) bump(p.x, p.z, 14, (e, w) => (e > 0 ? e * (1 - 0.5 * w) : e));
  const at = (f: Float32Array, x: number, z: number): number => {
    const i = Math.min(gw - 2, Math.floor(x / G)),
      j = Math.min(gw - 2, Math.floor(z / G)),
      tx = x / G - i,
      tz = z / G - j,
      k = i + j * gw;
    const a = f[k]!,
      b = f[k + 1]!,
      c = f[k + gw]!,
      d = f[k + gw + 1]!;
    return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
  };

  // What must stay water (see the header): how far the land there is drowned, 0 not at all to 1 wholly. (World 10b)
  // Drowned in proportion, not lowered by a fixed amount: a mountain sinks as surely as a plain, so no range runs on
  // to the lane's hard edge and stands there cut off along a ruled line. The drowning begins at a distance that
  // wanders far and near along a lane (bays, capes) and a little at every scale, so a strait between two lands is
  // as crooked as any coast, its capes where the land was high.
  // (World 15) The wonders' slots and the lookouts, said on the chart as it lies, read back onto the design.
  const boxes = SLOTS.map((s) => {
    const [x, z] = designed(s.x, s.z);
    return slotBox({ x, z, across: s.across });
  });
  /** Columns from a slot's box, its corners round (a round slot: from its circle). */
  const fromSlot = (i: number, x: number, z: number): number => {
    const [x0, z0, x1, z1] = boxes[i]!;
    const q = SLOTS[i]!;
    if (q.round) {
      // (The mouth's middle on the design, as the box's is.)
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, m = q.mouth;
      return Math.min(Math.hypot(x + 0.5 - mx, z + 0.5 - mz) - (x1 - x0) / 2, m ? Math.hypot(x + 0.5 - mx - m.x + q.x, z + 0.5 - mz - m.z + q.z) - m.r : Infinity);
    }
    const ox = Math.max(x0 - x, x - (x1 - 1), 0),
      oz = Math.max(z0 - z, z - (z1 - 1), 0);
    return Math.hypot(ox, oz) - 4 + 4 * Math.min(1, Math.min(ox, oz) / 4);
  };
  const towers = TOWERS.map((t) => {
    const [x, z] = designed(t.x, t.z);
    return { x, z };
  });
  /** How far a designed column will lie from the chart's edge. */
  const edgeOf = (x: number, z: number): number => {
    const [cx, cz] = arranged(x, z);
    return Math.min(cx, cz, size - 1 - cx, size - 1 - cz);
  };
  // (World 17) Where keepOut can do nothing at all, squares of 16 columns at a time: no lookout within its 20 columns, no
  // wonder within its 40, no block line or chart edge within the farthest any noise carries the drowning (LANE + 29).
  const QC = 16, qn = size / QC;
  const quiet = new Uint8Array(qn * qn).fill(1);
  const wake = (x0: number, z0: number, x1: number, z1: number, r: number): void => {
    for (let j = Math.max(0, Math.floor((z0 - r) / QC)); j <= Math.min(qn - 1, Math.floor((z1 + r) / QC)); j++)
      for (let i = Math.max(0, Math.floor((x0 - r) / QC)); i <= Math.min(qn - 1, Math.floor((x1 + r) / QC)); i++) quiet[i + j * qn] = 0;
  };
  for (const w of towers) wake(w.x, w.z, w.x, w.z, 20);
  for (const [x0, z0, x1, z1] of boxes) wake(x0, z0, x1, z1, 44);
  for (let j = 0; j < qn; j++)
    for (let i = 0; i < qn; i++) {
      const lx = (i * QC) % BLOCK, lz = (j * QC) % BLOCK;
      if (Math.min(lx, lz, BLOCK - QC - lx, BLOCK - QC - lz) < 40) quiet[i + j * qn] = 0;
    }
  /** What a land column of elevation `e` becomes at (x, z), drowned for what must stay water. */
  const keepOut = (x: number, z: number, e: number): number => {
    if (quiet[(x >> 4) + (z >> 4) * qn]) return e;
    const lx = Math.min(x % BLOCK, BLOCK - 1 - (x % BLOCK)),
      lz = Math.min(z % BLOCK, BLOCK - 1 - (z % BLOCK));
    const edge = edgeOf(x, z);
    const wobble = 10 * (fbm(x / 23, z / 23, 77, 2) + 1);
    // A lookout (../towers.ts) was set on its headland as World 10 laid it, where her guns can reach it: round its
    // foot the land is drowned as it was then (a fixed fall toward the lane), and the new way only further off.
    let near = 99;
    for (const w of towers) {
      const dx = w.x - x,
        dz = w.z - z;
      if (dx * dx + dz * dz < 400) near = Math.min(near, Math.sqrt(dx * dx + dz * dz));
    }
    const now = sm(8, 20, near);
    const drowned = (d: number): number => (d < 0 ? Math.max(d, -0.6 - 0.42 * e) : d);
    let was = e;
    if (now < 1) {
      const fall = (d: number, from: number, over: number): number => {
        const t = 1 - sm(from - 2, from + over, d);
        return 14 * t * t;
      };
      let drop = fall(Math.min(lx, lz), LANE, 3 + 1.1 * wobble);
      drop = Math.max(drop, fall(edge, EDGE, 5 + 0.9 * wobble));
      for (let i = 0; i < boxes.length; i++) {
        const d = fromSlot(i, x, z);
        if (d < 40) drop = Math.max(drop, fall(d, WONDER_CLEAR, 6 + wobble * 1.1));
      }
      was = drop > 0 ? drowned(e - drop) : e;
      if (now <= 0) return was;
    }
    // Drowned in proportion: 0 not at all to 1 wholly.
    const far = 9 * (fbm(x / 61, z / 61, 78, 2) + 0.6);
    const fine = 2.2 * noise(x / 6.5, z / 6.5, 79);
    const fall = (d: number, from: number, over: number): number => 1 - sm(from - 1, from + Math.max(2, over), d + fine);
    // (Along a lane the drowning reaches in further here and less there, at a few scales: bays and capes.)
    const bays = 4.5 * (1 + fbm(x / 19, z / 19, 81, 2)) + 2 * (1 + noise(x / 7, z / 7, 82));
    let t = fall(Math.min(lx, lz) - bays, LANE, 3 + 0.3 * (wobble + far));
    t = Math.max(t, fall(edge, EDGE, 5 + 0.5 * wobble));
    for (let i = 0; i < boxes.length; i++) {
      const d = fromSlot(i, x, z);
      if (d < 40) t = Math.max(t, fall(d, WONDER_CLEAR, 6 + wobble * 0.6));
    }
    // Land drowned for a lane or a wonder: its water deeper where the land was higher, so the depths follow the
    // old coast and hills, never the lane's line.
    const ne = t > 0 ? drowned(e * (1 - t) - (3 + 0.4 * e) * t * t) : e;
    return now >= 1 ? ne : was + (ne - was) * now;
  };
  const hardOut = (x: number, z: number): boolean => {
    if (inNearD(x, z)) return true;
    if (quiet[(x >> 4) + (z >> 4) * qn]) return false;
    const lx = Math.min(x % BLOCK, BLOCK - 1 - (x % BLOCK)),
      lz = Math.min(z % BLOCK, BLOCK - 1 - (z % BLOCK));
    if (Math.min(lx, lz) < LANE || edgeOf(x, z) < EDGE) return true;
    for (let i = 0; i < boxes.length; i++) {
      const [x0, z0, x1, z1] = boxes[i]!;
      if (SLOTS[i]!.round ? fromSlot(i, x, z) < WONDER_CLEAR : x >= x0 - WONDER_CLEAR && x < x1 + WONDER_CLEAR && z >= z0 - WONDER_CLEAR && z < z1 + WONDER_CLEAR) return true;
    }
    return false;
  };
  // The places' coasts (see the header): what a column's elevation becomes near one, or itself.
  const anchors = design.anchors.map((a) => {
    const [ux, uz] = a.face === 'E' ? [1, 0] : a.face === 'W' ? [-1, 0] : a.face === 'N' ? [0, -1] : [0, 1];
    return { ...a, ux, uz, reach: a.r + 30 };
  });
  // Which anchors reach each square of AC columns (most squares: none).
  const AC = 32, an = size / AC;
  const near: (typeof anchors)[] = Array.from({ length: an * an }, () => []);
  for (const a of anchors) {
    for (let j = Math.max(0, Math.floor((a.z - a.reach) / AC)); j <= Math.min(an - 1, Math.floor((a.z + a.reach) / AC)); j++) {
      for (let i = Math.max(0, Math.floor((a.x - a.reach) / AC)); i <= Math.min(an - 1, Math.floor((a.x + a.reach) / AC)); i++) near[i + j * an]!.push(a);
    }
  }
  const placed = (x: number, z: number, e: number): number => {
    for (const a of near[Math.floor(x / AC) + Math.floor(z / AC) * an]!) {
      const dx = x - a.x,
        dz = z - a.z,
        d = Math.hypot(dx, dz);
      if (d > a.reach) continue;
      if (a.face === 'afloat') {
        const rr = a.r * 1.1 + 4;
        e = Math.min(e, e + (-1.2 - e) * (1 - sm(rr, rr + 6, d)));
        continue;
      }
      const front = dx * a.ux + dz * a.uz,
        side = Math.abs(dx * a.uz - dz * a.ux);
      // Low ground round it, rising gently behind.
      e = Math.min(e, 2 + Math.max(0, d - a.r - 2) * 0.3);
      // Land behind and beside it.
      if (front <= a.r * 0.2) e = Math.max(e, e + (1.4 - e) * (1 - sm(a.r + 2, a.r + 9, d)));
      // Open water before it.
      if (front > -a.r * 0.2) {
        const wf = (1 - sm(a.r + 14, a.r + 26, front)) * (1 - sm(a.r + 3, a.r + 12, side)) * sm(-a.r * 0.2, a.r * 0.4, front);
        e = Math.min(e, e + (-2 - e) * wf);
      }
    }
    return e;
  };

  // (World 10b) The karst towers, column by column (see karstOf): their elevation where they stand, and which is which.
  const karst = karstOf(design.karst, size);

  // Every column: the broad elevation read between, the fine detail, the places, what is kept clear.
  const E = new Float32Array(N);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const k = x + z * size;
      if (inNearD(x, z)) {
        E[k] = -DEEP;
        continue;
      }
      let e = at(elev, x, z);
      // (The fine detail breaks the shore; inland it would only crinkle every contour, a cliff face more each step.)
      if (e > -5) e += (1 - 0.8 * sm(1, 4, e)) * (1.1 * noise(x / 9.1, z / 9.1, 23) + 0.6 * noise(x / 4.5, z / 4.5, 24) + 0.3 * noise(x / 2.2, z / 2.2, 25));
      // (World 10b) The highest ground eased toward the top, never cut off at it: a range's crest stays a crest, not a
      // table of TOP levels as wide as the range was over it.
      if (e > 11) e = 11 + 5 * Math.tanh((e - 11) / 8);
      if (karst.at[k]) e = Math.max(e, karst.e[k]!);
      e = placed(x, z, e);
      if (e > 0) e = keepOut(x, z, e);
      E[k] = e;
    }
  }
  const inland = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    const x = k % size,
      z = (k - x) / size;
    if (E[k]! > 0 && !hardOut(x, z)) inland[k] = E[k]!;
  }
  const river = rivers(inland, E, size, (x, z) => at(vline, x, z), (x, z) => at(vbase, x, z), [...design.anchors, ...towers.map((t) => ({ x: t.x, z: t.z, r: 4 }))]);
  tidy(inland, size, river);
  if (land >= 5) {
    raiseRidges({
      design, land: inland, river, karst: karst.at, spineOf, towers, h2, noise,
      drift: (x, z) => {
        const cx = Math.min(size - 1, Math.max(0, x)), cz = Math.min(size - 1, Math.max(0, z));
        return [at(qx, cx, cz) + x - cx, at(qz, cx, cz) + z - cz];
      },
      crestAt: (x, z) => crest[Math.round(x / G) + Math.round(z / G) * gw]!,
    });
    // (The ground's steepness is read from these below; the water's depths stay as they were.)
    for (let k = 0; k < N; k++) if (inland[k]! > 0) E[k] = inland[k]!;
  }

  const height = new Uint8Array(N),
    material = new Uint8Array(N),
    shelf = new Uint8Array(N);
  /** Water within two columns: a beach. */
  const beach = (x: number, z: number): boolean => {
    for (let n = 0; n < BEACH.length; n += 2) {
      const xx = x + BEACH[n]!, zz = z + BEACH[n + 1]!;
      if (xx >= 0 && zz >= 0 && xx < size && zz < size && inland[xx + zz * size]! <= 0) return true;
    }
    return false;
  };
  const groves = (x: number, z: number): number => sm(-0.05, 0.38, fbm(x / 13, z / 13, 31, 2));
  const seams = seamsOf();
  const trees: number[] = [];
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const k = x + z * size,
        d = inland[k]!;
      if (d <= 0) {
        if (inNearD(x, z)) continue;
        // The water's depth: the deep 0, the surface 255.
        const e = Math.min(-0.05, E[k]!);
        // (World 10b) Toward the near sea (which has no shelf of its own here) the shallows deepen away, so no
        // straight line shows where the near sea's water begins; (World 15) and so toward every block it now meets
        // that it was not designed beside.
        const toSeam = seams(x, z);
        shelf[k] = Math.round(255 * Math.min(1, Math.max(0, 1 + e / DEEP)) * (toSeam < 40 ? sm(2, 40, toSeam) : 1));
        if (river[k]) material[k] = MAT_RIVER;
        continue;
      }
      const hgt = Math.max(1, Math.min(land >= 5 ? RIDGE_TOP : TOP, Math.ceil(d)));
      height[k] = hgt;
      shelf[k] = 255;
      const gi = Math.min(gw - 1, Math.round(x / G)) + Math.min(gw - 1, Math.round(z / G)) * gw;
      const r = own[gi]! >= 0 ? ranges[own[gi]!]! : null;
      const ground: Ground | 'karst' = karst.at[k] && karst.e[k]! >= d - 0.5 ? 'karst' : (r?.ground ?? 'green');
      const kind = KINDS[ground];
      const xm = Math.max(0, x - 1),
        xp = Math.min(size - 1, x + 1),
        zm = Math.max(0, z - 1),
        zp = Math.min(size - 1, z + 1);
      const slope = Math.hypot(E[xp + z * size]! - E[xm + z * size]!, E[x + zp * size]! - E[x + zm * size]!) / 2;
      const patch = fbm(x / 10, z / 10, 53, 2);
      let m = GRASS;
      if (ground === 'karst') m = karst.at[k] === 2 || (hgt >= 5 && patch > 0.32) ? ROCK : GRASS;
      else if (ground === 'sand') m = hgt >= 2 && patch > 0.05 && !beach(x, z) ? GRASS : SAND;
      else if (hgt >= kind.rock + patch * 2 || (hgt >= kind.steep && slope > 0.9 - patch * 0.3)) m = ROCK;
      else if (hgt === 1 && slope < 0.6 && beach(x, z) && fbm(x / 26, z / 26, 59, 2) > -0.15) m = SAND;
      // (World 17) Between the ridges the valleys are green.
      else if ((ground === 'crag' || ground === 'red' || ground === 'rock') && patch > (land >= 5 && slope < 0.7 ? 0.4 : 0.15)) m = ROCK;
      material[k] = m;
      const want = (r?.trees ?? kind.trees) * (ground === 'green' || ground === 'meadow' ? groves(x, z) * 1.6 : 1) * (1 - sm(7, 11, hgt));
      if (m === GRASS && hgt >= (ground === 'green' ? 2 : 1) && (slope < 1.1 || ground === 'karst') && d > 1.2 && h2(x, z, 97) < want) trees.push(k);
    }
  }
  if (land < 6) return arrange({ size, height, material, shelf, trees: Int32Array.from(trees) });
  const isles = remadeIsles({ size, height, material, keep: [...design.anchors, ...towers.map((t) => ({ x: t.x, z: t.z, r: 3 }))], karst: karst.at, trees });
  return arrange({ size, height, material, shelf, trees: Int32Array.from(trees.filter((k) => !isles.own[k])), isles: isles.list });
}

/** (World 15) The designed block (bx, bz)'s place on the chart, or null off the chart. */
function liesAt(bx: number, bz: number): readonly [number, number] | null {
  return ARRANGE[bz]?.[bx] ?? null;
}

/**
 * (World 15) For a designed column: how far it lies from the nearest block it will now meet that it was not designed
 * beside (or the near sea, or the chart's edge where it was designed to meet a block); 99 if none within 40.
 */
function seamsOf(): (x: number, z: number) => number {
  const nb = ARRANGE.length;
  const nearB = [NEAR_AT.x / BLOCK, NEAR_AT.z / BLOCK];
  // Each designed block's changed neighbours: [dx, dz] of the eight round it.
  const changed: [number, number][][] = [];
  for (let bz = 0; bz < nb; bz++) {
    for (let bx = 0; bx < nb; bx++) {
      const at = liesAt(bx, bz)!;
      const list: [number, number][] = [];
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const was = liesAt(bx + dx, bz + dz);
          const cx = at[0] + dx, cz = at[1] + dz;
          const onChart = cx >= 0 && cz >= 0 && cx < nb && cz < nb;
          const same = was ? onChart && was[0] === cx && was[1] === cz : !onChart;
          const near = onChart && cx === nearB[0] && cz === nearB[1];
          if (!same || near) list.push([dx, dz]);
        }
      }
      changed.push(list);
    }
  }
  return (x, z) => {
    const bx = Math.floor(x / BLOCK), bz = Math.floor(z / BLOCK);
    const lx = x - bx * BLOCK, lz = z - bz * BLOCK;
    let d = 99;
    for (const [dx, dz] of changed[bx + bz * nb] ?? []) {
      // The distance to that neighbour's block (its side, or its corner).
      const ox = dx < 0 ? lx + 1 : dx > 0 ? BLOCK - lx : 0,
        oz = dz < 0 ? lz + 1 : dz > 0 ? BLOCK - lz : 0;
      d = Math.min(d, Math.hypot(ox, oz));
    }
    return d;
  };
}

/** (World 15) The geography made on the design, each block moved whole to where it lies (../chart.ts ARRANGE). */
function arrange(g: Geography): Geography {
  const { size } = g;
  const nb = ARRANGE.length;
  if (ARRANGE.every((row, bz) => row.every(([x, z], bx) => x === bx && z === bz))) return g;
  const height = new Uint8Array(g.height.length),
    material = new Uint8Array(g.material.length),
    shelf = new Uint8Array(g.shelf.length);
  for (let bz = 0; bz < nb; bz++) {
    for (let bx = 0; bx < nb; bx++) {
      const [cx, cz] = liesAt(bx, bz)!;
      for (let r = 0; r < BLOCK; r++) {
        const from = (bz * BLOCK + r) * size + bx * BLOCK, to = (cz * BLOCK + r) * size + cx * BLOCK;
        height.set(g.height.subarray(from, from + BLOCK), to);
        material.set(g.material.subarray(from, from + BLOCK), to);
        shelf.set(g.shelf.subarray(from, from + BLOCK), to);
      }
    }
  }
  const trees = Int32Array.from(g.trees, (k) => {
    const x = k % size, [cx, cz] = arranged(x, (k - x) / size);
    return cx + cz * size;
  }).sort();
  if (!g.isles) return { size, height, material, shelf, trees };
  const isles = g.isles.map((i) => {
    const m = i.w >> 1, [cx, cz] = arranged(i.x + m, i.z + m);
    return { ...i, x: cx - m, z: cz - m, ...(i.stop ? { stop: { x: i.stop.x + cx - m - i.x, z: i.stop.z + cz - m - i.z } } : {}) };
  });
  return { size, height, material, shelf, trees, isles };
}

/**
 * (World 10b) The karst towers' elevation, column by column: `e` where `at` is 1 (the tower) or 2 (the scree at its
 * foot). A tower's outline is a circle pushed out and in by two waves of its own (two to three lobes, five to seven
 * bumps) and a little noise, so no tower is round and no two alike; inside it the ground rises sheer from the water to
 * a top that falls only a little toward its rim (a rounded dome, knobbled); outside it the water, but on some sides a
 * low scree of fallen rock. A massif (r 5 or more) is two or three lobes grown together, each its own summit.
 */
function karstOf(towers: readonly Karst[], size: number): { e: Float32Array; at: Uint8Array } {
  const e = new Float32Array(size * size),
    at = new Uint8Array(size * size);
  towers.forEach((t, ti) => {
    const s = ti * 13 + 5;
    const lobes: { x: number; z: number; r: number; h: number }[] = [{ x: t.x, z: t.z, r: t.r, h: t.h }];
    if (t.r >= 5) {
      const n = 1 + Math.floor(h2(ti, 1, 301) * 2);
      for (let i = 0; i < n; i++) {
        const a = h2(ti, i, 302) * Math.PI * 2,
          f = 0.55 + 0.25 * h2(ti, i, 303);
        lobes.push({ x: t.x + Math.cos(a) * t.r * 0.9, z: t.z + Math.sin(a) * t.r * 0.9, r: t.r * f, h: t.h * (0.7 + 0.25 * h2(ti, i, 304)) });
      }
    }
    // Its waves (lobes and bumps), their phases and sizes its own.
    const k1 = 2 + Math.floor(h2(ti, 0, 311) * 2),
      k2 = 5 + Math.floor(h2(ti, 0, 312) * 3);
    const p1 = h2(ti, 0, 313) * 6.283,
      p2 = h2(ti, 0, 314) * 6.283,
      a1 = 0.12 + 0.14 * h2(ti, 0, 315),
      a2 = 0.05 + 0.07 * h2(ti, 0, 316);
    // How much it domes (a pinnacle hardly; a broad tower more), and how much scree lies at its foot.
    const dome = 0.12 + 0.18 * h2(ti, 0, 317),
      scree = 0.6 + 1.6 * h2(ti, 0, 318);
    const reach = t.r * 2.2 + 5;
    for (let z = Math.max(0, Math.floor(t.z - reach)); z <= Math.min(size - 1, Math.ceil(t.z + reach)); z++) {
      for (let x = Math.max(0, Math.floor(t.x - reach)); x <= Math.min(size - 1, Math.ceil(t.x + reach)); x++) {
        const k = x + z * size;
        let best = -1,
          rim = 0;
        for (const l of lobes) {
          const dx = x + 0.5 - l.x,
            dz = z + 0.5 - l.z,
            d = Math.hypot(dx, dz),
            th = Math.atan2(dz, dx);
          const R = l.r * (1 + a1 * Math.sin(k1 * th + p1) + a2 * Math.sin(k2 * th + p2)) + 0.6 * noise(x / 3.3, z / 3.3, 201 + s);
          if (d < R) {
            const u = d / R;
            const v = l.h * (1 - dome * u * u * u) + 0.9 * noise(x / 2.7, z / 2.7, 203 + s) * (0.3 + 0.7 * u);
            best = Math.max(best, v);
          } else if (d < R + 3.5) {
            // The scree: on some sides only, a level or two, never far out.
            const w = scree * (noise(th * 1.6 + s, s * 0.37, 207) + 0.25);
            if (d < R + w) rim = Math.max(rim, d < R + w * 0.5 ? 1.8 : 1.2);
          }
        }
        if (best > 0 && best > e[k]!) {
          e[k] = best;
          at[k] = 1;
        } else if (!at[k] && rim > 0) {
          e[k] = rim;
          at[k] = 2;
        }
      }
    }
  });
  return { e, at };
}

/**
 * (World 10b) The rivers: each runs from the sea up the middle of a valley (where the valleys' noise crosses zero:
 * see the valleys above), from the head of its inlet or fjord inland, while the valley's floor stays low (6 levels)
 * and the range's ground under it is hills, not mountains (`vbase` under 8), at most 110 columns. It is open water
 * at the sea's level, three columns wide and four or five near its mouth (a boat may row up it), and its banks are
 * lowered to a level or two over it, rising unevenly back to the valley's floor: it runs in its valley, not in a
 * trench. Kept from the places' coasts and the lookouts' feet. Returns the river's columns; `inland` and `E` are changed in place.
 */
function rivers(
  inland: Float32Array,
  E: Float32Array,
  size: number,
  vline: (x: number, z: number) => number,
  vbase: (x: number, z: number) => number,
  anchors: readonly { x: number; z: number; r: number }[],
): Uint8Array {
  const N = size * size;
  const line = new Uint8Array(N);
  const kept = (x: number, z: number): boolean => anchors.some((a) => Math.hypot(x - a.x, z - a.z) < a.r + 10);
  // The middle of each valley: a column whose noise has the other sign from its east or south neighbour's.
  const f = new Float32Array(N).fill(9);
  // (Pushed about a little, so it meanders down its valley's floor.)
  for (let z = 1; z < size - 1; z++) for (let x = 1; x < size - 1; x++) if (inland[x + z * size]! > 0) f[x + z * size] = vline(x, z) + 0.22 * noise(x / 9, z / 9, 333);
  for (let z = 1; z < size - 2; z++) {
    for (let x = 1; x < size - 2; x++) {
      const k = x + z * size,
        a = f[k]!;
      if (Math.abs(a) > 0.6 || inland[k]! <= 0 || inland[k]! > 7) continue;
      const b = f[k + 1]!,
        c = f[k + size]!;
      if (((Math.abs(b) <= 0.6 && a * b <= 0) || (Math.abs(c) <= 0.6 && a * c <= 0)) && vbase(x, z) < 13 && !kept(x, z)) line[k] = 1;
    }
  }
  // From the sea up the valley's middle, as far as it goes: from each mouth its own river (`label`), and where two
  // rivers would meet (a valley over a pass, sea to sea) each stops well short of the other, at their watershed.
  const along = [-1, 1, -size, size, -size - 1, -size + 1, size - 1, size + 1];
  const step = new Int16Array(N).fill(-1),
    label = new Int32Array(N).fill(-1);
  let front: number[] = [];
  const wet = (k: number): boolean => inland[k]! <= 0 && E[k]! > -DEEP + 0.5;
  const mouth = new Uint8Array(N);
  for (let k = size; k < N - size; k++) if (line[k] && along.some((d) => wet(k + d))) mouth[k] = 1;
  let rivers = 0;
  for (let k0 = size; k0 < N - size; k0++) {
    if (!mouth[k0] || label[k0] >= 0) continue;
    // A mouth's columns together: one river.
    const id = rivers++;
    const stack = [k0];
    label[k0] = id;
    step[k0] = 0;
    while (stack.length) {
      const k = stack.pop()!;
      front.push(k);
      for (const d of along) {
        if (!mouth[k + d] || label[k + d]! >= 0) continue;
        label[k + d] = id;
        step[k + d] = 0;
        stack.push(k + d);
      }
    }
  }
  const meet = new Int16Array(rivers).fill(32767);
  for (let n = 1; n <= 110 && front.length; n++) {
    const next: number[] = [];
    for (const k of front) {
      for (const d of along) {
        const e = k + d;
        if (!line[e]) continue;
        if (step[e]! < 0) {
          step[e] = n;
          label[e] = label[k]!;
          next.push(e);
        } else if (label[e] !== label[k]) {
          meet[label[k]!] = Math.min(meet[label[k]!]!, step[k]!);
          meet[label[e]!] = Math.min(meet[label[e]!]!, step[e]!);
        }
      }
    }
    front = next;
  }
  for (let k = 0; k < N; k++) if (step[k]! >= 0 && step[k]! > meet[label[k]!]! - 12) step[k] = -1;
  // A river is a river, not a notch in the shore: one that runs less than 16 columns in is not laid.
  const reach = new Int16Array(rivers);
  for (let k = 0; k < N; k++) if (step[k]! >= 0) reach[label[k]!] = Math.max(reach[label[k]!]!, step[k]!);
  for (let k = 0; k < N; k++) if (step[k]! >= 0 && reach[label[k]!]! < 16) step[k] = -1;
  // Its bed: its middle and the columns round it (wider toward its mouth), never more than three columns from it.
  const river = new Uint8Array(N);
  for (let k = size * 3; k < N - size * 3; k++) {
    const n = step[k]!;
    if (n < 0) continue;
    const r = n < 25 ? 2 : 1;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dz) <= r + (n < 25 ? 0 : 1) && inland[k + dx + dz * size]! > 0) river[k + dx + dz * size] = 1;
  }
  // Its banks: a level or two over it, rising back unevenly to the valley's floor over a few columns.
  const dist = new Uint8Array(N).fill(255);
  let ring: number[] = [];
  for (let k = 0; k < N; k++) {
    if (!river[k]) continue;
    dist[k] = 0;
    ring.push(k);
    inland[k] = 0;
    E[k] = Math.min(E[k]!, -0.45);
  }
  for (let n = 1; n <= 5 && ring.length; n++) {
    const next: number[] = [];
    for (const k of ring) {
      for (const d of [-1, 1, -size, size]) {
        const e = k + d;
        if (e < 0 || e >= N || dist[e]! <= n || inland[e]! <= 0) continue;
        dist[e] = n;
        next.push(e);
        const x = e % size,
          z = (e - x) / size;
        inland[e] = Math.min(inland[e]!, 0.5 + n * (0.55 + 0.45 * noise(x / 7, z / 7, 331)) + 0.6 * noise(x / 3, z / 3, 332));
      }
    }
    ring = next;
  }
  return river;
}

/**
 * The land tidied in place (`inland` > 0 is land): channels a boat cannot use filled, land touching only by a corner
 * joined, islands of a few columns and ponds of a few columns gone.
 */
function tidy(inland: Float32Array, size: number, river?: Uint8Array): void {
  const N = size * size;
  const land = (k: number): boolean => inland[k]! > 0;
  // One- and two-column channels, and corners: water with land on both sides becomes low shore.
  const channels = (): void => {
    for (let pass = 0; pass < 2; pass++) {
      const fill: number[] = [];
      for (let z = 2; z < size - 2; z++) {
        for (let x = 2; x < size - 2; x++) {
          const k = x + z * size;
          if (land(k)) continue;
          const w = land(k - 1),
            e = land(k + 1),
            n = land(k - size),
            s = land(k + size);
          // (A river, two columns wide or more, keeps its water: only a one-column stretch of it is filled.)
          if (river?.[k]) {
            if ((w && e) || (n && s)) fill.push(k);
          } else if ((w && (e || land(k + 2))) || (e && land(k - 2)) || (n && (s || land(k + 2 * size))) || (s && land(k - 2 * size))) fill.push(k);
          else if ((land(k - size - 1) && land(k + size + 1) && !n && !s) || (land(k - size + 1) && land(k + size - 1) && !n && !s)) fill.push(k);
        }
      }
      for (const k of fill) inland[k] = 0.5;
    }
  };
  channels();
  // Land joined only corner to corner: one of the two water corners filled.
  for (let z = 1; z < size - 1; z++) {
    for (let x = 1; x < size - 1; x++) {
      const k = x + z * size;
      if (!land(k)) continue;
      if (land(k + size + 1) && !land(k + 1) && !land(k + size)) inland[k + 1] = 0.5;
      if (land(k + size - 1) && !land(k - 1) && !land(k + size)) inland[k - 1] = 0.5;
    }
  }
  // Specks (islands under 4 columns) sink; ponds (water under 40 columns shut in by land) fill.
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
    if (cells.length < 4) for (const k of cells) inland[k] = 0;
  }
  // Open water, flooded from the chart's corner (always sea).
  const open = new Uint8Array(N);
  open[N - 1] = 1;
  stack.push(N - 1);
  while (stack.length) {
    const k = stack.pop()!,
      x = k % size;
    for (const d of [-1, 1, -size, size]) {
      const e = k + d;
      if (e < 0 || e >= N || open[e] || land(e) || (d === -1 && x === 0) || (d === 1 && x === size - 1)) continue;
      open[e] = 1;
      stack.push(e);
    }
  }
  for (let k0 = 0; k0 < N; k0++) {
    if (open[k0] || land(k0) || mark[k0] === 2) continue;
    if (inNearD(k0 % size, Math.floor(k0 / size))) continue;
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
  // (World 10) Sinking a speck can leave a channel between the land either side of it: filled the same way.
  channels();
}

export const MATS = { WATER, SAND, GRASS, ROCK, RIVER: MAT_RIVER } as const;
