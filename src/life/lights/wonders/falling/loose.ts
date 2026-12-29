// What a blast leaves with nothing under it (Fighting 38). Owner: World. Pure: cells and levels, no drawing.
//
//   held     a block stands if it touches one that stands, down to the land or the sea's floor
//   the neck a trunk shot through still hangs by a shred: where less than NECK of what carried the mass over a level is
//            left, the shred gives, and all over it goes over that level, hinged at the far side of the break
//   afloat   what never touched the land (an isle, a village in the sky) stays up till it has lost LOST of itself; what is
//            broken off it falls

import { above, below, CELL_H, key, keyX, keyY, keyZ, NO_CELL, SIZE_Y, type CellKey } from '@/core/grid';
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

/** `gone`: the cells the blast makes rubble of. `leave`: a building left out (hers). `hurt`: broken but not gone: these hold only by a block right beside, over or under them. */
export function looseAfter(shape: ShapePlan, box: readonly [number, number, number, number], gone: ReadonlySet<CellKey>, at: { y: number }, dir: readonly [number, number], leave: (id: StructureId) => boolean, hurt: ReadonlySet<CellKey> = new Set()): Loose[] {
  const { world, terrain, structureAt } = shape, [x0, z0, x1, z1] = box;
  const inBox = (c: CellKey): boolean => keyX(c) >= x0 && keyX(c) < x1 && keyZ(c) >= z0 && keyZ(c) < z1;
  const up = new Set<CellKey>();
  for (const [c, b] of world.blocks) if (inBox(c) && ruinStage(b.ruin) < 3) up.add(c);
  const onLand = (c: CellKey): boolean => {
    const u = below(c);
    return u === NO_CELL || insideTerrain(terrain, u);
  };
  // (Platform 39) Over a flat grid of the box, not by asking a set for each of the 37 a block may touch: a great wonder is
  // 20,000 blocks, looked at twice, and that was one frame of 80 ms as it was struck.
  const wide = x1 - x0, deep = z1 - z0, slab = wide * deep, tall = SIZE_Y;
  const touch = TOUCH.map(([dx, dy, dz]) => ({ dx, dy, dz, by: dx + dz * wide + dy * slab, beside: Math.abs(dx) + Math.abs(dy) + Math.abs(dz) === 1 }));
  const spot = (c: CellKey): number => (keyX(c) - x0) + (keyZ(c) - z0) * wide + keyY(c) * slab;
  const weakAt = new Uint8Array(slab * tall);
  for (const c of hurt) if (inBox(c)) weakAt[spot(c)] = 1;
  /** The masses of these cells: which mass each is of, and whether it touches the land. */
  const masses = (of: ReadonlySet<CellKey>, cut = -1, weak = false): { massOf: (c: CellKey) => number; list: { cells: CellKey[]; land: boolean }[] } => {
    const massAt = new Int32Array(slab * tall), list: { cells: CellKey[]; land: boolean }[] = [];
    // (0: none of these; -1: one of them, not yet in a mass; else its mass, from 1.)
    for (const c of of) massAt[spot(c)] = -1;
    for (const c0 of of) {
      const s0 = spot(c0);
      if (massAt[s0] !== -1) continue;
      const n = list.length, m = { cells: [c0], land: false };
      massAt[s0] = n + 1;
      for (let i = 0; i < m.cells.length; i++) {
        const c = m.cells[i]!, x = keyX(c), y = keyY(c), z = keyZ(c), here = spot(c), hurtHere = weakAt[here] === 1;
        m.land ||= onLand(c);
        for (const t of touch) {
          const to = here + t.by, qx = x + t.dx, qy = y + t.dy, qz = z + t.dz;
          if (massAt[to] !== -1 || qy < 0 || qy >= tall || qx < x0 || qx >= x1 || qz < z0 || qz >= z1) continue;
          if (weak && !t.beside && (hurtHere || weakAt[to] === 1)) continue;
          if (cut >= 0 && t.dy !== 0 && Math.min(y, qy) === cut) continue;
          massAt[to] = n + 1;
          m.cells.push(key(qx, qy, qz));
        }
      }
      list.push(m);
    }
    return { massOf: (c) => (inBox(c) ? massAt[spot(c)]! - 1 : -1), list };
  };
  const was = masses(up), left = new Set([...up].filter((c) => !gone.has(c)));
  // Where the mass it struck was carried from level to level, and what is left of that.
  const struck = new Map<number, number>();
  for (const c of gone) {
    const m = was.massOf(c);
    if (m >= 0) struck.set(m, (struck.get(m) ?? 0) + 1);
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
  const now = masses(left, cut, true), out: Loose[] = [];
  for (const m of [...now.list].sort((a, b) => b.cells.length - a.cells.length)) {
    if (m.land) continue;
    const from = was.list[was.massOf(m.cells[0]!)]!;
    if (!from.land) {
      const lost = from.cells.reduce((n, c) => n + (gone.has(c) ? 1 : 0), 0) / from.cells.length;
      if (lost === 0 || (lost < LOST && m.cells.length > from.cells.length * 0.5)) continue;
    }
    const ids = new Set<StructureId>(), cells: CellKey[] = [];
    let low = Infinity;
    for (const c of m.cells) {
      const id = structureAt.get(c);
      low = Math.min(low, keyY(c));
      if (id === undefined || leave(id)) continue;
      ids.add(id);
      cells.push(c);
    }
    if (ids.size) out.push({ ids: [...ids], cells, neck: neck && low >= cut && m.cells.length > 30 ? neck : null });
  }
  // (Only the greatest goes over the neck; the rest have nothing left to lean on.)
  out.forEach((l, i) => i > 0 && (l.neck = null));
  return out;
}
