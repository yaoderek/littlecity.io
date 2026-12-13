// The far lighthouse's tower: where this file draws it and where Sea's own horizon already does.
import { describe, expect, test } from 'vitest';
import { THIN } from '@/life/lights/sea/horizon';
import { FAR_BEAM, farStrength } from './far.show';

describe('The far lighthouse above the mist', () => {
  test('pointed out, it stands whole wherever Sea does not draw it, at any distance', () => {
    expect(farStrength(140, 90, true, true)).toBe(1);
    expect(farStrength(400, 90, true, true)).toBe(1);
    // Within far sight Sea draws every beacon find: nothing drawn twice.
    expect(farStrength(60, 90, true, true)).toBe(0);
    // Across the thinning at the end of far sight the two make one whole tower.
    const d = 90 - THIN.far / 4;
    expect(farStrength(d, 90, true, true)).toBeCloseTo(0.75, 5);
  });
  test('not pointed out, a beacon find is left to Sea; the fort (no find) is drawn within far sight', () => {
    expect(farStrength(60, 90, false, true)).toBe(0);
    expect(farStrength(140, 90, false, true)).toBe(0);
    expect(farStrength(60, 90, false, false)).toBe(1);
    expect(farStrength(140, 90, false, false)).toBe(0);
    expect(farStrength(140, 90, true, false)).toBe(1);
  });
  test('the far beam is a thread beside the first: under a third as wide, and paler', () => {
    // Sea's (src/life/lights/sea/horizon.ts): passes 2.6 and 1 wide at 0.22 and 0.5, each wide × (5 + 8 × (1 − u)).
    const widest = Math.max(...FAR_BEAM.passes.map(([w]) => w)) * (FAR_BEAM.thin + FAR_BEAM.taper);
    expect(widest).toBeLessThan((2.6 * 13) / 3);
    // Paler: its wash weaker than Sea's own, and its colour nearer white than Sea's warm light.
    expect(FAR_BEAM.passes[0][1]).toBeLessThan(0.22);
    expect(Math.min(...FAR_BEAM.rgb.split(',').map(Number))).toBeGreaterThan(200);
  });
});
