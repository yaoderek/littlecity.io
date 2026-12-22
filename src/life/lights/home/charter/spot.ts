// Where a settlement's standard stands and which roofs fly its pennants (Home 18, part 2). Owner: Home. Pure.

import { CELL_H, columnIndex, inColumnBounds, key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { ShapePlan } from '@/resolve/plan';
import { roofRegions } from '@/resolve/facts/roofs.fact';
import { HOUSE } from '@/style/houses';
import { islandOf } from '@/terrain/land';

/** How far from the first big building the standard is looked for, and how far off a roof still flies its colours (columns). */
const REACH = 9;
const TOWN = 18;
/** Pennants at the most in one settlement: its nearest roofs. */
const MOST = 14;

/** The standard's square: bare level ground nearest the building, with room round it. `was` for as long as that is bare. */
export function standardSpot(shape: ShapePlan, x: number, z: number, was: CellKey | null = null): CellKey | null {
  const height = islandOf(shape.world, shape.facts.terrain).height;
  const free = (px: number, pz: number): CellKey | null => {
    if (!inColumnBounds(px, pz)) return null;
    const h = height[columnIndex(px, pz)]!;
    if (h <= 0) return null;
    const c = key(px, h, pz);
    return shape.world.blocks.has(c) || shape.world.floors.has(c) ? null : c;
  };
  if (was !== null && free(keyX(was), keyZ(was)) === was) return was;
  let best: CellKey | null = null, bd = Infinity;
  for (let dz = -REACH; dz <= REACH; dz++)
    for (let dx = -REACH; dx <= REACH; dx++) {
      const c = free(x + dx, z + dz);
      if (c === null) continue;
      let tight = 0;
      for (let k = 0; k < 9; k++) if (k !== 4 && free(x + dx + (k % 3) - 1, z + dz + Math.floor(k / 3) - 1) === null) tight++;
      // (In front of the houses as the eye comes to them: toward the sea's side costs nothing, behind a wall does.)
      const d = Math.hypot(dx, dz) + tight * 0.9;
      if (d < bd) [bd, best] = [d, c];
    }
  return best;
}

export interface Roof {
  id: string;
  x: number;
  y: number;
  z: number;
}

/** The ridges of a settlement's roofs, nearest first: where each pennant's pole comes out. */
export function roofsOf(shape: ShapePlan, x: number, z: number, others: readonly { x: number; z: number }[] = []): Roof[] {
  const best = new Map<number, Roof & { d: number; level: number }>();
  for (const r of roofRegions(shape.facts).list) {
    const s = shape.structures.get(r.structure);
    if (!s || s.kind !== 'house' || r.pierced.length || r.pieces.length || r.floors.length || !r.rectangular) continue;
    const cx = (r.box.x0 + r.box.x1 + 1) / 2, cz = (r.box.z0 + r.box.z1 + 1) / 2, d = Math.hypot(cx - x, cz - z);
    if (d > TOWN || others.some((o) => Math.hypot(cx - o.x, cz - o.z) < d)) continue;
    const was = best.get(r.structure);
    if (was && was.level >= r.level) continue;
    const f = (shape.featuresByStructure.get(r.structure) ?? []).find((q) => q.type === 'roof' && q.region === r.index);
    const flat = f?.variant === 'flat' || f?.variant === 'lean-to';
    const narrow = Math.min(r.width, r.depth);
    const rise = flat ? 0 : (narrow <= 1 ? HOUSE.rise1 : narrow === 2 ? HOUSE.rise2 : HOUSE.rise3) - HOUSE.eaveDrop;
    best.set(r.structure, { id: String(r.structure), x: cx, y: (keyY(r.cells[0]!) + 1) * CELL_H + rise, z: cz, d, level: r.level });
  }
  return [...best.values()].sort((a, b) => a.d - b.d || (a.id < b.id ? -1 : 1)).slice(0, MOST);
}
