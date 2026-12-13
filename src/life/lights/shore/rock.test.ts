// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { describe, expect, it } from 'vitest';
import { MAT, type Terrain } from '@/core/world';
import { shoreRock } from './rock';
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
