// Producers and chains against the town's real plans (design 7.2): every producer of the table is a real
// building; staffing; goods worth more the further they are carried; layout counts; ripe bonuses.

import { describe, expect, test } from 'vitest';
import { ENTRIES, guideScenario } from '@/guide/entries';
import { keyX } from '@/core/grid';
import { resolveScenario } from '@/scenario';
import type { TownBuilder } from '@/scenario/builder';
import breadScn from '../../../scenarios/life/L51.bread.scenario';
import fishScn from '../../../scenarios/life/L53.fish.scenario';
import tradeScn from '../../../scenarios/life/L58.trade.scenario';
import type { ProducerKind } from '../lights-api';
import { createEmpire } from '../lights-api';
import { findLinks, shareOf } from './home/chains';
import { knowingGold, play, played, town } from './testing';
import { findProducers } from './home/gold';
import { happinessFactor } from './home/rules';
import { BARN_REACH, BOAT_EVERY, FIRST_BOAT, CHAIN_UNIT, GOOD_VALUE, LINK_FULL, LINK_NONE, RATE, RIPE_BY_JOB, RIPEN } from './tuning';

function entry(id: string) {
  return resolveScenario(guideScenario(ENTRIES.find((x) => x.id === id)!));
}
const kindsIn = (r: ReturnType<typeof resolveScenario>) => new Set(findProducers(r.shape, r.dressing, null).map((p) => p.kind));

describe('every producer of the table is a real building', () => {
  const cases: [string, ProducerKind][] = [
    ['shop', 'shop'],
    ['inn', 'inn'],
    ['smithy', 'smithy'],
    ['barn', 'barn'],
    ['bandstand', 'bandstand'],
    ['theatre', 'theatre'],
    ['wheat-field', 'wheat-field'],
    ['wheat-field', 'windmill'],
    ['orchard', 'orchard'],
    ['paddock', 'paddock'],
    ['herb-garden', 'herb-garden'],
    ['port', 'port'],
  ];
  for (const [id, kind] of cases)
    test(`the almanac's ${id} holds a ${kind}`, () => {
      const k = kindsIn(entry(id));
      // A town's only shop is its bakery (L51: any shop bakes when none is a bakery by its sign).
      expect(k.has(kind) || (kind === 'shop' && k.has('bakery'))).toBe(true);
    });

  test('the bread chain has its bakery, stalls and inn; the fish chain its pier; the trade scenario its quays', () => {
    const bread = kindsIn(resolveScenario(breadScn));
    for (const k of ['bakery', 'stall', 'inn', 'windmill'] as const) expect(bread.has(k)).toBe(true);
    expect(kindsIn(resolveScenario(fishScn)).has('pier')).toBe(true);
    expect(kindsIn(resolveScenario(tradeScn)).has('quay')).toBe(true);
  });

  test('a plain house makes nothing', () => {
    expect(findProducers(town((b) => b.house(10, 10, { w: 2, d: 2 })).shape, null, null)).toEqual([]);
  });
});

describe('staffing', () => {
  test('every place works (Home 12): each worker comes from the home by it; one nobody lives near works too', () => {
    const e = createEmpire(1, null, 0);
    // Two homes of two; a stall by each home, and one at the far corner.
    played((b) => {
      b.house(6, 6, { w: 2, d: 2 }).house(30, 6, { w: 2, d: 2 });
      b.put('stall', 30, 10).put('stall', 6, 10).put('stall', 42, 42);
    }, e);
    play(e, BOAT_EVERY * 3);
    expect(e.people).toBe(4);
    const stall = (x: number) => e.producers().find((p) => p.kind === 'stall' && keyX(p.at) >= x - 1 && keyX(p.at) <= x + 1)!;
    expect(stall(6).staffed).toBe(true);
    expect(stall(30).staffed).toBe(true);
    // (Home 12) Nobody lives within 40 steps of the far stall: it works all the same, its worker from the nearest home.
    expect(stall(42).staffed).toBe(true);
    expect(stall(42).worker).not.toBeNull();
    // Each worker comes to the stall from the door by it.
    expect(Math.abs(keyX(stall(6).worker!) - 6)).toBeLessThanOrEqual(3);
    expect(Math.abs(keyX(stall(30).worker!) - 30)).toBeLessThanOrEqual(3);
  });

});

