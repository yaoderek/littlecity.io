// Only the player's own things count (the Stage 3 fix): a mended ruin and an allied town are the only ways another's
// buildings become the player's.
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { createEmpire } from '../lights-api';
import { town } from './testing';
import { JOIN, STANDING } from './tuning';

afterAll(() => setMapSize(48));

describe("another's buildings become the player's only by a mend or an alliance", () => {
  const theirs = (b: Parameters<Parameters<typeof town>[0]>[0]) => {
    b.house(10, 10, { w: 4, d: 2 });
    b.put('stall', 14, 12);
  };

  test("a town that stood before the empire saw it is not the player's", () => {
    const t = town(theirs);
    const e = createEmpire(1, null, 0);
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.homes).toBe(0);
    expect(e.producers()).toEqual([]);
  });

  test('a mended ruin there: its buildings are the player\'s', () => {
    const t = town(theirs);
    const e = createEmpire(1, null, 0);
    e.setFinds([{ id: 'r', kind: 'ruin', x: 11, z: 11, landmass: 0 }]);
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.mend('r')).toBe(true);
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.homes).toBe(4);
    expect(e.producers().some((p) => p.kind === 'stall')).toBe(true);
  });

  test("an allied town (it joined the empire, asked and paid for): its buildings are the player's", () => {
    // The Flag that once claimed a town is cut (Slice 03b); a town is allied now by joining (Neighbours 02).
    const t = town(theirs);
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, gold: JOIN.prices[0], towns: { kin: { met: true, standing: STANDING.friendly } } }, 0);
    e.setTowns([{ id: 'kin', name: 'Kin', x: 12, z: 11, landmass: 0, seed: 5, makes: 'wool', wants: 'apples' }]);
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.homes).toBe(0); // a friend, not yet hers
    expect(e.producers()).toEqual([]);
    expect(e.askToJoin('kin')).toBe(true);
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.homes).toBe(4);
    expect(e.producers().some((p) => p.kind === 'stall')).toBe(true);
  });
});
