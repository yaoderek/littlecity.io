// Chapter 4's survivor towns in the world: each can be reached by boat, and a world made again grows the same ones.
// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { EMPIRE_SIZE, generateEmpireWorld, type EmpireWorld } from './empire-world';
import { distanceToLand, seaPath, SKIFF_BAND } from './finds';
import { traderWay } from './towns';
import { sized } from '../../../tests/helpers/tier';

afterAll(() => setMapSize(48));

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
});
