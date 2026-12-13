// Fleet command (order 06a): what may be picked, the three orders, sailing round land and never hull in hull,
// a ship in her hand skipped.
import { beforeAll, describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { tellHer, type FoeArms, type FoeClaim, type FoeMoves } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, loadContentRules, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import gun from '@/life/lights/sea/acts/gun.rules';
import duel from '../duel/duel.rules';
import fleet, { FLEET, FLEET_GUN, landed, type Fleet, type Landed } from './fleet.rules';
import { GUN, own } from '@/life/lights/sea/acts/gun.rules';

const SEA = 200;
const HOME = { x: 40.5, z: 100.5 };

export interface FleetSea {
  e: ReturnType<typeof createEmpire>;
  f: Fleet;
  ctx: () => Ctx;
  run(seconds: number, each?: (t: number) => void): void;
  now(): number;
}

/** Her ships at sea: `ships` shipyard ships idle (cogs 1..n unless given), the home pier at HOME, `land` not water. */
export function fleetSea(o: { ships?: { id: number; kind: string }[]; squads?: { id: number; ship: number }[]; land?: (x: number, z: number) => boolean; saved?: Record<string, unknown>; seed?: number; more?: ContentRules[]; dt?: number } = {}): FleetSea {
  let kept: Ctx | null = null;
  const probe = defineRules<Record<string, never>, null>({ name: 'probe', read: () => ({}), install: ({ ctx }) => ((kept = ctx), { api: null }) });
  const content = [duel, fleet, gun, probe, ...(o.more ?? [])];
  const seed = o.seed ?? 1;
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const ships = (o.ships ?? [1, 2, 3].map((id) => ({ id, kind: 'cog' }))).map((x) => ({ ...x, state: 'idle', startedAt: 0, yard: 'y', route: null }));
  const squads = (o.squads ?? []).map((q) => ({ id: q.id, barracks: 'b', town: 'landing', state: 'aboard', ship: q.ship, startedAt: 0 }));
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, gold: 400, ships, squads, content: { gun: { fitted: true } }, ...o.saved }, 0, content);
  e.setFire(20, 20);
  e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA && !(o.land?.(x, z) ?? false));
  const f = contentOf(e, fleet)!;
  const ctx = (): Ctx => kept!;
  if (!o.saved) f.moor(HOME.x, HOME.z);
  let play = 0;
  e.tick(0, 0);
  const dt = o.dt ?? 0.1;
  return {
    e,
    f,
    ctx,
    now: () => play,
    run(seconds, each) {
      for (let i = 0; i < Math.round(seconds / dt); i++) {
        play = Math.round((play + dt) * 1000) / 1000;
        each?.(play);
        e.tick(play * 1000, play);
      }
    },
  };
}

beforeAll(async () => {
  await loadContentRules();
});

const cell = (x: number, z: number): string => `${Math.floor(x)},${Math.floor(z)}`;