describe('chains', () => {
  test("a link's share is loads carried over loads made: full to 12 steps on foot, 0.6 at 24, 0.38 at 40; by handcart full to about 45", () => {
    expect(shareOf(0)).toBe(1);
    expect(shareOf(LINK_FULL)).toBe(1);
    expect(shareOf(24)).toBeCloseTo(0.6, 1);
    expect(shareOf(LINK_NONE)).toBeCloseTo(0.38, 2);
    expect(shareOf(45, true)).toBeCloseTo(1, 1);
    expect(shareOf(60, true)).toBeLessThan(1);
  });

  test('paving a long link repairs it: the same orchard and shop, the way on grass, then path all the way', () => {
    const far = (paved: boolean) => (b: TownBuilder) => {
      for (let x = 6; x <= 10; x += 2) for (let z = 8; z <= 10; z += 2) b.put('tree', x, z);
      b.house(36, 9, { w: 2, color: 6 });
      b.plaza(35, 10, 38, 11);
      if (paved) b.path(6, 11, 34, 11);
    };
    const linkOf = (r: ReturnType<typeof town>) => findLinks(findProducers(r.shape, r.dressing, null), r.dressing.nav).find((l) => l.good === 'apples')!;
    const grass = linkOf(town(far(false)));
    const path = linkOf(town(far(true)));
    expect(grass.cart).toBe(false);
    expect(path.cart).toBe(true);
    expect(grass.share).toBeLessThan(0.7);
    expect(path.share).toBeGreaterThan(grass.share);
    expect(path.share).toBe(1);
  });

  test('a good is worth more the further its chain carries it: grain 1, flour 1.5, loaves 4', () => {
    expect(GOOD_VALUE.grain).toBe(1);
    expect(GOOD_VALUE.flour).toBe(1.5);
    expect(GOOD_VALUE.loaves).toBe(4);
    const r = resolveScenario(breadScn);
    const found = findProducers(r.shape, r.dressing, null);
    const links = findLinks(found, r.dressing.nav);
    expect(links.some((l) => l.good === 'flour')).toBe(true);
    expect(links.filter((l) => l.good === 'loaves').length).toBeGreaterThanOrEqual(1);
  });

  // An orchard and a shop on one street: the same buildings, near and far.
  const orchardAndShop = (shopX: number) => (b: TownBuilder) => {
    for (let x = 6; x <= 10; x += 2) for (let z = 8; z <= 10; z += 2) b.put('tree', x, z);
    b.path(6, 14, 42, 14);
    b.house(shopX, 11, { w: 2, color: 6 });
    b.plaza(shopX - 1, 12, shopX + 2, 13);
  };

  test('layout counts: the same orchard and shop earn more close together', () => {
    const near = town(orchardAndShop(15));
    const far = town(orchardAndShop(36));
    const linkOf = (r: ReturnType<typeof town>) => findLinks(findProducers(r.shape, r.dressing, null), r.dressing.nav).find((l) => l.good === 'apples');
    const n = linkOf(near)!;
    const f = linkOf(far)!;
    expect(n).toBeDefined();
    expect(f).toBeDefined();
    expect(n.steps).toBeLessThanOrEqual(LINK_FULL);
    expect(f.steps).toBeGreaterThan(LINK_FULL);
    expect(f.share).toBeLessThan(n.share);

    const rateOf = (build: (b: TownBuilder) => void) => {
      const e = createEmpire(1, null, 0);
      played((b) => {
        build(b);
        b.house(30, 30, { w: 4, d: 2 }); // 4 people, too few to feel a want
      }, e);
      play(e, BOAT_EVERY * 3);
      // Before happiness (Home 03: the near orchard's apples are eaten); and the apples' own link.
      const apples = e.links().find((l) => l.good === 'apples')!;
      return { rate: e.rate / happinessFactor(e.happiness), apples: apples.rate / happinessFactor(e.happiness), share: apples.share };
    };
    const rn = rateOf(orchardAndShop(15));
    const rf = rateOf(orchardAndShop(36));
    expect(rn.rate).toBeGreaterThan(rf.rate);
    // (Home 12) The orchard's hives work too, and their honey shares the shop's counter: the apples' link is
    // worth its share of what the counter sells.
    expect(rn.apples - rf.apples).toBeCloseTo(CHAIN_UNIT * GOOD_VALUE.apples * (rn.share - rf.share), 5);
    expect(rn.share).toBeGreaterThan(rf.share);
  });

  test("the links are given to the town to show, with both ends' cells", () => {
    const e = createEmpire(1, null, 0);
    played((b) => {
      orchardAndShop(15)(b);
      b.house(30, 30, { w: 4, d: 2 });
    }, e);
    play(e, BOAT_EVERY * 3);
    const l = e.links().find((x) => x.good === 'apples')!;
    expect(l).toBeDefined();
    expect(l.rate).toBeGreaterThan(0);
    // (Home 12) Every link into the shop counts (the hives' honey too, as they work now).
    const into = e.links().filter((x) => x.to === l.to).reduce((a, x) => a + x.rate / happinessFactor(e.happiness), 0);
    expect(e.producers().find((p) => p.key === l.to)!.rate).toBeCloseTo((RATE.shop + into) * happinessFactor(e.happiness), 5);
  });
});

