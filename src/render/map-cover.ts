// What stands on each column for the world map (./worldmap.ts coverOf), brought from one town to the next a district
// at a time (Platform 33). Owner: Render.
//
// The map is painted again a moment after every edit, and what stands was read off the whole world each time: every
// cell of it, one frame's 15 ms on a laptop saving its battery. A world of districts keeps the plans of those an edit
// did not touch (@/resolve/parts), so only a district that is new is read, in steps, and put in place of the old one.
// The same bytes as coverOf gives of the whole.

import { keyX, keyZ } from '@/core/grid';
import { shapeParts } from '@/resolve/parts';
import type { ShapePlan } from '@/resolve/plan';
import { COVER, coverOn, floorCover, roofTone, ROOFED } from './worldmap';

/** One district's columns with something on them (x + z × size), and what. */
interface Covered {
  at: Int32Array;
  cover: Uint8Array;
  tone: Uint8Array;
}
export interface Cover {
  cover: Uint8Array;
  tone: Uint8Array;
}
/** So many cells read, and a step is done. */
const CELLS = 4096;

export interface MapCover {
  /** What stands in a town, in steps; the arrays are the caller's to read, not to write. */
  steps(shape: ShapePlan): Generator<void, Cover>;
}

/** `crown`: whether a block on this column is a bone of a living thing drawn over it (the World Tree): leaves on the map, not a roof. */
export function createMapCover(size: number, crown?: (x: number, z: number, colour: number | undefined) => boolean): MapCover {
  const known = new WeakMap<ShapePlan, Covered>();
  let last: { parts: ReadonlySet<ShapePlan>; made: Cover } | null = null;
  // (One district is written here, then lifted out; `touched`: what to wipe, also after one left half done.)
  const cover = new Uint8Array(size * size), tone = new Uint8Array(size * size);
  const touched: number[] = [];

  function* read(part: ShapePlan): Generator<void, Covered> {
    for (const i of touched) cover[i] = tone[i] = 0;
    touched.length = 0;
    const put = (cell: number, k: number): number => {
      const x = keyX(cell), z = keyZ(cell);
      if (x < 0 || z < 0 || x >= size || z >= size) return -1;
      const i = x + z * size;
      if (cover[i] === 0) touched.push(i);
      return coverOn(cover, i, k) ? i : -1;
    };
    let n = 0;
    for (const cell of part.world.floors.keys()) {
      put(cell, floorCover(part.world.floors.get(cell)!));
      if (++n % CELLS === 0) yield;
    }
    for (const cell of part.kinds.keys()) {
      const kind = part.kinds.get(cell)!;
      if (kind === 'tree' || (crown && kind === 'arch' && crown(keyX(cell), keyZ(cell), part.world.blocks.get(cell)?.color))) put(cell, COVER.tree);
      else if (ROOFED.has(kind)) {
        const i = put(cell, COVER.roof);
        if (i >= 0) tone[i] = roofTone(cell, part.structureAt.get(cell));
      }
      if (++n % CELLS === 0) yield;
    }
    const at = Int32Array.from(touched);
    return { at, cover: Uint8Array.from(at, (i) => cover[i]!), tone: Uint8Array.from(at, (i) => tone[i]!) };
  }

  return {
    *steps(shape) {
      const parts = new Set(shapeParts(shape));
      for (const p of parts) {
        if (known.has(p)) continue;
        known.set(p, yield* read(p));
        yield;
      }
      const made: Cover = last ? { cover: last.made.cover.slice(), tone: last.made.tone.slice() } : { cover: new Uint8Array(size * size), tone: new Uint8Array(size * size) };
      // (Districts share no column: those gone are wiped, then the new ones written.)
      for (const p of last?.parts ?? []) if (!parts.has(p)) for (const i of known.get(p)!.at) made.cover[i] = made.tone[i] = 0;
      for (const p of parts) {
        if (last?.parts.has(p)) continue;
        const c = known.get(p)!;
        for (let j = 0; j < c.at.length; j++) {
          made.cover[c.at[j]!] = c.cover[j]!;
          made.tone[c.at[j]!] = c.tone[j]!;
        }
      }
      last = { parts, made };
      return made;
    },
  };
}