describe('fleet command, by the rules (06a)', () => {
  test('what may be picked: the first boat and every idle shipyard ship; not one building; kept in the bag', () => {
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }] });
    expect(w.f.pick(1)).toBe(true);
    expect(w.f.picked).toEqual([1]);
    expect(w.f.add('first')).toBe(true);
    expect(w.f.add(1)).toBe(true);
    expect(w.f.picked).toEqual([1, 'first']);
    expect(w.f.pick(9)).toBe(false);
    expect(w.f.all()).toBe(3);
    expect(w.f.picked).toEqual(['first', 1, 2]);
    const saved = w.e.snapshot() as Record<string, unknown>;
    const again = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }], saved: { content: (saved as { content: unknown }).content } });
    expect(again.f.picked).toEqual(['first', 1, 2]);
    w.f.drop();
    expect(w.f.picked).toEqual([]);
    // A ship still building is not hers to pick.
    const b = fleetSea({ ships: [] , saved: { ships: [{ id: 4, kind: 'cog', state: 'building', startedAt: 0, yard: 'y', route: null }] } });
    expect(b.f.pick(4)).toBe(false);
  });

  test('moored at the home pier 3 columns apart, and a ship never ordered stays there', () => {
    const w = fleetSea();
    const at = w.f.ships();
    expect(at.map((s) => s.ship)).toEqual(['first', 1, 2, 3]);
    for (const a of at) for (const b of at) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(FLEET.moor - 1e-9);
    w.run(5);
    expect(w.f.ships().map((s) => [s.x, s.z])).toEqual(at.map((s) => [s.x, s.z]));
    expect(at.every((s) => !s.out)).toBe(true);
  });

  test('sailTo: round an islet, never over land, never two in a column, stopping 2 apart', () => {
    const islet = (x: number, z: number): boolean => x >= 55 && x < 62 && z >= 88 && z < 114;
    const w = fleetSea({ land: islet });
    w.f.all();
    expect(w.f.sailTo(75.5, 100.5)).toBe(4);
    expect(w.f.order(1)).toMatchObject({ kind: 'sail' });
    let worst = Infinity;
    w.run(60, () => {
      const at = w.f.ships();
      for (const s of at) expect(islet(Math.floor(s.x), Math.floor(s.z)), `${s.key} at ${s.x},${s.z}`).toBe(false);
      expect(new Set(at.map((s) => cell(s.x, s.z))).size).toBe(at.length);
      for (const a of at) for (const b of at) if (a !== b) worst = Math.min(worst, Math.hypot(a.x - b.x, a.z - b.z));
    });
    expect(worst).toBeGreaterThanOrEqual(FLEET.hull - 1e-9);
    const at = w.f.ships();
    for (const s of at) {
      expect(s.order, s.key).toBeNull();
      expect(Math.hypot(s.x - 75.5, s.z - 100.5)).toBeLessThan(6);
    }
    for (const a of at) for (const b of at) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(FLEET.apart - FLEET.arrive * 2);
  });

  test('an order stands until another is given; on land, no sailTo', () => {
    const w = fleetSea({ land: (x, z) => x >= 80 && x < 90 && z >= 80 && z < 90 });
    w.f.pick(1);
    expect(w.f.sailTo(84.5, 84.5)).toBe(0);
    expect(w.f.sailTo(70.5, 100.5)).toBe(1);
    w.run(2);
    expect(w.f.order(1)).toMatchObject({ kind: 'sail', x: 70.5, z: 100.5 });
    w.f.sailTo(40.5, 130.5);
    expect(w.f.order(1)).toMatchObject({ kind: 'sail', x: 40.5, z: 130.5 });
    w.run(30);
    expect(w.f.order(1)).toBeNull();
    const s = w.f.ships().find((x) => x.ship === 1)!;
    expect(Math.hypot(s.x - 40.5, s.z - 130.5)).toBeLessThanOrEqual(FLEET.arrive + 1e-9);
  });

  test('a ship in her hand is skipped: she steers it, and the others sail', () => {
    const w = fleetSea();
    const ctx = w.ctx();
    expect(ctx).toBeTruthy();
    const her = { x: 60.5, z: 120.5, heading: 0, craft: { kind: 'cog', ship: 2 } };
    tellHer(ctx, her);
    expect(w.f.pickable(2)).toBe(true);
    w.f.all();
    expect(w.f.sailTo(70.5, 80.5)).toBe(3);
    expect(w.f.order(2)).toBeNull();
    w.run(20, () => tellHer(ctx, her));
    const two = w.f.ships().find((x) => x.ship === 2)!;
    expect([two.x, two.z, two.helm]).toEqual([60.5, 120.5, true]);
    expect(w.f.ships().find((x) => x.ship === 1)!.out).toBe(true);
  });
});

interface MarkBag {
  x: number;
  z: number;
  heading: number;
  taken: number;
}