describe('ripe bonuses', () => {
  const orchard = (b: TownBuilder) => {
    for (let x = 10; x <= 14; x += 2) for (let z = 10; z <= 12; z += 2) b.put('tree', x, z);
    b.house(20, 20, { w: 2, d: 1 });
  };

  test('a staffed grower ripens; a tap gathers it and pays at the tap, at the crop; carrying it in pays nothing more', () => {
    const e = knowingGold();
    const ripened: string[] = [];
    e.on('ripe', (p) => ripened.push(p.key));
    played(orchard, e);
    const at = play(e, RIPEN + FIRST_BOAT + 5);
    // (Home 12) The orchard's hives work too, and ripen beside it: the orchard's own crop is the one tapped here.
    expect(ripened.filter((k) => k.startsWith('orchard@')).length).toBe(1);
    const r = e.ripe().find((x) => x.kind === 'orchard')!;
    expect(r.kind).toBe('orchard');
    const paid: { at: number; gold: number; why?: string }[] = [];
    e.on('earned', (p) => p.why !== 'rate' && paid.push(p));
    const before = e.gold;
    const g = e.gather(r.key, 'tap')!;
    expect(g.gold).toBeGreaterThan(0);
    expect(g.stops.length).toBeGreaterThanOrEqual(1);
    // (Home 10b) Paid now, the whole of it, at the crop's cell, why 'gather'.
    expect(e.gold).toBe(before + g.gold);
    expect(paid).toEqual([{ at: g.stops[0], gold: g.gold, why: 'gather' }]);
    expect(e.ripe().filter((x) => x.kind === 'orchard').length).toBe(0);
    expect(e.gather(r.key, 'tap')).toBeNull();
    for (let i = 0; i < g.stops.length; i++) e.carried(g.id, i);
    e.carried(g.id, g.stops.length - 1);
    expect(e.gold).toBe(before + g.gold);
    // A job gathers half as much again, and is paid when it is carried in, as before.
    const t = play(e, RIPEN + 5, at);
    const j = e.gather(e.ripe().find((x) => x.kind === 'orchard')!.key, 'job')!;
    expect(j.gold).toBe(Math.round(g.gold * RIPE_BY_JOB));
    const was = e.gold;
    for (let i = 0; i < j.stops.length - 1; i++) e.carried(j.id, i);
    expect(e.gold).toBe(was);
    e.carried(j.id, j.stops.length - 1);
    expect(e.gold).toBe(was + j.gold);
    e.carried(j.id, j.stops.length - 1); // never twice
    expect(e.gold).toBe(was + j.gold);
    // Past both time-outs: the tap was paid once, at the tap; the job once, carried in.
    play(e, 100, t);
    expect(paid.filter((p) => p.why === 'gather').map((p) => p.gold)).toEqual([g.gold, j.gold]);
  });

  test('a ripe bonus waits for ever; a tap pays at once; a job the town never finishes is paid anyway', () => {
    const e = createEmpire(1, null, 0);
    played(orchard, e);
    let at = play(e, RIPEN * 10);
    const orchardRipe = () => e.ripe().filter((x) => x.kind === 'orchard');
    expect(orchardRipe().length).toBe(1);
    const before = e.gold;
    const g = e.gather(orchardRipe()[0]!.key, 'tap')!;
    expect(e.gold).toBe(before + g.gold);
    at = play(e, RIPEN * 2, at);
    const j = e.gather(orchardRipe()[0]!.key, 'job')!;
    const was = e.gold;
    play(e, 100, at);
    expect(e.gold).toBeGreaterThanOrEqual(was + j.gold);
  });

  test('a save from before Home 10b with a tapped load mid-carry pays it once on arrival, never twice', () => {
    const e = knowingGold();
    played(orchard, e);
    const at = play(e, RIPEN + FIRST_BOAT + 5);
    const snap = JSON.parse(JSON.stringify(e.snapshot()));
    // The old rules kept a tapped load's gold in `carrying` until it was carried in.
    snap.carrying = [{ id: 7, gold: 40, at: 1, last: 1, due: (snap.played ?? 0) + 90 }];
    const back = createEmpire(1, snap, at.now);
    const got: { gold: number; why?: string }[] = [];
    back.on('earned', (p) => p.why === 'gather' && got.push(p));
    const before = back.gold;
    back.carried(7, 0);
    expect(back.gold).toBe(before);
    back.carried(7, 1);
    expect(back.gold).toBe(before + 40);
    back.carried(7, 1);
    expect(back.gold).toBe(before + 40);
    play(back, 120, at); // past its time-out: nothing more
    expect(got).toEqual([expect.objectContaining({ gold: 40, why: 'gather' })]);
  });

  test('a save from before Home 10b with a tapped load mid-carry nobody brings in pays it once at the time-out', () => {
    const e = knowingGold();
    played(orchard, e);
    const at = play(e, RIPEN + FIRST_BOAT + 5);
    const snap = JSON.parse(JSON.stringify(e.snapshot()));
    snap.carrying = [{ id: 7, gold: 40, at: 1, last: 1, due: (snap.played ?? 0) + 90 }];
    const back = createEmpire(1, snap, at.now);
    const got: { gold: number; why?: string }[] = [];
    back.on('earned', (p) => p.why === 'gather' && got.push(p));
    play(back, 200, at);
    back.carried(7, 1);
    expect(got).toEqual([expect.objectContaining({ gold: 40, why: 'gather' })]);
  });

  test('a barn beside the growers gathers by itself, at plump', () => {
    const e = knowingGold();
    const b = entry('barn');
    // The barn's own recipe, with an orchard beside it.
    const barn = findProducers(b.shape, b.dressing, null).find((p) => p.kind === 'barn')!;
    expect(barn).toBeDefined();
    played((t) => {
      ENTRIES.find((x) => x.id === 'barn')!.build(t);
      for (let x = 10; x <= 14; x += 2) for (let z = 20; z <= 22; z += 2) t.put('tree', x, z);
      t.house(30, 30, { w: 4, d: 2 });
    }, e);
    expect(BARN_REACH).toBeGreaterThan(0);
    const whys: string[] = [];
    e.on('earned', (p) => whys.push(p.why ?? ''));
    play(e, RIPEN * 3);
    expect(e.ripe().every((r) => r.size === 0)).toBe(true); // a barn gathers each bubble once it is plump
    expect(e.gold).toBeGreaterThan(0);
    // (Home 10b) Quietly: its own why, 'auto', never a tap's 'gather'.
    expect(whys).toContain('auto');
    expect(whys).not.toContain('gather');
  });
});
