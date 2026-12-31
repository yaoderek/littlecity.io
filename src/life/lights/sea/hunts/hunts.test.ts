// The hunts (Home 44, ./hunts.rules.ts), only what would hurt a player's game: a broken bag never throws, one is paid once and
// never again out of a save, the kind just done does not come straight back, and none is offered she cannot do.
import { describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import deck from '../met/deck/deck.rules';
import hunts, { HUNT, type Hunt } from './hunts.rules';

const CONTENT = [deck, hunts];
const SHIP = { id: 1, kind: 'frigate', state: 'idle', startedAt: 0, yard: 'y', route: null };
const AROUND = { towers: 9, wrecks: 9, chests: 9, opened: 0, cold: true };
const NEAR = { x: 700, z: 500, whale: null, seals: null, manta: null, dolphins: false, storm: 0, pull: 0 };

function sea(bag?: unknown, more: Record<string, unknown> = {}, ships: unknown[] = [SHIP]) {
  const base = createEmpire(3, null, 0, CONTENT).snapshot() as Record<string, unknown>;
  const e = createEmpire(3, { ...base, chapter: 5, boatRepaired: true, fire: { x: 500, z: 500, level: 1 }, ships, content: { ...more, ...(bag === undefined ? {} : { hunts: bag }) } }, 0, CONTENT);
  const h = contentOf(e, hunts)!;
  h.around(AROUND);
  let play = 0;
  const run = (seconds: number): void => {
    for (let i = 0; i < seconds * 2; i++) {
      play += 0.5;
      e.touched(play);
      e.tick(play * 1000, play);
    }
  };
  return { e, h, run };
}
const goldOf = (e: object): number => (e as { gold: number }).gold;
const kinds = (on: readonly Hunt[]): string[] => on.map((h) => h.k);

describe('hunts', () => {
  test('a broken bag reads as none, and three different ones are offered', () => {
    for (const bag of [undefined, null, 7, 'x', { on: 3, past: {}, waits: 'x', n: NaN }, { on: [null, { k: 'dragon', n: 1, have: 0, of: 1, gold: 5 }, { k: 'whale', n: 2, have: 4, of: 1 }, { k: 'ships', of: 1e9 }] }]) {
      const s = sea(bag);
      expect(s.h.on).toEqual([]);
      s.run(2);
      expect(new Set(kinds(s.h.on)).size).toBe(HUNT.on);
    }
  });

  test('met, it is paid once, another kind takes its place, and a save does not pay it again', () => {
    const s = sea({ on: [{ k: 'whale', n: 4, have: 0, of: 1, gold: 450 }], past: [], waits: [], n: 5 });
    s.run(1);
    const had = goldOf(s.e);
    s.h.look(0.1, { ...NEAR, whale: 3 });
    s.h.look(0.1, { ...NEAR, whale: 3 });
    expect(goldOf(s.e)).toBeCloseTo(had + 450, 0);
    expect(s.h.done(4)).toBe(true);
    s.run(2);
    expect(s.h.on).toHaveLength(HUNT.on);
    expect(kinds(s.h.on)).not.toContain('whale');
    const back = contentOf(createEmpire(3, JSON.parse(JSON.stringify(s.e.snapshot())) as never, 0, CONTENT), hunts)!;
    expect(back.on).toEqual(s.h.on);
  });

  test('one let go of comes back as another only after a while', () => {
    const s = sea();
    s.run(2);
    const [a] = s.h.on;
    s.h.drop(a!.n);
    s.run(HUNT.rest - 5);
    expect(s.h.on).toHaveLength(HUNT.on - 1);
    s.run(10);
    expect(s.h.on).toHaveLength(HUNT.on);
    expect(kinds(s.h.on)).not.toContain(a!.k);
  });

  test('none she cannot do: no net, no gun, no planes, a first boat', () => {
    const s = sea(undefined, {}, []);
    for (let i = 0; i < 30; i++) {
      s.run(1);
      for (const h of s.h.on) expect(['turtle', 'dolphins', 'manta', 'seals', 'wrecks', 'chest', 'float', 'castaways']).toContain(h.k);
      if (s.h.on[0]) s.h.drop(s.h.on[0].n);
      s.run(HUNT.rest + 1);
    }
  });
});
