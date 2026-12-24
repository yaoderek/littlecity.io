import { describe, expect, test } from 'vitest';
import { BOAT_KINDS } from '@/empire/lights/sea/boats';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { rigOf } from '@/parts/actors/ships/rig';
import { drawingOf, HULL, hullOf, SKIFF_SCALE } from './sailing';

const KINDS = Object.keys(CRAFT) as CraftKind[];

describe("a craft's length and beam, said once (Sea 13)", () => {
  test('every kind of craft the game has gives a size: a length longer than her beam, both above nothing', () => {
    expect(KINDS).toEqual(['first', 'skiff', 'cog', 'galleon', 'pathfinder', 'frigate', 'ironclad', 'bellship', 'isleship', 'greenship', 'dinghy', ...BOAT_KINDS]);
    for (const kind of KINDS) {
      const [long, beam] = hullOf(kind);
      expect(Number.isFinite(long) && Number.isFinite(beam), kind).toBe(true);
      expect(beam, kind).toBeGreaterThan(0);
      expect(long, kind).toBeGreaterThan(beam);
    }
  });

  test("the first boat's is HULL", () => {
    expect(hullOf('first')).toBe(HULL);
    expect(hullOf('first')).toEqual([3.1, 1.25]);
  });

  test('a bigger craft is longer than a smaller one: dinghy, skiff, cog, galleon', () => {
    const long = (k: CraftKind): number => hullOf(k)[0];
    expect(long('dinghy')).toBeLessThan(long('skiff'));
    expect(long('skiff')).toBeLessThan(long('cog'));
    expect(long('cog')).toBeLessThan(long('galleon'));
    expect(hullOf('skiff')[1]).toBeLessThan(hullOf('cog')[1]);
  });

  test("a ship's is her drawing's rig at her drawing's scale; the drawings' numbers are the ones they were", () => {
    expect(SKIFF_SCALE).toBe(0.72);
    expect(drawingOf('skiff')).toEqual({ hull: 'cog', scale: 0.72 });
    expect(drawingOf('cog')).toEqual({ hull: 'cog', scale: 1 });
    expect(drawingOf('galleon')).toEqual({ hull: 'galleon', scale: 1 });
    for (const kind of ['skiff', 'cog', 'galleon'] as const) {
      const d = drawingOf(kind), rig = rigOf(d.hull, 0);
      expect(hullOf(kind)).toEqual([(rig.bow - rig.stern) * d.scale, 2 * rig.halfBeam * d.scale]);
    }
  });
});
