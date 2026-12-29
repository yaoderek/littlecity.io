// What of the last ring comes down whole (Fighting 52): its gates, the ten outposts of the drowned field and the shield's generator, each as a
// mass of blocks, by the plan's names. Pure data.

import { CELL_H, inColumnBounds, key, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import { ruinStage } from '@/world/damage';
import { GATES, GENERATOR, OUTPOSTS, placeOf, WINCH, type Outpost } from '../../wonders/great-lighthouse.plan';
import { leafCells, leafOf } from './gate';

export interface Thing {
  id: string;
  kind: 'gate' | 'generator' | Outpost['kind'];
  /** Its middle, and the way it looks when nothing says which way it goes over (a unit long). */
  x: number;
  z: number;
  out: readonly [number, number];
  /** Columns round its middle; its foot's height and its top's (world units). */
  wide: number;
  foot: number;
  tall: number;
  bearing: number;
}
const DEG = Math.PI / 180;
export const THINGS: readonly Thing[] = [
  ...GATES.map((g): Thing => {
    const l = leafOf(g);
    return { id: g.id, kind: 'gate', x: l.x, z: l.z, out: l.out, wide: g.half, foot: 0, tall: g.top * CELL_H, bearing: g.bearing };
  }),
  ...OUTPOSTS.map((o): Thing => ({ id: o.id, kind: o.kind, ...placeOf(o), out: [Math.cos(o.facing * DEG), Math.sin(o.facing * DEG)], wide: o.kind === 'mirror' ? 3 : o.island - 1, foot: o.land * CELL_H, tall: (o.top - o.land) * CELL_H, bearing: o.bearing })),
  { id: GENERATOR.id, kind: 'generator', ...placeOf(GENERATOR), out: [Math.cos(GENERATOR.bearing * DEG), Math.sin(GENERATOR.bearing * DEG)], wide: GENERATOR.rad, foot: GENERATOR.land * CELL_H, tall: (GENERATOR.top - GENERATOR.land) * CELL_H, bearing: GENERATOR.bearing },
];
export const thingOf = (id: string): Thing | undefined => THINGS.find((t) => t.id === id);

/** An outpost's blocks that stand: its walls, and the guns on them. */
function postCells(w: World, o: Pick<Outpost, 'bearing' | 'r' | 'island' | 'land' | 'top'>): CellKey[] {
  const p = placeOf(o), out: CellKey[] = [], n = Math.ceil(o.island);
  for (let z = Math.floor(p.z) - n; z <= p.z + n; z++) for (let x = Math.floor(p.x) - n; x <= p.x + n; x++) {
    if (!inColumnBounds(x, z) || Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) > o.island) continue;
    for (let y = o.land; y < o.top + WINCH.levels; y++) {
      const k = key(x, y, z), b = w.blocks.get(k);
      if (b && ruinStage(b.ruin) < 3) out.push(k);
    }
  }
  return out;
}
/** The blocks of a gate or an outpost that stand on this world. */
export function cellsOf(w: World, id: string): CellKey[] {
  const g = GATES.find((q) => q.id === id), o = id === GENERATOR.id ? { ...GENERATOR, island: GENERATOR.rad + 0.9 } : OUTPOSTS.find((q) => q.id === id);
  return g ? leafCells(w, g) : o ? postCells(w, o) : [];
}
