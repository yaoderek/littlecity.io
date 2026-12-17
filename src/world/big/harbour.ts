// (World 12) The home island of a landing shaped as 6: a harbour home. Owner: World. Pure and seeded.
//
// Derek, 2026-12-16: "Make the default area pretty flat. Have a much bigger harbour, because a lot of the game is
// water-based. Have a C-shaped bay, and that should be where you crash: you crash on the beach next to the C-shaped
// bay." So, drawn here on its own grid (as the old home landmass was drawn from the island generator):
//
//   the bay      a big round bay (33 to 36 across, 23 to 26 deep) cut into the island's outer shore, its mouth
//                narrower than its middle (14 to 17 across and a little aslant, a galleon's room and more): the land
//                curls round it in a C, a headland at each horn. Its shores run straight along a grid line for a stretch on every side (a superellipse),
//                so a shipyard's slip and quay fit off them; a band of sand at the lowest level runs all round it.
//   the island   a wide, gently rising island round the bay, about 80 to 90 across: flat (the lowest level) round the
//                camp and the bay, a terrace or two further off, higher ground only toward its far end (a hill),
//                the headlands a little higher with rock at their tips, sand on the low outer shores. Every column
//                of it lies within a tethered house's light of the camp (the old landing's rule).
//   the camp     where the fire is wanted: on the flat ground behind the bay's back shore, a little to one side of its
//                middle, a few columns up from the sand (the wreck is laid on that sand, at the bay's edge, by the
//                landing's shaping, ./empire-world.ts): the bay before her, the town's ground round and behind her,
//                the first fire's light over the bay's inner half and its shore, where her docks and shipyard go.
//   the stream   a short stream from the bay's back corner on the camp's far side, inland.
//
// The bay always opens toward the near corner's open sea (west or north, by the seed), and its shores run along the
// grid's lines. Answers its own grid (w × d), as the island generator's drawn islands are, and the camp, the cove (bay
// water off the camp's shore), the bay's middle and its ways, all in that grid.

import { hash, randInt, randRange } from '@/core/rand';
import { MAT } from '@/core/world';
import { MAT_RIVER } from '@/terrain/terrain2';

export interface Harbour {
  w: number;
  d: number;
  height: Uint8Array;
  material: Uint8Array;
  /** Its land's box in its own grid: x0 ≤ x < x1. */
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  area: number;
  /** Where the fire is wanted (own grid). */
  camp: { x: number; z: number };
  /** Bay water a few columns off the camp's shore (own grid). */
  cove: { x: number; z: number };
  /** The bay's middle (own grid). */
  bay: { x: number; z: number };
  /** The way out of the bay through its mouth, and the way across it toward the camp's flank (grid axes). */
  out: { x: number; z: number };
  side: { x: number; z: number };
  /** The bay's half depth and half width (columns), and its mouth's half width. */
  size: { depth: number; width: number; mouth: number };
  /** The stream's columns (own grid indices), river water. */
  stream: number[];
}

/** The grid it is drawn on, columns a side. */
const W = 120;
/** No column of land further than this from the camp (the tether and a small light's reach, less a margin). */
export const HARBOUR_REACH = 46;

