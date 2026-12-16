// (Sea 19) What is solid on the water, said once, pure. Owner: Voyage.
//
//   built      the columns of the water that something stands in: every block of the world's whose column is water
//              (terrain height 0), at the water's level or above it (a dock, a pier, a quay, a slip, a bridge's
//              span and the footing drawn under it). The voyage's `solidOf` adds land, the world's edge and the
//              wrecks: that mask is the one solid every craft reads (`Voyage.solid`)
//   depthIn    how deep a hull's rectangle lies in the deepest solid column it touches (0: clear). A craft's move
//              is taken only where this is no deeper than where she lies now, so she never enters a pier and is
//              never stuck in one (a ship saved inside a pier only leaves it)
//
//   craftSea   (Sea 19b) the water as a craft that moves by the rules sees it (foes, the duel, fleet command): the
//              rules' `isWater` (terrain), less every column something of the world's stands in. Yard-finding and
//              bridges keep the plain `isWater`
//   hullMay    a craft's move by the rules: her whole rectangle no deeper in the solid than where she lies now
//
// No clock, no chance.

import { keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { ruinStage } from '@/world/damage';
import { overlapOf, type HullBox, type Solid } from './sailing';

/** Depth a rectangle may lie in a solid column and still count as clear (columns): rounding, never a hull's width. */
export const SOLID_TOL = 0.02;

/**
 * (World 05) A block this many levels up or more stands clear over the water: a hull sails under it (a wonder's
 * span high over a channel, the Colossus astride its harbour mouth, the Sea Wall's lintel over its gate). Her
 * masts are well under it.
 */
export const OVERHEAD = 12;

/** (World 05) A block blasted to rubble bars no water: it has fallen into the sea (the Sea Wall's boom, a pier). */
const fallen = (b: Block | undefined): boolean => !!b && ruinStage(b.ruin) >= 3;

/**
 * The columns (x + z × size) of the water that a block stands in, under OVERHEAD. `height`: the terrain's heights
 * (0 water). A block on land is left out (the land is solid already). `world`: the blocks themselves, if known, so
 * that rubble is left out too.
 */
export function builtOnWater(blocks: Iterable<CellKey>, height: ArrayLike<number>, size: number, world?: ReadonlyMap<CellKey, Block>): number[] {
  const out = new Set<number>();
  for (const c of blocks) {
    const x = keyX(c), z = keyZ(c);
    if (x < 0 || z < 0 || x >= size || z >= size) continue;
    const col = x + z * size;
    if (keyY(c) >= OVERHEAD && height[col] === 0) continue;
    if (world && fallen(world.get(c))) continue;
    if (keyY(c) === 0 || height[col] === 0) out.add(col);
  }
  return [...out];
}

/**
 * The nearest pose to this one where the hull lies clear of every solid column (depth within SOLID_TOL): her own
 * heading first, then turned, rings of a quarter column outward to `reach` columns. Null when there is none.
 */
export function nearestClear(solid: Solid, box: HullBox, reach = 12): { x: number; z: number; heading: number } | null {
  const fits = (x: number, z: number, heading: number): boolean => depthIn(solid, { ...box, x, z, heading }) <= SOLID_TOL;
  if (fits(box.x, box.z, box.heading)) return { x: box.x, z: box.z, heading: box.heading };
  const turns = [0, 15, -15, 30, -30, 45, -45, 60, -60, 75, -75, 90, 180];
  for (let r = 0.25; r <= reach + 1e-9; r += 0.25) {
    const n = Math.max(8, Math.ceil((2 * Math.PI * r) / 0.25));
    for (const dh of turns) {
      const h = (((box.heading + dh) % 360) + 360) % 360;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI;
        const x = box.x + Math.cos(a) * r, z = box.z + Math.sin(a) * r;
        if (fits(x, z, h)) return { x, z, heading: h };
      }
    }
  }
  return null;
}

/**
 * (Sea 25) A solid that is whole columns and a few rectangles besides (the voyage's: the wrecks as drawn): `cells` is
 * its columns alone, `boxes` its rectangles, so `depthIn` measures each as it is, not a rectangle as the whole columns
 * it covers. A solid wrapped by another function loses them and is read by whole columns, as before.
 */
export interface Shaped {
  cells: Solid;
  boxes: readonly HullBox[];
}
export function withShapes(solid: Solid, cells: Solid, boxes: readonly HullBox[]): Solid {
  return Object.assign(solid, { cells, boxes } satisfies Shaped);
}

const CELL: HullBox = { x: 0, z: 0, heading: 0, long: 1, beam: 1 };
/** How deep the rectangle lies in the deepest solid column it touches (columns; 0 when it touches none). */
export function depthIn(solidIn: Solid, box: HullBox): number {
  const shaped = solidIn as Solid & Partial<Shaped>;
  const solid = shaped.cells ?? solidIn;
  const r = Math.hypot(box.long, box.beam) / 2;
  const x0 = Math.floor(box.x - r), x1 = Math.floor(box.x + r);
  const z0 = Math.floor(box.z - r), z1 = Math.floor(box.z + r);
  let deep = 0;
  for (let cz = z0; cz <= z1; cz++)
    for (let cx = x0; cx <= x1; cx++) {
      if (!solid(cx + 0.5, cz + 0.5)) continue;
      // (Platform 25) One column's square, the same object each time (overlapOf keeps nothing).
      CELL.x = cx + 0.5;
      CELL.z = cz + 0.5;
      const d = overlapOf(box, CELL);
      if (d > deep) deep = d;
    }
  for (const b of shaped.boxes ?? []) deep = Math.max(deep, overlapOf(box, b));
  return deep;
}

type Sea = (x: number, z: number) => boolean;
const seas = new WeakMap<object, WeakMap<Sea, Sea>>();
const NO_WORLD = {};

/**
 * (Sea 19b) The water a craft may lie in (whole columns): `water` (the rules' `isWater`) and nothing of `world`'s
 * standing in the column at any height (a pier, a quay, a slip, a bridge's span). The same function back while the
 * water and the world are the same (a path cache keyed on it knows when to forget). Null when there is no water.
 */
export function craftSea(water: Sea | null, world: World | null): Sea | null {
  if (!water) return null;
  const at = world ?? NO_WORLD;
  let byWater = seas.get(at);
  if (!byWater) seas.set(at, (byWater = new WeakMap()));
  const had = byWater.get(water);
  if (had) return had;
  const built = new Set<number>();
  if (world) for (const [c, b] of world.blocks) {
    const x = keyX(c), z = keyZ(c);
    if (keyY(c) >= OVERHEAD || fallen(b)) continue;
    if (water(x, z)) built.add(x * 65536 + z);
  }
  const sea: Sea = built.size === 0 ? (x, z) => water(x, z) : (x, z) => water(x, z) && !built.has(x * 65536 + z);
  byWater.set(water, sea);
  return sea;
}

/** The solid of a craft sea, for `depthIn`: any point whose column is not open water. */
export function solidOfSea(sea: Sea): Solid {
  return (x, z) => !sea(Math.floor(x), Math.floor(z));
}

/** A craft's move by the rules: her rectangle at `next` lies no deeper in the solid than at `now` (clear, or coming out). */
export function hullMay(solid: Solid, next: HullBox, now: HullBox): boolean {
  const d = depthIn(solid, next);
  return d <= SOLID_TOL || d <= depthIn(solid, now) + 1e-9;
}
