// Shaping the land (design section 6, "Shaping the land"): the island a
// world stands on is the generated island with the player's changed columns
// laid over it (World.terrainEdits, column index → height).
//
// Everything here is pure and derived. The player only ever changes heights;
// materials follow from the heights the way the generators make them, so
// edited ground looks generated:
//
//   water   sea where it joins the open water at the map's edge; a river
//           where a dug column lies in a narrow channel (one to three wide,
//           three or more long, or joined to a river); a pond where it is
//           shut in. Water the generator made keeps its own material unless
//           it is shut in; (Platform 19b) water the generator itself shut in
//           (the big chart's lakes and inland rivers) keeps its own while it
//           stays shut in, so the first dab anywhere leaves them as they are.
//   land    columns whose neighbourhood did not change keep the generator's
//           material exactly. Elsewhere: sand at height 1 beside the sea
//           (and beside a river near its mouth), grass, and rock on
//           cliff rims, gorge walls and high summits (generator 2's rules).
//
// islandOf(world, terrain) is the one way to get the island for a world: it
// accepts the generated island or any island derived from it, and is
// memoised per (base, edits), so callers may pass whichever they hold.

import { columnIndex, inColumnBounds, SIZE_X, SIZE_Z } from '@/core/grid';
import { MAT, type Terrain, type World } from '@/core/world';
import { ISLAND2 } from '@/style/island2';
import { noteMoved } from './moved';
import { componentsSteps, D4, fbm, N } from './noise';
import { MAT_RIVER } from './terrain2';

/** Material of water shut in by land (not joined to the sea): a pond. Not in the frozen MAT table. */
export const MAT_POND = 5;
/** The highest the player may raise the land (design section 6). */
export const LAND_MAX = 10;
/** Columns on every side of the map that always stay sea, so boats can come and go. */
export const LAND_BORDER = 5;

export type TerrainEdits = ReadonlyMap<number, number>;

/** True if the player may reshape this column (it is not in the sea border). */
export function landEditable(x: number, z: number): boolean {
  return x >= LAND_BORDER && z >= LAND_BORDER && x < SIZE_X - LAND_BORDER && z < SIZE_Z - LAND_BORDER;
}

/** Open water that is part of the sea (not a river or a pond): what a lighthouse looks out over. */
export function isSeaWater(t: Terrain, i: number): boolean {
  const m = t.material[i];
  return t.height[i] === 0 && m !== MAT_RIVER && m !== MAT_POND;
}

// ───────────────────────────────────────────────────────── memo ──

/** Derived island → the island it was derived from. */
const bases = new WeakMap<Terrain, Terrain>();
/** Edits map → the island they make on a base (one base per edits map in practice). */
const derived = new WeakMap<TerrainEdits, { base: Terrain; terrain: Terrain }>();

/** The generated (or hand-made) island under a possibly edited one. */
export function baseOf(t: Terrain): Terrain {
  return bases.get(t) ?? t;
}

/**
 * The island this world stands on, given the island it was generated on or
 * any island derived from that one. Never throws on a well-formed world.
 */
export function islandOf(w: Pick<World, 'terrainEdits'>, t: Terrain): Terrain {
  const base = baseOf(t);
  const edits = w.terrainEdits;
  if (!edits || edits.size === 0) return base;
  const hit = derived.get(edits);
  if (hit && hit.base === base) return hit.terrain;
  const terrain = deriveTerrain(base, edits);
  if (terrain !== base) bases.set(terrain, base);
  derived.set(edits, { base, terrain });
  return terrain;
}

/**
 * The edits that make this island from the one it was derived from (none for a generated island). For
 * code handed only an island (Grow a town) that builds a world of its own on it.
 */
export function editsOf(t: Terrain): TerrainEdits | undefined {
  const base = bases.get(t);
  if (!base) return undefined;
  const out = new Map<number, number>();
  for (let i = 0; i < N; i++) if (t.height[i] !== base.height[i]) out.set(i, t.height[i]!);
  if (!out.size) return undefined;
  derived.set(out, { base, terrain: t });
  return out;
}

