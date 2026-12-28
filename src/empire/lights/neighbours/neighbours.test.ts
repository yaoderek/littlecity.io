// The towns' rules (Neighbours 02) through createEmpire with the three slots' entries installed: the hail and
// what she says, her want carried in the boat's hold, standing's moves and its drift, joining for a price, and
// a save from before this order loading as it was.

import { describe, expect, test } from 'vitest';
import harbour from '@/life/lights/towns/kinds/harbour/harbour.rules';
import blocks from '@/life/lights/towns/cargo/blocks/blocks.rules';
import aLoad from '@/life/lights/towns/cargo/a-load/a-load.rules';
import redSails from '@/life/lights/nations/red-sails/red-sails.rules';
import { createEmpire } from '../../lights-api';
import { orchardTown, play, town, TOWNS } from '../testing';
import { JOIN, STANDING, TOWN_DAY } from '../tuning';
import { NEIGHBOURS_BAG } from './bag';
import { neighboursOf } from './rules';
import { voiceKey, type Moment } from './voices';

const CONTENT = [harbour, blocks, aLoad, redSails];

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

  test('what it says: a greeting by stance, what its trader pays for, its terms when not wary; red sails when placed and not met', () => {
    const said = (standing: number, sails = false) => {
      const snap = start().e.snapshot() as { towns: Record<string, { standing: number }> };
      snap.towns.hale!.standing = standing;
      const { e, n } = start(snap);
      if (sails) e.setNations([{ id: 'red-sails', x: 200, z: 60 }]);
      return n.hailWords('hale');
    };
    const of = (...m: Moment[]) => m.map((k) => voiceKey('Hale', k));
    expect(said(STANDING.start).map((w) => w.key)).toEqual(of('neutral', 'wants', 'terms'));
    expect(said(STANDING.friendly)[2]!.gold).toBe(JOIN.prices[0]);
    expect(said(STANDING.start, true).map((w) => w.key)).toEqual(of('neutral', 'wants', 'terms', 'redSails'));
    expect(said(10, true).map((w) => w.key)).toEqual(of('wary', 'wants'));
  });

  test('with no kind installed she says nothing (an empire made without its content)', () => {
    const base = createEmpire(1, null, 0, []).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 4 }, 0, []);
    e.setTowns(TOWNS);
    expect(neighboursOf(e).hailWords('hale')).toEqual([]);
  });
});

