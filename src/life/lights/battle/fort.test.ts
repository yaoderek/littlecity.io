// The stand-in fort and the fleet's voyage to it, on the worlds Derek plays (seeds 3, 7, 11) and a few more.

import { describe, expect, test } from 'vitest';
import '@/life/lights/towns/grow';
import { generateEmpireWorld } from '@/world/big/empire-world';
import { RING, standInFort } from './fort';
import { courseTo, landDistance, offersSailOn, sailOn, voyageSeconds } from './passage';
import { SEA } from './tuning';

const worlds = new Map<number, ReturnType<typeof generateEmpireWorld>>();
const world = (seed: number) => worlds.get(seed) ?? (worlds.set(seed, generateEmpireWorld(seed)), worlds.get(seed)!);

describe('the stand-in fort', () => {
  test.each([3, 7, 11, 1, 2])('seed %i: on the Red Sails’ band, its beach on the water, the fort on land, the anchorage open', (seed) => {
    const { plan, terrain } = world(seed);
    const f = standInFort(plan, terrain.height)!;
    expect(f).not.toBeNull();
    const H = (p: { x: number; z: number }) => terrain.height[Math.floor(p.x) + Math.floor(p.z) * plan.size]!;
    expect(H(f.beacon)).toBeGreaterThan(0);
    expect(H(f.gate)).toBeGreaterThan(0);
    expect(H(f.anchorage)).toBe(0);
    expect(H(f.harbour)).toBe(0);
    expect(Math.hypot(f.gate.x - f.beacon.x, f.gate.z - f.beacon.z)).toBeCloseTo(RING, 3);
    expect(f.palisade.length).toBeGreaterThan(30);
    const dl = landDistance(terrain.height, plan.size);
    expect(dl[Math.floor(f.anchorage.x) + Math.floor(f.anchorage.z) * plan.size]).toBeGreaterThanOrEqual(4);
  });
});

describe('the voyage', () => {
  test('from the landing’s cove to the sighting: how long at the boat’s full way, and "Sail on" past ninety seconds', () => {
    const said: string[] = [];
    for (const seed of [3, 7, 11]) {
      const { plan, terrain } = world(seed);
      const f = standInFort(plan, terrain.height)!;
      const from = { x: plan.landing.cove.x + 0.5, z: plan.landing.cove.z + 0.5 };
      const course = courseTo(terrain.height, plan.size, from, f.anchorage)!;
      expect(course).not.toBeNull();
      const s = voyageSeconds(from, course, f.harbour);
      said.push(`seed ${seed}: ${Math.round(s)} s${offersSailOn(s) ? ' (Sail on)' : ''}`);
      expect(s).toBeGreaterThan(10);
      expect(s).toBeLessThan(240);
      // "Sail on" puts her just short of the sighting.
      const on = sailOn(from, course, f.harbour, SEA.sighted);
      expect(Math.hypot(on.at.x - f.harbour.x, on.at.z - f.harbour.z)).toBeGreaterThan(SEA.sighted);
      expect(Math.hypot(on.at.x - f.harbour.x, on.at.z - f.harbour.z)).toBeLessThan(SEA.sighted + 8);
    }
    console.log(said.join('; '));
  });
});