// ──────────────────────────────────────────────────────── derive ──

const xOf = (i: number): number => i % SIZE_X;
const zOf = (i: number): number => (i / SIZE_X) | 0;

/**
 * The edited island: base heights with the edits laid over, materials derived (see the file header). `whole`: always
 * worked out over the whole island, nothing kept or read from the last one (land-near.test.ts compares the two ways).
 */
export function deriveTerrain(base: Terrain, edits: TerrainEdits, whole = false): Terrain {
  const bh = base.height;
  const h = bh.slice();
  for (const [i, v] of edits) {
    if (Number.isInteger(i) && i >= 0 && i < N) h[i] = Math.max(0, Math.min(LAND_MAX, v | 0));
  }
  // (Platform 19b) Only the edited columns can differ from the base.
  let any = false;
  for (const i of edits.keys()) if (h[i] !== bh[i]) any = true;
  if (!any) return base;
  // (Platform 19) Worked out from the last island made on this base: the same materials as the whole island's working
  // out, round the moved columns only.
  const last = !whole && lastDerived?.base === base ? lastDerived : null;
  // (Both are the base with edits laid over: only where either has one can they differ.)
  const among = last?.edits && edits.size + last.edits.size <= NEAR_MAX ? [...new Set([...edits.keys(), ...last.edits.keys()])].sort((a, b) => a - b) : null;
  let made: { material: Uint8Array; sea: Uint8Array; near: number[] | null } | null = last && deriveNear(base, h, last, among);
  if (made) deriveWays.near++;
  else {
    deriveWays.whole++;
    const changed = new Uint8Array(N);
    for (const i of edits.keys()) if (h[i] !== bh[i]) changed[i] = 1;
    made = { ...deriveMaterials(base, h, changed), near: null };
  }
  const { material, sea } = made;
  const terrain: Terrain = { seed: base.seed, height: h, material, ...(base.shelf ? { shelf: base.shelf } : {}) };
  if (made.near) noteMoved(last!.terrain, terrain, made.near);
  if (!whole) lastDerived = { base, terrain, sea, edits };
  return terrain;
}

/**
 * (Platform 19b) Gets the island's next derivation ready while the page is idle: the island this world stands on is
 * worked out whole once and kept as the last one, so the land tools' first dab is worked out round it, not whole. With
 * no edits, the base's own heights with the materials deriveTerrain gives them (a generated pond's water may differ).
 */
export function warmIsland(w: Pick<World, 'terrainEdits'>, t: Terrain): void {
  const steps = warmIslandSteps(w, t);
  while (!steps.next().done);
}

/**
 * (Platform 22) warmIsland a part at a time: on the 1024 chart it was one 45 to 55 ms piece of work; the district
 * resolver runs a part a poll (src/resolve/districts.ts). A part run after the island was derived meanwhile (a dab
 * came first) does nothing more.
 */
export function* warmIslandSteps(w: Pick<World, 'terrainEdits'>, t: Terrain): Generator<void, void> {
  const base = baseOf(t);
  if (lastDerived?.base === base) return;
  const edits = w.terrainEdits;
  if (edits && edits.size > 0) {
    deriveTerrain(base, edits);
    return;
  }
  const h = base.height.slice();
  const steps = deriveMaterialsSteps(base, h, new Uint8Array(N));
  for (;;) {
    const r = steps.next();
    if (r.done) {
      // (Derived meanwhile by a dab: that one is newer.)
      if (lastDerived?.base !== base) lastDerived = { base, terrain: { seed: base.seed, height: h, material: r.value.material, ...(base.shelf ? { shelf: base.shelf } : {}) }, sea: r.value.sea, edits: new Map() };
      return;
    }
    yield;
  }
}

