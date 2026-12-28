// Raiders, Mend and powers (design 11.1, 11.2, 11.5; Review Focus 1): raids only in a game being played,
// a raid under way plays out, its loss taken once; ruins until mended; chapter 4's goal; powers.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { TownBuilder } from '@/scenario/builder';
import { packRuin } from '@/world/damage';
import { createEmpire, type Empire, type EmpireEvents } from '../lights-api';
import { raidSize, stolenFrom, theftOf } from './fighting/raids';
import { inChapter4, orchardTown, play, town, TOWNS } from './testing';
import { BOAT_EVERY, MEND, POWER, RAID, TRADE } from './tuning';

/** Plays with the player's hands on the game: touched every few seconds; a raid due in the night is played on to morning. */
function playTouched(e: Empire, seconds: number, from: { play: number; now: number }) {
  let t = from;
  for (let i = 0; i < seconds; i += 5) {
    e.touched(t.play);
    t = play(e, 5, t);
  }
  for (let i = 0; e.raidDue === 0 && i < 100; i++) {
    e.touched(t.play);
    t = play(e, 5, t);
  }
  return t;
}
/** Chapter 4, the trader here and her blocks bought (the first deal): the first raid is now due. */
function afterFirstDeal(gold = 5000) {
  const { e, at } = inChapter4(gold);
  let t = play(e, TRADE.firstCall + 1, at);
  expect(e.deal('hale', 0).ok).toBe(true);
  t = play(e, 1, t);
  return { e, t };
}

describe('when raiders come', () => {
  test('the first is due ten minutes of play after the first visit of the trader', () => {
    const { e } = afterFirstDeal();
    expect(e.raidDue).toBeGreaterThan(RAID.afterFirstDeal - 2);
    expect(e.raidDue).toBeLessThanOrEqual(RAID.afterFirstDeal + 0.5);
  });

  test('an idle game is never attacked', () => {
    const { e, t } = afterFirstDeal();
    const raids: EmpireEvents['raid'][] = [];
    e.on('raid', (p) => raids.push(p));
    const later = play(e, 3600, t); // an hour on screen, untouched
    expect(raids).toEqual([]);
    expect(e.raiding).toBeNull();
    // The clock stood still: back at it, the raid is as far off as when she left, and comes then.
    e.touched(later.play);
    const due = e.raidDue!;
    expect(due).toBeGreaterThan(RAID.afterFirstDeal - RAID.touchedWithin - 5);
    const back = playTouched(e, due - 5, later);
    expect(raids).toEqual([]);
    playTouched(e, 10, back);
    expect(raids.length).toBe(1);
  });

  test('an assault under way plays out: left alone it stays under way, its loss is taken once', () => {
    const { e, t } = afterFirstDeal(1000);
    const raids: EmpireEvents['raid'][] = [];
    e.on('raid', (p) => raids.push(p));
    let u = playTouched(e, RAID.afterFirstDeal + 5, t);
    expect(raids.length).toBe(1);
    const id = raids[0]!.id;
    u = play(e, 120, u); // the player walks away mid-raid
    expect(e.raiding).toBe(id);
    const gold = e.gold;
    const loss = e.raidOver(id, { repelled: false, burnt: 0, stolen: true })!;
    expect(loss.stolen).toBeGreaterThan(0);
    expect(e.gold).toBe(gold - loss.stolen);
    expect(e.raidOver(id, { repelled: false, burnt: 0, stolen: true })).toBeNull();
    expect(e.gold).toBe(gold - loss.stolen);
    expect(e.raiding).toBeNull();
    // The next comes about 30 minutes of play on.
    expect(e.raidDue).toBeGreaterThanOrEqual(RAID.every - RAID.spread - 1);
    expect(e.raidDue).toBeLessThanOrEqual(RAID.every + RAID.spread);
    void u;
  });

  test('a raid never reported is closed after 5 minutes of play, nothing lost', () => {
    const { e, t } = afterFirstDeal(1000);
    const u = playTouched(e, RAID.afterFirstDeal + 5, t);
    const gold = e.gold;
    play(e, RAID.staleAfter + 5, u);
    expect(e.raiding).toBeNull();
    expect(e.gold).toBeGreaterThanOrEqual(gold);
  });

  test('a friendly town warns: the sails show 60 s out, not 25', () => {
    const { e, t } = afterFirstDeal();
    let warned: EmpireEvents['raid'] | null = null;
    e.on('raid', (p) => (warned = p));
    // WRITTEN: Hale's standing, friendly (60): what her hail, her want carried and the deals of the days skipped give.
    const back = createEmpire(1, { ...(e.snapshot() as object), towns: { hale: { met: true, standing: 60 } } }, 0);
    back.setTowns(TOWNS);
    const tt = town(orchardTown);
    back.see(tt.world, tt.shape, tt.dressing, null);
    back.on('raid', (p) => (warned = p));
    playTouched(back, RAID.afterFirstDeal + 5, { play: 0, now: 0 });
    expect(warned).toMatchObject({ warned: true, landsIn: RAID.warnedLead });
    void t;
  });
});

