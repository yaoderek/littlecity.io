// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { describe, expect, it } from 'vitest';
import { MAT, type Terrain } from '@/core/world';
import { catchQuality, chances, type Waters } from './catch';
import { shoreRock } from './rocks';
import { standInEmpire } from './standin';
import type { JobsEmpire } from './types';
import { generateEmpireWorld } from '@/world/big/empire-world';

/** A 32-square map: land west of x = 16, sea east of it; a rock column on the shore at z = 10. */
function coast(): Terrain {
  const size = 32;
  const height = new Uint8Array(size * size);
  const material = new Uint8Array(size * size);
  for (let z = 0; z < size; z++)
    for (let x = 0; x < 16; x++) {
      height[x + z * size] = 1;
      material[x + z * size] = MAT.grass;
    }
  material[15 + 10 * size] = MAT.rock;
  return { seed: 1, height, material };
}

describe('the rocks at the landing', () => {
  it('finds the shore near the fire, rock first, looking out to sea', () => {
    const r = shoreRock(coast(), 32, { x: 10, z: 12 });
    expect(r).not.toBeNull();
    expect(r!.x).toBe(15);
    expect(r!.z).toBe(10);
    // Looking east, along +x: a heading of a quarter turn.
    expect(Math.sin(r!.heading)).toBeGreaterThan(0.9);
  });
  it('none when no shore lies in reach', () => {
    const t = coast();
    t.height.fill(1);
    expect(shoreRock(t, 32, { x: 10, z: 12 })).toBeNull();
  });
  it('every generated landing has rocks to fish from near its fire', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const { terrain, plan } = generateEmpireWorld(seed);
      const r = shoreRock(terrain, plan.size, plan.landing.fire, plan.landing.cove);
      expect(r, `seed ${seed}`).not.toBeNull();
      // Clear of the cove where the wreck lies (art-1 fix 6: the fishing view faces open water, not the hull).
      expect(Math.hypot(r!.x - plan.landing.cove.x, r!.z - plan.landing.cove.z)).toBeGreaterThanOrEqual(5);
      expect(Math.hypot(r!.x - plan.landing.fire.x, r!.z - plan.landing.fire.z)).toBeLessThanOrEqual(16);
    }
  });
});

describe('fishing\'s pay', () => {
  it('asks the empire for gold by the catch\'s worth', () => {
    expect(catchQuality(3)).toBe(0);
    expect(catchQuality(40)).toBe(1);
    const e = standInEmpire();
    const sprat = e.jobPaid('fishing', catchQuality(3), 1);
    const cod = e.jobPaid('fishing', catchQuality(28), 1);
    expect(cod.gold).toBeGreaterThan(sprat.gold);
    expect(cod.blocks).toBe(0);
  });
  it('fish come by season, time of day and rain only', () => {
    const w: Waters = { atSea: false, season: 'summer', part: 'day', rain: 0 };
    const weight = (x: Waters, k: string): number => chances(x).find((c) => c.kind === k)?.weight ?? 0;
    expect(weight(w, 'eel')).toBe(0);
    expect(weight({ ...w, part: 'night' }, 'eel')).toBeGreaterThan(0);
    expect(weight({ ...w, season: 'winter' }, 'mackerel')).toBe(0);
    expect(weight({ ...w, part: 'dusk', rain: 0.8 }, 'bass')).toBeGreaterThan(weight({ ...w, part: 'dusk' }, 'bass'));
    expect(Object.keys(w).sort()).toEqual(['atSea', 'part', 'rain', 'season']);
  });
});

describe('the Rules owner\'s Empire', () => {
  it('is what the jobs pay through: fishing gold, felling blocks, a clean fell more', async () => {
    const { createEmpire } = await import('../lights-api');
    const e: JobsEmpire = createEmpire(7, null, 0);
    const fish = e.jobPaid('fishing', catchQuality(28), 1);
    expect(fish.gold).toBeGreaterThan(0);
    expect(fish.blocks).toBe(0);
    const clean = e.jobPaid('felling', 1, 2);
    const ragged = createEmpire(7, null, 0).jobPaid('felling', 0.2, 2);
    expect(clean.blocks).toBeGreaterThan(ragged.blocks);
    expect(clean.gold).toBe(0);
  });
});
