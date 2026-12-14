// (Home 06d, line 3; again in 06e, line 4) The loaf under fifteen: a measurement for the director, rules only. A
// town with a wheat field, a Windmill, a bakery, an orchard and a Stall, laid in the order a player builds it:
// who is staffed as people come, when a loaf is sold, when the Flag is offered, and what the homes wish for on
// the way (with each wish's answer). The numbers it prints go in the order's Result.

import { describe, expect, test } from 'vitest';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire } from '../../lights-api';
import { play, town } from '../testing';
import { CARRY } from './tuning';

/**
 * Laid in the order a player builds it (06e): the orchard (trees on a grid of two), the Stall on its plaza, the
 * wheat field's garden, the Windmill at its end, a paved walk, the bakery (a two-storey house opening onto the
 * plaza), then cottages for fourteen.
 */
const chainTown = (b: TownBuilder) => {
  for (let x = 14; x <= 18; x += 2) for (let z = 24; z <= 26; z += 2) b.put('tree', x, z);
  b.plaza(22, 23, 25, 25);
  b.put('stall', 25, 24);
  b.garden(20, 20, 22, 21);
  b.put('windmill', 23, 20).put('windmill', 23, 20);
  b.path(18, 22, 28, 22);
  b.house(22, 26, { w: 2, d: 1, floors: 2, color: 5 });
  b.house(18, 18, { w: 2, d: 1, floors: 2, color: 1 }).house(21, 18, { w: 2, d: 1, floors: 2, color: 2 }).house(24, 18, { w: 2, d: 1, floors: 2, color: 3 });
  b.house(27, 19, { w: 2, d: 1, floors: 2, color: 4 }).house(27, 24, { w: 2, d: 1, floors: 2, color: 6 }).house(19, 28, { w: 2, d: 1, floors: 2, color: 7 });
};

/**
 * The people when loaves first reach the Stall, and when the Flag is first offered. 06e measured 14 and 14;
 * Home 12 (every place works, whatever the people): loaves reach the Stall before anyone lives here, and the
 * Flag is offered with 12.
 */
const SOLD_WITH = 0;
const FLAG_WITH = 12;

describe('the loaf under fifteen (a measurement)', () => {
  test('a town of twelve with the first chain, an orchard and a Stall', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const rows: string[] = [];
    let soldWith = 0;
    let flagWith = 0;
    {
      // Gold known and sold (a Stall stands), chapter 2, the town laid at once; its people come by the boats.
      const e = createEmpire(1, { ...base, chapter: 2, content: { '@home': { once: ['gold', 'buying'], sold: true } } }, 0);
      // An empty clearing first, so what stands next is the player's.
      const empty = town(() => {});
      e.see(empty.world, empty.shape, empty.dressing, null);
      const t = town(chainTown);
      e.see(t.world, t.shape, t.dressing, null);
      let at = { play: 0, now: 0 };
      let loafAt: number | null = null;
      let soldAt: number | null = null;
      let flagAt: number | null = null;
      const trace: string[] = [];
      for (let s = 0; s < 300; s += 1) {
        at = play(e, 1, at);
        const staffedNow = e.producers().filter((p) => p.staffed).map((p) => p.kind).join(',');
        const said = (a: ReturnType<typeof e.wishAnswer>) => (!a ? 'none' : a.kind === 'hands' ? `hands(${a.piece.kind},short ${a.short},+${a.people}p)` : a.kind === 'build' ? `build(${a.piece})` : `nearer(${a.piece})`);
        const wishNow = e.wishes().map((w) => `${w.home}:${w.good}=${said(e.wishAnswer(w))}`).join(' ');
        const line = `${e.people} [${staffedNow}] wishes ${wishNow || '-'} flag ${e.flagOffer().offered ? 'offered' : `short ${e.flagOffer().peopleShort}p/${e.flagOffer().goodsShort}g`} goods ${e.flagOffer().goods.join(',')}`;
        if (trace.at(-1)?.slice(trace.at(-1)!.indexOf(' ') + 1) !== line) trace.push(`${at.play} ${line}`);
        if (flagAt === null && e.flagOffer().offered) {
          flagAt = at.play;
          flagWith = e.people;
        }
        const loaves = e.links().filter((l) => l.good === 'loaves' && l.share > 0);
        const flour = e.links().some((l) => l.good === 'flour' && l.share > 0);
        if (loafAt === null && flour) loafAt = at.play;
        if (soldAt === null && loaves.some((l) => e.producers().find((p) => p.key === l.to)?.kind === 'stall')) {
          soldAt = at.play;
          soldWith = e.people;
        }
      }
      const ps = e.producers().filter((p) => p.kind !== 'route');
      const chain = e.links().map((l) => `${l.good} ${ps.find((p) => p.key === l.from)?.kind}->${ps.find((p) => p.key === l.to)?.kind} ${l.steps} steps share ${l.share.toFixed(2)}${l.cart ? ' cart' : ''}`);
      // By the rules' cadence: a load made every CARRY.loadEvery s, carried one way at CARRY.speed steps a second.
      const step = (good: string) => e.links().find((l) => l.good === good && l.share > 0)?.steps ?? null;
      const hops = ['grain', 'flour', 'loaves'].map(step);
      const cadence = hops.every((h) => h !== null) ? hops.reduce((a, h) => a + CARRY.loadEvery + h! / CARRY.speed, 0) : null;
      // (Read at the end: what the rules say once the boats have filled the homes.)
      rows.push(
        JSON.stringify({
          people: e.people,
          homes: e.homes,
          producers: ps.map((p) => `${p.kind}${p.staffed ? '' : ' (shut)'}`),
          flourCarriedAt: loafAt,
          loavesAtStallAt: soldAt,
          firstLoafByCadence: cadence === null ? null : Math.round(cadence),
          chain,
          wishes: e.wishes().map((w) => w.good),
          flag: e.flagOffer(),
          flagOfferedAt: flagAt,
          flagOfferedWith: flagWith,
          trace,
        }),
      );
    }
    console.log(`LOAF\n${rows.join('\n')}`);
    expect(rows.length).toBe(1);
    // What was measured for 06e (the order's Result).
    expect([soldWith, flagWith]).toEqual([SOLD_WITH, FLAG_WITH]);
  });
});
