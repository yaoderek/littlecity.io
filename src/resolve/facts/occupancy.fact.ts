// Dense per-cell arrays for fast lookups in hot loops (facades, alleys and
// any rule that scans many cells). Indexed by CellKey − base: base is 0 and
// the arrays span every key on the island; in one district of a big world
// (src/resolve/districts.ts) they span only the keys of its scan box.

import { columnIndex, key, KEY_LIMIT, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1, SIZE_X, SIZE_Y } from '@/core/grid';
import { EVERY_KIND, KINDS, type FloorKind, type Kind } from '@/core/kinds';
import { defineFact } from './api';

/** Codes in `Occupancy.kind`: 0 = no block, else EVERY_KIND.indexOf(kind) + 1 (Free build's kinds first, as they always were). */
// EVERY_KIND, so a cannon or flag cell is not read as empty; Free build's codes are unchanged.
export const KIND_CODES: readonly Kind[] = EVERY_KIND;
/** Codes in `Occupancy.floor`: 0 = no floor. */
export const FLOOR_CODES: readonly (FloorKind | null)[] = [null, 'path', 'plaza', 'garden', 'field'];

export interface Occupancy {
  /** Resolved kind code per cell (0 = none; see KIND_CODES, offset by one). */
  kind: Uint8Array;
  /** Bit flags per cell: SOLID (terrain or a solid block), TERRAIN, BULKY (a solid or building block). */
  flags: Uint8Array;
  /** Floor code per cell (see FLOOR_CODES). */
  floor: Uint8Array;
  /**
   * Block structure id of a cell, or −1 (none, or off the arrays). (Platform 22: a function, not a table filled with
   * −1: in a district of a big world the table spans the scan box's keys, up to 16 MB, and the fill made every byte
   * of it resident for as long as the district was kept. Stored one up, 0 for none, it is only written where a block is.)
   */
  structureOf(cell: number): number;
  /** Subtract from a cell key to index the arrays (0 on a map up to 64 wide). */
  base: number;
  kindAt(cell: number): Kind | undefined;
}

export const SOLID = 1;
export const TERRAIN = 2;
export const BULKY = 4;


export const occupancy = defineFact<Occupancy>('occupancy', (f) => {
  // The keys of the scan box: all of them on a map up to 64 wide.
  const whole = SIZE_X <= 64;
  const base = whole ? 0 : key(SCAN_X0, 0, SCAN_Z0);
  const size = whole ? KEY_LIMIT : key(SCAN_X1 - 1, SIZE_Y - 1, SCAN_Z1 - 1) + 1 - base;
  const kind = new Uint8Array(size);
  const flags = new Uint8Array(size);
  const floor = new Uint8Array(size);
  const structure = new Int32Array(size);
  for (let z = SCAN_Z0; z < SCAN_Z1; z++) {
    for (let x = SCAN_X0; x < SCAN_X1; x++) {
      const h = f.terrain.height[columnIndex(x, z)]!;
      for (let y = 0; y < h; y++) flags[key(x, y, z) - base] = SOLID | TERRAIN;
    }
  }
  const codes = new Map(EVERY_KIND.map((k, i) => [k, i + 1] as const));
  for (const [c, k] of f.kinds) {
    const i = c - base;
    if (i < 0 || i >= size) continue;
    kind[i] = codes.get(k)!;
    const info = KINDS[k];
    flags[i] = (info.solid ? SOLID : 0) | (info.solid || info.building ? BULKY : 0);
    structure[i] = (f.structureAt.get(c) ?? -1) + 1;
  }
  for (const [c, k] of f.world.floors) if (c - base >= 0 && c - base < size) floor[c - base] = FLOOR_CODES.indexOf(k);
  const structureOf = (c: number): number => (c - base >= 0 && c - base < size ? structure[c - base]! - 1 : -1);
  return { kind, flags, floor, structureOf, base, kindAt: (c) => (c >= 0 && kind[c - base] ? EVERY_KIND[kind[c - base]! - 1] : undefined) };
});
