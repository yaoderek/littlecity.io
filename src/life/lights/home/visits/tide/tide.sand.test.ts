// Where the tide leaves a piece, on the worlds of seeds 7, 1 and 12 as `ready=tide` opens them: wet sand at the
// water's edge, in the fire's light where it can be, seen from the default view, clear of the wreck and the piers.
import { afterAll, describe, expect, test } from 'vitest';
import { CELL_H, columnIndex, setMapSize } from '@/core/grid';
import { MAT } from '@/core/world';
import { readyBoot } from '@/app/lights-ready';
import { layBeach } from '@/life/lights/landfall.system';
import { resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { SAND, sandFor, seenFromView } from './tide.sand';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

describe('the tide line', () => {
  for (const seed of [7, 1, 12]) {
    test(`seed ${seed}: on the wet sand by the water, in the fire's light, in plain view`, () => {
      const boot = readyBoot(new URLSearchParams(`empire=new&ready=tide&seed=${seed}`), 1_800_000_000_000, []);
      const shape = resolveShape(boot.world, boot.terrain);
      const beach = layBeach(shape, boot.plan.landing!, seed);
      const s = sandFor(shape, beach.fire, beach.wreck)!;
      expect(s).not.toBeNull();
      const cx = Math.floor(s.dry.x), cz = Math.floor(s.dry.z);
      // Its column is sand, one up from the water; the water is just past it.
      expect(shape.terrain.material[columnIndex(cx, cz)]).toBe(MAT.sand);
      expect(shape.terrain.height[columnIndex(cx, cz)]).toBe(1);
      expect(shape.terrain.height[columnIndex(Math.floor(s.sea.x), Math.floor(s.sea.z))]).toBe(0);
      expect(s.at.y).toBeLessThan(CELL_H);
      const d = Math.hypot(s.at.x - beach.fire.x, s.at.z - beach.fire.z);
      // Seed 7's only sand at the water's edge within the fire's light lies against the wreck: there it is the sea
      // beach past the green houses, 11 columns off (still in sight from the fire's view).
      expect(d).toBeLessThanOrEqual(seed === 7 ? 11.5 : SAND.light);
      expect(d).toBeGreaterThanOrEqual(SAND.near);
      expect(Math.hypot(s.at.x - beach.wreck.x, s.at.z - beach.wreck.z)).toBeGreaterThanOrEqual(SAND.wreck);
      expect(seenFromView(shape, s.at.x, s.at.y, s.at.z)).toBe(true);
    }, 60_000);
  }
});