describe('how big, what it takes', () => {
  test('the first raid is small and steals 40 gold at most', () => {
    expect(raidSize(200, true)).toEqual({ raiders: RAID.firstRaiders, ships: 1 });
    expect(stolenFrom(100_000, true)).toBe(RAID.firstStealMax);
    expect(RAID.firstStealMax).toBeLessThanOrEqual(40);
  });

  test('a raid that gets through takes a share of all she holds: a fifth of a small town\'s, a quarter, 30% in a siege; no cap', () => {
    const of = (n: number, o = {}): number => theftOf({ s: { gold: 100_000 }, found: Array(n).fill({}), homeList: [] } as never, o);
    expect([of(5), of(RAID.theft.town), of(60), of(60, { siege: true })]).toEqual([20_000, 25_000, 25_000, 30_000]);
    expect(of(60, { first: true })).toBe(RAID.firstStealMax);
  });

  test('later: one raider per 8 people (2 to 12), up to 3 longships; boarders at sea 10%, capped', () => {
    expect(raidSize(8, false)).toEqual({ raiders: 2, ships: 1 });
    expect(raidSize(40, false)).toEqual({ raiders: 5, ships: 2 });
    expect(raidSize(500, false)).toEqual({ raiders: 12, ships: 3 });
    expect(stolenFrom(500, false)).toBe(50);
    expect(stolenFrom(100_000, false)).toBe(RAID.stealMax);
  });
});

/** Homes and an orchard; `burnt`: the house burnt out. */
const homes = (burnt: boolean) => (b: TownBuilder) => {
  orchardTown(b);
  b.house(30, 20, { w: 4, d: 2 });
  if (burnt) for (let x = 30; x < 34; x++) for (let z = 20; z < 22; z++) b.edit({ type: 'setRuin', cell: key(x, 1, z), ruin: packRuin({ stage: 3, cause: 'fire' }) });
};

