// (World 08) A region is hers when its wonder is lit and every outpost in it taken (./territory.ts), on the real
// tables (src/world/big/regions).
import { describe, expect, test } from 'vitest';
import { placesOn } from '@/world/big/places';
import { REGIONS } from '@/world/big/regions';
import '@/life/lights/towns/grow';
import { outpostsOf, regionHers } from './territory';

const places = placesOn(REGIONS, 7);
const red = REGIONS.find((r) => r.id === 'red-sails-waters')!;
const green = REGIONS.find((r) => r.id === 'greenwood')!;

describe('territory', () => {
  test('the Red Sails’ Waters wait on the Star Fortress and their three outposts', () => {
    expect(outpostsOf(red, places).sort()).toEqual(['cinder-point', 'red-gate', 'tallow-rock']);
    const all = new Set(outpostsOf(red, places));
    expect(regionHers(red, places, () => true, (id) => all.has(id))).toBe(true);
    expect(regionHers(red, places, () => false, (id) => all.has(id))).toBe(false);
    expect(regionHers(red, places, () => true, (id) => id !== 'tallow-rock' && all.has(id))).toBe(false);
  });

  test('the Greenwood, with no outposts, waits on its Tree alone', () => {
    expect(outpostsOf(green, places)).toEqual([]);
    expect(regionHers(green, places, (l) => l === 'wonder-world-tree', () => false)).toBe(true);
    expect(regionHers(green, places, () => false, () => true)).toBe(false);
  });

  test('a region with nothing to win is never hers', () => {
    expect(regionHers({ id: 'nowhere', wonder: null }, places, () => true, () => true)).toBe(false);
  });
});