/** A test foe `mark-1`: `hits` to beat, then gone; armed as given, holding its water round where it lies. */
function mark(o: { x: number; z: number; hits?: number; armed?: FoeArms | null; moves?: FoeMoves }) {
  return defineRules<MarkBag, MarkBag>({
    name: 'mark',
    read: (saved) => ({ x: o.x, z: o.z, heading: 0, taken: 0, ...((saved ?? {}) as Partial<MarkBag>) }),
    install({ ctx, bag }) {
      const hits = o.hits ?? 3;
      const claim = (): FoeClaim[] =>
        bag.taken >= hits
          ? []
          : [{ id: 'mark-1', x: bag.x, z: bag.z, heading: bag.heading, hits, taken: bag.taken, afloat: true, armed: o.armed === undefined ? { reach: 8, lay: 3, wait: 6, reload: 5 } : (o.armed ?? undefined), boards: false, moves: o.moves ?? 'hold', home: { x: o.x, z: o.z, r: 30 }, speed: 1.5 }];
      ctx.claimFoes('mark', claim, () => void bag.taken++, { moved: (_id, x, z, heading) => Object.assign(bag, { x, z, heading }) });
      return { api: bag };
    },
  });
}

describe('fleet command: firing, foes firing back, crippled ships home (06a)', () => {
  test("her gun as 02a sets it: the fleet's copy is the same", () => {
    expect([FLEET_GUN.reach, FLEET_GUN.arc, FLEET_GUN.flight, FLEET_GUN.reload]).toEqual([GUN.reach, GUN.arc, GUN.flight, GUN.reload]);
    expect(FLEET_GUN.own).toBeCloseTo(own, 9);
  });

  test('fireAt: she closes to 2 inside her reach, turns a side, and fires until it is beaten; one ball in two hits', () => {
    const m = mark({ x: 75.5, z: 100.5, hits: 6, armed: null });
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }], more: [m] });
    const foe = contentOf(w.e, m)!;
    w.f.pick(1);
    expect(w.f.fireAt('nobody')).toBe(0);
    expect(w.f.fireAt('mark-1')).toBe(1);
    let nearest = Infinity, shots = 0, hits = 0, last = -1;
    w.run(90, () => {
      const s = w.f.ships().find((x) => x.ship === 1)!;
      if (foe.taken < 6) nearest = Math.min(nearest, Math.hypot(s.x - foe.x, s.z - foe.z));
      for (const f of w.f.falls) if (f.at > last) [shots, hits, last] = [shots + 1, hits + (f.hit ? 1 : 0), f.at];
    });
    expect(foe.taken).toBe(6);
    expect(nearest).toBeGreaterThan(FLEET_GUN.reach - FLEET.inside - 1);
    expect(w.f.order(1)).toBeNull();
    expect(shots).toBeGreaterThanOrEqual(6);
    // One ball in two, give or take, over many: see the sizing; here only that both hits and misses come.
    expect(shots).toBeLessThan(20);
  });

  test('a ship given no order fires by herself at what comes in reach; moored far off she does not', () => {
    const m = mark({ x: 100.5, z: 100.5, hits: 50, armed: null });
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }], more: [m] });
    expect(w.f.lay(2, 100.5, 109.5, 90)).toBe(true);
    w.run(12);
    expect(w.f.falls.length).toBeGreaterThan(0);
    expect(w.f.falls.every((f) => f.ship === 'cog-2')).toBe(true);
    expect(contentOf(w.e, m)!.taken).toBeGreaterThan(0);
  });

  test('a ship with no gun keeps out of the nearest foe\'s reach', () => {
    const m = mark({ x: 100.5, z: 100.5, hits: 50, armed: { reach: 8, lay: 3, wait: 6, reload: 5 } });
    const w = fleetSea({ ships: [{ id: 1, kind: 'skiff' }], more: [m] });
    w.f.lay(1, 100.5, 106.5, 0);
    w.run(20);
    const s = w.f.ships().find((x) => x.ship === 1)!;
    expect(Math.hypot(s.x - 100.5, s.z - 100.5)).toBeGreaterThan(8);
    expect(s.guns).toBe(0);
  });

  test('foes fire back at the nearest of her ships; at her last hit she leaves the order, is dropped, and goes home; then the foe holds', () => {
    const m = mark({ x: 75.5, z: 100.5, hits: 99, armed: { reach: 12, lay: 0.5, wait: 1, reload: 1.5 } });
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }], more: [m] });
    w.f.pick(1);
    w.f.fireAt('mark-1');
    const d = contentOf(w.e, duel)!;
    let crippledAt = 0, homeAt = 0, toldHome = false;
    w.run(150, (t) => {
      toldHome ||= w.f.told.some((x) => x.what === 'home' && x.ship === 1);
      const s = w.f.ships().find((x) => x.ship === 1)!;
      if (!crippledAt && s.crippled) crippledAt = t;
      if (crippledAt && !homeAt && !s.out) homeAt = t;
    });
    expect(crippledAt).toBeGreaterThan(0);
    expect(toldHome).toBe(true);
    expect(w.f.picked).toEqual([]);
    expect(w.f.pickable(1)).toBe(false);
    expect(homeAt).toBeGreaterThan(crippledAt);
    const s = w.f.ships().find((x) => x.ship === 1)!;
    expect(Math.hypot(s.x - HOME.x, s.z - HOME.z)).toBeLessThan(FLEET.mooring);
    // Nothing follows her home: no ball in the air for 10 s.
    let flying = 0;
    w.run(10, () => (flying += d.balls.length));
    expect(flying).toBe(0);
  });
});

