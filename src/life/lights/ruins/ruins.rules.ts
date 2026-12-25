// The ruins worth mending (Home 35): one click, a few Blocks, and the building stands again, hers. Owner: Home.
//
// Which stand where: src/world/big/ruins.ts (finds of the plan with `what`). Which are mended: the save's `mended`, as the
// old ruins'. What mending costs and pays: src/empire/lights/sea/pay.ts `ruins`, by the water it lies in, paid once.
// Each gives one lasting thing besides: the Observatory, the sight of the land a wide way round (SIGHT).

import { contentOf, defineRules } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { key } from '@/core/grid';
import type { RuinWhat } from '@/world/big/ruins';

/** Columns round the Observatory its mending shows her on the map. */
export const SIGHT = 90;

/** Why it cannot be mended now: it is hers already, it lies in the dark, or she is short of Blocks. */
export type RuinLack = 'done' | 'dark' | 'blocks';

export interface Ruins {
  /** Blocks it takes to mend it. */
  cost(id: string): number;
  /** What lacks (null: a click mends it). `beside`: her boat lies by it. */
  lack(id: string, beside: boolean): RuinLack | null;
  /** Mends it: paid for, and paid. Null: it lacks something, and nothing happened. */
  mend(id: string, beside: boolean): { what: RuinWhat; gold: number } | null;
}

const ruins = defineRules<object, Ruins>({
  name: 'ruins',
  read: () => ({}),
  install({ ctx }) {
    const s = ctx.s;
    const of = (id: string) => {
      const f = ctx.findsById.get(id);
      return f?.what ? { ...f, what: f.what } : null;
    };
    const api: Ruins = {
      cost(id) {
        const f = of(id);
        return f ? at(PAY.ruins.cost, stageOf(s, f.x, f.z)) : 0;
      },
      lack(id, beside) {
        const f = of(id);
        if (!f || s.mended.some((m) => m.id === id)) return 'done';
        if (!beside && ctx.lastMask && !ctx.lastMask.clear(f.x, f.z)) return 'dark';
        return ctx.blocksLeft() < api.cost(id) ? 'blocks' : null;
      },
      mend(id, beside) {
        const f = of(id);
        if (!f || api.lack(id, beside) !== null) return null;
        const gold = at(PAY.ruins.gold, stageOf(s, f.x, f.z));
        s.lost.blocks += api.cost(id); // spent, outside the world
        if (!s.seen.includes(id)) s.seen.push(id);
        s.mended.push({ id, x: f.x, z: f.z });
        ctx.payGold(gold, key(f.x, 0, f.z), 'discovery');
        ctx.emit('mended', { id, what: f.what, x: f.x, z: f.z, sight: f.what === 'observatory' ? SIGHT : 0 });
        ctx.emit('changed', null);
        return { what: f.what, gold };
      },
    };
    return { api };
  },
});
export default ruins;

/** The ruins of this Empire (null: rules without them, a test's). */
export const ruinsOf = (e: Empire): Ruins | null => contentOf(e, ruins);
