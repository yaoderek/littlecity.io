// The raid as a plan (./raid-plan.ts): every time decided before a raider is drawn, kept within its bounds over
// 300 seeds and every raid size; `stop` at every step; the end line in its order.

import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { endLine, isOutcome, outcomeOf, planRaid, stop, type RaidBuilding, type RaidPlan, type RaidPlanInput } from './raid-plan';
import { raidSize } from './raids';
import { MEND, RAID } from './tuning';

/** A town round a beach at (100, 100): `n` buildings scattered up to 20 columns off, the gold maybe near. */
function townFor(seed: number, n: number): { buildings: RaidBuilding[]; treasury: { x: number; z: number } | null } {
  const buildings: RaidBuilding[] = [];
  for (let i = 0; i < n; i++) {
    const a = rand(seed, 'a', i) * Math.PI * 2, d = 2 + rand(seed, 'd', i) * 18;
    buildings.push({ id: `b${i}`, kind: i % 3 === 0 ? 'mill' : 'house', x: 100 + Math.cos(a) * d, z: 100 + Math.sin(a) * d, squares: 2 + Math.floor(rand(seed, 's', i) * 12) });
  }
  const g = rand(seed, 'g');
  const treasury = g < 0.2 ? null : { x: 100 + (g - 0.5) * 30, z: 100 };
  return { buildings, treasury };
}

function inputFor(seed: number, people: number, first: boolean): RaidPlanInput {
  const { raiders, ships } = raidSize(people, first);
  const town = townFor(seed, Math.floor(rand(seed, 'n') * 14));
  return { seed, id: 1 + (seed % 7), first, raiders, ships, beach: { x: 100, z: 100 }, ...town, warned: seed % 2 === 0 };
}

const SIZES = [0, 8, 16, 24, 32, 40, 48, 64, 80, 96, 200];

function checkBounds(p: RaidPlan) {
  for (const s of p.ships) {
    expect(s.done - s.touches).toBeLessThanOrEqual(RAID.ashoreMost + 1e-9);
    if (s.pushesOff !== null) expect(s.pushesOff - s.touches).toBeLessThanOrEqual(RAID.ashoreMost + 1e-9);
  }
  expect(p.end - p.bell).toBeLessThanOrEqual(125);
  expect(p.lands - p.bell).toBe(60);
  for (const r of p.raiders) expect(r.done).toBeLessThanOrEqual(p.end);
}

