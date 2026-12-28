// What a bird needs to know about the town it flies over, read straight
// off the shape plan (pure; worked out when the town changes, never per frame).

import { CELL_H, columnIndex, inColumnBounds, key, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Z } from '@/core/grid';
import type { Kind } from '@/core/kinds';
import { hash } from '@/core/rand';
import type { Terrain } from '@/core/world';
import { partBox, shapeParts } from '@/resolve/parts';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { ruinedStructures } from '@/resolve/ruins';
import { glide } from '../motion/ease';

/** The column is open sea: no land and nothing built at sea level. */
export function openWater(shape: ShapePlan, x: number, z: number): boolean {
  return inColumnBounds(x, z) && shape.terrain.height[columnIndex(x, z)] === 0 && !shape.kinds.has(key(x, 0, z));
}

/**
 * The best point to circle over near a home column: the middle of the most open water within
 * `reach` columns, a few columns out from home. Null if there is no water there at all.
 */
export function waterCentre(shape: ShapePlan, hx: number, hz: number, reach: number): { x: number; z: number } | null {
  const r = Math.ceil(reach);
  // (Platform 33: each column asked once, not once for each of the 25 round it.)
  const w = 2 * (r + 2) + 1, open = new Uint8Array(w * w);
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) if (openWater(shape, hx + i - r - 2, hz + j - r - 2)) open[i + j * w] = 1;
  let best: { x: number; z: number } | null = null;
  let bestScore = 0;
  for (let dz = -r; dz <= r; dz++) {
    for (let dx = -r; dx <= r; dx++) {
      const x = hx + dx, z = hz + dz;
      const dist = Math.hypot(dx, dz);
      const at = dx + r + 2 + (dz + r + 2) * w;
      if (dist > reach || open[at] === 0) continue;
      let wet = 0;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) wet += open[at + i + j * w]!;
      // Open water all round is best; about three columns from home is nicest. Ties fall to the first met (lowest z, then x).
      const score = wet - Math.abs(dist - 3) * 0.6;
      if (!best || score > bestScore + 1e-9) {
        best = { x: x + 0.5, z: z + 0.5 };
        bestScore = score;
      }
    }
  }
  return best;
}

/** An open-water column close to home to sit on the water at, chosen by seed. Null if there is none within `reach`. */
export function floatSpot(shape: ShapePlan, hx: number, hz: number, reach: number, seed: number): { x: number; z: number } | null {
  const r = Math.ceil(reach);
  let best: { x: number; z: number } | null = null;
  let bestHash = Infinity;
  for (let dz = -r; dz <= r; dz++) {
    for (let dx = -r; dx <= r; dx++) {
      const x = hx + dx, z = hz + dz;
      if (Math.hypot(dx, dz) > reach || !openWater(shape, x, z)) continue;
      const h = hash(seed, 'float', x, z);
      if (h < bestHash) {
        bestHash = h;
        best = { x: x + 0.5, z: z + 0.5 };
      }
    }
  }
  return best;
}

/** How far above its top cell a piece of each kind reaches (roofs, caps, crowns), roughly. */
const ABOVE: Partial<Record<Kind, number>> = { house: 0.6, tower: 0.9, lighthouse: 0.9, windmill: 1.0, tree: 0.5, stall: 0.2, brickworks: 0.9, factory: 0.9, sawpit: 0.4, quarry: 0.4, marketpost: 0.2, greatmarket: 2.4, drydock: 0.4, seafort: 2.2, boatyard: 1.0, fishmarket: 1.4, countinghouse: 2.0, glassworks: 1.9, exchange: 1.8, mint: 1.5, rocketworks: 1.2, charthouse: 2.0 };

/**
 * The height (world units) of the tallest thing standing within `radius` columns of (cx, cz): land, sea
 * or building. `except` leaves one structure out (the one a bird is flying round).
 */
export function tallestNear(shape: ShapePlan, cx: number, cz: number, radius: number, except?: number): number {
  let top = SEA_Y;
  const x0 = Math.floor(cx - radius), x1 = Math.floor(cx + radius), z0 = Math.floor(cz - radius), z1 = Math.floor(cz + radius);
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      if (inColumnBounds(x, z)) top = Math.max(top, shape.terrain.height[columnIndex(x, z)]! * CELL_H);
    }
  }
  // (Platform 25) forEach, not for…of: no [cell, kind] pair made for each of the town's cells (a big world's town has
  // tens of thousands, and every bird's survey walks them all). The same cells in the same order.
  // (Platform 33) On a world of districts, only those the disc reaches.
  const parts = shapeParts(shape);
  for (const part of parts) {
    if (parts.length > 1) {
      const b = partBox(part);
      if (b[0] > x1 || b[2] < x0 || b[1] > z1 || b[3] < z0) continue;
    }
    part.kinds.forEach((kind, cell) => {
      const x = keyX(cell), z = keyZ(cell);
      if (x < x0 || x > x1 || z < z0 || z > z1) return;
      if (except !== undefined && part.structureAt.get(cell) === except) return;
      top = Math.max(top, (keyY(cell) + 1) * CELL_H + (ABOVE[kind] ?? 0.1));
    });
  }
  return top;
}