/** (Platform 19b) How many islands were derived round the moved columns, and how many whole (land-near.test.ts). */
export const deriveWays = { near: 0, whole: 0 };
/** (Platform 19) The last island derived, and its base. */
let lastDerived: Derived | null = null;
/** (Platform 19b) An island derived, and which of its water reaches the sea (1), which is shut in (0). */
interface Derived {
  base: Terrain;
  terrain: Terrain;
  sea: Uint8Array;
  /** The edits that made it. */
  edits: TerrainEdits;
}
/** (Platform 19) More moved columns than this since the last island: the whole island is worked out again. */
const NEAR_MAX = 4096;

/**
 * (Platform 19) The materials of an island whose heights `h` differ from `last`'s (derived from the same base) in a
 * few columns. A land column's material reads only its neighbours' heights and the water's materials round it (see
 * deriveMaterials), so only the columns within two of a moved one, or within four of water whose material changed,
 * can differ. (Platform 19b) When water came or went, the water's materials are first worked out again where they can
 * have changed (rewater). Null when too much moved, or the waters changed in a way not worked out here.
 */
function deriveNear(base: Terrain, h: Uint8Array, last: Derived, among: readonly number[] | null): { material: Uint8Array; sea: Uint8Array; near: number[] } | null {
  const lh = last.terrain.height, lm = last.terrain.material;
  if (lh.length !== h.length) return null;
  const moved: number[] = [];
  const wet: number[] = [];
  const at = (i: number): boolean => {
    if (h[i] === lh[i]) return true;
    if (moved.length >= NEAR_MAX) return false;
    moved.push(i);
    if ((h[i] === 0) !== (lh[i] === 0)) wet.push(i);
    return true;
  };
  // Four columns at a time where the tables allow (a million columns on the big chart).
  const words = !among && h.byteOffset % 4 === 0 && lh.byteOffset % 4 === 0 ? N >> 2 : 0;
  if (among) {
    for (const i of among) if (i >= 0 && i < N && !at(i)) return null;
  }
  if (words) {
    const h4 = new Uint32Array(h.buffer, h.byteOffset, words), l4 = new Uint32Array(lh.buffer, lh.byteOffset, words);
    for (let w = 0; w < words; w++) {
      if (h4[w] === l4[w]) continue;
      for (let i = w * 4; i < w * 4 + 4; i++) if (!at(i)) return null;
    }
  }
  if (!among) for (let i = words * 4; i < N; i++) if (!at(i)) return null;
  const out = lm.slice();
  if (moved.length === 0) return { material: out, sea: last.sea, near: [] };
  const bh = base.height, bm = base.material;
  // The water's materials, where water came or went; then every water column whose material changed.
  const sea = wet.length ? last.sea.slice() : last.sea;
  const rewatered = wet.length ? rewater(base, h, lh, lm, last.sea, out, sea, wet) : [];
  if (!rewatered) return null;
  // `out` holds the waters' materials now (the land rules read only those of `m`).
  const rules = landRules(base, h, out);
  const dirtyAt = (i: number): boolean => {
    const x = xOf(i), z = zOf(i);
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!inColumnBounds(x + dx, z + dz)) continue;
        const j = columnIndex(x + dx, z + dz);
        if (h[j] !== bh[j]) return true;
        if ((dx === 0 || dz === 0) && h[j] === 0 && out[j] !== bm[j]) return true;
      }
    }
    return false;
  };
  const pre = new Map<number, number>();
  const preAt = (j: number): number => {
    let v = pre.get(j);
    if (v !== undefined) return v;
    v = h[j] === 0 ? out[j]! : dirtyAt(j) ? rules.mat(j) : bm[j]!;
    pre.set(j, v);
    return v;
  };
  const near = new Set<number>();
  const round = (i: number, r: number): void => {
    const x = xOf(i), z = zOf(i);
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (inColumnBounds(x + dx, z + dz)) near.add(columnIndex(x + dx, z + dz));
  };
  for (const i of moved) round(i, 2);
  // Water come or gone: the sea three steps off, and the softening one more.
  for (const i of wet) round(i, 4);
  // Water whose material changed: the land rules look three steps for the sea, and the softening one more.
  for (const i of rewatered) round(i, 4);
  const land: number[] = [];
  for (const i of near) if (h[i] !== 0) land.push(i);
  // Every column's material before the softening first (preAt reads `out` only on water), then written.
  const next = land.map((i) => (h[i]! >= 3 && dirtyAt(i) ? rules.soft(i, preAt) : preAt(i)));
  land.forEach((i, k) => (out[i] = next[k]!));
  return { material: out, sea, near: [...moved, ...rewatered, ...land] };
}

