// The raid in the rules (Fighting 03a): held while she is away, at a helm or in a fight; never set out in the
// night; a save made mid-raid opens and closes with nothing lost; the end line from the plan's outcome; Mend
// refused while raiders are here; a burnt building's people come back when it is mended.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { TownBuilder } from '@/scenario/builder';
import { packRuin } from '@/world/damage';
import { createEmpire, type Empire, type EmpireEvents } from '../../lights-api';
import { skyAt } from '../sky';
import { inChapter4, orchardTown, play, town } from '../testing';
import { BOAT_EVERY, MEND, RAID, TRADE } from '../tuning';
import { outcomeOf, planRaid, stop, type RaidBuilding } from './raid-plan';

type At = { play: number; now: number };
function touched(e: Empire, seconds: number, from: At): At {
  let t = from;
  for (let i = 0; i < seconds; i += 5) {
    e.touched(t.play);
    t = play(e, 5, t);
  }
  return t;
}
/** Plays touched until a raid sets out (at most two hours). */
function untilRaid(e: Empire, from: At): At {
  let t = from;
  for (let i = 0; e.raiding === null && i < 1440; i++) t = touched(e, 5, t);
  expect(e.raiding).not.toBeNull();
  return t;
}
function afterFirstDeal(gold = 5000, build: (b: TownBuilder) => void = orchardTown) {
  const { e, at } = inChapter4(gold, build);
  let t = play(e, TRADE.firstCall + 1, at);
  expect(e.deal('hale', 0).ok).toBe(true);
  t = play(e, 1, t);
  return { e, t };
}

describe('when: held, and never in the night', () => {
  test('the time to the next raid does not run while a hold is on, and is never under 30 s when the last lifts', () => {
    const { e, t } = afterFirstDeal();
    const due = e.raidDue!;
    e.holdRaids('helm', true);
    e.holdRaids('fight', true);
    let u = touched(e, due + 200, t);
    expect(e.raiding).toBeNull();
    expect(e.raidDue).toBeCloseTo(due, 0);
    e.holdRaids('helm', false);
    u = touched(e, 100, u);
    expect(e.raidDue).toBeCloseTo(due, 0); // still held: one hold is on
    e.holdRaids('fight', false);
    expect(e.raidDue).toBeGreaterThanOrEqual(Math.min(due, RAID.afterHold));
    // Held to the very end: when it lifts, 30 s at least.
    const { e: e2, t: t2 } = afterFirstDeal();
    const u2 = touched(e2, e2.raidDue! - 10, t2);
    e2.holdRaids('away', true);
    touched(e2, 60, u2);
    e2.holdRaids('away', false);
    expect(e2.raidDue).toBeGreaterThanOrEqual(RAID.afterHold - 0.5);
    void u;
  });

  test('a raid never sets out at dusk or in the night: one due then waits for morning', () => {
    const { e, t } = afterFirstDeal();
    const parts: string[] = [];
    let waited = false;
    // The sky as the rules were last told it (the play helper reports it every quarter second).
    let part = 'day';
    const told = e.sky.bind(e);
    e.sky = (p, progress) => {
      part = p;
      told(p, progress);
    };
    e.on('raid', () => parts.push(part));
    let u = t;
    for (let i = 0; i < 1500; i++) {
      // A raid due and the sky dark: it waits.
      if (e.raidDue === 0 && e.raiding === null && (skyAt(u.play).part === 'night' || skyAt(u.play).part === 'dusk')) waited = true;
      u = touched(e, 5, u);
      const id = e.raiding;
      if (id !== null) e.raidOver(id, { repelled: true, burnt: 0, stolen: false });
    }
    expect(parts.length).toBeGreaterThan(5);
    for (const p of parts) expect(['day', 'dawn']).toContain(p);
    expect(waited).toBe(true);
  });
});

describe('saved', () => {
  test('a save made mid-raid opens with the raid called off and nothing lost: gold, blocks, people as they were; it comes again in two minutes, not counted as seen off', () => {
    const { e, t } = afterFirstDeal(1000);
    untilRaid(e, t);
    const id = e.raiding!;
    const saved = JSON.parse(JSON.stringify(e.snapshot()));
    const back = createEmpire(1, saved, 0);
    expect(back.raiding).toBe(id);
    const before = { gold: back.gold, blocks: back.blocks, people: back.people };
    const ended: EmpireEvents['raidEnded'][] = [];
    back.on('raidEnded', (p) => ended.push(p));
    play(back, 1, { play: (saved as { played: number }).played, now: (saved as { now: number }).now });
    expect(back.raiding).toBeNull();
    expect(ended).toEqual([{ id, repelled: true, burnt: 0, gold: 0 }]);
    expect({ gold: back.gold, blocks: back.blocks, people: back.people }).toEqual(before);
    expect(back.raidDue).toBeGreaterThan(RAID.afterCalledOff - 5);
    expect(back.raidDue).toBeLessThanOrEqual(RAID.afterCalledOff);
    expect((back.snapshot() as { raid: { count: number; answered: boolean } }).raid).toMatchObject({ count: 0, answered: false });
  });

  test("a broken or missing bag of Fighting's never throws", () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    for (const bag of [null, 7, 'x', [], { burnt: 'yes' }]) {
      const e = createEmpire(1, { ...base, content: { '@fighting': bag }, raid: { nextAt: 1, count: 0, nextId: 1, under: { id: 1, startedAt: 0, first: true }, owed: false, answered: false } }, 0);
      expect(() => e.raidOver(1, outcomeOf(planRaid({ seed: 1, id: 1, first: true, raiders: 3, ships: 1, beach: { x: 0, z: 0 }, buildings: [{ id: 'a', kind: 'house', x: 2, z: 0, squares: 4 }], treasury: null })))).not.toThrow();
    }
  });
});

