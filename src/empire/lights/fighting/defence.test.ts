// The town's own defence (./defence.ts): each piece alone and together, reach at its edge, and sized over 300
// seeds of every raid size against the same raids with no defence.

import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { CANNON_REACH, defend, markFor, type Defences } from './defence';
import { endLine, outcomeOf, planRaid, type RaidBuilding, type RaidPlan, type RaidPlanInput, type RaidWho } from './raid-plan';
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

/** `n` Cannons in reach of the beach, 2 to 12 columns up it (the first where the one-Cannon tests put it). */
const cannonsFor = (seed: number, n: number) => Array.from({ length: n }, (_, i) => landAt(seed, i === 0 ? 'cannon' : `cannon${i}`, 2, 12));

/** Her hand on Cannon 0 from the bell, a tight shot every reload at what it would fire at by itself. */
function withHand(plan: RaidPlan, cannons: Defences['cannons'], seed: number) {
  const shots: { at: number; who: RaidWho; ring: number }[] = [];
  const hand = () => ({ cannons, hand: { cannon: 0, from: 0, shots } });
  let d = defend(plan, hand(), seed);
  for (let t = 0; t < plan.end; ) {
    const who = markFor(d.plan, { cannons }, 0, t);
    if (!who) {
      t = Math.round((t + DEFENCE.step) * 10) / 10;
      continue;
    }
    shots.push({ at: t, who, ring: DEFENCE.tight });
    d = defend(plan, hand(), seed);
    t = Math.round((t + DEFENCE.reload) * 10) / 10;
  }
  return d;
}

describe('sized by test (300 seeds a raid size): a Cannon for each longship', () => {
  // Every raid size, 300 seeds: what is lost with no defence, with a Cannon per longship, with one Cannon, and
  // with her hand on that one; and how often a raid that would burn something is saved outright.
  const rows = SIZES.map((size) => {
    let bare = 0, per = 0, one = 0, hand = 0, saved = 0, burns = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const plan = planRaid(inputFor(seed, size));
      const b = outcomeOf(plan).burnt.length;
      bare += b;
      if (b > 0) burns++;
      const p = defend(plan, { cannons: cannonsFor(seed, size.ships) }, seed).outcome.burnt.length;
      per += p;
      if (b > 0 && p === 0) saved++;
      one += defend(plan, { cannons: cannonsFor(seed, 1) }, seed).outcome.burnt.length;
      hand += withHand(plan, cannonsFor(seed, 1), seed).outcome.burnt.length;
    }
    return { size, bare, per: per / bare, one: one / bare, hand: hand / bare, oneKept: one, handKept: hand, saved: saved / burns };
  });

  test('as many Cannons as longships lose about half of what no defence loses at every raid size (36% to 64%; 40% to 60% over all sizes)', () => {
    for (const r of rows) {
      expect(r.per).toBeGreaterThanOrEqual(0.35);
      expect(r.per).toBeLessThanOrEqual(0.65);
    }
    const all = rows.reduce((s, r) => s + r.per * r.bare, 0) / rows.reduce((s, r) => s + r.bare, 0);
    expect(all).toBeGreaterThanOrEqual(0.4);
    expect(all).toBeLessThanOrEqual(0.6);
  });

  test('the first raid is saved outright by one Cannon no more than half the time', () => {
    expect(rows[0]!.size.first).toBe(true);
    expect(rows[0]!.saved).toBeGreaterThan(0);
    expect(rows[0]!.saved).toBeLessThanOrEqual(0.5);
  });

  test('one Cannon against three longships loses over 70%', () => {
    for (const r of rows.filter((x) => x.size.ships === 3)) expect(r.one).toBeGreaterThan(0.7);
  });

  test('her hand on one Cannon, a tight shot every reload, loses under half of what that Cannon alone loses', () => {
    for (const r of rows) expect(r.handKept).toBeLessThan(r.oneKept / 2);
  });
});

