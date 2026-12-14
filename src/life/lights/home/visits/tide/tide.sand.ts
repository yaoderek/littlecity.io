// Where the tide leaves a piece (Home 08b): on the wet sand at the water's edge, in plain view. Pure but for
// the shape it is given; no stage, no clock.
//
// A low sand column with open water beside it (not a pier's), the piece just past the column's edge where the
// beach runs down into the sea, sloping to the water's surface. Of those: in the fire's light where it can be
// (else the nearest beyond it), on the fire's own shore (a short walk, no water to cross), never nearer the fire than the circle's logs, clear of the wreck, of every pier
// (the berths lie along them) and of every hull afloat, and never hidden behind a building or a bank from the
// default view (the camera turned 45°, looking down 30° or more). Seeds 7, 1 and 12: ./tide.sand.test.ts.

import { CELL_H, columnIndex, inColumnBounds, key, SEA_Y } from '@/core/grid';
import { MAT } from '@/core/world';
import type { ShapePlan } from '@/resolve/plan';

export interface P2 {
  x: number;
  z: number;
}
/** A hull afloat (or lying at a berth): its middle and length (columns). */
export interface HullNear {
  x: number;
  z: number;
  long: number;
}
export interface Sand {
  /** Where it lies (world), on the wet sand at the water's edge. */
  at: { x: number; y: number; z: number };
  /** Where it comes in from, out on the water. */
  sea: P2;
  /** The way out to sea from it (a unit step). */
  out: P2;
  /** The dry sand just inshore of it, where somebody stands before wading out. */
  dry: { x: number; y: number; z: number };
}

export const SAND = {
  /** The fire's light (columns): looked for within it first. */
  light: 7,
  /** Looked for no further than this. */
  far: 15,
  /** Never nearer the fire than this (its ring of logs). */
  near: 2.6,
  /** Columns clear of the wreck's middle, of a pier's column and of a hull's end. */
  wreck: 3.4,
  pier: 2.6,
  hull: 1.6,
  /** Out from the column's middle to where it lies: past the edge, on the slope down into the water. */
  lie: 0.6,
  /** Where the slope starts and where it meets the water's surface (from the column's middle). */
  slopeFrom: 0.45,
  slopeTo: 0.74,
} as const;

/** The default view (yaw 45°: the camera off toward +x +z), and the lowest look down that still counts as it. */
const EYE = { x: Math.SQRT1_2, z: Math.SQRT1_2, rise: Math.tan((30 * Math.PI) / 180) };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

const heightAt = (shape: ShapePlan, x: number, z: number): number => (inColumnBounds(x, z) ? (shape.terrain.height[columnIndex(x, z)] ?? 0) : 0);

/** Anything built in a column (its top cell, or -1): a house, a pier, a wall. */
function builtTop(shape: ShapePlan, x: number, z: number): number {
  for (let y = 14; y >= 0; y--) if (shape.kinds.has(key(x, y, z))) return y;
  return -1;
}

/** The highest thing in a column a sight line has to clear (world y): its ground, or what is built on it (a roof a cell above). */
function topOf(shape: ShapePlan, x: number, z: number): number {
  const b = builtTop(shape, x, z);
  return Math.max(heightAt(shape, x, z) * CELL_H, b >= 0 ? (b + 2.2) * CELL_H : 0);
}

/** Is a point seen from the default view: nothing between it and the eye rises over the line up to it. */
export function seenFromView(shape: ShapePlan, x: number, y: number, z: number): boolean {
  for (const side of [-0.3, 0, 0.3]) {
    const sx = x - EYE.z * side, sz = z + EYE.x * side;
    for (let t = 0.5; t <= 9; t += 0.25) {
      const cx = Math.floor(sx + EYE.x * t), cz = Math.floor(sz + EYE.z * t);
      if (cx === Math.floor(x) && cz === Math.floor(z)) continue;
      if (topOf(shape, cx, cz) > y + 0.12 + t * EYE.rise) return false;
    }
  }
  return true;
}