/** (Platform 19b) More water columns than this looked at to work out where the sea reaches: the whole island instead. */
const WATER_MAX = 1 << 17;

/**
 * (Platform 19b) A dug column in a channel: land within reach on both sides along one axis (the channel is 1 to 3
 * wide). Reads the heights within four along its row and its column.
 */
function narrowAt(h: Uint8Array, i: number): boolean {
  const x = xOf(i), z = zOf(i);
  const at = (x: number, z: number): number => (inColumnBounds(x, z) ? h[columnIndex(x, z)]! : 0);
  for (const [dx, dz] of [[1, 0], [0, 1]] as const) {
    let a = 0, b = 0;
    while (a < 3 && at(x - dx * (a + 1), z - dz * (a + 1)) === 0 && inColumnBounds(x - dx * (a + 1), z - dz * (a + 1))) a++;
    while (b < 3 && at(x + dx * (b + 1), z + dz * (b + 1)) === 0 && inColumnBounds(x + dx * (b + 1), z + dz * (b + 1))) b++;
    const landA = inColumnBounds(x - dx * (a + 1), z - dz * (a + 1)) && at(x - dx * (a + 1), z - dz * (a + 1)) > 0;
    const landB = inColumnBounds(x + dx * (b + 1), z + dz * (b + 1)) && at(x + dx * (b + 1), z + dz * (b + 1)) > 0;
    if (landA && landB && a + b + 1 <= 3) return true;
  }
  return false;
}

const onEdge = (i: number): boolean => {
  const x = xOf(i), z = zOf(i);
  return x === 0 || z === 0 || x === SIZE_X - 1 || z === SIZE_Z - 1;
};

/** The four sides of a column on the map. */
function sides(i: number, f: (j: number) => void): void {
  const x = xOf(i), z = zOf(i);
  if (x + 1 < SIZE_X) f(i + 1);
  if (x > 0) f(i - 1);
  if (z + 1 < SIZE_Z) f(i + SIZE_X);
  if (z > 0) f(i - SIZE_X);
}

/**
 * (Platform 19b) The waters' materials of an island whose heights `h` differ from the last island's (`lh`, materials
 * `lm`) in a few columns, `wet` of which became water or dry land; written into `out` (a copy of `lm`) exactly as
 * deriveMaterials makes them. Returns the water columns whose material changed, or null when it cannot say cheaply
 * (water both came and went, the map's edge moved, too much water to look at).
 *
 * A water column's material is the sea's, a river's or a pond's (deriveMaterials). What can change:
 *   - Where the sea reaches. New water joins the waters beside it: it is sea if any of them is (or the edge is), and
 *     then so is every pond it joined (a walk over the new water and the ponds it touches). Water that became land can
 *     cut the sea in pieces: from each side of it a walk over the water, all at once, until the pieces that are left
 *     are one (it is the sea, as the edge is in it) or have each reached the edge; a piece walked to its end without
 *     reaching the edge is a pond.
 *   - Which dug columns are a channel (they read the heights four along each axis), and so which runs of channel are a
 *     river (three long, or joined to a river): each run within reach of the change is walked whole.
 */
