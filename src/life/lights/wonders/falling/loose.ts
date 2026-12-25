// What a blast leaves with nothing under it (Fighting 38). Owner: World. Pure: cells and levels, no drawing.
//
//   held     a block stands if it touches one that stands, down to the land or the sea's floor
//   the neck a trunk shot through still hangs by a shred: where less than NECK of what carried the mass over a level is
//            left, the shred gives, and all over it goes over that level, hinged at the far side of the break
//   afloat   what never touched the land (an isle, a village in the sky) stays up till it has lost LOST of itself; what is
//            broken off it falls

import { above, below, CELL_H, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, SIZE_Y, type CellKey } from '@/core/grid';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { ruinStage } from '@/world/damage';
import { insideTerrain } from '@/world/world';

/** The share of what carried it that a level must keep, of at least so many cells; the share a floating thing may lose. */
const NECK = 0.42, NECK_CELLS = 6, LOST = 0.1;
/** Levels round the blast in which a neck may give. */
const ROUND = 14;

/** What touches a block: all round it, and across a gap of one beside it (an arch hangs from the next but one). */
const TOUCH: readonly (readonly [number, number, number])[] = [
  ...[-1, 0, 1].flatMap((dx) => [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dz) => [dx, dy, dz] as const))).filter(([a, b, c]) => a || b || c),
  ...[-1, 0].flatMap((dy) => ([[2, 0], [-2, 0], [0, 2], [0, -2]] as const).map(([dx, dz]) => [dx, dy, dz] as const)),
  ...([[2, 0], [-2, 0], [0, 2], [0, -2]] as const).map(([dx, dz]) => [dx, 1, dz] as const),
];

export interface Loose {
  ids: StructureId[];
  cells: CellKey[];
  /** Where it broke off (world height), the middle of the break and how far it reaches from that (columns); null: nothing holds it. */
  neck: { y: number; x: number; z: number; r: number } | null;
}

/** `gone`: the cells the blast makes rubble of. `mine`: a building left out (hers). */
export function looseAfter(shape: ShapePlan, box: readonly [number, number, number, number], gone: ReadonlySet<CellKey>, at: { y: number }, dir: readonly [number, number], leave: (id: StructureId) => boolean): Loose[] {
  const { world, terrain, structureAt } = shape, [x0, z0, x1, z1] = box;
  const inBox = (c: CellKey): boolean => keyX(c) >= x0 && keyX(c) < x1 && keyZ(c) >= z0 && keyZ(c) < z1;
  const up = new Set<CellKey>();
  for (const [c, b] of world.blocks) if (inBox(c) && ruinStage(b.ruin) < 3) up.add(c);
  const near = (c: CellKey): CellKey[] => {
    const x = keyX(c), y = keyY(c), z = keyZ(c), out: CellKey[] = [];
    for (const [dx, dy, dz] of TOUCH) if (y + dy >= 0 && y + dy < SIZE_Y && inColumnBounds(x + dx, z + dz)) out.push(key(x + dx, y + dy, z + dz));
    return out;
  };
  const onLand = (c: CellKey): boolean => {
    const u = below(c);
    return u === NO_CELL || insideTerrain(terrain, u);
  };
  /** The masses of these cells: which mass each is of, and whether it touches the land. */
  const masses = (of: ReadonlySet<CellKey>, cut = -1): { mass: Map<CellKey, number>; list: { cells: CellKey[]; land: boolean }[] } => {
    const mass = new Map<CellKey, number>(), list: { cells: CellKey[]; land: boolean }[] = [];
    for (const c0 of of) {
      if (mass.has(c0)) continue;
      const n = list.length, m = { cells: [c0], land: false };
      mass.set(c0, n);
      for (let i = 0; i < m.cells.length; i++) {
        const c = m.cells[i]!, y = keyY(c);
        m.land ||= onLand(c);
        for (const q of near(c)) {
          if (mass.has(q) || !of.has(q)) continue;
          if (cut >= 0 && Math.min(y, keyY(q)) === cut && keyY(q) !== y) continue;
          mass.set(q, n);
          m.cells.push(q);
        }
      }
      list.push(m);
    }
    return { mass, list };
  };
  const was = masses(up), left = new Set([...up].filter((c) => !gone.has(c)));
  // Where the mass it struck was carried from level to level, and what is left of that.
  const struck = new Map<number, number>();
  for (const c of gone) {
    const m = was.mass.get(c);
    if (m !== undefined) struck.set(m, (struck.get(m) ?? 0) + 1);
  }
  const main = [...struck].sort((a, b) => b[1] - a[1])[0]?.[0];
  let cut = -1, neck: Loose['neck'] = null;
  if (main !== undefined && was.list[main]!.land) {
    const before = new Map<number, CellKey[]>(), after = new Map<number, number>(), y0 = Math.floor(at.y / CELL_H);
    for (const c of was.list[main]!.cells) {
      const y = keyY(c), u = above(c);
      if (Math.abs(y - y0) > ROUND || !up.has(u) || onLand(c)) continue;
      const l = before.get(y);
      if (l) l.push(c);
      else before.set(y, [c]);
      if (left.has(c) && left.has(u)) after.set(y, (after.get(y) ?? 0) + 1);
    }
    let least: number = NECK;
    for (const [y, l] of before) {
      const k = (after.get(y) ?? 0) / l.length;
      if (l.length >= NECK_CELLS && k < least) [cut, least] = [y, k];
    }
    if (cut >= 0) {
      const l = before.get(cut)!, x = l.reduce((a, c) => a + keyX(c) + 0.5, 0) / l.length, z = l.reduce((a, c) => a + keyZ(c) + 0.5, 0) / l.length;
      const far = l.map((c) => (keyX(c) + 0.5 - x) * dir[0] + (keyZ(c) + 0.5 - z) * dir[1]).sort((a, b) => a - b);
      neck = { y: (cut + 1) * CELL_H, x, z, r: Math.max(1, far[Math.floor(far.length * 0.9)]!) };
    }
  }
  const now = masses(left, cut), out: Loose[] = [], taken = new Set<StructureId>();
  // (A building goes with the greatest mass it is of.)
  for (const m of [...now.list].sort((a, b) => b.cells.length - a.cells.length)) {
    if (m.land) continue;
    const from = was.list[was.mass.get(m.cells[0]!)!]!;
    if (!from.land) {
      const lost = from.cells.reduce((n, c) => n + (gone.has(c) ? 1 : 0), 0) / from.cells.length;
      if (lost === 0 || (lost < LOST && m.cells.length > from.cells.length * 0.5)) continue;
    }
    const ids: StructureId[] = [], cells: CellKey[] = [];
    let low = Infinity;
    for (const c of m.cells) {
      const id = structureAt.get(c);
      low = Math.min(low, keyY(c));
      if (id === undefined || taken.has(id) || leave(id)) continue;
      taken.add(id);
      const all = shape.structures.get(id)!.cells.filter((q) => left.has(q));
      // (Most of it stands on the land: it stays.)
      if (all.filter((q) => { const n = now.mass.get(q); return n !== undefined && now.list[n]!.land; }).length > all.length / 2) continue;
      ids.push(id);
      for (const q of all) cells.push(q);
    }
    if (ids.length) out.push({ ids, cells, neck: neck && low >= cut && m.cells.length > 30 ? neck : null });
  }
  // (Only the greatest goes over the neck; the rest have nothing left to lean on.)
  out.forEach((l, i) => i > 0 && (l.neck = null));
  return out;
}