const TOPS = new WeakMap<ShapePlan, Float32Array>();
/** (Platform 33) A world of districts: one table for its land, brought from the districts it last stood for to those of the shape asked about. */
const JOINED = new WeakMap<Terrain, { tops: Float32Array; parts: ReadonlySet<ShapePlan> }>();
const landTop = (terrain: Terrain, i: number): number => Math.max(SEA_Y, terrain.height[i]! * CELL_H);
function raise(tops: Float32Array, shape: ShapePlan): void {
  shape.kinds.forEach((kind, cell) => {
    const i = columnIndex(keyX(cell), keyZ(cell));
    tops[i] = Math.max(tops[i]!, (keyY(cell) + 1) * CELL_H + (ABOVE[kind] ?? 0.1));
  });
}
function joinedTops(shape: ShapePlan, parts: readonly ShapePlan[]): Float32Array {
  const { terrain } = shape, now = new Set(parts);
  const kept = JOINED.get(terrain);
  if (!kept) {
    const tops = new Float32Array(SIZE_X * SIZE_Z);
    for (let i = 0; i < tops.length; i++) tops[i] = landTop(terrain, i);
    for (const p of parts) raise(tops, p);
    JOINED.set(terrain, { tops, parts: now });
    return tops;
  }
  // (Districts share no column: one let go gives its columns back to the land.)
  for (const p of kept.parts)
    if (!now.has(p))
      p.kinds.forEach((_k, cell) => {
        const i = columnIndex(keyX(cell), keyZ(cell));
        kept.tops[i] = landTop(terrain, i);
      });
  for (const p of parts) if (!kept.parts.has(p)) raise(kept.tops, p);
  kept.parts = now;
  return kept.tops;
}
/**
 * The height of the tallest thing in each column (land, sea or building, roofs included), worked out once per town.
 * (Of a world of districts it stands for the shape last asked about: read it there and then.)
 */
export function columnTops(shape: ShapePlan): Float32Array {
  const parts = shapeParts(shape);
  if (parts.length > 1) return joinedTops(shape, parts);
  const kept = TOPS.get(shape);
  if (kept) return kept;
  const tops = new Float32Array(SIZE_X * SIZE_Z);
  for (let z = 0; z < SIZE_Z; z++) for (let x = 0; x < SIZE_X; x++) tops[columnIndex(x, z)] = Math.max(SEA_Y, shape.terrain.height[columnIndex(x, z)]! * CELL_H);
  raise(tops, shape);
  TOPS.set(shape, tops);
  return tops;
}

/** The tallest top under a disc of radius `r` round (x, z), from columnTops. */
export function topUnder(tops: Float32Array, x: number, z: number, r: number): number {
  let top = SEA_Y;
  for (let j = Math.floor(z - r); j <= Math.floor(z + r); j++) {
    for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) if (inColumnBounds(i, j)) top = Math.max(top, tops[columnIndex(i, j)]!);
  }
  return top;
}

const RUINED = new WeakMap<ShapePlan, ReadonlySet<StructureId>>();
/**
 * The structures that are wrecked (half-destroyed or worse) or being mended, worked out once per town:
 * nothing perches on them, circles their top or roosts in them until they stand whole again.
 */
export function wrecked(shape: ShapePlan): ReadonlySet<StructureId> {
  let out = RUINED.get(shape);
  if (out) return out;
  RUINED.set(shape, (out = ruinedStructures(shape)));
  return out;
}

/**
 * How fast a bird's idea of home (the middle and height of its circle, its tower's top) follows a change
 * in the town, per second. A re-read town never moves a bird in one frame: its circle drifts across.
 */
export const HOME_GLIDE = 0.9;

/** `cur` moved toward `want` for `dt` seconds of drifting (snaps when within a hair). */
export function drift(cur: number, want: number, dt: number, rate = HOME_GLIDE): number {
  const d = want - cur;
  return Math.abs(d) < 1e-4 ? want : cur + d * glide(rate, dt);
}