describe('the raid is a plan', () => {
  test('over 300 seeds and every size: no longship ashore over 60 s, bell to end within 125 s, no pair fires two buildings, the first fires one', () => {
    for (let seed = 1; seed <= 300; seed++)
      for (const people of SIZES)
        for (const first of [true, false]) {
          const p = planRaid(inputFor(seed, people, first));
          checkBounds(p);
          const o = outcomeOf(p);
          const ids = o.burnt.map((b) => b.id);
          expect(new Set(ids).size).toBe(ids.length); // no building twice
          expect(o.burnt.length).toBeLessThanOrEqual(p.parties.length); // one building a party at most
          for (const party of p.parties) {
            expect(party.men.length).toBeGreaterThanOrEqual(1);
            expect(party.men.length).toBeLessThanOrEqual(3);
          }
          if (first) {
            expect(p.parties.length).toBe(1);
            expect(o.burnt.length).toBeLessThanOrEqual(1);
            expect(o.stolen).toBe(false);
            if (p.input.buildings.some((b) => Math.hypot(b.x - 100, b.z - 100) <= RAID.reach)) expect(o.burnt.length).toBe(1);
          }
          for (const party of p.parties) {
            if (party.aim && 'building' in party.aim) expect(Math.hypot(party.aim.building.x - 100, party.aim.building.z - 100)).toBeLessThanOrEqual(RAID.reach);
            if (party.catches !== null) {
              expect(party.torch).toBe(party.catches - RAID.torch);
              expect(party.catches).toBeLessThanOrEqual(p.horn);
            }
          }
        }
  });

  test('the bell 60 s before the first keel; a warning 30 s before the bell; the horn 45 s after the keel', () => {
    const p = planRaid({ seed: 1, id: 1, first: false, raiders: 6, ships: 2, beach: { x: 0, z: 0 }, buildings: [], treasury: null, warned: true });
    expect(p.bell).toBe(0);
    expect(p.warning).toBe(-30);
    expect(p.lands).toBe(60);
    expect(p.horn).toBe(105);
    expect(planRaid({ ...p.input, warned: false }).warning).toBeNull();
  });

  test('pairs go for the nearest buildings not yet taken; nothing beyond 14 columns; walking 1.5 a second over 1.3 the way', () => {
    const buildings: RaidBuilding[] = [
      { id: 'far', kind: 'house', x: 15, z: 0, squares: 4 },
      { id: 'mid', kind: 'house', x: 9, z: 0, squares: 4 },
      { id: 'near', kind: 'mill', x: 3, z: 0, squares: 4 },
    ];
    const p = planRaid({ seed: 3, id: 2, first: false, raiders: 8, ships: 2, beach: { x: 0, z: 0 }, buildings, treasury: null });
    const aims = p.parties.map((q) => (q.aim && 'building' in q.aim ? q.aim.building.id : null));
    expect(aims).toEqual(['near', 'mid', null, null]);
    const near = p.parties[0]!;
    expect(near.reach).toBeCloseTo(p.ships[0]!.touches + (3 * 1.3) / 1.5);
    expect(near.catches).toBeCloseTo(near.reach! + 6);
    expect(p.shore).toEqual({ id: 'near', kind: 'mill' });
    // The third and fourth parties have nothing to go for: they stay aboard.
    for (const r of p.raiders.filter((x) => x.party >= 2)) expect(r.lands).toBeNull();
  });

  test('the shore has a name only within 12 columns', () => {
    const p = planRaid({ seed: 1, id: 1, first: true, raiders: 3, ships: 1, beach: { x: 0, z: 0 }, buildings: [{ id: 'a', kind: 'mill', x: 13, z: 0, squares: 3 }], treasury: null });
    expect(p.shore).toBeNull();
    expect(outcomeOf(p).burnt.map((b) => b.id)).toEqual(['a']);
  });

  test('one pair of every raid after the first goes for the gold within 14 columns; never beyond, never the first', () => {
    const buildings: RaidBuilding[] = [1, 2, 3, 4].map((i) => ({ id: `b${i}`, kind: 'house', x: i * 2, z: 0, squares: 4 }));
    const later = planRaid({ seed: 5, id: 3, first: false, raiders: 8, ships: 2, beach: { x: 0, z: 0 }, buildings, treasury: { x: 0, z: 10 } });
    expect(later.parties.filter((q) => q.aim && 'gold' in q.aim).length).toBe(1);
    expect(outcomeOf(later).stolen).toBe(true);
    const far = planRaid({ ...later.input, treasury: { x: 0, z: 20 } });
    expect(far.parties.some((q) => q.aim && 'gold' in q.aim)).toBe(false);
    const first = planRaid({ ...later.input, first: true, raiders: 3, ships: 1 });
    expect(first.parties.some((q) => q.aim && 'gold' in q.aim)).toBe(false);
  });

  test('a longship pushes off 3 s after her last raider is aboard, never later than 60 s after she touched', () => {
    const p = planRaid({ seed: 9, id: 1, first: false, raiders: 4, ships: 1, beach: { x: 0, z: 0 }, buildings: [{ id: 'a', kind: 'house', x: 6, z: 0, squares: 4 }, { id: 'b', kind: 'house', x: 0, z: 7, squares: 4 }], treasury: null });
    const last = Math.max(...p.raiders.map((r) => r.aboard ?? 0));
    expect(p.ships[0]!.pushesOff).toBeCloseTo(last + 3);
    expect(p.end).toBeCloseTo(last + 3);
  });

  test('a raider who cannot be at his building by his time turns back and fires nothing', () => {
    // A ship far behind the first (a stop cannot do this; the horn is the first keel's): a building just in reach
    // whose torch would come after the horn.
    const input: RaidPlanInput = { seed: 1, id: 1, first: false, raiders: 2, ships: 1, beach: { x: 0, z: 0 }, buildings: [{ id: 'a', kind: 'house', x: 14, z: 0, squares: 4 }], treasury: null };
    const p = planRaid(input);
    expect(p.parties[0]!.catches).not.toBeNull(); // 14 columns: 12.1 s there, 6 s the torch, 12.1 s back: in time
    // Driven back half-way, he never fires it.
    const q = stop(stop(p, { raider: 0 }, 65, 'back'), { raider: 1 }, 65, 'back');
    expect(q.parties[0]!.catches).toBeNull();
    for (const r of q.raiders) expect(r.aboard).toBeCloseTo(65 + 5);
  });

  test('the first raid burns at most 2 blocks of squares', () => {
    const p = planRaid({ seed: 1, id: 1, first: true, raiders: 3, ships: 1, beach: { x: 0, z: 0 }, buildings: [{ id: 'big', kind: 'house', x: 4, z: 0, squares: 20 }], treasury: { x: 1, z: 1 } });
    const o = outcomeOf(p);
    expect(o.burnt).toEqual([{ id: 'big', kind: 'house', squares: RAID.firstBurnBlocks * MEND.squaresPerBlock }]);
    expect(o.stolen).toBe(false);
  });

  test('a broken input never throws', () => {
    expect(() => planRaid({ seed: 1, id: 1, first: false, raiders: NaN, ships: -3, beach: { x: NaN, z: 0 }, buildings: [null as never, { id: 'x', kind: 'house', x: NaN, z: 0, squares: 3 }], treasury: { x: Infinity, z: 0 } })).not.toThrow();
    const p = planRaid({} as never);
    expect(p.end).toBeGreaterThanOrEqual(60);
  });
});

