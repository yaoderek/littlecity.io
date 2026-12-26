import { describe, expect, it } from 'vitest';
import { columnIndex, key, SIZE_X, SIZE_Z } from '@/core/grid';
import { MAT } from '@/core/world';
import { bedOf, lookAbout, type Standing } from './around';
import { pressSound } from './doing';

const flat = (height: (x: number) => number, material: number) => {
  const h = new Uint8Array(SIZE_X * SIZE_Z), m = new Uint8Array(SIZE_X * SIZE_Z).fill(material);
  for (let z = 0; z < SIZE_Z; z++) for (let x = 0; x < SIZE_X; x++) h[columnIndex(x, z)] = height(x);
  return { height: h, material: m };
};
const DAY = { light: 1, cold: 0, helm: false, high: 0, calm: true, fire: 0 };
const AIR = { wind: 0.3, rain: 0, rough: 0, storm: 0 };

describe('what is heard round the listener', () => {
  it('houses murmur and trees have birds; a raid hushes the town', () => {
    const at = { x: 24, z: 24, far: 0 }, town: Standing = { structureAt: new Map(), structures: new Map([[1, { kind: 'house' }], [2, { kind: 'tree' }]]) };
    for (let x = 10; x < 38; x++) for (let z = 10; z < 38; z++) (town.structureAt as Map<number, number>).set(key(x, 1, z), x % 2 ? 1 : 2);
    const a = lookAbout(at, flat(() => 1, MAT.grass), town);
    expect(a.house).not.toBeNull();
    const bed = bedOf(a, AIR, DAY);
    expect(bed.murmur).toBeGreaterThan(0.3);
    expect(bed.birds).toBeGreaterThan(0.2);
    expect(bedOf(a, AIR, { ...DAY, calm: false }).murmur).toBe(0);
  });
  it('a beach has its surf and a cliff its breakers, never both', () => {
    const at = { x: 24, z: 24, far: 0 };
    const sand = bedOf(lookAbout(at, flat((x) => (x < 24 ? 1 : 0), MAT.sand), null), AIR, DAY), rock = bedOf(lookAbout(at, flat((x) => (x < 24 ? 4 : 0), MAT.rock), null), AIR, DAY);
    expect(sand.surf).toBeGreaterThan(0.1);
    expect(sand.rocks).toBe(0);
    expect(rock.rocks).toBeGreaterThan(0.1);
    expect(rock.surf).toBe(0);
  });
  it('a press is one sound: what opened, what shut, what refused, else a tap', () => {
    expect(pressSound({ button: true, refused: false, before: 0, after: 1 })).toBe('page');
    expect(pressSound({ button: true, refused: false, before: 1, after: 0 })).toBe('shut');
    expect(pressSound({ button: true, refused: true, before: 1, after: 1 })).toBe('no');
    expect(pressSound({ button: false, refused: false, before: 0, after: 0 })).toBeNull();
  });
});