describe('ruins and Mend', () => {
  test('a burnt house houses nobody until mended; the raid that burnt it is answered when its ruins are mended: chapter 5', () => {
    const { e, at } = inChapter4(5000, homes(false));
    const t = play(e, BOAT_EVERY * 3, at);
    expect(e.people).toBe(8);
    expect(e.deal('hale', 0).ok).toBe(true);
    const raids: EmpireEvents['raid'][] = [];
    e.on('raid', (p) => raids.push(p));
    playTouched(e, RAID.afterFirstDeal + 5, t);
    const burnt = town(homes(true));
    e.see(burnt.world, burnt.shape, burnt.dressing, null);
    expect(e.raidOver(raids[0]!.id, { repelled: true, burnt: 1, stolen: false })).toMatchObject({ burnt: 1, seenOff: false });
    expect(e.homes).toBe(4);
    expect(e.people).toBe(4);
    expect(e.goal).toMatchObject({ done: 1, of: 2 });
    expect(e.chapter).toBe(4);
    const mended = town(homes(false));
    e.see(mended.world, mended.shape, mended.dressing, null);
    expect(e.people).toBe(8); // came back whole
    expect(e.chapter).toBe(5);
    expect(e.goal.line).toMatch(/80 people/);
  });

  test('a raid seen off (nothing burnt) answers it at once', () => {
    const { e, t } = afterFirstDeal();
    const raids: EmpireEvents['raid'][] = [];
    e.on('raid', (p) => raids.push(p));
    playTouched(e, RAID.afterFirstDeal + 5, t);
    e.raidOver(raids[0]!.id, { repelled: true, burnt: 0, stolen: false });
    expect(e.chapter).toBe(5);
  });

  test("Mend's price: a block per three squares, or 80% of those blocks' price in gold", () => {
    const { e } = inChapter4(0);
    const p = e.mendPrice(7);
    expect(p.blocks).toBe(Math.ceil(7 / MEND.squaresPerBlock));
    expect(p.gold).toBe(Math.round(MEND.goldShare * e.blockPrice(p.blocks)));
  });

  test('never stuck: with no blocks and no gold after a raid, felling pays for a mend', () => {
    const { e } = inChapter4(0);
    expect(e.blocks).toBeLessThanOrEqual(0);
    expect(e.payMend(3, 'blocks')).toBe(false);
    expect(e.payMend(3, 'gold')).toBe(false);
    for (let i = 0; e.blocks < 1 && i < 100; i++) e.jobPaid('felling', 0.5, key(2 + (i % 40), 1, 40 + Math.floor(i / 40)));
    expect(e.payMend(3, 'blocks')).toBe(true);
  });
});

describe('powers', () => {
  test('lightning is cheap enough to buy during a first raid, the bomb a real purchase, the Big One far off', () => {
    const { e } = inChapter4(1000);
    const price = Object.fromEntries(e.powers().map((p) => [p.power, p.price]));
    expect(price.lightning).toBe(POWER.lightning);
    expect(price.lightning).toBeLessThan(price.bomb!);
    expect(price.bomb).toBeLessThan(price['big-one']!);
    expect(e.usePower('lightning')).toBe(false);
    expect(e.buyPower('lightning')).toBe(true);
    expect(e.gold).toBe(1000 - POWER.lightning);
    expect(e.powers().find((p) => p.power === 'lightning')).toMatchObject({ held: 1, price: Math.round(POWER.lightning * POWER.growth) });
    expect(e.buyPower('big-one')).toBe(false);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0);
    expect(back.usePower('lightning')).toBe(true);
    expect(back.usePower('lightning')).toBe(false);
  });

  test("the Cannon joins the tray in chapter 4", () => {
    const { e } = inChapter4(0);
    expect(e.specials().some((s) => s.piece === 'cannon')).toBe(true);
  });
});

describe('saved', () => {
  test("raids' clock, count and the one under way come back", () => {
    const { e, t } = afterFirstDeal();
    const raids: EmpireEvents['raid'][] = [];
    e.on('raid', (p) => raids.push(p));
    playTouched(e, RAID.afterFirstDeal + 5, t);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0);
    expect(back.raiding).toBe(raids[0]!.id);
    expect(back.raidOver(raids[0]!.id, { repelled: true, burnt: 0, stolen: false })).toMatchObject({ seenOff: true });
  });
});

describe('raidEnded', () => {
  test('emitted once when a raid\'s loss is taken, and when an unreported raid is closed', () => {
    const { e, t } = afterFirstDeal(1000);
    const ended: EmpireEvents['raidEnded'][] = [];
    const raids: EmpireEvents['raid'][] = [];
    e.on('raidEnded', (p) => ended.push(p));
    e.on('raid', (p) => raids.push(p));
    let u = playTouched(e, RAID.afterFirstDeal + 5, t);
    const loss = e.raidOver(raids[0]!.id, { repelled: false, burnt: 1, stolen: true })!;
    e.raidOver(raids[0]!.id, { repelled: false, burnt: 1, stolen: true });
    expect(ended).toEqual([{ id: raids[0]!.id, repelled: false, burnt: 1, gold: loss.stolen }]);
    u = playTouched(e, RAID.every + RAID.spread + 5, u);
    expect(raids.length).toBe(2);
    play(e, RAID.staleAfter + 5, u);
    expect(ended[1]).toEqual({ id: raids[1]!.id, repelled: true, burnt: 0, gold: 0 });
  });
});
