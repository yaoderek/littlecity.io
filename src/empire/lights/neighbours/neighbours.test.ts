// The towns' rules (Neighbours 02) through createEmpire with the three slots' entries installed: the hail and
// what she says, her want carried in the boat's hold, standing's moves and its drift, joining for a price, and
// a save from before this order loading as it was.

import { describe, expect, test } from 'vitest';
import harbour from '@/life/lights/towns/kinds/harbour/harbour.rules';
import apples from '@/life/lights/towns/wants/apples/apples.rules';
import blocks from '@/life/lights/towns/cargo/blocks/blocks.rules';
import aLoad from '@/life/lights/towns/cargo/a-load/a-load.rules';
import redSails from '@/life/lights/nations/red-sails/red-sails.rules';
import { createEmpire } from '../../lights-api';
import { orchardTown, play, town, TOWNS } from '../testing';
import { JOIN, STANDING, TOWN_DAY } from '../tuning';
import { NEIGHBOURS_BAG } from './bag';
import { neighboursOf } from './rules';

const CONTENT = [harbour, apples, blocks, aLoad, redSails];

/** An empire in chapter 4 with the towns' content, seeing the orchard town; `extra` laid over its save. */
function start(extra: Record<string, unknown> = {}) {
  const base = createEmpire(1, null, 0, CONTENT).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 4, gold: 0, baseSeq: 1, boatRepaired: true, ...extra }, 0, CONTENT);
  e.setTowns(TOWNS);
  e.setLighthouses([]);
  const t = town(orchardTown);
  e.see(t.world, t.shape, t.dressing, null);
  const at = play(e, 1);
  return { e, at, n: neighboursOf(e), standing: (id: string) => e.towns().find((x) => x.id === id)!.standing };
}
/** The same, its orchard holding `apples` (Home's stock, of which 10 are kept). */
function withApples(apples: number, extra: Record<string, unknown> = {}) {
  const first = start(extra);
  const orchard = first.e.producers().find((p) => p.kind === 'orchard')!;
  const snap = first.e.snapshot() as { content: Record<string, Record<string, unknown>> };
  snap.content['@home'] = { ...snap.content['@home'], stock: { [orchard.key]: { apples } } };
  return start({ ...snap, ...extra });
}

describe('the hail', () => {
  test('meets a town not met and gives +5 once; a second hail gives nothing', () => {
    const { e, n, standing } = start();
    expect(e.towns()[0]!.met).toBe(false);
    expect(n.hail('hale')).toBe(true);
    expect(e.towns()[0]!.met).toBe(true);
    expect(standing('hale')).toBe(STANDING.start + STANDING.hailed);
    expect(n.hailed('hale')).toBe(true);
    expect(n.hail('hale')).toBe(false);
    expect(standing('hale')).toBe(STANDING.start + STANDING.hailed);
    expect(n.hail('nowhere')).toBe(false);
  });

  test('meeting her some other way gives nothing; her hail still gives its +5', () => {
    const { e, n, standing } = start();
    e.meet('hale');
    expect(standing('hale')).toBe(STANDING.start);
    expect(n.hail('hale')).toBe(true);
    expect(standing('hale')).toBe(STANDING.start + STANDING.hailed);
  });

  test('what she says: greeting by stance, her make, her want; her terms when friendly; red sails when placed and not met (friendly or neutral towns)', () => {
    const { e, n } = start();
    const keys = () => n.hailWords('hale').map((w) => w.key);
    expect(keys()).toEqual(['harbour.greetNeutral', 'harbour.makes', 'apples.asks']);
    expect(n.hailWords('hale')[1]).toMatchObject({ town: 'Hale', good: 'wool' });
    expect(n.hailWords('hale')[2]).toMatchObject({ good: 'apples' });

    const snap = e.snapshot() as { towns: Record<string, { standing: number }> };
    snap.towns.hale!.standing = STANDING.friendly;
    const f = start(snap);
    expect(f.n.hailWords('hale').map((w) => w.key)).toEqual(['harbour.greetFriendly', 'harbour.makes', 'apples.asks', 'harbour.terms']);
    expect(f.n.hailWords('hale')[3]!.gold).toBe(JOIN.prices[0]);

    // (Neighbours 06) The Red Sails placed, her entry installed: a neutral town warns of her; a wary one does not.
    snap.towns.hale!.standing = STANDING.start;
    const nu = start(snap);
    nu.e.setNations([{ id: 'red-sails', x: 200, z: 60 }]);
    expect(nu.n.hailWords('hale').map((x) => x.key)).toEqual(['harbour.greetNeutral', 'harbour.makes', 'apples.asks', 'harbour.redSails']);
    snap.towns.hale!.standing = 10;
    const w = start(snap);
    w.e.setNations([{ id: 'red-sails', x: 200, z: 60 }]);
    expect(w.n.hailWords('hale').map((x) => x.key)).toEqual(['harbour.greetWary', 'harbour.makes', 'apples.asks']);
  });

  test('with no kind installed she says nothing (an empire made without its content)', () => {
    const base = createEmpire(1, null, 0, []).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 4 }, 0, []);
    e.setTowns(TOWNS);
    expect(neighboursOf(e).hailWords('hale')).toEqual([]);
    expect(neighboursOf(e).wantOf('hale')).toBeNull();
  });
});

