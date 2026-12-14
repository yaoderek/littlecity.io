// Sea order 02 at the helm, on the real world of seed 7: the oil to cast off, any ship taken at the helm at her
// own speed, and (wrecks on) foundering past the lamp's end, the dinghy home, the hull raised and towed.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { BEACON_REACH, maskOf, FIRE_REACH, type Light } from '@/empire/light';
import { generateEmpireWorld, type EmpireWorld } from '@/world/big/empire-world';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { BOAT_REPAIR, CRAFT, DINGHY, LAMP, RAISE, TAKING } from '@/empire/lights/tuning';
import { steerToward } from './sailing';
import { createVoyage, type Voyage, type VoyageEvents, type VoyageRules } from './voyage';

afterAll(() => setMapSize(48));

let world: EmpireWorld | null = null;
const worldOf = (): EmpireWorld => (world ??= generateEmpireWorld(7));
const WIND = { dirX: 1, dirZ: 0, strength: 0.8 };
/** No wind: each craft makes exactly her own top speed. */
const CALM = { dirX: 1, dirZ: 0, strength: 0 };

/** A real Empire, mended, in chapter 3 with `gold` (its oil bought when `oil`). */
function empireWith(gold: number, oil = true): Empire {
  const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 3, gold: gold + BOAT_REPAIR + 60 }, 0);
  e.repairBoat();
  if (oil) e.fitOut('oil');
  return e;
}

/**
 * The voyage's rules: finds and beacons stood in (as in voyage.test), the kit, the ships and the sunk hulls
 * the real Empire's. Only the home pier lights the sea (the Empire's own fire lies on another map).
 */
function rulesOf(e: Empire, ships: { id: number; kind: 'cog' | 'galleon' | 'skiff'; state: string }[] = []): VoyageRules {
  return {
    chapter: 3,
    get gold() {
      return e.gold;
    },
    get boat() {
      return e.boat;
    },
    beaconPrice: 900,
    found: () => false,
    relight: (): Light | null => null,
    finds: () => ({ seen: [], relit: [] }),
    get kit() {
      return e.kit;
    },
    litWater: () => [],
    ships: () => ships,
    yards: () => [],
    sink: (c) => e.sink(c),
    sunk: () => e.sunk(),
    raise: (id) => e.raise(id),
    afloat: (id) => e.afloat(id),
  };
}

function voyageOf(rules: VoyageRules, wrecks: boolean, saved?: unknown): { v: Voyage; w: EmpireWorld } {
  const w = worldOf();
  const fire = w.plan.landing.fire;
  const field = maskOf(w.plan.size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }], new Uint8Array(w.plan.size ** 2));
  void BEACON_REACH;
  return { v: createVoyage({ plan: w.plan, height: w.terrain.height, material: w.terrain.material, atSea: [], field, rules, saved, wrecks }), w };
}

/** Steers toward a point for up to `upTo` seconds, until `done`. Seconds taken (Infinity if never). */
function sailTo(v: Voyage, x: number, z: number, upTo: number, done: () => boolean): number {
  for (let t = 0; t < upTo; t += 0.1) {
    if (done()) return t;
    v.throttle = 1;
    v.steer = steerToward(v.boat as never, x, z, v.solid);
    v.step(0.1, WIND);
  }
  return done() ? upTo : Infinity;
}

/** Out of lit water: along the seaway, then on toward the capital. */
function outToSea(v: Voyage, w: EmpireWorld, done: () => boolean): number {
  const way = w.plan.seaway;
  const end = way[way.length - 1]!;
  const t1 = sailTo(v, end.x + 0.5, end.z + 0.5, 300, () => done() || Math.hypot(v.boat.x - end.x - 0.5, v.boat.z - end.z - 0.5) < 3);
  return t1 + sailTo(v, w.plan.capital.x, w.plan.capital.z, 400, done);
}

describe('casting off', () => {
  test('with no oil aboard she cannot cast off: the helm is refused until it is bought', () => {
    const e = empireWith(100, false);
    const { v } = voyageOf(rulesOf(e), false);
    expect(v.castOff()).toBe('no-oil');
    expect(v.takeHelm(true)).toBe(false);
    expect(v.helm).toBe(false);
    expect(e.fitOut('oil')).toBe(true);
    expect(v.takeHelm(true)).toBe(true);
    expect(v.craft.kind).toBe('first');
  });
});

describe('any ship at the helm', () => {
  test.each([
    ['cog', CRAFT.cog.top],
    ['galleon', CRAFT.galleon.top],
    ['skiff', CRAFT.skiff.top],
  ] as const)('a %s is taken by her id and sails at her own top speed', (kind, top) => {
    const e = empireWith(100);
    const { v, w } = voyageOf(rulesOf(e, [{ id: 4, kind, state: 'idle' }, { id: 5, kind: 'cog', state: 'building' }]), false);
    expect(v.takeHelm(5)).toBe(false); // still on the slip
    expect(v.takeHelm(9)).toBe(false); // no such ship
    expect(v.takeHelm(4)).toBe(true);
    expect(v.craft).toEqual({ kind, ship: 4 });
    let most = 0;
    const way = w.plan.seaway;
    const end = way[way.length - 1]!;
    sailTo(v, end.x + 0.5, end.z + 0.5, 60, () => false);
    // (Sea 19: she may still be under way in the following wind at the seaway's end; her calm top is from rest.)
    Object.assign(v.boat, { speed: 0 });
    for (let t = 0; t < 60; t += 0.1) {
      v.throttle = 1;
      v.steer = steerToward(v.boat as never, end.x + 0.5, end.z + 0.5, v.solid);
      v.step(0.1, CALM);
      most = Math.max(most, v.boat.speed);
    }
    expect(most).toBeLessThanOrEqual(top + 1e-6);
    expect(most).toBeGreaterThan(top * 0.5);
    // The first boat lies where she was; taken again, she is herself.
    expect(v.takeHelm(true)).toBe(true);
    expect(v.craft.kind).toBe('first');
  });
});