describe('stop', () => {
  const buildings: RaidBuilding[] = [
    { id: 'a', kind: 'mill', x: 5, z: 0, squares: 6 },
    { id: 'b', kind: 'house', x: 0, z: 8, squares: 4 },
    { id: 'c', kind: 'house', x: -10, z: 2, squares: 4 },
  ];
  const base = planRaid({ seed: 2, id: 4, first: false, raiders: 7, ships: 2, beach: { x: 0, z: 0 }, buildings, treasury: null });

  test('at every step of every raider, both ways: the plan stays whole and within its bounds', () => {
    for (const r of base.raiders)
      for (let at = -40; at <= base.end + 5; at += 0.5)
        for (const how of ['sea', 'back'] as const) {
          const p = stop(base, { raider: r.raider }, at, how);
          checkBounds(p);
          const mine = base.parties[r.party]!;
          const after = p.parties[r.party]!;
          // Stopped before his building catches: he does not fire it (his partner may).
          const me = p.raiders.find((x) => x.raider === r.raider)!;
          if (mine.catches !== null && at < mine.catches) expect(me.catches).toBeNull();
          if (mine.catches !== null && at >= mine.catches) expect(after.catches).toBe(mine.catches);
          if (how === 'sea' && at < (r.aboard ?? Infinity)) expect(me.fate).toBe('sea');
          // A pair fires with one man left.
          if (mine.men.length > 1 && mine.catches !== null) expect(after.catches).toBe(mine.catches);
        }
  });

  test('a pair with nobody left fires nothing', () => {
    const pair = base.parties.find((q) => q.men.length === 2 && q.catches !== null)!;
    let p = base;
    for (const m of pair.men) p = stop(p, { raider: m }, base.lands + 1, 'sea');
    expect(p.parties[pair.party]!.catches).toBeNull();
    expect(outcomeOf(p).spared.map((s) => s.id)).toContain((pair.aim as { building: RaidBuilding }).building.id);
    expect(outcomeOf(p).inSea).toBe(2);
  });

  test('a longship sunk at every step: before she touches she lands nobody; after, her raiders ashore are left in the sea', () => {
    for (const s of base.ships)
      for (let at = -40; at <= base.end + 5; at += 0.5) {
        const p = stop(base, { ship: s.ship }, at, 'sunk');
        checkBounds(p);
        const hers = p.raiders.filter((r) => r.ship === s.ship);
        if (at < s.touches) {
          for (const r of hers) expect(r).toMatchObject({ lands: null, catches: null, fate: 'sunk' });
          for (const q of p.parties.filter((x) => x.ship === s.ship)) expect(q.catches).toBeNull();
        }
        expect(p.ships[s.ship]!.sunk).toBe(at);
        expect(outcomeOf(p).sunk).toBe(1);
      }
  });

  test('a second stop of the same one, or a stop of nobody, changes nothing', () => {
    const p = stop(base, { raider: 0 }, 70, 'sea');
    expect(stop(p, { raider: 0 }, 61, 'back')).toBe(p);
    expect(stop(p, { raider: 99 }, 61, 'back')).toBe(p);
    expect(stop(p, { ship: 0 }, 61, 'sea')).toBe(p);
    expect(stop(p, { raider: 1 }, NaN, 'sea')).toBe(p);
  });

  test('a stopped plan is the same plan worked out again from its stops (plain data: it may be saved)', () => {
    const p = stop(stop(base, { raider: 2 }, 66, 'back'), { ship: 1 }, 80, 'sunk');
    const again = JSON.parse(JSON.stringify(p)) as RaidPlan;
    expect(stop(again, { raider: 0 }, 90, 'sea')).toEqual(stop(p, { raider: 0 }, 90, 'sea'));
  });
});

describe('the end line', () => {
  test('what was saved, then what was lost; the first burn says how to Mend', () => {
    const o = { first: false, ships: 2, sunk: 1, inSea: 2, burnt: [{ id: 'a', kind: 'house', squares: 4 }, { id: 'b', kind: 'house', squares: 4 }], spared: [{ id: 'c', kind: 'mill' }], stolen: true };
    expect(isOutcome(o)).toBe(true);
    expect(isOutcome({ repelled: true, burnt: 0, stolen: false })).toBe(false);
    expect(endLine(o, 15, true).map((s) => s.key)).toEqual(['raid.beatenOff', 'raid.neverReached', 'raid.lost', 'raid.mendHow']);
    expect(endLine(o, 15, true)[0]!.vars).toEqual({ sunk: 1, sea: 2 });
    expect(endLine(o, 15, true)[1]!.vars).toEqual({ piece: 'mill' });
    expect(endLine(o, 15, false)[2]!.vars).toEqual({ burnt: 2, gold: 15 });
    expect(endLine({ ...o, sunk: 0, inSea: 0, spared: [], burnt: [] }, 0, true).map((s) => s.key)).toEqual(['raid.nothingLost']);
  });
});
