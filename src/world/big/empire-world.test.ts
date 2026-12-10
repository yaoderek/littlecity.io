// The world of the design (section 5): the bands' promises, on 20 seeds.
import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyZ, setMapSize } from '@/core/grid';
import { MAT } from '@/core/world';
import { BANDS, bandOf, EMPIRE_SIZE, generateEmpireWorld, type Band } from './empire-world';

afterAll(() => setMapSize(48));

describe('the empire world', () => {
  const seeds = Array.from({ length: 20 }, (_, i) => i + 1);
  test.each(seeds)('seed %i keeps the bands’ promises', (seed) => {
    const { world, terrain, plan } = generateEmpireWorld(seed);
    const n = EMPIRE_SIZE;
    expect(plan.size).toBe(n);
    expect(terrain.height.length).toBe(n * n);
    const lands = plan.lands;
    // Every landmass is in the band its distance puts it in.
    for (const l of lands) expect(l.band).toBe(bandOf(l.share));
    // The landing: near a corner, in the first band, with its fire on dry grass, a cove and a stream of water, and woods.
    const landing = lands[plan.landing.land]!;
    expect(landing.band).toBe('landing');
    expect(Math.hypot(plan.landing.x, plan.landing.z)).toBeLessThan(45);
    const at = (x: number, z: number): number => x + z * n;
    expect(terrain.height[at(plan.landing.fire.x, plan.landing.fire.z)]).toBeGreaterThan(0);
    expect(terrain.material[at(plan.landing.fire.x, plan.landing.fire.z)]).toBe(MAT.grass);
    expect(terrain.height[at(plan.landing.cove.x, plan.landing.cove.z)]).toBe(0);
    expect(plan.landing.stream.length).toBeGreaterThanOrEqual(2);
    for (const c of plan.landing.stream) expect(terrain.height[c]).toBe(0);
    expect(world.blocks.size).toBeGreaterThanOrEqual(12);
    for (const [c, b] of world.blocks) {
      expect(b.kind).toBe('tree');
      expect(terrain.height[at(keyX(c), keyZ(c))]).toBeGreaterThan(0);
    }
    // The capital near the far corner, with the Great Lighthouse.
    const capital = lands[plan.capital.land]!;
    expect(capital.band).toBe('capital');
    expect(Math.hypot(n - plan.capital.x, n - plan.capital.z)).toBeLessThan(60);
    expect(capital.holds.some((h) => h.kind === 'great-lighthouse')).toBe(true);
    // Every band between has land, and holds what the design says.
    const of = (b: Band) => lands.filter((l) => l.band === b && !l.islet);
    for (const { band } of BANDS) expect(of(band).length, band).toBeGreaterThanOrEqual(1);
    const kinds = (b: Band) => new Set(lands.filter((l) => l.band === b).flatMap((l) => l.holds.map((h) => h.kind)));
    for (const k of ['wreck', 'ruins', 'dead-beacon'] as const) expect(kinds('wilds').has(k), `${k} in ${[...kinds('wilds')].join(',')} on ${lands.filter((l) => l.band === 'wilds').length}`).toBe(true);
    expect(lands.filter((l) => l.holds.some((h) => h.kind === 'survivor-town' && !h.nation)).length).toBeGreaterThanOrEqual(2);
    expect(of('red-sails').every((l) => l.holds.some((h) => h.kind === 'fort' && h.nation === 'red-sails'))).toBe(true);
    expect(of('grey-court').every((l) => l.holds.some((h) => h.kind === 'fort' && h.nation === 'grey-court'))).toBe(true);
    expect(lands.filter((l) => l.islet).length).toBeGreaterThanOrEqual(3);
    // Landmasses near enough to bridge, some of them within reach of the landing's first bands.
    expect(plan.near.length).toBeGreaterThanOrEqual(1);
    for (const [a, b, gap] of plan.near) {
      expect(gap).toBeGreaterThanOrEqual(1);
      expect(gap).toBeLessThanOrEqual(12);
      expect(a).not.toBe(b);
    }
    // Finds in the water are in the water, finds on land on land.
    for (const l of lands) {
      for (const h of l.holds) {
        const wet = terrain.height[at(h.x, h.z)] === 0;
        if (h.kind === 'wreck' || h.kind === 'shoal') expect(wet, `${h.kind} on ${l.id}`).toBe(true);
        if (h.kind === 'fort' || h.kind === 'survivor-town' || h.kind === 'ruins' || h.kind === 'dead-beacon') expect(wet, `${h.kind} on ${l.id}`).toBe(false);
      }
    }
  });
  test('the same seed makes the same world', () => {
    const a = generateEmpireWorld(9), b = generateEmpireWorld(9);
    expect(Buffer.from(a.terrain.height).equals(Buffer.from(b.terrain.height))).toBe(true);
    expect(JSON.stringify(a.plan)).toBe(JSON.stringify(b.plan));
  });
});
