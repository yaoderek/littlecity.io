// Home 06a5: a Discovery pays Blocks only until the town's first sale; the gold is not owed later.

import { describe, expect, test } from 'vitest';
import type { TownBuilder } from '@/scenario';
import { ENTRIES } from '@/guide/entries';
import saved from '../sea/fixtures/save-2026-12-13.json';
import { createEmpire, type Empire, type EmpireEvents } from '../../lights-api';
import { town } from '../testing';
import { BEFORE_GOLD, PENCIL } from '../tuning';
import { prizeFor, prizeNow } from './discover';
import { HOME_BAG } from './ideas';
import { discoveryPays } from './rules';

const entry = (id: string) => ENTRIES.find((e) => e.id === id)!;

/** A house and a Stall beside it (no plaza: the Stall's own counter). */
const stallTown = (b: TownBuilder) => {
  b.house(10, 10, { w: 2, d: 2 });
  b.put('stall', 20, 10);
};

/** Looks at an empty clearing, then at each town in turn (each the whole town as it now stands; a Discovery made stays made). */
function see(e: Empire, ...builds: ((b: TownBuilder) => void)[]): void {
  const empty = town(() => {});
  e.see(empty.world, empty.shape, empty.dressing, null);
  for (const build of builds) {
    const t = town(build);
    e.see(t.world, t.shape, t.dressing, null);
  }
}

function watch(e: Empire): { found: EmpireEvents['discovered'][]; sold: number } {
  const w = { found: [] as EmpireEvents['discovered'][], sold: 0 };
  e.on('discovered', (p) => w.found.push(p));
  e.on('earned', (p) => {
    if (p.why !== 'discovery') w.sold += p.gold;
  });
  return w;
}

describe('a Discovery pays Blocks only until the first sale (Home 06a5)', () => {
  test('one place: prizeNow pays gold only once gold is known and the town has sold', () => {
    const p = prizeFor(10);
    expect(p.gold).toBeGreaterThan(0);
    expect(prizeNow(10, { knowsGold: true, sold: true, made: 5 })).toEqual(p);
    expect(prizeNow(10, { knowsGold: true, sold: false, made: 5 })).toEqual({ blocks: p.blocks, gold: 0 });
    expect(prizeNow(10, { knowsGold: false, sold: false, made: 5 })).toEqual({ blocks: p.blocks, gold: 0 });
    const first = prizeNow(30, { knowsGold: false, sold: false, made: 0 });
    expect(first.gold).toBe(0);
    expect(first.blocks).toBeLessThanOrEqual(BEFORE_GOLD.prizeMax);
    expect(prizeNow(10, { knowsGold: true, sold: true, made: 5 }, true)).toEqual({ blocks: Math.ceil(p.blocks * PENCIL.bonus), gold: Math.ceil(p.gold * PENCIL.bonus) });
    expect(prizeNow(10, { knowsGold: true, sold: false, made: 5 }, true)).toEqual({ blocks: Math.ceil(p.blocks * PENCIL.bonus), gold: 0 });
  });

  // (Slice 04) The seeds' Stall-before-and-after walk is cut: a Stall alone now sells nothing (it needs a good).

  test('a save with a Stall standing and no sale yet loads and keeps the new rule; once sold it stays sold', () => {
    const e = createEmpire(7, null, 0);
    see(e, stallTown);
    expect(e.knows('gold')).toBe(true);
    const again = createEmpire(7, e.snapshot(), 0);
    const w = watch(again);
    const chapel = entry('chapel');
    see(again, (b) => {
      stallTown(b);
      chapel.build(b);
    });
    expect(w.found.some((f) => f.entry === 'chapel')).toBe(true);
    for (const f of w.found) expect(f.gold).toBe(0);
    // A save marked sold with its gold spent still pays gold.
    const base = again.snapshot() as unknown as Record<string, unknown>;
    const spent = createEmpire(7, { ...base, gold: 0, content: { [HOME_BAG]: { once: ['gold'], sold: true } } }, 0);
    expect(discoveryPays(spent, 10)).toEqual(prizeFor(10));
  });


  test('a save made before this change loads: one holding gold has sold, one with a Stall and no gold has not', () => {
    const old = createEmpire(1, saved, 0);
    expect(old.gold).toBe(saved.gold);
    expect(discoveryPays(old, 10)).toEqual(prizeFor(10));
    const base = createEmpire(1, null, 0).snapshot() as unknown as Record<string, unknown>;
    const fresh = createEmpire(1, { ...base, content: undefined, chapter: 2, gold: 0, people: 4, night: { first: 'done' } }, 0);
    see(fresh, stallTown);
    expect(fresh.knows('gold')).toBe(true);
    expect(discoveryPays(fresh, 10)!.gold).toBe(0);
    // A bag that is not an object, or has no `once`, never throws.
    for (const bag of [null, 3, 'x', { stock: {} }]) {
      const odd = createEmpire(1, { ...base, content: { [HOME_BAG]: bag } }, 0);
      expect(() => discoveryPays(odd, 10)).not.toThrow();
    }
  });
});
