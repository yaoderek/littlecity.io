// An Empire region's land (design 8.1): the second island generator's island for the region's seed,
// then shaped to its bounty so the bounty reads from the sea; or a skerry. Owner: Voyage.
//
//   island, forest, ruins, port, nest   as generated
//   plain    broad and flat: nothing above level 2, the odd lone rise smoothed away
//   shoals   low sand: nothing above level 2, every shore and low column sand, and a reef of rock
//            specks scattered in the water round it
//   marble   a steep island whose every face of two levels or more, and its heights, are rock
//   snow     as generated (the view holds it at winter)
//   skerry   one to four columns of rock or sand in open water
//
// The chart (src/empire/chart.ts) maps each bounty to a shape and picks each island's seed so its first
// roll already suits it (a steep island for marble, an archipelago for shoals, a gentle one for a plain:
// `suits` below); this only finishes it.
// Every region keeps its channels: columns under CHANNEL or over REGION − 1 − CHANNEL are always
// open sea, whatever the generator did (it keeps five columns clear anyway).
//
// Pure and seeded. Free build never calls any of this: its islands are generateTerrain's, untouched.

import { columnIndex, inColumnBounds, SIZE_X, SIZE_Z } from '@/core/grid';
import { hash, rand, randInt } from '@/core/rand';
import { MAT, type Terrain } from '@/core/world';
import { D4, distanceFrom, fbm, hAt, N } from '../noise';
import { generateTerrain } from '../terrain';
import { generateIsland2, MAT_RIVER, rollCharacter, type IslandCharacter } from '../terrain2';

/** The outer columns of every Empire region that are deep water (CHANNEL in src/empire/api.ts). */
export const CHANNEL_COLUMNS = 3;
const CHANNEL = CHANNEL_COLUMNS;

/** How an island is finished for its bounty: the chart (src/empire/chart.ts) maps each bounty to one. */
export type LandShape = 'plain' | 'shoals' | 'marble' | 'as-generated';
/** What an island's first roll must be (src/terrain/terrain2.ts rollCharacter). */
export type LandWant = 'any' | 'flat' | 'archipelago' | 'steep' | 'rolling' | 'high' | 'coast';

/** True for a column in a region's channel: deep water, never land, never built on. */
export function inChannel(x: number, z: number): boolean {
  return x < CHANNEL || z < CHANNEL || x > SIZE_X - 1 - CHANNEL || z > SIZE_Z - 1 - CHANNEL;
}

/** Whether a seed's first roll is what an island wants (the chart draws seeds until one is). */
export function suits(want: LandWant, seed: number): boolean {
  const r = rollCharacter(seed);
  const ch: IslandCharacter = r.character;
  switch (want) {
    case 'flat':
      return ch === 'gentle' && r.rivers === 0;
    case 'archipelago':
      return ch === 'archipelago';
    case 'steep':
      return ch === 'steep';
    case 'rolling':
      return ch === 'hilly' || ch === 'gentle';
    case 'high':
      return ch === 'hilly' || ch === 'steep';
    case 'coast':
      return ch !== 'archipelago' && !r.through;
    case 'any':
      return true;
  }
}

/** Where an island sits in its region (ChartRegion.land): its middle, its size, how many islets. */
export interface LandLayout {
  cx: number;
  cz: number;
  scale: number;
  islets: number;
}

/**
 * An island's land: generator 2's island for the seed, sized and set where its layout says (or as the
 * generator made it, with none), finished to a shape, its channels open sea. Islets are two or three
 * small islands from seeds drawn from this one, round the layout's middle.
 */
