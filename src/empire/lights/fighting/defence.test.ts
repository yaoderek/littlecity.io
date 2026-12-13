// The town's own defence (./defence.ts): each piece alone and together, reach at its edge, and sized over 300
// seeds of every raid size against the same raids with no defence.

import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { CANNON_REACH, defend, type Defences } from './defence';
import { outcomeOf, planRaid, type RaidBuilding, type RaidPlanInput } from './raid-plan';
import { raidSize } from './raids';
import { DEFENCE, SQUAD } from './tuning';
import { SPECIAL } from '../shared/tuning';

const BEACH = { x: 100, z: 100 };

/** A town on the land side (+x) of a beach at (100, 100), the sea to −x: `n` buildings 2 to 20 columns off. */
function townFor(seed: number, n: number): { buildings: RaidBuilding[]; treasury: { x: number; z: number } | null } {
  const buildings: RaidBuilding[] = [];
  for (let i = 0; i < n; i++) {
    const a = (rand(seed, 'a', i) - 0.5) * Math.PI * 0.9, d = 2 + rand(seed, 'd', i) * 18;
    buildings.push({ id: `b${i}`, kind: i % 3 === 0 ? 'mill' : 'house', x: BEACH.x + Math.cos(a) * d, z: BEACH.z + Math.sin(a) * d, squares: 2 + Math.floor(rand(seed, 's', i) * 12) });
  }
  const g = rand(seed, 'g');
  return { buildings, treasury: g < 0.2 ? null : { x: BEACH.x + 3 + g * 10, z: BEACH.z + (g - 0.5) * 8 } };
}

/** The raid sizes the rules make: the first, then 2 to 12 raiders. */
const SIZES: { raiders: number; ships: number; first: boolean }[] = [
  { ...raidSize(40, true), first: true },
  ...Array.from({ length: 11 }, (_, i) => ({ ...raidSize((i + 2) * 8, false), first: false })),
];

function inputFor(seed: number, size: { raiders: number; ships: number; first: boolean }): RaidPlanInput {
  const town = townFor(seed, 4 + Math.floor(rand(seed, 'n') * 12));
  return { seed, id: 1 + (seed % 7), first: size.first, raiders: size.raiders, ships: size.ships, beach: BEACH, ...town };
}

/** A point on the land side, `lo` to `hi` columns from the beach. */
function landAt(seed: number, what: string, lo: number, hi: number): { x: number; z: number } {
  const a = (rand(seed, what, 'a') - 0.5) * Math.PI * 0.9, d = lo + rand(seed, what, 'd') * (hi - lo);
  return { x: BEACH.x + Math.cos(a) * d, z: BEACH.z + Math.sin(a) * d };
}

const NONE: Defences = { cannons: [] };

/** Burnt over 300 seeds of a size, with no defence and with `d(seed)`. */
function burntOver(size: (typeof SIZES)[number], d: (seed: number) => Defences): { bare: number; kept: number } {
  let bare = 0, kept = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const plan = planRaid(inputFor(seed, size));
    bare += outcomeOf(plan).burnt.length;
    kept += defend(plan, d(seed), seed).outcome.burnt.length;
  }
  return { bare, kept };
}

/** A small raid at a beach at (0, 0), the sea to −x. */
const SMALL: RaidPlanInput = { seed: 5, id: 3, first: false, raiders: 4, ships: 1, beach: { x: 0, z: 0 }, buildings: [{ id: 'h', kind: 'house', x: 0, z: -5, squares: 4 }, { id: 'm', kind: 'mill', x: 3, z: -6, squares: 6 }], treasury: null };
const FROM = { x: -60, z: 0 };