function rewater(base: Terrain, h: Uint8Array, lh: Uint8Array, lm: Uint8Array, lsea: Uint8Array, out: Uint8Array, sea: Uint8Array, wet: readonly number[]): number[] | null {
  const bh = base.height, bm = base.material;
  const came = wet.filter((i) => h[i] === 0);
  const went = wet.filter((i) => h[i] !== 0);
  if (came.length && went.length) return null;
  if (wet.some(onEdge)) return null;
  /** Water whose sea-or-pond is worked out again: true for the sea. */
  const status = new Map<number, boolean>();
  let looked = 0;
  const seaWas = (j: number): boolean => lh[j] === 0 && lsea[j] === 1;
  if (came.length) {
    for (const c of came) {
      if (status.has(c)) continue;
      // Over the new water and the old ponds it touches; the sea (old sea water, or the edge) beside any of it.
      const seen: number[] = [c];
      const inWalk = new Set<number>([c]);
      let sea = false;
      for (let k = 0; k < seen.length; k++) {
        const i = seen[k]!;
        if (onEdge(i)) sea = true;
        sides(i, (j) => {
          if (h[j] !== 0 || inWalk.has(j)) return;
          if (lh[j] !== 0 || lsea[j] === 0) {
            inWalk.add(j);
            seen.push(j);
          } else sea = true;
        });
        if (++looked > WATER_MAX) return null;
      }
      for (const i of seen) status.set(i, sea);
    }
  }
  if (went.length) {
    // Each piece of the cut sea: a walk from each side of the new land, all at once, joined when they meet.
    const seeds: number[] = [];
    for (const c of went) {
      if (!seaWas(c)) continue;
      sides(c, (j) => {
        if (h[j] === 0) seeds.push(j);
      });
    }
    if (seeds.length) {
      const parent = seeds.map((_, k) => k);
      const find = (k: number): number => {
        while (parent[k] !== k) k = parent[k] = parent[parent[k]!]!;
        return k;
      };
      const owner = new Map<number, number>();
      const queue: number[][] = seeds.map(() => []);
      const walked: number[][] = seeds.map(() => []);
      const edge: boolean[] = seeds.map(() => false);
      const pond: boolean[] = seeds.map(() => false);
      const join = (a: number, b: number): void => {
        a = find(a);
        b = find(b);
        if (a === b) return;
        if (queue[a]!.length + walked[a]!.length < queue[b]!.length + walked[b]!.length) [a, b] = [b, a];
        parent[b] = a;
        for (const i of queue[b]!) queue[a]!.push(i);
        for (const i of walked[b]!) walked[a]!.push(i);
        queue[b] = [];
        walked[b] = [];
        edge[a] = edge[a]! || edge[b]!;
      };
      seeds.forEach((s, k) => {
        const o = owner.get(s);
        if (o !== undefined) join(o, k);
        else {
          owner.set(s, k);
          queue[k]!.push(s);
          walked[k]!.push(s);
        }
      });
      for (;;) {
        // The pieces not found shut in: done when one is left (the edge is in it), or each has reached the edge.
        const open: number[] = [];
        for (let k = 0; k < seeds.length; k++) if (find(k) === k && !pond[k]) open.push(k);
        if (open.length <= 1 || open.every((k) => edge[k])) break;
        for (const k0 of open) {
          const k = find(k0);
          if (k !== k0 || edge[k]) continue;
          const q = queue[k]!;
          for (let step = 0; step < 64 && q.length && find(k0) === k; step++) {
            const i = q.pop()!;
            if (onEdge(i)) {
              edge[find(k)] = true;
              break;
            }
            sides(i, (j) => {
              if (h[j] !== 0) return;
              const o = owner.get(j);
              if (o === undefined) {
                const r = find(k);
                owner.set(j, r);
                queue[r]!.push(j);
                walked[r]!.push(j);
              } else join(o, k);
            });
            if (++looked > WATER_MAX) return null;
          }
        }
        // A piece walked to its end without reaching the edge is shut in: a pond.
        for (let k = 0; k < seeds.length; k++) {
          if (find(k) !== k || pond[k] || queue[k]!.length || edge[k]) continue;
          for (const i of walked[k]!) status.set(i, false);
          pond[k] = true;
        }
      }
    }
  }
  // Which dug columns are a channel now, and whether their run is a river.
  const channel = (i: number): boolean => h[i] === 0 && (bh[i]! > 0 ? narrowAt(h, i) : bm[i] === MAT_RIVER);
  const runRiver = new Map<number, boolean>();
  const walkRun = (from: number): boolean => {
    const run = [from];
    const inRun = new Set<number>(run);
    let river = false;
    for (let k = 0; k < run.length; k++) {
      const i = run[k]!;
      if (bh[i] === 0) river = true;
      sides(i, (j) => {
        if (!inRun.has(j) && channel(j)) {
          inRun.add(j);
          run.push(j);
        }
      });
    }
    if (run.length >= 3) river = true;
    for (const i of run) runRiver.set(i, river);
    looked += run.length;
    return river;
  };
  /** Columns whose water material is worked out again. */
  const look = new Set<number>(status.keys());
  for (const c of wet) {
    const x = xOf(c), z = zOf(c);
    for (let dz = -5; dz <= 5; dz++) {
      for (let dx = -5; dx <= 5; dx++) {
        if (!inColumnBounds(x + dx, z + dz)) continue;
        const j = columnIndex(x + dx, z + dz);
        if (h[j] !== 0) continue;
        look.add(j);
        if (!runRiver.has(j) && channel(j)) walkRun(j);
      }
    }
  }
  if (looked > WATER_MAX) return null;
  for (const i of runRiver.keys()) look.add(i);
  const changed: number[] = [];
  for (const i of wet) sea[i] = 0;
  for (const [i, v] of status) sea[i] = v ? 1 : 0;
  const shut = baseShut(base);
  for (const i of look) {
    if (h[i] !== 0) continue;
    const open = status.get(i) ?? seaWas(i);
    let m: number;
    if (!open) m = bh[i] === 0 && shut[i] ? bm[i]! : MAT_POND;
    else if (bh[i] === 0) m = bm[i] === MAT_POND ? MAT.water : bm[i]!;
    else {
      let river = runRiver.get(i);
      if (river === undefined) river = channel(i) && (seaWas(i) ? lm[i] === MAT_RIVER : walkRun(i));
      m = river ? MAT_RIVER : MAT.water;
    }
    if (m !== lm[i]) changed.push(i);
    out[i] = m;
  }
  if (looked > WATER_MAX) return null;
  return changed;
}

