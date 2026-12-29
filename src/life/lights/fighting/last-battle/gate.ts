// A gate of the last ring as something to be broken (Fighting 52). Pure data: what it takes, and which blocks are of it.

import { CELL_H, inColumnBounds, key, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import { headingOf } from '@/empire/voyage/sailing';
import { ruinStage } from '@/world/damage';
import { alongOf, GATES, JAMB, placeOf, spotOf, WINCH, type Gate } from '../../wonders/great-lighthouse.plan';

const OWNER = 'last-battle', WINCH_ID = `${OWNER}-winch-`;
export const GATE = {
  owner: OWNER,
  winch: WINCH_ID,
  /** Balls it takes, its citadels silenced. */
  hits: 200,
  /** Shells of a mortar (and bombs on the leaf itself) that bring it down. */
  shells: 6,
  /** Its foe is claimed while a ship of hers is so near (columns). */
  near: 90,
  /** Whether what bursts from above, on something `y` high (undefined: the sea), counts on this foe: a winch wants a bomb on its own roof. */
  takes: (id: string, y: number | undefined, bomb: boolean): boolean => (id.startsWith(WINCH_ID) ? bomb && y !== undefined && y >= GATES[0]!.top * CELL_H : y !== undefined || !bomb),
} as const;
/** The three gates of the outer wall. */
export const OUTER_GATES: readonly Gate[] = GATES.filter((g) => g.ring === 'outer');
/** The two of the inner ring, and the works whose guns hold a gate. */
export const INNER_GATES: readonly Gate[] = GATES.filter((g) => g.ring === 'inner');
export const holdersOf = (g: Gate): readonly string[] => (g.ring === 'outer' ? g.citadels : [`${g.id}-a`, `${g.id}-b`]);
export const gateFoe = (g: Gate): string => `${OWNER}-${g.id}`;
export const winchFoe = (g: Gate): string => WINCH_ID + g.id;

export interface Leaf {
  /** Its columns on the chart, and those under the winch house. */
  columns: readonly { x: number; z: number; winch: boolean }[];
  /** Where it stands (its middle), its bow along the wall, how long and thick it is. */
  x: number;
  z: number;
  heading: number;
  long: number;
  beam: number;
  /** From its middle out to sea, a unit long. */
  out: readonly [number, number];
}
const leaves = new Map<string, Leaf>();
export function leafOf(g: Gate): Leaf {
  let l = leaves.get(g.id);
  if (l) return l;
  const mid = placeOf({ bearing: g.bearing, r: (g.leaf[0] + g.leaf[1]) / 2 }), n = Math.ceil(g.half + 3), columns: { x: number; z: number; winch: boolean }[] = [];
  for (let z = Math.floor(mid.z) - n; z <= mid.z + n; z++) for (let x = Math.floor(mid.x) - n; x <= mid.x + n; x++) {
    const s = spotOf(x + 0.5, z + 0.5), along = Math.abs(alongOf(s, g.bearing));
    if (s.r >= g.leaf[0] && s.r < g.leaf[1] && along <= g.half + JAMB) columns.push({ x, z, winch: g.ring === 'outer' && along <= WINCH.half });
  }
  const a = (g.bearing * Math.PI) / 180, out = [Math.cos(a), Math.sin(a)] as const;
  l = { columns, x: mid.x, z: mid.z, heading: headingOf(-out[1], out[0]), long: g.half * 2, beam: 2, out };
  leaves.set(g.id, l);
  return l;
}
/** Its blocks that stand (its winch's too): what comes down. */
export function leafCells(w: World, g: Gate): CellKey[] {
  const out: CellKey[] = [];
  for (const c of leafOf(g).columns) if (inColumnBounds(c.x, c.z)) for (let y = 0; y < g.top + WINCH.levels; y++) {
    const k = key(c.x, y, c.z), b = w.blocks.get(k);
    if (b && ruinStage(b.ruin) < 3) out.push(k);
  }
  return out;
}
/** Half its foot or more stands on this world: no hull goes through. */
export function leafStands(w: World, g: Gate): boolean {
  const all = leafOf(g).columns;
  if (!all.every((c) => inColumnBounds(c.x, c.z))) return false;
  let n = 0;
  for (const c of all) {
    const b = w.blocks.get(key(c.x, 0, c.z));
    if (b && ruinStage(b.ruin) < 3) n++;
  }
  return n * 2 >= all.length;
}
