// Small pure helpers shared by both island generators (src/terrain/terrain.ts
// and src/terrain/terrain2.ts). Moved out of terrain.ts unchanged, so
// generator 1 still makes exactly the islands it always made (its digest is
// pinned in terrain.test.ts).

import { COLUMNS as N } from '@/core/grid';
import { columnIndex, inColumnBounds, SIZE_X } from '@/core/grid';
import { rand } from '@/core/rand';

/** Columns on the map open now (a live binding). */
export { N };
export const D4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

// (Platform 17b) The noise's lattice values are `rand(seed, layer, a, b)` (src/core/rand.ts), worked out here from the
// hash's state after the seed and the layer, so the layer's letters are hashed once a call, not six times, and no
// argument lists are made: the same numbers, bit for bit (noise.test.ts holds them to rand), in a fraction of the time.
// The murmur3 rounds are rand.ts's own (a frozen file: copied, not imported).
function mix(h: number, k: number): number {
  k = Math.imul(k, 0xcc9e2d51);
  k = (k << 15) | (k >>> 17);
  k = Math.imul(k, 0x1b873593);
  h ^= k;
  h = (h << 13) | (h >>> 19);
  return (Math.imul(h, 5) + 0xe6546b64) | 0;
}
function fmix(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
/** The hash's state after the seed and a string's letters (its end not yet marked). */
function lettersState(seed: number, s: string): number {
  let h = mix(0x9747b28c, seed | 0);
  for (let j = 0; j < s.length; j++) h = mix(h, s.charCodeAt(j));
  return h;
}
/** rand(seed, layer, a, b) for integers a, b, from the state after the seed and the layer (its end marked). */
function corner(h: number, a: number, b: number): number {
  h = mix(mix(h, a | 0), 0x6e);
  h = mix(mix(h, b | 0), 0x6e);
  return fmix(h ^ 3) / 4294967296;
}
/** Whether a lattice index is hashed as an integer by rand (and its neighbour too). */
const whole = (i: number): boolean => i >= -0x80000000 && i < 0xffffffff;

/** Value noise from the state `h` after the seed and the layer `layer + suffix` (see valueNoise). */
function noiseFrom(h: number, seed: number, layer: string, suffix: string, x: number, z: number, size: number): number {
  const fx = x / size;
  const fz = z / size;
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const tx = smooth(fx - ix);
  const tz = smooth(fz - iz);
  if (!whole(ix) || !whole(iz)) {
    // (Never on a map: as rand hashes a number that is not a 32-bit integer.)
    const v = (a: number, b: number): number => rand(seed, layer + suffix, a, b);
    const top = v(ix, iz) + (v(ix + 1, iz) - v(ix, iz)) * tx;
    const bot = v(ix, iz + 1) + (v(ix + 1, iz + 1) - v(ix, iz + 1)) * tx;
    return top + (bot - top) * tz;
  }
  const v00 = corner(h, ix, iz), v10 = corner(h, ix + 1, iz), v01 = corner(h, ix, iz + 1), v11 = corner(h, ix + 1, iz + 1);
  const top = v00 + (v10 - v00) * tx;
  const bot = v01 + (v11 - v01) * tx;
  return top + (bot - top) * tz;
}

/** Value noise in [0, 1) on a lattice of the given cell size. */
export function valueNoise(seed: number, layer: string, x: number, z: number, size: number): number {
  return noiseFrom(mix(lettersState(seed, layer), 0x73 + layer.length), seed, layer, '', x, z, size);
}

/** Two octaves of value noise, in [0, 1). */
export function fbm(seed: number, layer: string, x: number, z: number, size: number): number {
  // (The layers `layer + '1'` and `layer + '2'`, their letters hashed once.)
  const s = lettersState(seed, layer), end = 0x73 + layer.length + 1;
  const a = noiseFrom(mix(mix(s, 49), end), seed, layer, '1', x, z, size);
  const b = noiseFrom(mix(mix(s, 50), end), seed, layer, '2', x, z, size / 2);
  return (a * 2 + b) / 3;
}

export function hAt(h: Uint8Array, x: number, z: number): number {
  return inColumnBounds(x, z) ? h[columnIndex(x, z)]! : 0;
}

export interface Components {
  label: Int32Array;
  sizes: number[];
}
/** Labels 4-connected components of columns where `inSet` is true. Returns labels (−1 outside) and sizes. */
export function components(inSet: (i: number) => boolean): Components {
  const steps = componentsSteps(inSet, 2 ** 30);
  for (let r = steps.next(); ; r = steps.next()) if (r.done) return r.value;
}

/** (Platform 33) `components` so many columns a step. */
export function* componentsSteps(inSet: (i: number) => boolean, most: number): Generator<void, Components> {
  const label = new Int32Array(N).fill(-1);
  let left = most;
  const sizes: number[] = [];
  // (Platform 19) A typed stack and the four sides written out, for the big chart's million columns: the same labels
  // and sizes (a component's number is its first column's turn, whatever order it is walked in).
  const stack = new Int32Array(N);
  const w = SIZE_X, rows = N / SIZE_X;
  for (let start = 0; start < N; start++) {
    if (--left <= 0) {
      left = most;
      yield;
    }
    if (label[start] !== -1 || !inSet(start)) continue;
    const id = sizes.length;
    let size = 0, top = 0;
    label[start] = id;
    stack[top++] = start;
    while (top > 0) {
      if (--left <= 0) {
        left = most;
        yield;
      }
      const i = stack[--top]!;
      size++;
      const x = i % w;
      const z = (i / w) | 0;
      if (x + 1 < w && label[i + 1] === -1 && inSet(i + 1)) {
        label[i + 1] = id;
        stack[top++] = i + 1;
      }
      if (x > 0 && label[i - 1] === -1 && inSet(i - 1)) {
        label[i - 1] = id;
        stack[top++] = i - 1;
      }
      if (z + 1 < rows && label[i + w] === -1 && inSet(i + w)) {
        label[i + w] = id;
        stack[top++] = i + w;
      }
      if (z > 0 && label[i - w] === -1 && inSet(i - w)) {
        label[i - w] = id;
        stack[top++] = i - w;
      }
    }
    sizes.push(size);
  }
  return { label, sizes };
}

/** Steps (4-connected) from each column to the nearest column where `source` is true (0 on a source). */
export function distanceFrom(source: (i: number) => boolean): Int32Array {
  const dist = new Int32Array(N).fill(-1);
  const queue: number[] = [];
  for (let i = 0; i < N; i++) {
    if (source(i)) {
      dist[i] = 0;
      queue.push(i);
    }
  }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    const x = i % SIZE_X;
    const z = (i / SIZE_X) | 0;
    for (const [dx, dz] of D4) {
      const nx = x + dx;
      const nz = z + dz;
      if (!inColumnBounds(nx, nz)) continue;
      const j = columnIndex(nx, nz);
      if (dist[j] === -1) {
        dist[j] = dist[i]! + 1;
        queue.push(j);
      }
    }
  }
  return dist;
}

/** Steps (4-connected) from each land column to the nearest water column. */
export function coastDistance(h: Uint8Array): Int32Array {
  return distanceFrom((i) => h[i] === 0);
}