/**
 * A dry column's material before the softening (`mat`, for a column worked out again), and after it (`soft`, given
 * the materials before it round about): generator 2's rules, as the file header says. `m` is read only on water.
 */
function landRules(base: Terrain, h: Uint8Array, m: Uint8Array): { mat(i: number): number; soft(i: number, pre: (j: number) => number): number } {
  const bh = base.height;
  const bm = base.material;
  const at = (x: number, z: number): number => (inColumnBounds(x, z) ? h[columnIndex(x, z)]! : 0);
  const isSea = (i: number): boolean => h[i] === 0 && m[i] !== MAT_RIVER && m[i] !== MAT_POND;
  // (Platform 19) The sea within three steps: a walk over the whole map's columns from the sea (distanceFrom, every
  // column passable, so its steps are the Manhattan distance) was 20 ms of a dig on the big chart; the 25 columns
  // round give the same answer.
  const seaNear = (i: number): boolean => {
    const x = xOf(i), z = zOf(i);
    for (let dz = -3; dz <= 3; dz++) {
      const w = 3 - Math.abs(dz);
      for (let dx = -w; dx <= w; dx++) if (inColumnBounds(x + dx, z + dz) && isSea(columnIndex(x + dx, z + dz))) return true;
    }
    return false;
  };
  const seed = base.seed;
  const rimDrop = ISLAND2.rockRimDrop;
  return {
    mat(i) {
      const x = xOf(i), z = zOf(i);
      const here = h[i]!;
      let bySea = false, byRiver = false, drop = 0, highest = true;
      for (const [dx, dz] of D4) {
        const nx = x + dx, nz = z + dz;
        const v = at(nx, nz);
        drop = Math.max(drop, here - v);
        if (v > here) highest = false;
        if (v !== 0 || !inColumnBounds(nx, nz)) continue;
        const j = columnIndex(nx, nz);
        if (m[j] === MAT_RIVER) byRiver = true;
        else if (m[j] !== MAT_POND) bySea = true;
      }
      const same = here === bh[i];
      if (here === 1) {
        // A pond in the fields has grass banks, as a river inland does; the sea has a beach.
        if (bySea) return MAT.sand;
        if (byRiver) return seaNear(i) ? MAT.sand : same && bm[i] === MAT.sand ? MAT.sand : MAT.grass;
        return MAT.grass;
      }
      if (here < 3) return MAT.grass;
      if (same && bm[i] === MAT.rock) return bm[i]!;
      const n = fbm(seed, 'rock', x, z, 4);
      let rock = false;
      if (drop >= rimDrop && n > 0.28) rock = true;
      if (byRiver) rock = true;
      if (here >= LAND_MAX - 1 || (here >= 7 && n > 0.3) || (here >= 5 && highest && n > 0.42)) rock = true;
      return rock ? MAT.rock : same && bm[i] !== MAT.sand ? bm[i]! : MAT.grass;
    },
    soft(i, pre) {
      // Soften, as the generator does: a lone grass column ringed by rock goes to rock, a lone rock column in grass to grass.
      const x = xOf(i), z = zOf(i);
      let rocky = 0, sides = 0;
      for (const [dx, dz] of D4) {
        const nx = x + dx, nz = z + dz;
        if (!inColumnBounds(nx, nz) || h[columnIndex(nx, nz)] === 0) continue;
        sides++;
        if (pre(columnIndex(nx, nz)) === MAT.rock) rocky++;
      }
      const here = pre(i);
      if (here === MAT.grass && sides >= 3 && rocky >= sides) return MAT.rock;
      if (here === MAT.rock && rocky === 0 && sides === 4 && !(h[i] === bh[i] && bm[i] === MAT.rock)) return MAT.grass;
      return here;
    },
  };
}

