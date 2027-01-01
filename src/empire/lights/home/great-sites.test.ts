// Where what her harbour is given may stand (Home 18, 30; ./great-sites.ts), on a straight shore with a pier.
import { describe, expect, test } from 'vitest';
import { key, keyX, keyZ, type Dir4 } from '@/core/grid';
import { WATER_SIZE, wholeCells, type WaterKind } from '@/core/whole';
import { fitAt, goodSites, readSite, siteOf, type Harbourside, type Way } from './great-sites';

const KINDS = Object.keys(WATER_SIZE) as WaterKind[];
/** Land south of z = 30 (z >= 30); the pier at x 24 runs six out to the north. */
const PIER: Way = { x: 24, z: 30, dx: 0, dz: -1, n: 6, w: 1 };
const shore = (ways: Way[] = [PIER], free: Harbourside['free'] = () => true): Harbourside => ({ water: (_x, z) => z < 30, land: (_x, z) => z >= 30, free, ways });

describe('where she holds it', () => {
  test('it stands nearest the pointer where it may: the market and the dock against the shore, the fort off it', () => {
    for (const kind of KINDS) {
      const f = fitAt(kind, 38, 26, shore())!;
      expect(f.no, kind).toBeNull();
      expect(f.cells).toEqual(wholeCells(kind, f.cells[0]!, f.rot));
      const back = Math.max(...f.cells.map(keyZ));
      if (kind === 'seafort') expect(back).toBeLessThanOrEqual(27);
      else expect(back).toBe(29);
    }
  });
  test('where it may not, it says why', () => {
    expect(fitAt('drydock', 38, 40, shore())?.no).toBe('water');
    expect(fitAt('greatmarket', 38, 12, shore())?.no).toBe('shore');
    expect(fitAt('seafort', 38, 29, shore(), null, 0.8)?.no).toMatch(/water|open/);
    expect(fitAt('drydock', 38, 26, shore([PIER], () => false))?.no).toBe('taken');
    expect(fitAt('drydock', 24, 26, shore(), 0, 1)?.no).toBe('way');
    for (const why of ['ship', 'dark'] as const) expect(fitAt('greatmarket', 38, 26, { ...shore([PIER], () => false), why: () => why })?.no).toBe(why);
  });
  test('turned, it stands only that way', () => {
    expect(fitAt('drydock', 38, 26, shore(), 0)).toMatchObject({ no: null, rot: 0 });
    expect(fitAt('drydock', 38, 26, shore(), 1)?.no).not.toBeNull();
    expect(fitAt('seafort', 38, 18, shore(), 1)).toMatchObject({ no: null, rot: 1 });
  });
});

test('a container port held anywhere near the shore finds its place, in a bay that gives it one square to stand against too', () => {
  for (const z of [16, 26, 38]) expect(fitAt('greatmarket', 40, z, shore())?.no, `held at ${z}`).toBeNull();
  const rock: Harbourside = { ...shore([]), water: (x, z) => !(x === 40 && z === 30), land: (x, z) => x === 40 && z === 30 };
  expect(fitAt('greatmarket', 40, 26, rock)?.no).toBeNull();
});

describe('the good places shown', () => {
  test('two, apart, off the pier’s way; none where there is no room', () => {
    for (const kind of KINDS) {
      const s = goodSites(kind, shore(), { x: 24, z: 26 });
      expect(s, kind).toHaveLength(2);
      expect(Math.hypot(s[0]!.x - s[1]!.x, s[0]!.z - s[1]!.z)).toBeGreaterThanOrEqual(14);
      for (const p of s) if (kind !== 'seafort') expect(Math.abs(p.x - 24) - WATER_SIZE[kind].w / 2).toBeGreaterThanOrEqual(4);
    }
    expect(goodSites('drydock', shore([PIER], () => false), { x: 24, z: 26 })).toEqual([]);
  });
});

test('a site as a save before Home 30 kept it is the same squares; a broken one is none', () => {
  for (const kind of KINDS)
    for (const rot of [0, 1, 2, 3] as Dir4[]) {
      const first = key(22, 0, 22);
      expect(readSite(kind, JSON.parse(JSON.stringify(siteOf(kind, first, rot))))).toEqual({ first, rot });
    }
  for (const bad of [null, 3, {}, { x: 1, z: 2, dx: 1, dz: 1 }, { x: 'a', z: 1, dx: 1, dz: 0 }]) expect(readSite('drydock', bad)).toBeNull();
  expect(keyX(readSite('drydock', { x: 20.5, z: 30, dx: 0, dz: -1 })!.first)).toBe(18);
});
