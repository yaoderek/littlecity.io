// What the rules ask of an Empire's ground: whether this is an Empire's world at all, the trees by a place, and the rock face it lies
// at. (Home 47: the sawpit, quarry and brickworks once made of a house and a yard of path are gone; those laid whole ask this.)
//
// EMPIRE ONLY: known by its map (inEmpire below): wider than the island every Free build town stands on.

import { columnIndex, inColumnBounds, key, keyX, keyY, keyZ, MAP_DEFAULT, neighbor, NO_CELL, SIZE_X, type CellKey, type Dir4 } from '@/core/grid';
import type { Facts } from '@/resolve/facts/api';

/** The trees a sawpit needs within WOOD_REACH columns of it. */
export const WOOD_TREES = 3;
export const WOOD_REACH = 3;
/** How many levels the rock must stand over a quarry. */
export const FACE_RISE = 2;

/**
 * Is the world being worked out an Empire's? Its map is wider than the island (MAP_DEFAULT): an Empire's world
 * is always its big chart (src/world/big/empire-world.ts EMPIRE_SIZE), Free build's never is. The same test
 * picks the district resolver (src/app/game.ts) and turns on the world map (src/render/index.ts).
 */
export function inEmpire(): boolean {
  return SIZE_X > MAP_DEFAULT;
}

const groundOf = (f: Facts, x: number, z: number): number => (inColumnBounds(x, z) ? f.terrain.height[columnIndex(x, z)]! : 0);

/** The trees on the ground within `r` columns of any of the cells. */
export function treesNear(f: Facts, cells: readonly CellKey[], r: number): number {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const c of cells) {
    x0 = Math.min(x0, keyX(c) - r);
    x1 = Math.max(x1, keyX(c) + r);
    z0 = Math.min(z0, keyZ(c) - r);
    z1 = Math.max(z1, keyZ(c) + r);
  }
  let n = 0;
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      if (!inColumnBounds(x, z)) continue;
      const h = groundOf(f, x, z);
      if (h > 0 && f.kinds.get(key(x, h, z)) === 'tree') n++;
    }
  }
  return n;
}

/** One of these cells beside rock standing FACE_RISE levels or more over it, and the way to the rock. */
export function faceOf(f: Facts, cells: readonly CellKey[]): { cell: CellKey; dir: Dir4; rise: number } | null {
  let best: { cell: CellKey; dir: Dir4; rise: number } | null = null;
  for (const c of cells) {
    for (const d of [0, 1, 2, 3] as Dir4[]) {
      const n = neighbor(c, d);
      if (n === NO_CELL) continue;
      const rise = groundOf(f, keyX(n), keyZ(n)) - keyY(c);
      if (rise >= FACE_RISE && (!best || rise > best.rise)) best = { cell: c, dir: d, rise };
    }
  }
  return best;
}
