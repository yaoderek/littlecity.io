// One seed is one world: a saved Empire is opened by making its world again.
// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { generateEmpireWorld } from './empire-world';

afterAll(() => setMapSize(48));

describe('the empire world', () => {
  test('the same seed makes the same world', () => {
    const a = generateEmpireWorld(9), b = generateEmpireWorld(9);
    expect(Buffer.from(a.terrain.height).equals(Buffer.from(b.terrain.height))).toBe(true);
    expect(Buffer.from(a.terrain.material).equals(Buffer.from(b.terrain.material))).toBe(true);
    expect(JSON.stringify(a.plan)).toBe(JSON.stringify(b.plan));
    expect([...a.world.blocks.keys()]).toEqual([...b.world.blocks.keys()]);
  });
});
