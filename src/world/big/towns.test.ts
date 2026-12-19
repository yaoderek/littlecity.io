// Chapter 4's survivor towns in the world (design 5, 10; CONTRACTS Stage 3), on 20 seeds: each on an island of
// its own with a whole town grown on it, the first within a skiff's reach, none seen from the home light at the
// start nor on a find, each with a berth from which a boat sails over open water to the player's cove.
// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { FIRE_REACH, LAND_SIGHT, TOWN_REACH as LIGHT_TOWN_REACH } from '@/empire/light';
import { setBuildGate } from '@/world/world';
import { EMPIRE_SIZE, generateEmpireWorld, type EmpireWorld } from './empire-world';
import { distanceToLand, seaPath, SKIFF_BAND } from './finds';
import { FIRST_TOWN_SHARE, TOWN_HOUSES, TOWN_REACH, traderWay } from './towns';
import { sized } from '../../../tests/helpers/tier';

afterAll(() => setMapSize(48));

/** The chain's lighthouses appended to the finds (./lighthouses.ts; their own test holds them). */
const ofChapter3 = (f: { id: string }): boolean => !/^beacon-\d+$|^great$/.test(f.id);

// (Platform 32) In the gate a few seeds, 7 and 12 among them; every seed in the full run.
const seeds = sized([1, 2, 7, 12], Array.from({ length: 20 }, (_, i) => i + 1));
const made = new Map<number, EmpireWorld>();
const worldOf = (seed: number): EmpireWorld => {
  if (!made.has(seed)) made.set(seed, generateEmpireWorld(seed));
  return made.get(seed)!;
};
const n = EMPIRE_SIZE;

/** The share of the way across, as the generator has it. */
const shareIn = (w: EmpireWorld) => {
  const home = w.plan.lands[w.plan.landing.land]!;
  const R0 = Math.sqrt(home.area / Math.PI);
  const D = Math.hypot(w.plan.capital.x - home.x, w.plan.capital.z - home.z);
  return (x: number, z: number): number => Math.max(0, Math.hypot(x - home.x, z - home.z) - R0) / (D - R0);
};

describe('the survivor towns', () => {
  test('a town’s clearing is the light’s', () => expect(TOWN_REACH).toBe(LIGHT_TOWN_REACH));

  test.each(seeds)('seed %i: three towns, each on an island of its own, the first within a skiff’s reach', (seed) => {
    const w = worldOf(seed);
    const { plan, terrain, world } = w;
    const share = shareIn(w);
    const towns = plan.towns;
    expect(towns.map((t) => t.id)).toEqual(['town-1', 'town-2', 'town-3']);
    expect(new Set(towns.map((t) => t.name)).size).toBe(3);
    expect(new Set(towns.map((t) => t.landmass)).size).toBe(3);
    const s1 = share(towns[0]!.x, towns[0]!.z);
    expect(s1).toBeGreaterThanOrEqual(FIRST_TOWN_SHARE[0]);
    expect(s1).toBeLessThanOrEqual(FIRST_TOWN_SHARE[1]);
    for (const t of towns.slice(1)) expect(share(t.x, t.z)).toBeGreaterThan(0.3);
    const fire = plan.landing.fire;
    for (const t of towns) {
      const land = plan.lands[t.landmass]!;
      // Its own island: not the home landmass, holding the town and nobody's finds.
      expect(t.landmass).not.toBe(plan.landing.land);
      expect(land.holds.filter((h) => h.kind === 'survivor-town').length).toBe(1);
      expect(plan.finds.filter(ofChapter3).filter((f) => f.landmass === t.landmass && f.kind !== 'wreck' && f.kind !== 'shoal')).toEqual([]);
      // Not in the home light, nor seen from it at the start.
      expect(Math.hypot(t.x - fire.x, t.z - fire.z)).toBeGreaterThan(FIRE_REACH + LAND_SIGHT + TOWN_REACH);
      // Not on a find: no find inside its clearing.
      for (const f of plan.finds.filter(ofChapter3)) expect(Math.hypot(f.x - t.x, f.z - t.z), `${f.id} by ${t.id}`).toBeGreaterThan(TOWN_REACH);
      // Its middle on its own land, its berth open water.
      expect(terrain.height[Math.round(t.x) + Math.round(t.z) * n]).toBeGreaterThan(0);
      expect(terrain.height[t.berth.x + t.berth.z * n]).toBe(0);
      expect(Math.hypot(t.berth.x - t.x, t.berth.z - t.z)).toBeLessThanOrEqual(TOWN_REACH + 1);
    }
    // Its pieces: about 30 to 60 house blocks, a pier at the sea's level, every building inside its clearing.
    for (const t of towns) {
      let houses = 0, docks = 0;
      for (const [c, b] of world.blocks) {
        const d = Math.hypot(keyX(c) - t.x, keyZ(c) - t.z);
        // (The old empire's ruins on a neighbouring island are not the town's.)
        if (d > TOWN_REACH + 6 || b.ruin) continue;
        if (b.kind !== 'tree') expect(d, `${b.kind} of ${t.id}`).toBeLessThanOrEqual(TOWN_REACH);
        if (b.kind === 'house') houses++;
        if (b.kind === 'dock' && keyY(c) === 0) docks++;
      }
      expect(houses, t.id).toBeGreaterThanOrEqual(TOWN_HOUSES[0]);
      expect(houses, t.id).toBeLessThanOrEqual(TOWN_HOUSES[1]);
      expect(docks, t.id).toBeGreaterThanOrEqual(2);
    }
  });

  test.each(seeds)('seed %i: a boat sails from each town’s pier to the cove, and the skiff reaches the first', (seed) => {
    const w = worldOf(seed);
    const { plan, terrain, world } = w;
    const share = shareIn(w);
    const atSea = new Set<number>();
    for (const c of world.blocks.keys()) if (keyY(c) === 0) atSea.add(keyX(c) + keyZ(c) * n);
    const start = plan.seaway[0]!;
    for (const t of plan.towns) {
      const way = traderWay(terrain.height, n, atSea, t.berth.x + t.berth.z * n, start.x + start.z * n);
      expect(way, t.id).not.toBeNull();
    }
    // The boat of chapter 3 never leaves the skiff's band: the first town's berth is within her reach.
    const t = plan.towns[0]!;
    const dl = distanceToLand(terrain.height, n);
    const edge = (x: number, z: number): number => Math.min(x, z, n - 1 - x, n - 1 - z);
    const sea = (c: number): boolean => terrain.height[c] === 0 && !atSea.has(c) && edge(c % n, Math.floor(c / n)) >= 8 && share(c % n, Math.floor(c / n)) <= SKIFF_BAND - 0.02;
    expect(seaPath(n, dl, sea, start.x + start.z * n, (c) => Math.hypot((c % n) - t.berth.x, Math.floor(c / n) - t.berth.z) <= 4)).not.toBeNull();
  });

  test('a world made while an empire runs (its light gating edits) grows the same towns', () => {
    setBuildGate(() => ({ ok: false, reason: 'mist' }));
    try {
      const again = generateEmpireWorld(3);
      expect(again.plan.towns.map((t) => [t.id, t.x, t.z, t.cells])).toEqual(worldOf(3).plan.towns.map((t) => [t.id, t.x, t.z, t.cells]));
    } finally {
      setBuildGate(null);
    }
  });

  test('the bottle’s chart shows the first town', () => {
    const { plan } = worldOf(3);
    const bottle = plan.finds.find((f) => f.kind === 'fragment');
    if (bottle) expect(bottle.shows?.landmass).toBe(plan.towns[0]!.landmass);
  });
});
