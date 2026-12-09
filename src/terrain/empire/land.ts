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
import { rand, randInt } from '@/core/rand';
import { MAT, type Terrain } from '@/core/world';
import { D4, distanceFrom, fbm, hAt, N } from '../noise';
import { generateTerrain } from '../terrain';
import { generateIsland2, rollCharacter, type IslandCharacter } from '../terrain2';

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

/** An island's land: generator 2's island for the seed, finished to a shape, its channels open sea. */
export function empireLand(shape: LandShape, seed: number): Terrain {
  const t = generateIsland2(seed, (s) => generateTerrain(s, 1)).terrain;
  const h = t.height.slice();
  const m = t.material.slice();
  if (shape === 'plain') flatten(h, m, 2);
  else if (shape === 'shoals') shoals(seed, h, m);
  else if (shape === 'marble') marble(h, m);
  clearChannels(h, m);
  return { seed: t.seed, height: h, material: m };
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
  // The reef: rock specks in the water two to five columns off the shore, never in the channel.
  const land = distanceFrom((i) => h[i]! > 0);
  for (let i = 0; i < N; i++) {
    if (h[i] !== 0) continue;
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    if (x < CHANNEL + 1 || z < CHANNEL + 1 || x > SIZE_X - 2 - CHANNEL || z > SIZE_Z - 2 - CHANNEL) continue;
    const d = land[i]!;
    if (d < 2 || d > 5) continue;
    // In arcs (where a slow noise is high), thinly.
    if (fbm(seed, 'reef', x, z, 7) < 0.5 || rand(seed, 'reefSpeck', i) > 0.32) continue;
    // A speck never touches another speck or the land at a side: each stands alone in the water.
    let touches = false;
    for (const [dx, dz] of D4) if (hAt(h, x + dx, z + dz) > 0) touches = true;
    if (touches) continue;
    h[i] = 1;
    m[i] = MAT.rock;
  }
}

/** Rock on every face of two levels or more and on the heights: cliffs that read from far off. */
function marble(h: Uint8Array, m: Uint8Array): void {
  let top = 0;
  for (let i = 0; i < N; i++) top = Math.max(top, h[i]!);
  const out = m.slice();
  for (let i = 0; i < N; i++) {
    if (h[i]! < 2) continue;
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    let drop = 0;
    for (const [dx, dz] of D4) drop = Math.max(drop, h[i]! - hAt(h, x + dx, z + dz));
    if (drop >= 2 || h[i]! >= Math.max(4, top - 3)) out[i] = MAT.rock;
  }
  m.set(out);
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