/** Where the tide leaves a piece near this fire, or null (no open sand anywhere near). */
export function sandFor(shape: ShapePlan, fire: P2, wreck: P2 | null, hulls: readonly HullNear[] = []): Sand | null {
  const fx = Math.floor(fire.x), fz = Math.floor(fire.z);
  const piers: P2[] = [];
  for (let z = fz - SAND.far - 3; z <= fz + SAND.far + 3; z++)
    for (let x = fx - SAND.far - 3; x <= fx + SAND.far + 3; x++)
      if (inColumnBounds(x, z) && heightAt(shape, x, z) === 0 && builtTop(shape, x, z) >= 0) piers.push({ x: x + 0.5, z: z + 0.5 });
  // On the fire's own shore: the walk to it over land (a breadth-first count of columns, never crossing water)
  // little longer than the straight line, so it is not over a river that joins the land again further up.
  const walk = new Map<number, number>([[columnIndex(fx, fz), 0]]);
  const todo: (readonly [number, number])[] = [[fx, fz]];
  for (let i = 0; i < todo.length; i++) {
    const [x, z] = todo[i]!;
    const n = walk.get(columnIndex(x, z))!;
    for (const [dx, dz] of DIRS) {
      const nx = x + dx, nz = z + dz;
      if (!inColumnBounds(nx, nz) || Math.abs(nx - fx) > SAND.far + 6 || Math.abs(nz - fz) > SAND.far + 6) continue;
      const k = columnIndex(nx, nz);
      if (walk.has(k) || heightAt(shape, nx, nz) === 0) continue;
      walk.set(k, n + 1);
      todo.push([nx, nz]);
    }
  }
  let best: (Sand & { score: number }) | null = null;
  for (let z = fz - SAND.far; z <= fz + SAND.far; z++) {
    for (let x = fx - SAND.far; x <= fx + SAND.far; x++) {
      if (!inColumnBounds(x, z) || heightAt(shape, x, z) !== 1 || shape.terrain.material[columnIndex(x, z)] !== MAT.sand) continue;
      const steps = walk.get(columnIndex(x, z));
      if (builtTop(shape, x, z) >= 0 || steps === undefined || steps > (Math.abs(x - fx) + Math.abs(z - fz)) * 1.3 + 3) continue;
      for (const [dx, dz] of DIRS) {
        // Open water beside it, and on out (not a pond a column wide), nothing built in it.
        if (heightAt(shape, x + dx, z + dz) !== 0 || heightAt(shape, x + dx * 2, z + dz * 2) !== 0) continue;
        if (builtTop(shape, x + dx, z + dz) >= 0) continue;
        const px = x + 0.5 + dx * SAND.lie, pz = z + 0.5 + dz * SAND.lie;
        const d = Math.hypot(px - fire.x, pz - fire.z);
        if (d < SAND.near || d > SAND.far) continue;
        if (wreck && Math.hypot(px - wreck.x, pz - wreck.z) < SAND.wreck) continue;
        if (piers.some((p) => Math.hypot(p.x - px, p.z - pz) < SAND.pier)) continue;
        if (hulls.some((h) => Math.hypot(h.x - px, h.z - pz) < h.long / 2 + SAND.hull)) continue;
        const k = Math.min(1, Math.max(0, (SAND.lie - SAND.slopeFrom) / (SAND.slopeTo - SAND.slopeFrom)));
        const y = CELL_H + (SEA_Y - CELL_H) * k;
        if (!seenFromView(shape, px, y, pz)) continue;
        // In the light first; then nearer the fire. A straight run of sand either side reads better: a little for each.
        const side = (heightAt(shape, x - dz, z + dx) === 1 ? 0 : 0.6) + (heightAt(shape, x + dz, z - dx) === 1 ? 0 : 0.6);
        const score = (d <= SAND.light ? 0 : 20 + (d - SAND.light) * 2) + d * 0.3 + side;
        if (!best || score < best.score - 1e-9)
          best = {
            at: { x: px, y, z: pz },
            sea: { x: px + dx * 1.6, z: pz + dz * 1.6 },
            out: { x: dx, z: dz },
            dry: { x: x + 0.5 - dx * 0.05, y: CELL_H, z: z + 0.5 - dz * 0.05 },
            score,
          };
      }
    }
  }
  if (!best) return null;
  const { score: _s, ...sand } = best;
  return sand;
}