export function empireLand(shape: LandShape, seed: number, layout?: LandLayout): Terrain {
  const base = generateIsland2(seed, (s) => generateTerrain(s, 1)).terrain;
  let h: Uint8Array, m: Uint8Array;
  if (!layout) {
    h = base.height.slice();
    m = base.material.slice();
  } else if (layout.islets <= 1) {
    [h, m] = placed(base, layout.cx, layout.cz, layout.scale);
  } else {
    h = new Uint8Array(N);
    m = new Uint8Array(N);
    for (let k = 0; k < layout.islets; k++) {
      const s = hash(seed, 'islet', k) | 0;
      const isl = k === 0 ? base : generateIsland2(s, (x) => generateTerrain(x, 1)).terrain;
      const a = rand(seed, 'isletA') * Math.PI * 2 + (k * Math.PI * 2) / layout.islets;
      const d = k === 0 && layout.islets === 3 ? 0 : 7 + rand(seed, 'isletD', k) * 3;
      const sc = layout.scale * (0.55 + rand(seed, 'isletS', k) * 0.25);
      const [hh, mm] = placed(isl, layout.cx + Math.cos(a) * d, layout.cz + Math.sin(a) * d, sc);
      for (let i = 0; i < N; i++) if (hh[i]! > h[i]!) {
        h[i] = hh[i]!;
        m[i] = mm[i]!;
      }
    }
  }
  if (shape === 'plain') flatten(h, m, 2);
  else if (shape === 'shoals') shoals(seed, h, m);
  else if (shape === 'marble') quarry(h, m);
  clearChannels(h, m);
  return { seed: base.seed, height: h, material: m };
}

/**
 * The generator's island resampled: its land's middle moved to (cx, cz), its size times `scale` (nearest
 * column), its heights eased down on a small one so an islet is not a needle. Land past the channels'
 * inner edge (and a column of water inside it) is dropped.
 */
function placed(t: Terrain, cx: number, cz: number, scale: number): [Uint8Array, Uint8Array] {
  let mx = 0, mz = 0, n = 0;
  for (let i = 0; i < N; i++) {
    if (!t.height[i]) continue;
    mx += i % SIZE_X;
    mz += (i / SIZE_X) | 0;
    n++;
  }
  mx /= Math.max(1, n);
  mz /= Math.max(1, n);
  const h = new Uint8Array(N);
  const m = new Uint8Array(N);
  const ease = Math.min(1, 0.45 + 0.55 * scale);
  for (let z = CHANNEL + 1; z < SIZE_Z - CHANNEL - 1; z++) {
    for (let x = CHANNEL + 1; x < SIZE_X - CHANNEL - 1; x++) {
      const sx = Math.round(mx + (x + 0.5 - cx) / scale - 0.5), sz = Math.round(mz + (z + 0.5 - cz) / scale - 0.5);
      if (!inColumnBounds(sx, sz)) continue;
      const j = columnIndex(sx, sz);
      const v = t.height[j]!;
      const i = columnIndex(x, z);
      m[i] = t.material[j]!;
      h[i] = v === 0 ? 0 : Math.max(1, Math.round(v * ease));
    }
  }
  // Water is water (a source column of the generator's river stays river).
  for (let i = 0; i < N; i++) if (!h[i] && m[i] !== MAT_RIVER) m[i] = MAT.water;
  return [h, m];
}

// ─────────────────────────────────────────────────────────────── shaping ──

function clearChannels(h: Uint8Array, m: Uint8Array): void {
  for (let z = 0; z < SIZE_Z; z++) {
    for (let x = 0; x < SIZE_X; x++) {
      if (!inChannel(x, z)) continue;
      const i = columnIndex(x, z);
      h[i] = 0;
      m[i] = MAT.water;
    }
  }
}

/** No land above `top`; a lone column standing above all four sides comes down. Rock on low ground goes to grass. */
function flatten(h: Uint8Array, m: Uint8Array, top: number): void {
  for (let i = 0; i < N; i++) if (h[i]! > top) h[i] = top;
  for (let i = 0; i < N; i++) {
    if (h[i]! < 2) continue;
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    let higher = 0;
    for (const [dx, dz] of D4) if (hAt(h, x + dx, z + dz) >= h[i]!) higher++;
    if (higher === 0) h[i] = h[i]! - 1;
  }
  for (let i = 0; i < N; i++) if (h[i]! > 0 && m[i] === MAT.rock) m[i] = MAT.grass;
}