describe('a Cannon by itself', () => {
  test('sized by test: over 300 seeds of every raid size together, one Cannon in reach of the beach loses 40% to 60% of what no defence loses', () => {
    let bare = 0, kept = 0;
    for (const size of SIZES) {
      const r = burntOver(size, (seed) => ({ cannons: [landAt(seed, 'cannon', 2, 12)] }));
      bare += r.bare;
      kept += r.kept;
      // Every size: it saves something and never all (small raids lose least, three-ship raids most).
      expect(r.kept / r.bare).toBeGreaterThan(0.1);
      expect(r.kept / r.bare).toBeLessThan(0.7);
    }
    expect(kept / bare).toBeGreaterThanOrEqual(0.4);
    expect(kept / bare).toBeLessThanOrEqual(0.6);
  });

  test('it never burns what the raid would not: what burns with it is some of what burns without', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const plan = planRaid(inputFor(seed, SIZES[8]!));
      const bare = new Set(outcomeOf(plan).burnt.map((b) => b.id));
      for (const b of defend(plan, { cannons: [landAt(seed, 'cannon', 2, 12)] }, seed).outcome.burnt) expect(bare.has(b.id)).toBe(true);
    }
  });

  test('reach is 18 columns: at 18 it fires, at 18.1 never', () => {
    expect(CANNON_REACH).toBe(18);
    const plan = planRaid(SMALL);
    const at18 = defend(plan, { cannons: [{ x: 0, z: 18 }], from: FROM }, 1);
    expect(at18.shots.length).toBeGreaterThan(0);
    expect(at18.shots[0]!.at).toBeCloseTo(plan.lands, 5); // the beached longship (or a raider at the beach), the moment she touches
    for (const s of at18.shots) expect(s.at).toBeGreaterThanOrEqual(plan.lands - 1e-9);
    expect(defend(plan, { cannons: [{ x: 0, z: 18.1 }], from: FROM }, 1).shots).toEqual([]);
  });

  test('a longship in reach while she comes in is fired at first, a ball every DEFENCE.every seconds; three hits sink her and nobody lands', () => {
    // The Cannon on the shore by the beach: she is in reach 18 / 1.2 = 15 s before her keel touches.
    let sunk = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const plan = planRaid({ ...SMALL, seed });
      const d = defend(plan, { cannons: [{ x: 0, z: 0.5 }], from: FROM }, seed);
      const first = d.shots[0]!;
      expect(first.who).toEqual({ ship: 0 });
      expect(first.at).toBeCloseTo(plan.lands - (Math.sqrt(18 ** 2 - 0.25) / DEFENCE.shipIn), 0);
      for (let i = 1; i < d.shots.length; i++) expect(d.shots[i]!.at - d.shots[i - 1]!.at).toBeGreaterThanOrEqual(DEFENCE.every - 1e-6);
      const hits = d.shots.filter((s) => s.hit && 'ship' in s.who && s.lands < plan.lands).length;
      if (d.plan.ships[0]!.sunk !== null && d.plan.ships[0]!.sunk! < plan.lands) {
        sunk++;
        expect(hits).toBeGreaterThanOrEqual(DEFENCE.sinks);
        expect(d.plan.raiders.every((r) => r.lands === null)).toBe(true);
        expect(d.outcome.burnt).toEqual([]);
      }
    }
    expect(sunk).toBeGreaterThan(0);
  });

  test('one ball in two hits (the gun\'s own ring), and a hit raider is thrown in the sea', () => {
    let shots = 0, hits = 0, sea = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const d = defend(planRaid(inputFor(seed, SIZES[11]!)), { cannons: [landAt(seed, 'cannon', 2, 12)] }, seed);
      shots += d.shots.length;
      hits += d.shots.filter((s) => s.hit).length;
      sea += d.plan.raiders.filter((r) => r.fate === 'sea').length;
    }
    expect(hits / shots).toBeGreaterThan(0.45);
    expect(hits / shots).toBeLessThan(0.55);
    expect(sea).toBeGreaterThan(0);
  });

  test('a Cannon behind her own houses still fires over their roofs', () => {
    const behind: RaidPlanInput = { ...SMALL, buildings: [...SMALL.buildings, ...Array.from({ length: 6 }, (_, i) => ({ id: `row${i}`, kind: 'house', x: 4, z: -3 + i, squares: 4 }))] };
    const d = defend(planRaid(behind), { cannons: [{ x: 8, z: 0 }], from: FROM }, 2);
    expect(d.shots.length).toBeGreaterThan(0);
  });

  test('the same seed gives the same raid; a broken input never throws', () => {
    const plan = planRaid(inputFor(9, SIZES[6]!));
    const c = { cannons: [landAt(9, 'cannon', 2, 12)] };
    expect(defend(plan, c, 9)).toEqual(defend(plan, c, 9));
    expect(() => defend(plan, { cannons: [{ x: NaN, z: 1 }, null as never] }, 9)).not.toThrow();
    expect(() => defend(plan, undefined as never, 9)).not.toThrow();
    expect(defend(plan, NONE, 9).outcome).toEqual(outcomeOf(plan));
  });

  test('prices unchanged: the Cannon 250 gold, a squad 2,000', () => {
    expect(SPECIAL.cannon.price).toBe(250);
    expect(SQUAD.price).toBe(2000);
  });
});
