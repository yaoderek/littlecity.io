// The Iron City (World 13): its harbour's mouth open water barred only by the boom, its lagoon all round the city,
// its guns where the siege needs them (the wall's and the gate's over open sea, the inner ring's over the lagoon but
// out of her reach from outside the wall), and its light the highest in the world but the Great Lighthouse's.
import { describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ } from '@/core/grid';
import { boomCells, ironRing, makeIronCity, MX, MZ, MOUTH, R } from './iron-city';
import { onOwnMap } from './kit';

const w = makeIronCity();
const water = (x: number, z: number): boolean => x < 0 || z < 0 || x >= w.across || z >= w.across || w.height[x + z * w.across] === 0;
const guns = onOwnMap(w.across, () => w.blocks.filter(([, b]) => b.kind === 'cannon').map(([c]) => ({ x: keyX(c), y: keyY(c), z: keyZ(c) })));
/** Her gun's reach (columns: src/life/lights/sea/acts/gun.rules.ts). */
const HER = 15;

describe('the Iron City', () => {
  test('its light is at level 62: over every wonder but the Great Lighthouse (63)', () => {
    expect(w.light.y).toBe(62);
  });

  test('the mouth is open water from the sea into the lagoon, nothing low in it but the boom', () => {
    for (let z = MZ - MOUTH; z <= MZ + MOUTH - 1; z++) for (let x = 0; x <= MX - R.SHORE - 1; x++) expect(water(x, z), `${x},${z}`).toBe(true);
    const boom = new Set(boomCells().map((c) => `${c.x},${c.z}`));
    const low = onOwnMap(w.across, () => w.blocks.filter(([c]) => keyZ(c) >= MZ - MOUTH && keyZ(c) <= MZ + MOUTH - 1 && keyX(c) < MX - R.SHORE && keyY(c) < 12));
    expect(low.map(([c, b]) => [`${keyX(c)},${keyZ(c)}`, keyY(c), b.kind])).toEqual([...boom].map((k) => [k, 0, 'dock']));
  });

  test('the lagoon runs all the way round the city, open water between the quay and the breakwater', () => {
    for (let a = 0; a < 360; a += 2) {
      const r = (R.SHORE + R.MOLE0) / 2, t = (a * Math.PI) / 180;
      expect(water(Math.round(MX + Math.cos(t) * r), Math.round(MZ + Math.sin(t) * r)), `${a}°`).toBe(true);
    }
  });

  test('eleven guns on the wall, two on the gate towers, eight on the inner ring', () => {
    const by = { wall: 0, gate: 0, inner: 0 };
    for (const g of guns) by[ironRing(g.x, g.z)]++;
    expect(by).toEqual({ wall: 11, gate: 2, inner: 8 });
  });

  test('the inner ring is in her reach from the lagoon (a hull off its quay), never from the sea outside the wall', () => {
    const inner = guns.filter((g) => ironRing(g.x, g.z) === 'inner');
    const outside: [number, number][] = [], lagoon: [number, number][] = [];
    for (let z = 0; z < w.across; z++)
      for (let x = 0; x < w.across; x++) {
        if (!water(x, z)) continue;
        const d = Math.hypot(x - MX, z - MZ);
        (d > R.MOLE1 + 1 ? outside : d < R.MOLE0 - 2 && d > R.SHORE + 2 ? lagoon : []).push([x, z]);
      }
    for (const g of inner) {
      expect(Math.min(...lagoon.map(([x, z]) => Math.hypot(x - g.x, z - g.z)))).toBeLessThan(HER - 2);
      expect(Math.min(...outside.map(([x, z]) => Math.hypot(x - g.x, z - g.z)))).toBeGreaterThan(HER + 4);
    }
  });
});