describe('foundering (wrecks on)', () => {
  test('past her lamp she founders into a saved hull; the dinghy rows home; the hull is raised for a quarter of her price and towed home', () => {
    const e = empireWith(100);
    const { v, w } = voyageOf(rulesOf(e), true);
    const got: { foundered: VoyageEvents['foundered'][]; home: number; afloat: VoyageEvents['afloat'][] } = { foundered: [], home: 0, afloat: [] };
    v.on('foundered', (p) => got.foundered.push(p));
    v.on('home', () => got.home++);
    v.on('afloat', (p) => got.afloat.push(p));
    expect(v.takeHelm(true)).toBe(true);
    let most = 0;
    expect(outToSea(v, w, () => {
      most = Math.max(most, v.darkAt(v.boat.x, v.boat.z));
      return got.foundered.length > 0;
    })).toBeLessThan(Infinity);
    // She went down at her taking's end: 45 past lit water and 8 more.
    expect(most).toBeGreaterThan(LAMP.first + TAKING - 0.5);
    expect(most).toBeLessThan(LAMP.first + TAKING + 0.5);
    const [hull] = e.sunk();
    expect(hull).toMatchObject({ id: got.foundered[0]!.sunk, kind: 'first', raised: false, kit: { oil: true } });
    expect(v.craft.kind).toBe('dinghy');
    expect(v.helm).toBe(true);
    // The dinghy cannot founder and is never held: further out, nothing happens to her.
    expect(v.taking).toBe(0);

    // Raised from right beside her: a quarter of the first boat's price.
    expect(RAISE.first / 4).toBe(40);
    const gold = e.gold;
    expect(v.raise(hull!.id)).toBeNull();
    expect(e.gold).toBe(gold - 40);
    expect(v.raise(hull!.id)).toBe('towing');
    expect(v.tow).toMatchObject({ sunk: hull!.id, kind: 'first' });

    // Rowed home with her in tow: the dinghy's pace (quicker toward the light) at 70%; not home at a beach.
    let fastest = 0;
    let n = 0;
    const t = sailTo(v, v.berth.x, v.berth.z, 600, () => {
      if (n++ > 50) fastest = Math.max(fastest, v.boat.speed); // once her way at the founder has eased
      return got.afloat.length > 0;
    });
    expect(t).toBeLessThan(Infinity);
    expect(fastest).toBeLessThanOrEqual(DINGHY.run * RAISE.tow + 1e-6);
    expect(got.afloat).toEqual([{ sunk: hull!.id, kind: 'first', ship: null }]);
    expect(e.sunk()).toEqual([]);
    // Home at the pier: the helm is let go, and the first boat lies afloat near it.
    sailTo(v, v.berth.x, v.berth.z, 60, () => !v.helm);
    expect(got.home).toBe(1);
    expect(v.helm).toBe(false);
    expect(Math.hypot(v.first.x - v.berth.x, v.first.z - v.berth.z)).toBeLessThan(RAISE.home + 2);
    expect(v.takeHelm(true)).toBe(true);
    expect(v.craft.kind).toBe('first');
  });

  test('with every boat sunk, the dinghy lies at the home pier on a reopened game; the hull never goes away', () => {
    const e = empireWith(100);
    e.sink({ kind: 'first', ship: null, x: 10, z: 10 });
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 10 ** 9);
    const { v } = voyageOf(rulesOf(back), true);
    expect(v.takeHelm(true)).toBe(true);
    expect(v.craft.kind).toBe('dinghy');
    expect(Math.hypot(v.boat.x - v.berth.x, v.boat.z - v.berth.z)).toBeLessThan(0.01);
    expect(back.sunk()).toHaveLength(1);
    // Too far off to raise; and the dinghy makes 1.5 (2.0 toward the light), sees 10.
    expect(v.raise(back.sunk()[0]!.id)).toBe('far');
    expect(CRAFT.dinghy.top).toBe(1.5);
    expect(DINGHY).toMatchObject({ sight: 10, run: 2.0, home: 4 });
  });

  test('with wrecks off she is held at her taking\'s end and nothing sinks', () => {
    const e = empireWith(100);
    const { v, w } = voyageOf(rulesOf(e), false);
    v.takeHelm(true);
    let most = 0;
    outToSea(v, w, () => {
      most = Math.max(most, v.darkAt(v.boat.x, v.boat.z));
      return false;
    });
    expect(most).toBeLessThanOrEqual(LAMP.first + TAKING + 0.2);
    expect(e.sunk()).toEqual([]);
    expect(v.craft.kind).toBe('first');
  });
});
