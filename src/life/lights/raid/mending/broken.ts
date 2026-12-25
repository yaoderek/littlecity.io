// Her broken buildings, one entry a building, and what mending them all comes to (Fighting 30). Pure.

import { keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { ruinMending, ruinUninhabitable } from '@/world/damage';
import type { Lost } from './mending.rules';

export interface Broken {
  id: StructureId;
  /** Any broken square of it. */
  cell: CellKey;
  kind: string;
  x: number;
  z: number;
  /** Its highest cell. */
  top: number;
  squares: number;
  /** Paid for: its scaffolding is up. */
  paid: boolean;
  /** Gold a second it earned. */
  rate: number;
}

/** Every broken building among `ruins` (her broken squares), what earned most first. */
export function brokenIn(shape: ShapePlan, ruins: Iterable<CellKey>, lost: readonly Lost[]): Broken[] {
  const by = new Map<StructureId, Broken & { bad: boolean }>();
  for (const c of ruins) {
    const r = shape.world.blocks.get(c)?.ruin, id = shape.structureAt.get(c);
    if (!r || id === undefined) continue;
    let b = by.get(id);
    if (!b) {
      const s = shape.structures.get(id);
      if (!s || s.kind === 'tree' || s.kind === 'flag') continue; // (both stand again by themselves)
      by.set(id, (b = { id, cell: c, kind: s.kind, x: 0, z: 0, top: 0, squares: 0, paid: false, rate: 0, bad: false }));
    }
    b.squares++;
    b.x += keyX(c) + 0.5;
    b.z += keyZ(c) + 0.5;
    b.top = Math.max(b.top, keyY(c));
    b.paid ||= ruinMending(r);
    b.bad ||= ruinUninhabitable(r);
  }
  for (const l of lost) {
    const id = shape.structureAt.get(l.cell), b = id === undefined ? undefined : by.get(id);
    if (b) [b.kind, b.rate] = [l.kind, b.rate + l.rate];
  }
  return [...by.values()].filter((b) => b.bad || b.paid).map(({ bad: _bad, ...b }) => ({ ...b, x: b.x / b.squares, z: b.z / b.squares })).sort((a, b) => b.rate - a.rate || a.id - b.id);
}

export interface Bill {
  blocks: number;
  gold: number;
  /** She has it all. */
  enough: boolean;
}
/** The whole price of mending every one not yet paid for: Blocks while she has them, gold for the rest. */
export function billOf(broken: readonly Broken[], price: (squares: number) => { blocks: number; gold: number }, has: { blocks: number; gold: number }): Bill {
  let blocks = 0, gold = 0;
  for (const b of broken) {
    if (b.paid) continue;
    const p = price(b.squares);
    if (blocks + p.blocks <= has.blocks) blocks += p.blocks;
    else gold += p.gold;
  }
  return { blocks, gold, enough: gold <= has.gold };
}
