// One seed is one world: a saved Empire is opened by making its world again.
// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { generateEmpireWorld } from './empire-world';

afterAll(() => setMapSize(48));

describe('the empire world', () => {
  // (Platform 37) v178 went out with landing 14: a game begun there keeps its land, a town short or not.
  test('start 8 is a town short at landing 14 for good, and never from 15 on', () => {
    const towns = (landing: 14 | 15) => generateEmpireWorld(8, { landing }).plan.towns.filter((t) => !t.port);
    expect(towns(14)).toHaveLength(2);
    expect(towns(15)).toHaveLength(3);
  }, 60_000);
  test('start 4 has no Red Sails at landing 14 for good, and always from 15 on', () => {
    expect(generateEmpireWorld(4, { landing: 14 }).plan.nations).toHaveLength(0);
    expect(generateEmpireWorld(4, { landing: 15 }).plan.nations).toHaveLength(1);
  }, 60_000);
  test('the same seed makes the same world', () => {
    const a = generateEmpireWorld(9), b = generateEmpireWorld(9);
    expect(Buffer.from(a.terrain.height).equals(Buffer.from(b.terrain.height))).toBe(true);
    expect(Buffer.from(a.terrain.material).equals(Buffer.from(b.terrain.material))).toBe(true);
    expect(JSON.stringify(a.plan)).toBe(JSON.stringify(b.plan));
    expect([...a.world.blocks.keys()]).toEqual([...b.world.blocks.keys()]);
  });
});
