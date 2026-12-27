// Gold on the water (./afloat.rules.ts), only what would hurt: a piece pays once out of a save, and is back only far from her.
import { describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import deck, { type Her } from '../met/deck/deck.rules';
import afloat, { AFLOAT_AT } from './afloat.rules';

const HOME = { x: 500, z: 500 };
function sea(saved?: Record<string, unknown>) {
  const base = createEmpire(3, null, 0, [deck, afloat]).snapshot() as Record<string, unknown>;
  const e = createEmpire(3, saved ?? { ...base, boatRepaired: true, fire: { ...HOME, level: 1 } }, 0, [deck, afloat]);
  e.setWater(() => true);
  const her: Her = { x: 560, z: 500, heading: 90, kind: 'first', helm: true, home: HOME, docked: false, wind: { x: 0, z: 1 }, dark: () => 0 };
  const d = contentOf(e, deck)!, a = contentOf(e, afloat)!;
  let play = Number((e.snapshot() as { played?: number }).played ?? 0);
  const run = (seconds: number): void => {
    for (let i = 0; i < seconds * 2; i++) {
      play += 0.5;
      e.touched(play);
      e.tick(play * 1000, play);
      d.step(0.5, her);
    }
  };
  return { e, a, her, run, gold: () => (e as unknown as { gold: number }).gold };
}

describe('gold on the water', () => {
  test('sailed through it is paid once, stays gone in a save, and is back only once she is far', () => {
    const s = sea();
    s.run(12);
    const { id, n, piece } = s.a.near[0]!, there = (q: ReturnType<typeof sea>): boolean => q.a.near.some((p) => p.id === id && p.n === n);
    const had = s.gold();
    Object.assign(s.her, { x: piece.x, z: piece.z });
    s.run(1);
    const got = s.gold();
    expect(got).toBeGreaterThan(had);
    s.run(6);
    expect(there(s)).toBe(false);
    const again = sea(JSON.parse(JSON.stringify(s.e.snapshot())) as Record<string, unknown>);
    Object.assign(again.her, { x: piece.x + 9, z: piece.z });
    again.run(AFLOAT_AT.again + 20);
    expect(there(again)).toBe(false);
    Object.assign(again.her, { x: piece.x + 200, z: piece.z });
    again.run(6);
    Object.assign(again.her, { x: piece.x + 9, z: piece.z });
    again.run(12);
    expect(there(again)).toBe(true);
  });

  test('a save of any shape is read', () => {
    for (const bag of [null, 3, [], { took: 4 }, { took: { x: 1, '2,3': 'a' } }]) expect(afloat.read(bag)).toEqual({ took: {} });
  });
});