describe('a Cannon by itself', () => {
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

  test('one pace: by itself a Cannon fires on the gun\'s own reload (3.6 s), the one number for both', () => {
    expect(DEFENCE.reload).toBe(3.6);
    expect('every' in DEFENCE).toBe(false);
    for (let seed = 1; seed <= 50; seed++) {
      const d = defend(planRaid(inputFor(seed, SIZES[11]!)), { cannons: [landAt(seed, 'cannon', 2, 12)] }, seed);
      const at = d.shots.map((s) => s.at);
      for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThanOrEqual(DEFENCE.reload - 1e-6);
      expect(at.some((t, i) => i > 0 && Math.abs(t - at[i - 1]! - DEFENCE.reload) < 1e-6)).toBe(at.length > 1);
    }
  });

  test('a longship in reach while she comes in is fired at first, a ball every reload; three hits sink her and nobody lands', () => {
    // The Cannon on the shore by the beach: she is in reach 18 / 1.2 = 15 s before her keel touches.
    let sunk = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const plan = planRaid({ ...SMALL, seed });
      const d = defend(plan, { cannons: [{ x: 0, z: 0.5 }], from: FROM }, seed);
      const first = d.shots[0]!;
      expect(first.who).toEqual({ ship: 0 });
      expect(first.at).toBeCloseTo(plan.lands - (Math.sqrt(18 ** 2 - 0.25) / DEFENCE.shipIn), 0);
      for (let i = 1; i < d.shots.length; i++) expect(d.shots[i]!.at - d.shots[i - 1]!.at).toBeGreaterThanOrEqual(DEFENCE.reload - 1e-6);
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

  test('a ball hits DEFENCE.hits of the time (the ring it fires at by itself), and a hit raider is thrown in the sea', () => {
    let shots = 0, hits = 0, sea = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const d = defend(planRaid(inputFor(seed, SIZES[11]!)), { cannons: [landAt(seed, 'cannon', 2, 12)] }, seed);
      shots += d.shots.length;
      hits += d.shots.filter((s) => s.hit).length;
      sea += d.plan.raiders.filter((r) => r.fate === 'sea').length;
    }
    expect(hits / shots).toBeGreaterThan(DEFENCE.hits - 0.04);
    expect(hits / shots).toBeLessThan(DEFENCE.hits + 0.04);
    expect(sea).toBeGreaterThan(0);
  });

  test('a ball that hits either man of a pair breaks the party: he is in the sea, the other runs for the ship (driven back)', () => {
    let broken = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const plan = planRaid(inputFor(seed, SIZES[11]!));
      const d = defend(plan, { cannons: [landAt(seed, 'cannon', 2, 12)] }, seed);
      for (const s of d.shots) {
        if (!s.hit || !('raider' in s.who)) continue;
        const who = s.who.raider;
        const st = d.plan.stops.find((x) => 'raider' in x.who && x.who.raider === who);
        if (!st || st.how !== 'sea' || Math.abs(st.at - s.lands) > 1e-6) continue; // he was already out when it fell
        const r = d.plan.raiders.find((x) => x.raider === who)!;
        const party = d.plan.parties[r.party]!;
        broken++;
        // His party fires nothing after the hit, and every other man of it still about turned for the ship then.
        if (party.catches !== null) expect(party.catches).toBeLessThanOrEqual(s.lands + 1e-6);
        if (party.takes !== null) expect(party.takes).toBeLessThanOrEqual(s.lands + 1e-6);
        for (const m of party.men) {
          if (m === who) continue;
          const o = d.plan.raiders.find((x) => x.raider === m)!;
          if (o.lands === null || (o.turns !== null && o.turns < s.lands - 1e-6)) continue;
          if (o.fate === 'sea' && o.turns === null) continue;
          expect(o.turns).toBeCloseTo(Math.max(s.lands, o.lands), 5);
        }
      }
    }
    expect(broken).toBeGreaterThan(50);
  });

  test('one hit, the pair goes home: the end line counts one in the sea and one party driven back', () => {
    // One pair for a house 4 columns up the beach; a tight shot from her hand at the first man ashore.
    const one: RaidPlanInput = { ...SMALL, raiders: 2, buildings: [{ id: 'h', kind: 'house', x: 4, z: 0, squares: 4 }] };
    const plan = planRaid(one);
    const first = [...plan.raiders].sort((a, b) => a.lands! - b.lands!)[0]!;
    const t = Math.round((first.lands! + 0.5) * 10) / 10;
    const d = defend(plan, { cannons: [{ x: 2, z: 0 }], from: FROM, hand: { cannon: 0, from: t, shots: [{ at: t, who: { raider: first.raider }, ring: DEFENCE.tight }] } }, 1);
    expect(d.outcome.burnt).toEqual([]);
    expect(d.outcome.inSea).toBe(1);
    expect(d.outcome.back).toBe(1);
    expect(endLine(d.outcome, 0, true)[0]).toEqual({ key: 'raid.beatenOff', vars: { sunk: 0, sea: 1, back: 1 } });
    expect(d.plan.raiders.filter((r) => r.fate === 'aboard').length).toBe(1);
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

describe("a castle's troop and a squad at home", () => {
  test('a troop within 10 columns of the beach and nothing else: the first raid burns nothing (300 seeds)', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const plan = planRaid(inputFor(seed, SIZES[0]!));
      const d = defend(plan, { cannons: [], troops: [landAt(seed, 'yard', 0, 10)] }, seed);
      expect(d.outcome.burnt).toEqual([]);
      if (outcomeOf(plan).burnt.length > 0) expect(d.marches[0]!.meets).not.toBeNull();
    }
  });

  test('a two-ship raid with such a troop burns what the other longship\'s raiders burn (300 seeds)', () => {
    for (const size of SIZES.filter((x) => x.ships === 2))
      for (let seed = 1; seed <= 300; seed++) {
        const plan = planRaid(inputFor(seed, size));
        const d = defend(plan, { cannons: [], troops: [landAt(seed, 'yard', 0, 10)] }, seed);
        const went = d.marches[0]!.ship;
        const bare = outcomeOf(plan).burnt.map((b) => b.id);
        const theirs = plan.parties.filter((p) => p.ship !== went && p.catches !== null && p.aim && 'building' in p.aim).map((p) => (p.aim as { building: { id: string } }).building.id);
        expect(d.outcome.burnt.map((b) => b.id).sort()).toEqual(went === null ? bare.sort() : theirs.sort());
      }
  });

  test('it forms up within 20 columns of the beach and marches at the keel\'s touch, 1.5 columns a second; farther, it stays home', () => {
    const plan = planRaid({ ...SMALL, first: true, raiders: 3 });
    const at20 = defend(plan, { cannons: [], troops: [{ x: 20, z: 0 }] }, 1).marches[0]!;
    expect(at20.sets).toBeCloseTo(plan.lands, 5);
    const far = defend(plan, { cannons: [], troops: [{ x: 20.1, z: 0 }] }, 1);
    expect(far.marches[0]!.sets).toBeNull();
    expect(far.plan).toBe(plan);
    // From 20 columns off it walks 1.5 a second: it meets them no sooner than 18 / 1.5 s after the touch.
    if (at20.meets !== null) expect(at20.meets - plan.lands).toBeGreaterThanOrEqual((20 - DEFENCE.meet - 5) / DEFENCE.march - 1e-6);
  });

  test('a torch at the eaves is put out if the troop is there before it catches; after, it burns', () => {
    // One pair for a house 4 columns up the beach: there 3.5 s after the touch, catching 6 s later.
    const one: RaidPlanInput = { ...SMALL, raiders: 2, buildings: [{ id: 'h', kind: 'house', x: 4, z: 0, squares: 4 }] };
    const plan = planRaid(one);
    const catches = plan.parties[0]!.catches!;
    // A yard 4 + 2 + 1.5 × 8 columns behind the house: it reaches the eaves (within 2) about 8 s after the touch, inside the 6 s.
    const near = defend(plan, { cannons: [], troops: [{ x: 4 + 2 + 1.5 * 8, z: 0 }] }, 1);
    expect(near.marches[0]!.meets!).toBeLessThan(catches);
    expect(near.outcome.burnt).toEqual([]);
    expect(near.plan.raiders.every((r) => r.fate === 'aboard')).toBe(true);
    // Any farther than the time allows and the house burns.
    const late = defend(plan, { cannons: [], troops: [{ x: 4 + 2 + 1.5 * 11, z: 0 }] }, 1);
    expect(late.outcome.burnt.map((b) => b.id)).toEqual(['h']);
  });

  test('a squad at home does the same from its barracks, and a troop and a squad go for different parties', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const plan = planRaid(inputFor(seed, SIZES[11]!));
      const alone = defend(plan, { cannons: [], squads: [landAt(seed, 'barracks', 0, 10)] }, seed);
      expect(alone.marches[0]!.by).toBe('squad');
      expect(alone.outcome.burnt.length).toBeLessThanOrEqual(outcomeOf(plan).burnt.length);
      const both = defend(plan, { cannons: [], troops: [landAt(seed, 'yard', 0, 10)], squads: [landAt(seed, 'barracks', 0, 10)] }, seed);
      const [a, b] = both.marches;
      if (a!.party !== null && b!.party !== null) expect(a!.party).not.toBe(b!.party);
    }
  });

  test('together: a Cannon, a troop and a squad save more than any one of them', () => {
    let cannon = 0, troop = 0, all = 0;
    for (const size of SIZES) {
      cannon += burntOver(size, (seed) => ({ cannons: [landAt(seed, 'cannon', 2, 12)] })).kept;
      troop += burntOver(size, (seed) => ({ cannons: [], troops: [landAt(seed, 'yard', 0, 10)] })).kept;
      all += burntOver(size, (seed) => ({ cannons: [landAt(seed, 'cannon', 2, 12)], troops: [landAt(seed, 'yard', 0, 10)], squads: [landAt(seed, 'barracks', 0, 10)] })).kept;
    }
    expect(all).toBeLessThan(cannon);
    expect(all).toBeLessThan(troop);
  });
});