describe('her want, carried', () => {
  test('the hold takes one load from Home\'s stock; refused at none, or with something aboard', () => {
    const none = start();
    expect(none.n.takeOn('apples')).toBe('none');
    expect(none.n.hold).toBeNull();

    const { e, n } = withApples(15);
    const had = e.stock('apples');
    expect(had).toBeGreaterThan(0);
    expect(n.takeOn('apples')).toBeNull();
    expect(n.hold).toBe('apples');
    expect(e.stock('apples')).toBe(had - 1);
    expect(n.takeOn('apples')).toBe('aboard');
    expect(e.stock('apples')).toBe(had - 1);

    // (Slice 01) An old save with oil aboard: nothing is carried any more, so the hold takes the load.
    const loaded = withApples(15, { chain: { ...(e.snapshot() as { chain: Record<string, unknown> }).chain, aboard: { oil: 1, blocks: 0, craft: null, since: 0, sunk: false } } });
    expect(loaded.n.takeOn('apples')).toBeNull();
  });

  test('given at her pier: +8, her want met, the next of her kind\'s list hers (none after apples); saved', () => {
    const { e, n, standing } = withApples(15);
    n.hail('hale');
    expect(n.give('hale')).toBe('empty');
    expect(n.wantOf('hale')!.name).toBe('apples');
    n.takeOn('apples');
    const before = standing('hale');
    expect(n.give('hale')).toBeNull();
    expect(standing('hale')).toBe(before + STANDING.want);
    expect(n.hold).toBeNull();
    expect(n.wantsMet('hale')).toEqual(['apples']);
    expect(n.wantOf('hale')).toBeNull();

    const back = createEmpire(1, e.snapshot(), 0, CONTENT);
    back.setTowns(TOWNS);
    expect(neighboursOf(back).wantsMet('hale')).toEqual(['apples']);
    expect(neighboursOf(back).wantOf('hale')).toBeNull();
    expect(neighboursOf(back).hailed('hale')).toBe(true);
  });
});

describe('standing', () => {
  test('a gun fired within reach of her: -10; out of reach, nothing', () => {
    const { n, standing } = start();
    const hale = TOWNS[0]!;
    expect(n.gunFired(hale.x + 30, hale.z)).toEqual([]);
    expect(n.gunFired(hale.x + 5, hale.z)).toEqual(['hale']);
    expect(standing('hale')).toBe(STANDING.start + STANDING.gun);
  });

  test('her trader leaving with nothing: -3; a deal: +4', () => {
    const { e, at, n, standing } = start({ gold: 5000 });
    n.hail('hale');
    let t = play(e, 50, at);
    expect(e.traderHere()).not.toBeNull();
    const s0 = standing('hale');
    t = play(e, 130, t);
    expect(e.traderHere()).toBeNull();
    expect(standing('hale')).toBe(s0 + STANDING.leftEmpty);

    play(e, 110, t);
    const call = e.traderHere()!;
    const i = call.deals.findIndex((d) => d.kind === 'sell-blocks');
    const s1 = standing('hale');
    expect(e.deal('hale', i)).toMatchObject({ ok: true });
    expect(standing('hale')).toBe(s1 + STANDING.deal);
  });

  test('a town day with none of these drifts her 1 toward 25; not before met, nor once joined', () => {
    const { e, at, n, standing } = start({ chapter: 3 }); // no trader calling
    expect(n.gunFired(TOWNS[1]!.x, TOWNS[1]!.z)).toEqual(['far']); // not met: no drift back either
    const farLow = standing('far');
    n.hail('hale'); // 35
    let t = play(e, TOWN_DAY - 5, at);
    expect(standing('hale')).toBe(STANDING.start + STANDING.hailed);
    t = play(e, 10, t);
    expect(standing('hale')).toBe(STANDING.start + STANDING.hailed - STANDING.drift);
    expect(standing('far')).toBe(farLow);
    play(e, TOWN_DAY, t);
    expect(standing('hale')).toBe(STANDING.start + STANDING.hailed - 2 * STANDING.drift);
  });

  test('a stance under 25 drifts up toward it', () => {
    const first = start();
    const snap = first.e.snapshot() as { towns: Record<string, { met: boolean; standing: number }> };
    snap.towns.hale = { ...snap.towns.hale!, met: true, standing: 20 };
    const { e, at, standing } = start({ ...snap, chapter: 3 });
    play(e, TOWN_DAY + 5, at);
    expect(standing('hale')).toBe(21);
  });

  test('stance bands stay: wary under 25, friendly from 50', () => {
    const first = start();
    const snap = first.e.snapshot() as { towns: Record<string, { met: boolean; standing: number }> };
    const stance = (n: number) => {
      snap.towns.hale = { ...snap.towns.hale!, met: true, standing: n };
      return start(snap).e.towns()[0]!.stance;
    };
    expect([stance(24), stance(25), stance(49), stance(50)]).toEqual(['wary', 'neutral', 'neutral', 'friendly']);
  });

  test('an old record of the gift still loads, as it stood, the gift\'s fields dropped; the gift is gone', () => {
    const first = start();
    const snap = first.e.snapshot() as { towns: Record<string, Record<string, unknown>> };
    snap.towns.hale = { met: true, standing: 40, giftDay: 3, given: 250 };
    const back = start(snap);
    expect(back.standing('hale')).toBe(40);
    expect((back.e.snapshot() as typeof snap).towns.hale).toEqual({ met: true, standing: 40 });
    expect('gift' in back.e).toBe(false);
  });
});

