// The districts' maps read as one, none of them copied (Platform 33). Owner: Logic (Perf).
//
// A joined plan's maps (./districts.ts joinShapes) hold what its districts' own maps hold. They were poured into one
// new map each: after every edit, tens of thousands of entries, for the sake of the few hundred that are read. Here a
// key is looked up in the map of the district it lies in, and a walk goes through the districts' maps one after
// another: the same keys, values and order the poured map had. Districts share no key.
//
//   by place      a cell's or an edge's district is found by its column: the districts' scan boxes laid over tiles of
//                 16 columns, one or two to a tile (`Places`, kept while the boxes stay the same)
//   by name       a structure's by where one of that name was found last (`Found`): a guess, looked at first, so it is
//                 never wrong, only now and then slower
//
// Nothing here can be written to: a map of these is as fixed as the plans it reads.

import { columnIndex, keyX, keyY, keyZ, SIZE_X, SIZE_Y, SIZE_Z, type CellKey } from '@/core/grid';

type Box = readonly [x0: number, z0: number, x1: number, z1: number];

/** The maps of several districts, as one. */
export abstract class Layers<K, V> implements ReadonlyMap<K, V> {
  private count = -1;
  constructor(protected readonly maps: readonly ReadonlyMap<K, V>[]) {}
  abstract get(k: K): V | undefined;
  /** The maps it reads, in order. */
  parts(): readonly ReadonlyMap<K, V>[] {
    return this.maps;
  }
  has(k: K): boolean {
    return this.get(k) !== undefined;
  }
  get size(): number {
    if (this.count < 0) {
      this.count = 0;
      for (const m of this.maps) this.count += m.size;
    }
    return this.count;
  }
  forEach(fn: (value: V, key: K, map: ReadonlyMap<K, V>) => void): void {
    for (const m of this.maps) m.forEach((v, k) => fn(v, k, this));
  }
  *entries(): MapIterator<[K, V]> {
    for (const m of this.maps) yield* m;
  }
  *keys(): MapIterator<K> {
    for (const m of this.maps) yield* m.keys();
  }
  *values(): MapIterator<V> {
    for (const m of this.maps) yield* m.values();
  }
  [Symbol.iterator](): MapIterator<[K, V]> {
    return this.entries();
  }
}

/** The districts' maps a joined map reads, in order; a map not joined is its own one part. */
export const partsOfMap = <K, V>(m: ReadonlyMap<K, V>): readonly ReadonlyMap<K, V>[] => (m instanceof Layers ? (m as Layers<K, V>).parts() : [m]);

/** The columns with something at or below a level, of maps asked once (a district's own, which never change). */
const builtLow = new WeakMap<object, Map<number, Int32Array>>();
function lowOf(m: ReadonlyMap<CellKey, unknown>, top: number): Int32Array {
  let by = builtLow.get(m);
  if (!by) builtLow.set(m, (by = new Map()));
  let got = by.get(top);
  if (!got) {
    const set = new Set<number>();
    m.forEach((_, c) => {
      if (keyY(c) <= top) set.add(columnIndex(keyX(c), keyZ(c)));
    });
    by.set(top, (got = Int32Array.from(set)));
  }
  return got;
}

/** Writes `v` at every column of `out` where the map has something at level `top` or below: of a joined map, each district's columns worked out once and kept with it. */
export function markColumns(kinds: ReadonlyMap<CellKey, unknown>, out: Uint8Array, v: number, top = SIZE_Y): void {
  if (kinds instanceof Layers) for (const m of kinds.parts() as readonly ReadonlyMap<CellKey, unknown>[]) for (const i of lowOf(m, top)) out[i] = v;
  else for (const c of kinds.keys()) if (keyY(c) <= top) out[columnIndex(keyX(c), keyZ(c))] = v;
}

/** Every column (`columnIndex`) the map has something in: of a joined map, each district's once, worked out once and kept with it. */
export function eachColumn(kinds: ReadonlyMap<CellKey, unknown>, fn: (column: number) => void): void {
  if (kinds instanceof Layers) for (const m of kinds.parts() as readonly ReadonlyMap<CellKey, unknown>[]) lowOf(m, SIZE_Y).forEach(fn);
  else {
    const told = new Set<number>();
    for (const c of kinds.keys()) {
      const i = columnIndex(keyX(c), keyZ(c));
      if (told.has(i)) continue;
      told.add(i);
      fn(i);
    }
  }
}