describe('her hand and a power', () => {
  const plan = planRaid(SMALL);
  const C = { x: 2, z: 0 };

  test('while she holds the Cannon it does not fire by itself; let go, it does again', () => {
    expect(defend(plan, { cannons: [C], from: FROM }, 1).shots.some((s) => s.by === 'self')).toBe(true);
    expect(defend(plan, { cannons: [C], from: FROM, hand: { cannon: 0, from: 0, shots: [] } }, 1).shots).toEqual([]);
    const after = defend(plan, { cannons: [C], from: FROM, hand: { cannon: 0, from: 0, to: plan.lands + 5, shots: [] } }, 1);
    expect(after.shots.length).toBeGreaterThan(0);
    for (const s of after.shots) expect(s.at).toBeGreaterThanOrEqual(plan.lands + 5 - 1e-9);
  });

  test('a tight shot always hits: three at the longship coming in sink her, and nobody lands', () => {
    const t0 = plan.lands - 12;
    const shots = [0, 1, 2].map((i) => ({ at: t0 + i * DEFENCE.reload, who: { ship: 0 }, ring: DEFENCE.tight }));
    const d = defend(plan, { cannons: [C], from: FROM, hand: { cannon: 0, from: 0, shots } }, 1);
    expect(d.shots.map((s) => [s.by, s.hit])).toEqual([['hand', true], ['hand', true], ['hand', true]]);
    expect(d.plan.ships[0]!.sunk).not.toBeNull();
    expect(d.plan.raiders.every((r) => r.lands === null)).toBe(true);
    expect(d.outcome.sunk).toBe(1);
    expect(d.outcome.burnt).toEqual([]);
  });

  test('she fires by the gun\'s reload (3.6 s) and only in its 18 columns; a wide ring may miss', () => {
    const t0 = plan.lands - 12;
    const soon = defend(plan, { cannons: [C], from: FROM, hand: { cannon: 0, from: 0, shots: [{ at: t0, who: { ship: 0 }, ring: 0.5 }, { at: t0 + 1, who: { ship: 0 }, ring: 0.5 }, { at: t0 + DEFENCE.reload, who: { ship: 0 }, ring: 0.5 }] } }, 1);
    expect(soon.shots.map((s) => s.at)).toEqual([t0, t0 + DEFENCE.reload].map((x) => Math.round(x * 10) / 10));
    expect(soon.hand!.ready).toBeCloseTo(t0 + 2 * DEFENCE.reload, 5);
    // 30 s before the touch she is 36 columns off: out of reach, not fired.
    expect(defend(plan, { cannons: [C], from: FROM, hand: { cannon: 0, from: 0, shots: [{ at: plan.lands - 30, who: { ship: 0 }, ring: 0.5 }] } }, 1).shots).toEqual([]);
    let hit = 0, n = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const d = defend(plan, { cannons: [C], from: FROM, hand: { cannon: 0, from: 0, shots: [{ at: t0, who: { ship: 0 }, ring: 3 }] } }, seed);
      n++;
      if (d.shots[0]!.hit) hit++;
    }
    expect(hit / n).toBeGreaterThan(0.03);
    expect(hit / n).toBeLessThan(0.2);
  });

  test('a power stops everything of theirs in its circle, and wrecks what of hers is in it', () => {
    const at = plan.lands + 1;
    const d = defend(plan, { cannons: [], from: FROM, powers: [{ at, x: 0, z: 0, r: 4 }] }, 1);
    expect(d.plan.ships[0]!.sunk).toBeCloseTo(at, 5);
    expect(d.plan.raiders.every((r) => r.fate !== 'aboard')).toBe(true);
    expect(d.outcome.burnt).toEqual([]);
    expect(d.wrecked).toEqual([]);
    const wide = defend(plan, { cannons: [], from: FROM, powers: [{ at, x: 0, z: -3, r: 3 }] }, 1);
    expect(wide.wrecked).toEqual(['h']);
  });

  test('a broken hand or power is none', () => {
    expect(() => defend(plan, { cannons: [C], hand: { cannon: 5, from: 0, shots: [] }, powers: [{ at: NaN, x: 0, z: 0, r: 1 }] }, 1)).not.toThrow();
    expect(defend(plan, { cannons: [C], hand: { cannon: 0, from: NaN, shots: null as never } }, 1).hand).toBeNull();
  });
});