describe('joining for a price', () => {
  function friendly(gold: number) {
    const first = start();
    const snap = first.e.snapshot() as { towns: Record<string, Record<string, unknown>> };
    snap.towns.hale = { ...snap.towns.hale, met: true, standing: STANDING.friendly };
    snap.towns.far = { ...snap.towns.far, met: true, standing: STANDING.friendly };
    return start({ ...snap, gold });
  }

  test('800 for the first town asked, 1,200 for the next; refused unfriendly or short of gold', () => {
    const { e, n } = friendly(JOIN.prices[0]! + JOIN.prices[1]!);
    expect(n.joinPrice('hale')).toBe(800);
    expect(e.askToJoin('hale')).toBe(true);
    expect(e.gold).toBe(JOIN.prices[1]);
    expect(n.joinWhy('hale')).toBe('joined');
    expect(n.joinPrice('far')).toBe(1200);
    expect(e.askToJoin('far')).toBe(true);
    expect(e.gold).toBe(0);
    expect(e.towns().every((t) => t.joined)).toBe(true);

    const poor = friendly(799);
    expect(poor.n.joinWhy('hale')).toBe('gold');
    expect(poor.e.askToJoin('hale')).toBe(false);
    expect(poor.e.gold).toBe(799);

    const cool = start({ gold: 5000 });
    cool.n.hail('hale');
    expect(cool.n.joinWhy('hale')).toBe('unfriendly');
    expect(cool.e.askToJoin('hale')).toBe(false);
  });

  test('the count of towns asked is saved: the next price stays 1,200', () => {
    const { e } = friendly(800);
    e.askToJoin('hale');
    const back = createEmpire(1, e.snapshot(), 0, CONTENT);
    back.setTowns(TOWNS);
    expect(neighboursOf(back).joinPrice('far')).toBe(1200);
    expect(neighboursOf(back).joinPrice('hale')).toBeNull();
  });
});

describe('a save from before this order', () => {
  test('loads with every town\'s stance and route as it was, met towns read as hailed, the hold empty', () => {
    const first = start();
    const snap = first.e.snapshot() as { towns: Record<string, Record<string, unknown>>; content: Record<string, unknown> };
    snap.towns = {
      hale: { met: true, standing: 62, giftDay: 1, given: 50 },
      far: { met: true, standing: 18, giftDay: 0, given: 0 },
    };
    delete snap.content[NEIGHBOURS_BAG];
    const old = createEmpire(1, snap, 0, CONTENT);
    old.setTowns(TOWNS);
    expect(old.towns().map((t) => [t.id, t.standing, t.stance, t.route])).toEqual([
      ['hale', 62, 'friendly', true],
      ['far', 18, 'wary', false],
    ]);
    const n = neighboursOf(old);
    expect(n.hailed('hale')).toBe(true);
    expect(n.hail('hale')).toBe(false);
    expect(n.hold).toBeNull();
    expect(n.joinPrice('hale')).toBe(800);

    snap.content[NEIGHBOURS_BAG] = { towns: 'broken', hold: 'gold', joins: -4 };
    const broken = createEmpire(1, snap, 0, CONTENT);
    broken.setTowns(TOWNS);
    expect(neighboursOf(broken).hold).toBeNull();
    expect(broken.towns()[0]!.stance).toBe('friendly');
  });
});
