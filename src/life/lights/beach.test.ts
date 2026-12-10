// The landing's beach (beach.ts) on real empire worlds: the wreck lies whole on the lowest land beside the
// water, clear of any bank, a few columns from the fire; its things lie between it and the fire.

// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { describe, expect, test } from 'vitest';
import { columnIndex, setMapSize } from '@/core/grid';
import { EMPIRE_SIZE, generateEmpireWorld } from '@/world/big/empire-world';
import { HULL_HALF, layBeach, openingFocus, wreckSpot } from './beach';

describe('beach', () => {
  for (const seed of [7, 3, 11, 42]) {
    test(`seed ${seed}: the wreck lies on open sand by the water, never in a bank`, () => {
      setMapSize(EMPIRE_SIZE);
      const g = generateEmpireWorld(seed);
      const t = g.terrain, landing = g.plan.landing;
      const spot = wreckSpot(t, landing);
      expect(spot).not.toBeNull();
      const h = (x: number, z: number): number => t.height[columnIndex(Math.floor(x), Math.floor(z))]!;
      const dx = Math.sin(spot!.yaw), dz = Math.cos(spot!.yaw);
      for (let a = -HULL_HALF + 0.2; a <= HULL_HALF - 0.2; a += 0.2) {
        for (let c = -0.45; c <= 0.45; c += 0.15) expect(h(spot!.x + dx * a + dz * c, spot!.z + dz * a - dx * c)).toBe(1);
      }
      const d = Math.hypot(spot!.x - landing.fire.x - 0.5, spot!.z - landing.fire.z - 0.5);
      expect(d).toBeGreaterThan(3);
      expect(d).toBeLessThan(13);
      const b = layBeach(t, landing, seed);
      for (const p of [...b.pile, ...b.strewn]) {
        expect(h(p.at.x, p.at.z)).toBeGreaterThan(0);
        // Between the wreck and the fire, more or less.
        expect(Math.hypot(p.at.x - b.fire.x, p.at.z - b.fire.z)).toBeLessThan(d + 2);
      }
      const f = openingFocus(b);
      expect(Math.hypot(f.x - b.wreck.x, f.z - b.wreck.z)).toBeLessThan(d);
    });
  }
});
