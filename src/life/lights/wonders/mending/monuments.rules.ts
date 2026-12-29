// The monuments that are down (Fighting 38): what a blast broke of a wonder is known here till it stands again. Owner: World. Pure.
//
//   hit      a blast on a wonder's ground: the world as it was before the first one is kept (worlds are never changed in
//            place), and with it how every one of its own blocks stood, ruined ones too
//   broken   the wonder's own blocks (never hers) that stand worse than they did: ./monuments.show.ts mends them
//   stood    the world as a save is to have it: those blocks as they stood. So a town saved while a monument is down
//            opens with it standing, and the save says nothing of it
//
// (Fighting 52) What is broken of the last ring stays broken: only the island in its middle is mended.
//
// Nothing is kept in the save. What is hers, and what the fights had broken before, is left as it is; a gun of blocks that is
// broken is beaten, and stays so (../../fighting/wonder-guns).

import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { defineRules } from '@/empire/lights/shared/content';
import { isWorlds } from '@/empire/lights/shared/own';
import { damagedCells } from '@/resolve/ruins';
import { SLOTS, slotBox } from '@/world/big/chart';
import { LAST } from '../../fighting/last-battle/last-guns';
import { LAGOON } from '../great-lighthouse.plan';

/** Seconds of play after the last blast on it a monument begins to go up again. */
export const MONUMENT = { after: 180 } as const;
const GROUNDS = SLOTS.map((s) => ({ id: s.id, box: slotBox(s) }));

export interface Monuments {
  /** A blast here: every wonder whose ground lies within `near` columns of it may be broken by it. */
  hit(x: number, z: number, near: number): void;
  /** Its own blocks that stand worse than they did, of the wonders whose time has come (all of them: `all`), each with its ruin then. */
  broken(all?: boolean): (readonly [CellKey, number])[];
  /** The world with every monument standing as it did. */
  stood(w: World): World;
  readonly down: readonly string[];
  /** The world's own piece, not hers (by its number). */
  worlds(seq: number): boolean;
  /** These lie broken till whoever felled them has put them up again (../falling): they are not mended here. */
  hold(cells: readonly CellKey[], on: boolean): void;
  /** The time has come for what stood at this cell, and all of its wonder that is not held stands. */
  due(cell: CellKey): boolean;
  /** How it stood before the first blast (its ruin then), or null: not down. */
  was(cell: CellKey): number | null;
}

interface Down {
  id: string;
  box: readonly [number, number, number, number];
  before: World;
  at: number;
}

export default defineRules<Record<string, never>, Monuments>({
  name: 'monuments',
  read: () => ({}),
  install({ ctx }) {
    const down = new Map<string, Down>(), held = new Set<CellKey>();
    const at = (c: CellKey): Down | undefined => [...down.values()].find((d) => keyX(c) >= d.box[0] && keyX(c) < d.box[2] && keyZ(c) >= d.box[1] && keyZ(c) < d.box[3]);
    const of = (w: World, d: Down): CellKey[] => damagedCells(w).filter((c) => {
      const x = keyX(c), z = keyZ(c);
      if (d.id === LAST && Math.hypot(x + 0.5 - (d.box[0] + d.box[2]) / 2, z + 0.5 - (d.box[1] + d.box[3]) / 2) > LAGOON.in) return false;
      if (x < d.box[0] || x >= d.box[2] || z < d.box[1] || z >= d.box[3]) return false;
      const b = w.blocks.get(c)!, was = d.before.blocks.get(c);
      return !!was && b.kind !== 'cannon' && was.seq === b.seq && (was.ruin ?? 0) !== (b.ruin ?? 0) && isWorlds(b.seq, ctx.s);
    });
    const api: Monuments = {
      hit(x, z, near) {
        const world = ctx.world;
        if (!world) return;
        for (const g of GROUNDS) {
          const [x0, z0, x1, z1] = g.box;
          if (Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) > near) continue;
          const d = down.get(g.id);
          if (d) d.at = ctx.s.played;
          else down.set(g.id, { ...g, before: world, at: ctx.s.played });
        }
      },
      broken(all = false) {
        const out: [CellKey, number][] = [];
        for (const d of [...down.values()]) {
          if (!all && ctx.s.played - d.at < MONUMENT.after) continue;
          const cells = ctx.world ? of(ctx.world, d) : [];
          // (All of it stands.)
          if (!cells.length && ctx.s.played - d.at > MONUMENT.after) down.delete(d.id);
          for (const c of cells) if (all || !held.has(c)) out.push([c, d.before.blocks.get(c)!.ruin ?? 0]);
        }
        return out;
      },
      stood(w) {
        let blocks: Map<CellKey, Block> | null = null;
        for (const d of down.values()) for (const c of of(w, d)) {
          const b: Block = { ...w.blocks.get(c)! }, ruin = d.before.blocks.get(c)!.ruin;
          if (ruin) b.ruin = ruin;
          else delete b.ruin;
          (blocks ??= new Map(w.blocks)).set(c, b);
        }
        return blocks ? { ...w, blocks } : w;
      },
      get down() {
        return [...down.keys()];
      },
      worlds: (seq) => isWorlds(seq, ctx.s),
      hold(cells, on) {
        for (const c of cells) if (on) held.add(c);
        else held.delete(c);
      },
      due(cell) {
        const d = at(cell);
        if (d?.id === LAST && !!ctx.world && Math.hypot(keyX(cell) + 0.5 - (d.box[0] + d.box[2]) / 2, keyZ(cell) + 0.5 - (d.box[1] + d.box[3]) / 2) > LAGOON.in) return false;
        return !d || (ctx.s.played - d.at >= MONUMENT.after && !!ctx.world && of(ctx.world, d).every((c) => held.has(c)));
      },
      was: (cell) => at(cell)?.before.blocks.get(cell)?.ruin ?? (at(cell) ? 0 : null),
    };
    return { api };
  },
});