/** Low sand islands with a reef round them. */
function shoals(seed: number, h: Uint8Array, m: Uint8Array): void {
  flatten(h, m, 2);
  const sea = distanceFrom((i) => h[i] === 0);
  for (let i = 0; i < N; i++) {
    if (h[i] === 0) continue;
    // Sand on all low ground within three of the water, and on the low ground beyond where a noise says.
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    if (h[i] === 1 && (sea[i]! <= 3 || fbm(seed, 'dune', x, z, 6) > 0.45)) m[i] = MAT.sand;
  }
  // The reef: rocks in the water two to six columns off the shore, in arcs where a slow noise is high,
  // each a ledge of two to four columns (a lone column draws as a stump), some standing two levels; never in the channel, never touching
  // the land or another rock at a side, so each stands in the water on its own.
  const land = distanceFrom((i) => h[i]! > 0);
  const mine = new Uint8Array(N);
  const open = (x: number, z: number, self: boolean): boolean => {
    if (x <= CHANNEL || z <= CHANNEL || x >= SIZE_X - 1 - CHANNEL || z >= SIZE_Z - 1 - CHANNEL) return false;
    const i = columnIndex(x, z);
    if (h[i] !== 0 || land[i]! < 2) return false;
    for (const [dx, dz] of D4) {
      const v = hAt(h, x + dx, z + dz);
      if (v > 0 && !(self && mine[columnIndex(x + dx, z + dz)] === 1)) return false;
    }
    return true;
  };
  for (let i = 0; i < N; i++) {
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    const d = land[i]!;
    if (d < 2 || d > 6 || fbm(seed, 'reef', x, z, 7) < 0.48 || rand(seed, 'reefRock', i) > 0.035 || !open(x, z, false)) continue;
    mine.fill(0);
    const size = randInt(2, 4, seed, 'reefSize', i);
    const tall = rand(seed, 'reefTall', i) < 0.3 ? 2 : 1;
    let cx = x, cz = z;
    for (let k = 0; k < size; k++) {
      const j = columnIndex(cx, cz);
      h[j] = k === 0 ? tall : 1;
      m[j] = MAT.rock;
      mine[j] = 1;
      const [dx, dz] = D4[randInt(0, 3, seed, 'reefStep', i, k)]!;
      if (!open(cx + dx, cz + dz, true)) break;
      cx += dx;
      cz += dz;
    }
  }
}

/**
 * An old marble quarry: the hill cut into broad benches, one level each and three columns deep, stepping
 * down to the shore; every bench cut stone (rock), only the uncut top grass. The cut faces are clad in
 * white marble and the benches strewn with loose blocks by the starting world (src/empire/sea/start.ts).
 */
function quarry(h: Uint8Array, m: Uint8Array): void {
  const coast = distanceFrom((i) => h[i] === 0);
  let peak = 0;
  for (let i = 0; i < N; i++) peak = Math.max(peak, h[i]!);
  let top = 0;
  for (let i = 0; i < N; i++) {
    if (!h[i]) continue;
    h[i] = Math.max(1, Math.min(peak, 1 + Math.floor((coast[i]! - 1) / 3)));
    top = Math.max(top, h[i]!);
  }
  for (let i = 0; i < N; i++) {
    if (!h[i]) continue;
    if (h[i]! >= 2 && h[i]! < top) m[i] = MAT.rock;
    else if (h[i] === top && top >= 3) m[i] = MAT.grass;
    else if (m[i] === MAT.rock) m[i] = MAT.grass;
  }
}

/** A skerry: one to four columns of rock or sand, somewhere well inside the region. */
export function skerryLand(seed: number): Terrain {
  const h = new Uint8Array(N);
  const m = new Uint8Array(N);
  const n = randInt(1, 4, seed, 'skerry');
  const sand = rand(seed, 'skerrySand') < 0.35;
  let x = randInt(10, SIZE_X - 11, seed, 'skx');
  let z = randInt(10, SIZE_Z - 11, seed, 'skz');
  for (let k = 0; k < n; k++) {
    if (inColumnBounds(x, z)) {
      const i = columnIndex(x, z);
      h[i] = sand ? 1 : k === 0 && n >= 3 ? 2 : 1;
      m[i] = sand ? MAT.sand : MAT.rock;
    }
    const [dx, dz] = D4[randInt(0, 3, seed, 'skstep', k)]!;
    x += dx;
    z += dz;
  }
  return { seed, height: h, material: m };
}
