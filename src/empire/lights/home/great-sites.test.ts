// Where the great works stand (Home 18, part 2; ./great-sites.ts), on a straight shore with a pier.
import { describe, expect, test } from 'vitest';
import { findSite, readSite, siteColumns, type Harbourside, type Way } from './great-sites';
import { GREATS } from './realm';

/** Land south of z = 40 (z >= 40); the pier at x 60 runs six out to the north. */
const PIER: Way = { x: 60, z: 40, dx: 0, dz: -1, n: 6, w: 1 };
const shore = (ways: Way[] = [PIER], free: Harbourside['free'] = () => true): Harbourside => ({ water: (_x, z) => z < 40, land: (_x, z) => z >= 40, free, ways });

describe('a place for each work', () => {
  test('on open water, off the pier’s way, the market and the dock on the shore and the fort off it', () => {
    for (const kind of GREATS) {
      const s = findSite(kind, shore(), { x: 60, z: 36 })!;
      expect(s, kind).not.toBeNull();
      for (const [x, z] of siteColumns(kind, s)) {
        expect(z).toBeLessThan(40);
        expect(Math.abs(x + 0.5 - 60), `${kind} keeps out of the way in`).toBeGreaterThan(3);
      }
      if (kind === 'fort') expect(s.z).toBeLessThanOrEqual(37);
      else expect(s.z).toBe(40);
    }
  });
  test('never on one another, nor where something stands; no room is no place', () => {
    const market = findSite('market', shore(), { x: 60, z: 36 })!;
    const taken = new Set(siteColumns('market', market, 1).map(([x, z]) => `${x},${z}`));
    const dock = findSite('dock', shore(), { x: market.x, z: 36 }, taken)!;
    expect(siteColumns('dock', dock).some(([x, z]) => taken.has(`${x},${z}`))).toBe(false);
    expect(findSite('dock', shore([PIER], () => false), { x: 60, z: 36 })).toBeNull();
  });
  test('a crowded harbour gives a little: beside a pier with no more room', () => {
    // Only the water within nine columns of the pier is hers.
    const s = findSite('dock', shore([PIER], (x) => Math.abs(x + 0.5 - 60) < 9), { x: 60, z: 36 });
    expect(s).not.toBeNull();
  });
  test('kept in a save as it was; a broken one is none', () => {
    const s = findSite('fort', shore(), { x: 60, z: 30 })!;
    expect(readSite(JSON.parse(JSON.stringify(s)))).toEqual(s);
    for (const bad of [null, 3, {}, { x: 1, z: 2, dx: 1, dz: 1 }, { x: 'a', z: 1, dx: 1, dz: 0 }]) expect(readSite(bad)).toBeNull();
  });
});