describe('the end line counts it', () => {
  test('ships sunk, raiders in the sea and parties driven back, each only when not zero', () => {
    const plan = planRaid({ ...SMALL, raiders: 2, buildings: [{ id: 'h', kind: 'house', x: 4, z: 0, squares: 4 }] });
    const troop = defend(plan, { cannons: [], troops: [{ x: 10, z: 0 }] }, 1);
    expect(troop.outcome.back).toBe(1);
    expect(endLine(troop.outcome, 0, true)[0]).toEqual({ key: 'raid.beatenOff', vars: { sunk: 0, sea: 0, back: 1 } });
    const sunk = defend(plan, { cannons: [], from: FROM, powers: [{ at: plan.lands - 1, x: -1.2, z: 0, r: 1 }] }, 1);
    expect(sunk.outcome.back).toBe(0);
    expect(endLine(sunk.outcome, 0, true)[0]).toEqual({ key: 'raid.beatenOff', vars: { sunk: 1, sea: 0 } });
    expect(endLine(outcomeOf(plan), 0, true).map((s) => s.key)).not.toContain('raid.beatenOff');
    // An outcome from before 04a (no `back`) says what it said.
    const { back: _, ...old } = troop.outcome;
    expect(endLine(old, 0, true)[0]!.key).not.toBe('raid.beatenOff');
  });

  test('a defended raid\'s end line: driven back, then the building they never reached, then nothing lost', () => {
    const plan = planRaid({ ...SMALL, raiders: 2, buildings: [{ id: 'h', kind: 'house', x: 4, z: 0, squares: 4 }] });
    const o = defend(plan, { cannons: [], troops: [{ x: 10, z: 0 }] }, 1).outcome;
    expect(endLine(o, 0, false).map((s) => s.key)).toEqual(['raid.beatenOff', 'raid.neverReached', 'raid.nothingLost']);
  });
});
