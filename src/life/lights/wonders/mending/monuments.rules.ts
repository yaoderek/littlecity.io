// The monuments that are down (Fighting 38): what a blast broke of a wonder is known here till it stands again. Owner: World. Pure.
//
//   hit      a blast on a wonder's ground: the world as it was before the first one is kept (worlds are never changed in
//            place), and with it how every one of its own blocks stood, ruined ones too
//   broken   the wonder's own blocks (never hers) that stand worse than they did: ./monuments.show.ts mends them
//   stood    the world as a save is to have it: those blocks as they stood. So a town saved while a monument is down
//            opens with it standing, and the save says nothing of it
//
// Nothing is kept in the save. What is hers, and what the fights had broken before, is left as it is.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { defineRules } from '@/empire/lights/shared/content';
import { isWorlds } from '@/empire/lights/shared/own';
import { damagedCells } from '@/resolve/ruins';
import { SLOTS, slotBox } from '@/world/big/chart';

/** Seconds of play after the last blast on it a monument begins to go up again. */
export const MONUMENT = { after: 180 } as const;
/** (The Iron City is a fight's: what its siege breaks stays broken.) */
const GROUNDS = SLOTS.filter((s) => s.id !== 'iron-city').map((s) => ({ id: s.id, box: slotBox(s) }));

export interface Monuments {
  /** A blast here: every wonder whose ground lies within `near` columns of it may be broken by it. */
  hit(x: number, z: number, near: number): void;
  /** Its own blocks that stand worse than they did, of the wonders whose time has come (all of them: `all`), each with its ruin then. */
  broken(all?: boolean): (readonly [CellKey, number])[];
  /** The world with every monument standing as it did. */
  stood(w: World): World;
  readonly down: readonly string[];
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
    const down = new Map<string, Down>();
    const of = (w: World, d: Down): CellKey[] => damagedCells(w).filter((c) => {
      const x = keyX(c), z = keyZ(c);
      if (x < d.box[0] || x >= d.box[2] || z < d.box[1] || z >= d.box[3]) return false;
      const b = w.blocks.get(c)!, was = d.before.blocks.get(c);
      return !!was && was.seq === b.seq && (was.ruin ?? 0) !== (b.ruin ?? 0) && isWorlds(b.seq, ctx.s);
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
          for (const c of cells) out.push([c, d.before.blocks.get(c)!.ruin ?? 0]);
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
    };
    return { api };
  },
});