/** Homes and an orchard; `burnt`: the house at 30, 20 burnt out. */
const homes = (burnt: boolean) => (b: TownBuilder) => {
  orchardTown(b);
  b.house(30, 20, { w: 4, d: 2 });
  if (burnt) for (let x = 30; x < 34; x++) for (let z = 20; z < 22; z++) b.edit({ type: 'setRuin', cell: key(x, 1, z), ruin: packRuin({ stage: 3, cause: 'fire' }) });
};
const house: RaidBuilding = { id: 'house', kind: 'house', x: 32, z: 21, squares: 8 };

describe('the end, and losing', () => {
  test('raidOver takes the plan: the line says what was saved, then what was lost; the first burn says how to Mend', () => {
    const { e, t } = afterFirstDeal(5000);
    let u = untilRaid(e, t);
    const plan = planRaid({ seed: 1, id: e.raiding!, first: true, raiders: 3, ships: 1, beach: { x: 30, z: 26 }, buildings: [house], treasury: null });
    const loss = e.raidOver(e.raiding!, outcomeOf(plan))!;
    expect(loss).toMatchObject({ burnt: 1, stolen: 0, seenOff: false });
    expect(loss.said!.map((s) => s.key)).toEqual(['raid.lost', 'raid.mendHow']);
    // The next raid: one ship sunk, the rest beaten off; nothing lost, no Mend line.
    u = untilRaid(e, u);
    let p = planRaid({ seed: 1, id: e.raiding!, first: false, raiders: 6, ships: 2, beach: { x: 30, z: 26 }, buildings: [house], treasury: { x: 31, z: 25 } });
    p = stop(p, { ship: 0 }, 10, 'sunk');
    for (const r of p.raiders.filter((x) => x.ship === 1)) p = stop(p, { raider: r.raider }, 61, 'sea');
    const two = e.raidOver(e.raiding!, outcomeOf(p))!;
    expect(two.said!.map((s) => s.key)).toEqual(['raid.beatenOff', ...(outcomeOf(p).spared.length ? ['raid.neverReached'] : []), 'raid.nothingLost']);
    expect(two.said![0]!.vars).toEqual({ sunk: 1, sea: 3 });
    expect(two.stolen).toBe(0);
    // A third that burns: no Mend line any more.
    untilRaid(e, u);
    const three = e.raidOver(e.raiding!, { repelled: false, burnt: 2, stolen: false })!;
    expect(three.said!.map((s) => s.key)).toEqual(['raid.lost']);
    expect(three.said![0]!.vars).toEqual({ burnt: 2, gold: 0 });
  });

  test('the first raid lost outright costs 2 blocks to mend and at most 15 gold', () => {
    const { e, t } = afterFirstDeal(100_000);
    untilRaid(e, t);
    const plan = planRaid({ seed: 1, id: e.raiding!, first: true, raiders: 3, ships: 1, beach: { x: 30, z: 26 }, buildings: [{ ...house, squares: 40 }], treasury: { x: 30, z: 24 } });
    const o = outcomeOf(plan);
    expect(o.burnt.length).toBe(1);
    const gold = e.gold;
    const loss = e.raidOver(e.raiding!, o)!;
    expect(gold - e.gold).toBeLessThanOrEqual(RAID.firstStealMax);
    expect(e.mendPrice(o.burnt[0]!.squares).blocks).toBe(2);
    expect(o.burnt[0]!.squares).toBe(2 * MEND.squaresPerBlock);
    // Even the old report of a first raid that reached the gold: 15 at most.
    const { e: e2, t: t2 } = afterFirstDeal(100_000);
    untilRaid(e2, t2);
    expect(e2.raidOver(e2.raiding!, { repelled: false, burnt: 1, stolen: true })!.stolen).toBe(RAID.firstStealMax);
    void loss;
  });

  test('Mend is refused while a raid is on: the price says so and nothing is paid', () => {
    const { e, t } = afterFirstDeal(5000);
    untilRaid(e, t);
    expect(e.mendPrice(3)).toMatchObject({ raid: true });
    const gold = e.gold;
    expect(e.payMend(3, 'gold')).toBe(false);
    expect(e.payMend(3, 'blocks')).toBe(false);
    expect(e.gold).toBe(gold);
    e.raidOver(e.raiding!, { repelled: true, burnt: 0, stolen: false });
    expect(e.mendPrice(3).raid).toBeUndefined();
    expect(e.payMend(3, 'gold')).toBe(true);
  });

  test("only buildings burn: a burnt house's people sleep by the fire and come back when it is mended (people before = people after)", () => {
    const { e, at } = inChapter4(5000, homes(false));
    let t = play(e, BOAT_EVERY * 3, at);
    expect(e.deal('hale', 0).ok).toBe(true);
    t = untilRaid(e, t);
    const before = e.people;
    expect(before).toBe(8);
    const burnt = town(homes(true));
    e.see(burnt.world, burnt.shape, burnt.dressing, null);
    const plan = planRaid({ seed: 1, id: e.raiding!, first: true, raiders: 3, ships: 1, beach: { x: 32, z: 26 }, buildings: [house], treasury: null });
    e.raidOver(e.raiding!, outcomeOf(plan));
    expect(e.people).toBeLessThan(before); // asleep by the fire: not counted awake
    play(e, 60, t);
    const mended = town(homes(false));
    e.see(mended.world, mended.shape, mended.dressing, null);
    expect(e.people).toBe(before);
  });
});