/** (Platform 33) Columns looked at in one step of what is worked out over the whole map: about a millisecond. */
const STEP = 1 << 15;
/** Whether a step ends after column `i`. */
const stepEnds = (i: number): boolean => (i & (STEP - 1)) === STEP - 1;
/** Steps gone through to the end, at once. */
function allOf<T>(steps: Generator<void, T>): T {
  for (let r = steps.next(); ; r = steps.next()) if (r.done) return r.value;
}

const shutOf = new WeakMap<Terrain, Uint8Array>();
/** 1 for the base's water shut in by its own land (a lake, an inland river): it keeps its own material while shut in. */
const baseShut = (base: Terrain): Uint8Array => allOf(baseShutSteps(base));
function* baseShutSteps(base: Terrain): Generator<void, Uint8Array> {
  let s = shutOf.get(base);
  if (s) return s;
  const bh = base.height;
  const water = yield* componentsSteps((i) => bh[i] === 0, STEP);
  const sea = new Set<number>();
  for (let x = 0; x < SIZE_X; x++) for (const z of [0, SIZE_Z - 1]) if (water.label[columnIndex(x, z)]! >= 0) sea.add(water.label[columnIndex(x, z)]!);
  for (let z = 0; z < SIZE_Z; z++) for (const x of [0, SIZE_X - 1]) if (water.label[columnIndex(x, z)]! >= 0) sea.add(water.label[columnIndex(x, z)]!);
  s = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (bh[i] === 0 && !sea.has(water.label[i]!)) s[i] = 1;
    if (stepEnds(i)) yield;
  }
  shutOf.set(base, s);
  return s;
}

function deriveMaterials(base: Terrain, h: Uint8Array, changed: Uint8Array): { material: Uint8Array; sea: Uint8Array } {
  return allOf(deriveMaterialsSteps(base, h, changed));
}

