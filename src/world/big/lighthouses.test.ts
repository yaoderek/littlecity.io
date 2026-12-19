// The chain of lighthouses on the empire map (order Lighthouses 02): ten and the Great one on every seed, each
// within reach of the fire or a lower number, none nearer another than 25; seed 7's places; and nothing placed
// before them moves.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { hashString } from '@/core/rand';
import { nearOf, NEAR_SIZE } from './chart';
import { EMPIRE_SIZE, generateEmpireWorld, type EmpireWorld } from './empire-world';
import { APART, GREAT_N, REACH, STAND, OPEN_SEA } from './lighthouses';
import { distanceToLand } from './finds';
import { sized } from '../../../tests/helpers/tier';

afterAll(() => setMapSize(48));

const made = new Map<number, EmpireWorld>();
const worldOf = (seed: number): EmpireWorld => {
  if (!made.has(seed)) made.set(seed, generateEmpireWorld(seed));
  return made.get(seed)!;
};
const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

describe('the chain of lighthouses', () => {
  // (Platform 32) In the gate a few seeds, 7 and 12 among them; every seed in the full run.
  const seeds = sized([1, 2, 7, 11, 12, 23], Array.from({ length: 40 }, (_, i) => i + 1));
  test.each(seeds)('seed %i: ten and the Great one, each within reach, none crowded', (seed) => {
    const { plan, terrain } = worldOf(seed);
    const all = plan.lighthouses;
    const fire = plan.landing.fire;
    expect(all.map((l) => l.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, GREAT_N]);
    expect(new Set(all.map((l) => l.id)).size).toBe(11);
    const by = (n: number) => all.find((l) => l.n === n)!;
    const reached = (n: number, r: number) => dist(by(n), fire) <= r || all.some((q) => q.n < n && dist(q, by(n)) <= r);
    for (const n of [2, 3]) expect(reached(n, REACH.near), `number ${n}`).toBe(true);
    for (const n of [4, 5, 6, 7, 8, 9, 10]) expect(reached(n, REACH.far), `number ${n}`).toBe(true);
    const great = by(GREAT_N);
    const ten = all.filter((l) => l.n <= 10);
    expect(great.landmass).toBe(plan.capital.land);
    expect(ten.some((l) => dist(l, great) <= REACH.far)).toBe(true);
    for (const l of ten) expect(dist(great, fire)).toBeGreaterThan(dist(l, fire));
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(dist(all[i]!, all[j]!), `${all[i]!.id} ${all[j]!.id}`).toBeGreaterThanOrEqual(APART[APART.length - 1]);
    // Each on land, a boat lying off it in open sea within reach.
    const size = plan.size;
    const dl = distanceToLand(terrain.height, size, OPEN_SEA + 1);
    for (const l of all) {
      expect(terrain.height[l.x + l.z * size], l.id).toBeGreaterThan(0);
      if (l.kind === 'fort') continue;
      expect(terrain.height[l.off.x + l.off.z * size]).toBe(0);
      expect(dl[l.off.x + l.off.z * size]).toBeGreaterThanOrEqual(OPEN_SEA);
      expect(dist(l, l.off)).toBeLessThanOrEqual(STAND.off);
    }
    // The finds: number 1 the beacon of chapter 3, the others but the fort appended as beacons.
    const beacons = plan.finds.filter((f) => f.kind === 'beacon').map((f) => f.id);
    expect(beacons).toEqual(all.filter((l) => l.kind !== 'fort').map((l) => l.id));
    expect(by(1).id).toBe('beacon');
  });

  test('seed 7: the places', () => {
    const { plan } = worldOf(7);
    const at = Object.fromEntries(plan.lighthouses.map((l) => [l.id, [l.x, l.z, l.kind]]));
    expect(at).toMatchInlineSnapshot(`
      {
        "beacon": [
          117,
          131,
          "headland",
        ],
        "beacon-10": [
          227,
          153,
          "headland",
        ],
        "beacon-2": [
          124,
          67,
          "rock",
        ],
        "beacon-3": [
          49,
          157,
          "headland",
        ],
        "beacon-4": [
          90,
          161,
          "rock",
        ],
        "beacon-5": [
          149,
          112,
          "mole",
        ],
        "beacon-7": [
          87,
          225,
          "headland",
        ],
        "beacon-8": [
          225,
          73,
          "headland",
        ],
        "beacon-9": [
          208,
          32,
          "headland",
        ],
        "fort:red-sails": [
          186,
          112,
          "fort",
        ],
        "great": [
          211,
          206,
          "great",
        ],
      }
    `);
    // (World 01.) The chain is the seeded world's, in the chart's near sea.
    expect(NEAR_SIZE).toBe(256);
    expect(EMPIRE_SIZE).toBe(1024);
  });

  // Hashes of the plan before the chain was placed (lands, towns, nations, the finds that were) and of the terrain.
  const before: Record<number, [number, number]> = { 7: [297095405, 2909194113], 11: [2790520983, 97945141], 23: [4077549811, 3028801692] };
  test.each(sized([7, 23], [7, 11, 23]))('seed %i: nothing placed before the chain moves', (seed) => {
    const { plan, terrain } = worldOf(seed);
    const finds = plan.finds.filter((f) => !(f.kind === 'beacon' && f.id !== 'beacon'));
    const j = JSON.stringify({ lands: plan.lands, towns: plan.towns, nations: plan.nations, finds });
    let h = 0;
    // (World 01: the near sea's columns, the same as the 256 map's.)
    const height = nearOf(terrain.height);
    for (let i = 0; i < height.length; i++) h = (h * 31 + height[i]!) | 0;
    expect([hashString(j) >>> 0, h >>> 0]).toEqual(before[seed]);
  });
});