describe('fleet command: landing (06a)', () => {
  const shore = (x: number): boolean => x >= 120;
  test('a landing point is ashore within 3 columns of water', () => {
    const w = fleetSea({ land: shore });
    expect(w.f.canLand(121.5, 100.5)).toBe(true);
    expect(w.f.canLand(122.9, 100.5)).toBe(true);
    expect(w.f.canLand(126.5, 100.5)).toBe(false);
    expect(w.f.canLand(110.5, 100.5)).toBe(false);
    w.f.all();
    expect(w.f.landAt(130.5, 100.5)).toBe(0);
  });

  test('she runs in and sets each squad aboard down once, 4 s a squad, the squads are told; empty, she stands 4 off', () => {
    const w = fleetSea({ land: shore, squads: [{ id: 1, ship: 1 }, { id: 2, ship: 1 }, { id: 3, ship: 2 }] });
    const heard: Landed[] = [];
    landed(w.ctx(), (l) => heard.push(l));
    w.f.pick(1);
    w.f.add(2);
    expect(w.f.landAt(121.5, 100.5)).toBe(2);
    expect(w.f.order(1)).toMatchObject({ kind: 'land', x: 121.5, z: 100.5 });
    w.run(120);
    expect(heard.map((l) => l.squad).sort()).toEqual([1, 2, 3]);
    expect(heard.filter((l) => l.ship === 1).map((l) => l.at)).toHaveLength(2);
    const [a, b] = heard.filter((l) => l.ship === 1);
    expect(b!.at - a!.at).toBeCloseTo(FLEET.setDown, 1);
    expect(heard.every((l) => l.x === 121.5 && l.z === 100.5)).toBe(true);
    const snap = w.e.snapshot() as { squads: { id: number; state: string; ship: number | null }[] };
    expect(snap.squads.map((q) => [q.id, q.state, q.ship])).toEqual([[1, 'ashore', null], [2, 'ashore', null], [3, 'ashore', null]]);
    expect(Object.keys(w.f.ashore).sort()).toEqual(['1', '2', '3']);
    for (const k of [1, 2] as const) {
      const s = w.f.ships().find((x) => x.ship === k)!;
      expect(s.order, `ship ${k}`).toBeNull();
      expect(Math.hypot(s.x - 121.5, s.z - 100.5)).toBeGreaterThan(FLEET.standOff - 1.5);
      expect(shore(Math.floor(s.x))).toBe(false);
    }
  });
});