/** (Platform 22) deriveMaterials a part at a time: warmIsland's, spread over polls. (Platform 33) A part is a millisecond or so (STEP). */
function* deriveMaterialsSteps(base: Terrain, h: Uint8Array, changed: Uint8Array): Generator<void, { material: Uint8Array; sea: Uint8Array }> {
  const bh = base.height;
  const bm = base.material;
  const m = bm.slice();

  // ── water: sea, river or pond ──
  const water = yield* componentsSteps((i) => h[i] === 0, STEP);
  yield;
  const seaLabels = new Set<number>();
  for (let x = 0; x < SIZE_X; x++) {
    for (const z of [0, SIZE_Z - 1]) {
      const l = water.label[columnIndex(x, z)]!;
      if (l >= 0) seaLabels.add(l);
    }
  }
  for (let z = 0; z < SIZE_Z; z++) {
    for (const x of [0, SIZE_X - 1]) {
      const l = water.label[columnIndex(x, z)]!;
      if (l >= 0) seaLabels.add(l);
    }
  }
  const dug = (i: number): boolean => h[i] === 0 && bh[i]! > 0;
  const narrow = (i: number): boolean => narrowAt(h, i);
  const baseRiver = (i: number): boolean => h[i] === 0 && bh[i] === 0 && bm[i] === MAT_RIVER;
  const channel = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if ((dug(i) && narrow(i)) || baseRiver(i)) channel[i] = 1;
    if (stepEnds(i)) yield;
  }
  const runs = yield* componentsSteps((i) => channel[i] === 1, STEP);
  const runRiver = new Uint8Array(runs.sizes.length);
  for (let i = 0; i < N; i++) {
    if (stepEnds(i)) yield;
    const l = runs.label[i]!;
    if (l < 0) continue;
    if (baseRiver(i) || runs.sizes[l]! >= 3) runRiver[l] = 1;
  }
  yield;
  const shut = yield* baseShutSteps(base);
  yield;
  const sea = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (stepEnds(i)) yield;
    if (h[i] !== 0) continue;
    if (seaLabels.has(water.label[i]!)) sea[i] = 1;
    // (Platform 19b) Water the generator shut in (a lake, an inland river: the big chart has them) keeps its own.
    if (!sea[i]) m[i] = bh[i] === 0 && shut[i] ? bm[i]! : MAT_POND;
    else if (bh[i] === 0) m[i] = bm[i] === MAT_POND ? MAT.water : bm[i]!;
    else m[i] = runs.label[i]! >= 0 && runRiver[runs.label[i]!] ? MAT_RIVER : MAT.water;
  }

  // ── which land columns to work out again ──
  const dirty = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (stepEnds(i)) yield;
    const reclassed = h[i] === 0 && m[i] !== bm[i];
    if (!changed[i] && !reclassed) continue;
    const x = xOf(i), z = zOf(i);
    const r = changed[i] ? 1 : 0;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!r && dx !== 0 && dz !== 0) continue;
        if (inColumnBounds(x + dx, z + dz)) dirty[columnIndex(x + dx, z + dz)] = 1;
      }
    }
  }
  yield;
  const rules = landRules(base, h, m);
  for (let i = 0; i < N; i++) {
    if (stepEnds(i)) yield;
    if (!dirty[i] || h[i] === 0) continue;
    m[i] = rules.mat(i);
  }
  const before = (j: number): number => m[j]!;
  const next = m.slice();
  for (let i = 0; i < N; i++) {
    if (stepEnds(i)) yield;
    if (!dirty[i] || h[i]! < 3) continue;
    next[i] = rules.soft(i, before);
  }
  return { material: next, sea };
}

/** The edits map after columns change height: entries equal to the base are dropped. Null when nothing is left. */
export function editsWith(base: Terrain, edits: TerrainEdits | undefined, heights: ReadonlyMap<number, number>): Map<number, number> | null {
  const out = new Map(edits ?? []);
  for (const [i, v] of heights) {
    if (v === base.height[i]) out.delete(i);
    else out.set(i, v);
  }
  if (out.size === 0) return null;
  // Column order, so equal islands have equal maps (and save the same).
  return new Map([...out].sort((a, b) => a[0] - b[0]));
}
