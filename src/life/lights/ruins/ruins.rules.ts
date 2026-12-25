// The ruins worth mending (Home 35): one click, a few Blocks, and the building stands again, hers. Owner: Home.
//
// Which stand where: src/world/big/ruins.ts (finds of the plan with `what`). Which are mended: the save's `mended`, as the
// old ruins'. What mending costs and pays: src/empire/lights/sea/pay.ts `ruins`, by the water it lies in, paid once.
// Each gives one lasting thing besides (GIFTS): the map shown to her, gold a second, Blocks a minute, her ships mended. The
// Carillon's music and the Sundial's day are the show's (./ruins.show.ts).

import { contentOf, defineRules } from '@/empire/lights/shared/content';
import { setGiven, type Given } from '@/empire/lights/home/given';
import { shipsSeen } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import type { Empire } from '@/empire/lights-api';
import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { hyp } from '@/core/hyp';
import { key } from '@/core/grid';
import { SLOTS } from '@/world/big/chart';
import type { RuinWhat } from '@/world/big/ruins';
import { mendShip } from '../fighting/duel/duel.rules';
import { placesOf, spotOf } from '@/empire/lights/places/places.rules';

type XZ = { x: number; z: number };
interface Gift {
  /** Shown on the map: columns round a point, itself unless `of` says where. */
  sight?: number;
  of?: (ctx: Ctx, from: XZ) => XZ | null;
  gold?: number;
  blocks?: number;
  /** Seconds for a hit to be mended off each of her ships lying within `near` columns. */
  mends?: { every: number; near: number };
}
const nearest = (from: XZ, all: readonly XZ[]): XZ | null => all.reduce<XZ | null>((a, b) => (!a || hyp(b.x - from.x, b.z - from.z) < hyp(a.x - from.x, a.z - from.z) ? b : a), null);

export const GIFTS: Readonly<Record<RuinWhat, Gift>> = {
  observatory: { sight: 90 },
  watermill: { blocks: PAY.given.mill },
  carillon: {},
  glasshouse: { gold: PAY.given.glasshouse },
  bathhouse: { mends: { every: 2, near: 26 } },
  /** The nearest chest not yet opened; all opened, the nearest place not yet visited. */
  library: {
    sight: 22,
    of: (ctx, from) => {
      const places = placesOf(ctx), left = places?.all().filter((p) => places.deal(p.id) !== null && !places.marked(p.id)) ?? [], chests = left.filter((p) => p.chest);
      return nearest(from, (chests.length ? chests : left).map(spotOf));
    },
  },
  /** The nearest wonder she has not lit. */
  aviary: {
    sight: 60,
    of: (ctx, from) => nearest(from, SLOTS.filter((w) => w.ring !== 'great' && !ctx.s.sea.seaLights.some((l) => hyp(l.x - w.x, l.z - w.z) < w.across))),
  },
  sundial: {},
  arena: { gold: PAY.given.arena },
};

/** Why it cannot be mended now: it is hers already, she has never seen it, or she is short of Blocks. */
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
    const hers = () => s.mended.flatMap((m) => of(m.id) ?? []);
    setGiven(ctx, () => hers().flatMap((f): Given[] => {
      const { gold = 0, blocks = 0 } = GIFTS[f.what];
      return gold || blocks ? [{ key: `ruin@${f.id}`, at: key(f.x, 0, f.z), gold, blocks }] : [];
    }));
    let since = 0;
    const api: Ruins = {
      cost(id) {
        const f = of(id);
        return f ? at(PAY.ruins.cost, stageOf(s, f.x, f.z)) : 0;
      },
      lack(id, beside) {
        const f = of(id);
        if (!f || s.mended.some((m) => m.id === id)) return 'done';
        if (!beside && ctx.lastMask && !ctx.lastMask.seen(f.x, f.z)) return 'dark';
        return ctx.blocksLeft() < api.cost(id) ? 'blocks' : null;
      },
      mend(id, beside) {
        const f = of(id);
        if (!f || api.lack(id, beside) !== null) return null;
        const gold = at(PAY.ruins.gold, stageOf(s, f.x, f.z)), gift = GIFTS[f.what];
        const shows = gift.of?.(ctx, f) ?? { x: f.x, z: f.z };
        s.lost.blocks += api.cost(id); // spent, outside the world
        if (!s.seen.includes(id)) s.seen.push(id);
        s.mended.push({ id, x: f.x, z: f.z });
        ctx.payGold(gold, key(f.x, 0, f.z), 'discovery');
        if (gift.gold) ctx.restaff();
        ctx.emit('mended', { id, what: f.what, x: f.x, z: f.z, sight: gift.sight ?? 0, shows: { x: Math.round(shows.x), z: Math.round(shows.z) } });
        ctx.emit('changed', null);
        return { what: f.what, gold };
      },
    };
    return {
      api,
      // The Bathhouse: her ships lying by it.
      tick(dt) {
        const baths = hers().filter((f) => GIFTS[f.what].mends);
        const m = baths.length ? GIFTS[baths[0]!.what].mends! : null;
        if (!m || (since += dt) < m.every) return false;
        since = 0;
        let did = false;
        for (const o of shipsSeen(ctx)) if (baths.some((f) => hyp(o.x - f.x, o.z - f.z) < m.near) && mendShip(ctx, o.craft, 1)) did = true;
        return did;
      },
    };
  },
});
export default ruins;

/** The ruins of this Empire (null: rules without them, a test's). */
export const ruinsOf = (e: Empire): Ruins | null => contentOf(e, ruins);