// Smooth value noise, -1 to 1.
function h2(x: number, z: number, s: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, z: number, s: number): number {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = h2(ix, iz, s), b = h2(ix + 1, iz, s), c = h2(ix, iz + 1, s), d = h2(ix + 1, iz + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
/** Noise round a circle: the same at θ and θ + 2π. */
const ring = (t: number, f: number, s: number): number => noise(Math.cos(t) * f + 50, Math.sin(t) * f + 50, s);

export function harbourIsland(seed: number): Harbour {
  const s = hash(seed, 'harbour') | 0;
  const c = W / 2;
  // The ways: out of the bay (toward the near corner's open sea: west or north), and across it to the camp's flank.
  const west = randInt(0, 1, seed, 'harbour-out') === 0;
  const out = west ? { x: -1, z: 0 } : { x: 0, z: -1 };
  const flip = randInt(0, 1, seed, 'harbour-side') === 0 ? 1 : -1;
  const side = { x: -out.z * flip, z: out.x * flip };
  // The bay (its middle the grid's), its mouth, the island round it (its middle behind the bay and toward the camp).
  const au = randRange(11.5, 13, seed, 'bay-depth'), av = randRange(16.5, 18, seed, 'bay-width'), p = 2.6;
  const mw = randRange(7, 8.5, seed, 'bay-mouth'), mc = randRange(-2, 2, seed, 'bay-mouth-at');
  // (The mouth runs out a little aslant: one horn reaches further round than the other.)
  const curl = randRange(0.25, 0.5, seed, 'bay-curl') * (randInt(0, 1, seed, 'bay-curl-way') ? 1 : -1);
  // The camp behind the bay's back shore, a little to one side of its middle; the island round it.
  const camp = { u: -au - 4.5, v: randRange(2.5, 7, seed, 'camp-v') };
  const ou = camp.u + randRange(1, 4, seed, 'isle-u'), ov = randRange(-2, 2, seed, 'isle-v');
  const Ru = randRange(39, 42, seed, 'isle-ru'), Rv = randRange(41, 45, seed, 'isle-rv');
  // Coves bitten into the outer shore and capes standing out from it, never at the bay's mouth (its horns are the C).
  const bends: { at: number; by: number; wide: number }[] = [];
  for (let i = 0, n = randInt(3, 5, seed, 'bends'); bends.length < n && i < 30; i++) {
    const at = randRange(-Math.PI, Math.PI, seed, 'bend-at', i);
    if (Math.abs(at) < 1.25 || bends.some((b) => Math.abs(Math.atan2(Math.sin(at - b.at), Math.cos(at - b.at))) < 0.6)) continue;
    const cove = randInt(0, 2, seed, 'bend-kind', i) > 0;
    bends.push(cove ? { at, by: -randRange(0.08, 0.15, seed, 'bend-by', i), wide: randRange(0.07, 0.13, seed, 'bend-w', i) } : { at, by: randRange(0.06, 0.11, seed, 'bend-by', i), wide: randRange(0.12, 0.2, seed, 'bend-w', i) });
  }
  const N = W * W;
  const uOf = (x: number, z: number): number => (x - c) * out.x + (z - c) * out.z;
  const vOf = (x: number, z: number): number => (x - c) * side.x + (z - c) * side.z;
  const at = (u: number, v: number): { x: number; z: number } => ({ x: Math.round(c + out.x * u + side.x * v), z: Math.round(c + out.z * u + side.z * v) });

  // ── land and water ──
  const land = new Uint8Array(N);
  const bayW = new Uint8Array(N);
  for (let z = 0; z < W; z++) {
    for (let x = 0; x < W; x++) {
      const u = uOf(x + 0.5, z + 0.5), v = vOf(x + 0.5, z + 0.5);
      const du = u - ou, dv = v - ov, t = Math.atan2(dv, du);
      const r = Math.sqrt((du / Ru) ** 2 + (dv / Rv) ** 2);
      let edge = 1 + 0.09 * ring(t, 1.3, s) + 0.06 * ring(t, 2.6, s + 7) + 0.045 * ring(t, 5, s + 1) + 0.025 * noise(u / 3, v / 3, s + 2);
      for (const b of bends) {
        const dt = Math.atan2(Math.sin(t - b.at), Math.cos(t - b.at));
        edge += b.by * Math.exp(-((dt / b.wide) ** 2));
      }
      const fromCamp = Math.hypot(u - camp.u, v - camp.v);
      const inIsle = r < edge && fromCamp < HARBOUR_REACH - 2.2 + 1.8 * ring(Math.atan2(v - camp.v, u - camp.u), 2.2, s + 3);
      // The bay: a squared circle (its shores straight for a stretch on every side), barely wobbled.
      const wob = 0.02 * noise(u / 6, v / 6, s + 4);
      const inBay = (Math.abs(u) / au) ** p + (Math.abs(v) / av) ** p <= 1 + wob;
      // The mouth: from the bay's outer half out to sea, widening a little as it goes.
      const inMouth = u > au * 0.45 && Math.abs(v - mc - curl * Math.max(0, u - au * 0.6)) < mw + Math.max(0, u - au - 4) * 0.3 + 1.3 * noise(u / 5, v / 5, s + 5);
      const k = x + z * W;
      if (inBay || inMouth) bayW[k] = 1;
      if (inIsle && !inBay && !inMouth) land[k] = 1;
    }
  }
  tidy(land, W);
  // ── distances: to any water, to the bay's ──
  const dW = chamfer(land, W, (k) => !land[k]);
  const dBay = chamfer(land, W, (k) => !land[k] && bayW[k] === 1);
  const dSea = chamfer(land, W, (k) => !land[k] && !bayW[k]);
  // ── heights ──
  const height = new Uint8Array(N), material = new Uint8Array(N);
  const Pc = at(camp.u, camp.v);
  const tips = [at(au + 4, mc + mw + 4), at(au + 4, mc - mw - 4)];
  const hill = at(ou - Ru * 0.55, -camp.v * 3);
  const e = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    if (!land[k]) continue;
    const x = k % W, z = (k - x) / W;
    const dP = Math.hypot(x - Pc.x, z - Pc.z);
    let v = 1 + Math.max(0, dP - 16 + 5 * noise(x / 9, z / 9, s + 6)) / 8;
    for (const t of tips) v += 1.7 * Math.exp(-((x - t.x) ** 2 + (z - t.z) ** 2) / 45);
    v += 2.2 * Math.exp(-((x - hill.x) ** 2 + (z - hill.z) ** 2) / 140);
    // Gentle shores by the camp and the bay; the far shores may stand up in low cliffs.
    v = Math.min(v, 1 + dW[k]! * (0.7 + 0.8 * Math.min(1, Math.max(0, (dP - 26) / 8))));
    if (dBay[k]! <= 3.2 || dP <= 8) v = 1;
    e[k] = v;
  }
  for (let k = 0; k < N; k++) if (land[k]) height[k] = Math.max(1, Math.min(8, Math.floor(e[k]!)));
  settle(height, land, W);
  // Flat again where it must be: the bay's sandy shore and the camp.
  for (let k = 0; k < N; k++) {
    if (!land[k]) continue;
    const x = k % W, z = (k - x) / W;
    if (dBay[k]! <= 3.2 || Math.hypot(x - Pc.x, z - Pc.z) <= 8) height[k] = 1;
  }
  // ── ground ──
  for (let k = 0; k < N; k++) {
    if (!land[k]) {
      material[k] = MAT.water;
      continue;
    }
    const x = k % W, z = (k - x) / W, hgt = height[k]!;
    let m: number = MAT.grass;
    if (hgt === 1 && (dBay[k]! <= 2.2 || dW[k]! <= 1.5)) m = MAT.sand;
    if (hgt >= 2 && dW[k]! <= 1.5 && tips.some((t) => Math.hypot(x - t.x, z - t.z) <= 7)) m = MAT.rock;
    if (hgt >= 3 && dW[k]! <= 1.5) m = MAT.rock;
    // Steep ground (two levels down beside it) is rock.
    if (m === MAT.grass && [k - 1, k + 1, k - W, k + W].some((n) => land[n] && height[n]! <= hgt - 2)) m = MAT.rock;
    material[k] = m;
  }
  // ── the stream: from the bay's far back corner inland ──
  const stream: number[] = [];
  {
    const start = at(-au * 0.72, -av * 0.72);
    // The land column nearest that point that touches the bay.
    let best = -1, bd = Infinity;
    for (let z = start.z - 6; z <= start.z + 6; z++)
      for (let x = start.x - 6; x <= start.x + 6; x++) {
        const k = x + z * W;
        if (!land[k] || ![k - 1, k + 1, k - W, k + W].some((n) => bayW[n] && !land[n])) continue;
        const d = Math.hypot(x - start.x, z - start.z);
        if (d < bd) [bd, best] = [d, k];
      }
    if (best >= 0) {
      // Inland: away from the bay's middle, bending a little.
      let px = (best % W) + 0.5, pz = Math.floor(best / W) + 0.5;
      let hx = px - c, hz = pz - c;
      const l0 = Math.hypot(hx, hz) || 1;
      [hx, hz] = [hx / l0, hz / l0];
      const want = randInt(11, 15, seed, 'stream');
      let cx = Math.floor(px), cz = Math.floor(pz);
      for (let i = 0; stream.length < want && i < 40; i++) {
        const turn = randRange(-0.3, 0.3, seed, 'stream-bend', i);
        [hx, hz] = [hx * Math.cos(turn) - hz * Math.sin(turn), hx * Math.sin(turn) + hz * Math.cos(turn)];
        px += hx;
        pz += hz;
        let stop = false;
        while (!stop && (cx !== Math.floor(px) || cz !== Math.floor(pz))) {
          if (Math.abs(Math.floor(px) - cx) >= Math.abs(Math.floor(pz) - cz)) cx += Math.sign(Math.floor(px) - cx);
          else cz += Math.sign(Math.floor(pz) - cz);
          const k = cx + cz * W;
          if (stream.includes(k)) continue;
          // Never out to the sea on the far side, never up a hill.
          if (!land[k] || dSea[k]! < 5 || height[k]! > 2) stop = true;
          else stream.push(k);
        }
        if (stop) break;
      }
      if (stream.length < 6) stream.length = 0;
      for (const k of stream) {
        height[k] = 0;
        material[k] = MAT_RIVER;
      }
    }
  }
  // ── the box, the cove ──
  let x0 = W, z0 = W, x1 = 0, z1 = 0, area = 0;
  for (let k = 0; k < N; k++) {
    if (!height[k]) continue;
    const x = k % W, z = (k - x) / W;
    area++;
    x0 = Math.min(x0, x);
    z0 = Math.min(z0, z);
    x1 = Math.max(x1, x + 1);
    z1 = Math.max(z1, z + 1);
  }
  const cove = at(-au + 3.5, camp.v);
  return {
    w: W, d: W, height, material, x0, z0, x1, z1, area,
    camp: Pc, cove, bay: at(0, 0), out, side, size: { depth: au, width: av, mouth: mw }, stream,
  };
}

/**
 * The land tidied in place: only its biggest piece kept, water shut in by it filled, one-column spits and notches
 * smoothed away (a column of land with one land neighbour sinks; one of water with three rises).
 */
function tidy(land: Uint8Array, w: number): void {
  const N = w * w;
  for (let pass = 0; pass < 3; pass++) {
    const flip: number[] = [];
    for (let z = 1; z < w - 1; z++)
      for (let x = 1; x < w - 1; x++) {
        const k = x + z * w;
        const n = land[k - 1]! + land[k + 1]! + land[k - w]! + land[k + w]!;
        if (land[k] && n <= 1) flip.push(k);
        else if (!land[k] && n >= 3) flip.push(k);
        // Land joined only corner to corner.
        else if (!land[k] && ((land[k - 1] && land[k + 1]) || (land[k - w] && land[k + w]))) flip.push(k);
      }
    for (const k of flip) land[k] ^= 1;
  }
  // The biggest piece.
  const piece = new Int32Array(N).fill(-1);
  let best = -1, bestN = 0;
  for (let k0 = 0; k0 < N; k0++) {
    if (!land[k0] || piece[k0]! >= 0) continue;
    const q = [k0];
    piece[k0] = k0;
    for (let i = 0; i < q.length; i++) {
      const k = q[i]!;
      for (const n of [k - 1, k + 1, k - w, k + w]) {
        if (n < 0 || n >= N || !land[n] || piece[n]! >= 0) continue;
        piece[n] = k0;
        q.push(n);
      }
    }
    if (q.length > bestN) [best, bestN] = [k0, q.length];
  }
  for (let k = 0; k < N; k++) if (land[k] && piece[k] !== best) land[k] = 0;
  // Water shut in: filled.
  const sea = new Uint8Array(N);
  const q = [0];
  sea[0] = 1;
  for (let i = 0; i < q.length; i++) {
    const k = q[i]!, x = k % w;
    for (const n of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) {
      if (n < 0 || n >= N || sea[n] || land[n]) continue;
      sea[n] = 1;
      q.push(n);
    }
  }
  for (let k = 0; k < N; k++) if (!land[k] && !sea[k]) land[k] = 1;
}

/** Distance (columns, a chamfer's 1 and 1.41) from every land column to the nearest column `from` says. */
function chamfer(land: Uint8Array, w: number, from: (k: number) => boolean): Float32Array {
  const N = w * w, d = new Float32Array(N).fill(1e9);
  for (let k = 0; k < N; k++) if (from(k)) d[k] = 0;
  const D = Math.SQRT2;
  for (let z = 0; z < w; z++)
    for (let x = 0; x < w; x++) {
      const k = x + z * w;
      if (x > 0) d[k] = Math.min(d[k]!, d[k - 1]! + 1);
      if (z > 0) d[k] = Math.min(d[k]!, d[k - w]! + 1);
      if (x > 0 && z > 0) d[k] = Math.min(d[k]!, d[k - w - 1]! + D);
      if (x < w - 1 && z > 0) d[k] = Math.min(d[k]!, d[k - w + 1]! + D);
    }
  for (let z = w - 1; z >= 0; z--)
    for (let x = w - 1; x >= 0; x--) {
      const k = x + z * w;
      if (x < w - 1) d[k] = Math.min(d[k]!, d[k + 1]! + 1);
      if (z < w - 1) d[k] = Math.min(d[k]!, d[k + w]! + 1);
      if (x < w - 1 && z < w - 1) d[k] = Math.min(d[k]!, d[k + w + 1]! + D);
      if (x > 0 && z < w - 1) d[k] = Math.min(d[k]!, d[k + w - 1]! + D);
    }
  void land;
  return d;
}

/**
 * Heights settled in place: a column standing alone at its level (no more than one of its eight neighbours at it)
 * takes the level most of its neighbours have, so no lone step or pit is left.
 */
function settle(height: Uint8Array, land: Uint8Array, w: number): void {
  for (let pass = 0; pass < 3; pass++) {
    const set: [number, number][] = [];
    for (let z = 1; z < w - 1; z++)
      for (let x = 1; x < w - 1; x++) {
        const k = x + z * w;
        if (!land[k]) continue;
        const count = new Map<number, number>();
        let same = 0;
        for (const n of [k - 1, k + 1, k - w, k + w, k - w - 1, k - w + 1, k + w - 1, k + w + 1]) {
          if (!land[n]) continue;
          if (height[n] === height[k]) same++;
          count.set(height[n]!, (count.get(height[n]!) ?? 0) + 1);
        }
        if (same > 1 || count.size === 0) continue;
        let lv = height[k]!, most = -1;
        for (const [l, n] of count) if (n > most || (n === most && l < lv)) [lv, most] = [l, n];
        set.push([k, lv]);
      }
    for (const [k, l] of set) height[k] = l;
  }
}
