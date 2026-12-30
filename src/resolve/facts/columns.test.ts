// What a district's facts read of its columns, worked out quicker (Platform 33), is what it was: the steps to the nearest
// source are those of a walk outward from every source, and a region's key depends on what is in it and on nothing else.
import { afterEach, describe, expect, test } from 'vitest';
import { COLUMNS, columnIndex, setMapSize, SIZE_X, withScanBox } from '@/core/grid';
import { rand } from '@/core/rand';
import type { Terrain } from '@/core/world';
import { ownLand } from '@/resolve/own-land';
import { resolveShape } from '@/resolve/index';
import { TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { contentKeys, regionKey } from './content-keys.fact';
import { columnDistance, NONE } from './lib';

afterEach(() => setMapSize(48));

/** The steps to the nearest source, walked: every column's neighbours in turn. */
function walked(isSource: (x: number, z: number) => boolean, [x0, z0, x1, z1]: readonly [number, number, number, number]): Map<string, number> {
  const out = new Map<string, number>();
  let edge: [number, number][] = [];
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (isSource(x, z)) edge.push([x, z]);
  for (const [x, z] of edge) out.set(`${x},${z}`, 0);
  for (let d = 1; edge.length; d++) {
    const next: [number, number][] = [];
    for (const [x, z] of edge) for (const [nx, nz] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]] as const) {
      if (nx < x0 || nx >= x1 || nz < z0 || nz >= z1 || out.has(`${nx},${nz}`)) continue;
      out.set(`${nx},${nz}`, d);
      next.push([nx, nz]);
    }
    edge = next;
  }
  return out;
}

describe('the steps to the nearest source', () => {
  test.each([0, 0.0008, 0.02, 0.4])('as walked, with %f of the columns sources', (share) => {
    for (const box of [[0, 0, 48, 48], [7, 11, 40, 30], [47, 0, 48, 48], [3, 5, 4, 6]] as const) {
      for (let seed = 1; seed <= 6; seed++) {
        const isSource = (x: number, z: number): boolean => rand(seed, 'source', x, z) < share;
        const want = walked(isSource, box);
        const got = withScanBox(box[0], box[1], box[2], box[3], () => columnDistance(isSource));
        for (let z = -2; z < 50; z++) for (let x = -2; x < 50; x++) if (got.at(x, z) !== (want.get(`${x},${z}`) ?? NONE)) throw new Error(`${box} seed ${seed}: ${x},${z} is ${got.at(x, z)}, walked ${want.get(`${x},${z}`)}`);
      }
    }
  });
});

test('a region’s key: the same land read again is the same, a house or a dug column changes it there and nowhere else', () => {
  setMapSize(128);
  const land = (dug: boolean): Terrain => {
    const height = new Uint8Array(COLUMNS).fill(1), material = new Uint8Array(COLUMNS).fill(2);
    if (dug) height[columnIndex(70, 70)] = 2;
    const own = Int32Array.from({ length: 40 * 40 }, (_, i) => 60 + (i % 40) + (60 + Math.floor(i / 40)) * SIZE_X);
    return ownLand({ seed: 3, height, material }, own);
  };
  const keysOf = (t: Terrain, house: boolean, seed = 3) => {
    const b = new TownBuilder(emptyWorld(seed), t);
    b.block('house', 90, 1, 90);
    if (house) b.block('house', 80, 1, 80);
    return withScanBox(56, 56, 104, 104, () => {
      const f = contentKeys(resolveShape(b.world, t).facts);
      return ([x0, z0, x1, z1]: readonly [number, number, number, number]): string => {
        const k = f.region(x0, z0, x1, z1, regionKey());
        return `${k.a},${k.b}`;
      };
    });
  };
  const t = land(false), first = keysOf(t, false), again = keysOf(t, false), housed = keysOf(t, true), dug = keysOf(land(true), false), other = keysOf(t, false, 4);
  const here = [78, 78, 82, 82] as const, there = [68, 68, 72, 72] as const, whole = [56, 56, 103, 103] as const;
  for (const r of [here, there, whole]) expect(again(r)).toBe(first(r));
  expect(housed(there)).toBe(first(there));
  expect(dug(here)).toBe(first(here));
  for (const [k, r] of [[housed, here], [housed, whole], [dug, there], [dug, whole], [other, here]] as const) expect(k(r)).not.toBe(first(r));
  // (Platform 42) Over the box's edge, as what stands at a district's own edge asks: what is inside still counts.
  for (const r of [[78, 78, 104, 104], [78, 78, 110, 90], [40, 78, 82, 82], [50, 50, 120, 120]] as const) expect(housed(r)).not.toBe(first(r));
  // (The same made on land that keeps nothing.)
  const plain = { seed: 3, height: t.height.slice(), material: t.material.slice() } as Terrain, asPlain = keysOf(plain, true);
  for (const r of [here, there, whole]) expect(asPlain(r)).toBe(housed(r));
});