/** The columns a district's own map has something in, worked out once and kept with it (one of `partsOfMap`'s parts, which never change). */
export const columnsOfPart = (part: ReadonlyMap<CellKey, unknown>): Int32Array => lowOf(part, SIZE_Y);

/** Tiles of 2⁴ columns a side. */
const TILE = 4;
const NONE: readonly number[] = [];

/** Which districts' boxes lie over each tile of the map, the last first. */
export class Places {
  private readonly w = ((SIZE_X - 1) >> TILE) + 1;
  private readonly at: (readonly number[])[];
  /** The map's size when they were laid. */
  readonly size = SIZE_X;
  constructor(readonly boxes: readonly Box[]) {
    const h = ((SIZE_Z - 1) >> TILE) + 1;
    const at: number[][] = [];
    for (let i = boxes.length - 1; i >= 0; i--) {
      const [x0, z0, x1, z1] = boxes[i]!;
      for (let z = Math.max(0, z0 >> TILE); z <= Math.min(h - 1, (z1 - 1) >> TILE); z++)
        for (let x = Math.max(0, x0 >> TILE); x <= Math.min(this.w - 1, (x1 - 1) >> TILE); x++) (at[x + z * this.w] ??= []).push(i);
    }
    this.at = at;
  }
  /** The districts a cell may be in. */
  of(c: CellKey): readonly number[] {
    return this.at[(keyX(c) >> TILE) + (keyZ(c) >> TILE) * this.w] ?? NONE;
  }
}

/** The last tiles made: the boxes change only when land or a pier joins or parts two districts, or one comes in. */
let lastPlaces: Places | null = null;
export function placesOf(boxes: readonly Box[]): Places {
  const had = lastPlaces;
  if (had && had.boxes.length === boxes.length && had.boxes.every((b, i) => b === boxes[i])) return had;
  return (lastPlaces = new Places(boxes));
}

/** Maps by cell (or, `edges`, by edge), each holding only what lies in its district's box. */
export class CellLayers<V> extends Layers<CellKey, V> {
  private readonly shift: number;
  constructor(maps: readonly ReadonlyMap<CellKey, V>[], private readonly places: Places, edges = false) {
    super(maps);
    this.shift = edges ? 1 : 0;
  }
  get(k: CellKey): V | undefined {
    const near = this.places.of(k >> this.shift);
    for (let i = 0; i < near.length; i++) {
      const v = this.maps[near[i]!]!.get(k);
      if (v !== undefined) return v;
    }
    return undefined;
  }
}

/** Where a name was found last: the number of its district among the joined. */
export type Found<K> = Map<K, number>;

/** Maps by name (a structure's id, a feature's). `found` is shared by the joins that follow each other. */
export class NameLayers<K, V> extends Layers<K, V> {
  constructor(maps: readonly ReadonlyMap<K, V>[], private readonly found: Found<K>) {
    super(maps);
  }
  get(k: K): V | undefined {
    const maps = this.maps, was = this.found.get(k);
    if (was !== undefined && was < maps.length) {
      const v = maps[was]!.get(k);
      if (v !== undefined) return v;
    }
    for (let i = 0; i < maps.length; i++) {
      const v = maps[i]!.get(k);
      if (v === undefined) continue;
      this.found.set(k, i);
      return v;
    }
    return undefined;
  }
}

/**
 * Maps by a structure's id that not every structure is in (its features, its tags): its district is where the
 * structure is, so one that is not there is known to be nowhere without a look in every district.
 */
export class OwnedLayers<K, V> extends Layers<K, V> {
  constructor(maps: readonly ReadonlyMap<K, V>[], private readonly homes: readonly ReadonlyMap<K, unknown>[], private readonly found: Found<K>) {
    super(maps);
  }
  get(k: K): V | undefined {
    const was = this.found.get(k);
    if (was !== undefined && was < this.homes.length && this.homes[was]!.has(k)) return this.maps[was]!.get(k);
    for (let i = 0; i < this.homes.length; i++) {
      if (!this.homes[i]!.has(k)) continue;
      this.found.set(k, i);
      return this.maps[i]!.get(k);
    }
    // (Not a structure's: wherever it is.)
    for (const m of this.maps) {
      const v = m.get(k);
      if (v !== undefined) return v;
    }
    return undefined;
  }
}