describe('standing', () => {
  test('her trader leaving with nothing: nothing lost (Sea 53); a deal: +4', () => {
    const { e, at, n, standing } = start({ gold: 5000 });
    n.hail('hale');
    let t = play(e, 50, at);
    expect(e.traderHere()).not.toBeNull();
    const s0 = standing('hale');
    t = play(e, 130, t);
    expect(e.traderHere()).toBeNull();
    expect(standing('hale')).toBe(s0);

    play(e, 110, t);
    const call = e.traderHere()!;
    const i = call.deals.findIndex((d) => d.kind === 'sell-blocks');
    const s1 = standing('hale');
    expect(e.deal('hale', i)).toMatchObject({ ok: true });
    expect(standing('hale')).toBe(s1 + STANDING.deal);
  });

  test('with her ship drawn she is here only once made fast; a save that had her here with no ship keeps her call (Sea 53)', () => {
    const { e, at, n } = start({ gold: 5000 });
    n.traderSails();
    let t = play(e, 100, at);
    expect(e.traderHere()).toBeNull();
    expect(e.towns()[0]!.visitDue).toBe(0);
    expect(n.traderFast()).toBe(true);
    expect(n.traderFast()).toBe(false);
    expect(e.raidDue).toBeGreaterThan(0); // the first raid's clock: her visit, no deal
    t = play(e, 110, t);
    n.traderStays(60);
    t = play(e, 40, t);
    expect(e.traderHere()).not.toBeNull();
    const old = start({ ...(e.snapshot() as object) });
    old.n.traderSails();
    expect(old.e.traderHere()).not.toBeNull();
    old.n.traderNotIn();
    expect(old.e.traderHere()).toBeNull();
    expect(old.e.towns()[0]!.visitDue).toBe(0);
    expect(old.n.traderFast()).toBe(true);
  });

  test('a town day with none of these drifts her 1 toward 25; not before met, nor once joined', () => {
    const { e, at, n, standing } = start({ chapter: 3 }); // no trader calling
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

  test('one price for the first town asked, a dearer for the next; refused wary or short of gold', () => {
    const { e, n } = friendly(JOIN.prices[0]! + JOIN.prices[1]!);
    expect(n.joinPrice('hale')).toBe(JOIN.prices[0]);
    expect(e.askToJoin('hale')).toBe(true);
    expect(e.gold).toBe(JOIN.prices[1]);
    expect(n.joinWhy('hale')).toBe('joined');
    expect(n.joinPrice('far')).toBe(JOIN.prices[1]);
    expect(e.askToJoin('far')).toBe(true);
    expect(e.gold).toBe(0);
    expect(e.towns().every((t) => t.joined)).toBe(true);

    const poor = friendly(799);
    expect(poor.n.joinWhy('hale')).toBe('gold');
    expect(poor.e.askToJoin('hale')).toBe(false);
    expect(poor.e.gold).toBe(799);

    // (Neighbours 09) Hailed (35, neutral) she may be asked; wary of her, not.
    const cool = start({ gold: 5000 });
    cool.n.hail('hale');
    expect(cool.e.towns().find((t) => t.id === 'hale')!.stance).toBe('neutral');
    expect(cool.n.joinWhy('hale')).toBeNull();
    const snap = cool.e.snapshot() as { towns: Record<string, Record<string, unknown>> };
    snap.towns.hale = { ...snap.towns.hale, standing: STANDING.neutral - 1 };
    const wary = start(snap as Record<string, unknown>);
    expect(wary.n.hailed('hale')).toBe(true);
    expect(wary.n.joinWhy('hale')).toBe('unfriendly');
    expect(wary.e.askToJoin('hale')).toBe(false);
    expect(cool.e.askToJoin('hale')).toBe(true);
  });

  test('the count of towns asked is saved: the next price stays the dearer', () => {
    const { e } = friendly(JOIN.prices[0]!);
    e.askToJoin('hale');
    const back = createEmpire(1, e.snapshot(), 0, CONTENT);
    back.setTowns(TOWNS);
    expect(neighboursOf(back).joinPrice('far')).toBe(JOIN.prices[1]);
    expect(neighboursOf(back).joinPrice('hale')).toBeNull();
  });
});

describe('a save from before this order', () => {
  test('loads with every town\'s stance and route as it was, met towns read as hailed; a cut hold and wants met are dropped', () => {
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
    expect(n.joinPrice('hale')).toBe(JOIN.prices[0]);

    // (Slice 03) A bag from before take-on and give were cut: its hold, wants met and loads are read and dropped.
    snap.content[NEIGHBOURS_BAG] = { towns: { hale: { hailed: true, met: ['apples'], loads: 1, quiet: 3 } }, hold: 'apples', joins: 1 };
    const cut = createEmpire(1, snap, 0, CONTENT);
    cut.setTowns(TOWNS);
    expect(neighboursOf(cut).hailed('hale')).toBe(true);
    expect(neighboursOf(cut).joinPrice('hale')).toBe(JOIN.prices[1]);
    expect(JSON.stringify((cut.snapshot() as { content: Record<string, unknown> }).content[NEIGHBOURS_BAG])).not.toMatch(/hold|loads|apples/);

    snap.content[NEIGHBOURS_BAG] = { towns: 'broken', hold: 'gold', joins: -4 };
    const broken = createEmpire(1, snap, 0, CONTENT);
    broken.setTowns(TOWNS);
    expect(broken.towns()[0]!.stance).toBe('friendly');
  });
});
