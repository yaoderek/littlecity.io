// Home 06a5: a Discovery pays Blocks only until the town's first sale; the gold is not owed later.

import { describe, expect, test } from 'vitest';
import type { TownBuilder } from '@/scenario';
import { ENTRIES } from '@/guide/entries';
import saved from '../sea/fixtures/save-2026-12-13.json';
import { createEmpire, type Empire, type EmpireEvents } from '../../lights-api';
import { FIRST_DARK } from '../sky';
import { play, town } from '../testing';
import { BEFORE_GOLD, FIRE_NIGHT, PENCIL } from '../tuning';
import { prizeFor, prizeNow } from './discover';
import { HOME_BAG } from './ideas';
import { discoveryPays } from './rules';

const entry = (id: string) => ENTRIES.find((e) => e.id === id)!;
const SEEDS = [7, 1, 12];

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

/** A town in chapter 2 after its first night, with four people to work a Stall (no gold, nothing sold). */
function morning(seed: number): Empire {
  const base = createEmpire(seed, null, 0).snapshot() as unknown as { night: object } & Record<string, unknown>;
  return createEmpire(seed, { ...base, chapter: 2, people: 4, night: { ...base.night, first: 'done' } }, 0);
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

  for (const seed of SEEDS) {
    test(`seed ${seed}: before a Stall, between the Stall and its first sale, and after`, () => {
      const e = morning(seed);
      const w = watch(e);
      expect(discoveryPays(e, 10)).toEqual({ blocks: BEFORE_GOLD.prizeMax, gold: 0 }); // the first few, before gold
      // Before a Stall: Blocks only.
      const green = entry('kickabout-green');
      see(e, (b) => green.build(b));
      const before = w.found.length;
      expect(before).toBeGreaterThan(0);
      for (const f of w.found) expect(f.gold).toBe(0);
      // The Stall stands: gold is known, nothing is sold yet, and a Discovery still pays Blocks only.
      see(e, stallTown);
      expect(e.knows('gold')).toBe(true);
      const chapel = entry('chapel');
      see(e, stallTown, (b) => {
        stallTown(b);
        chapel.build(b);
      });
      const between = w.found.slice(before);
      expect(between.map((f) => f.entry)).toContain('chapel');
      for (const f of between) {
        expect(f.gold).toBe(0);
        expect(f.blocks).toBeGreaterThan(0);
      }
      expect(e.gold).toBe(0);
      expect(w.sold).toBe(0);
      expect(discoveryPays(e, 10)!.gold).toBe(0);
      // Played until the Stall's first sale: the gold that comes is the sale's alone (nothing owed is paid).
      let t = { play: 0, now: 0 };
      for (let i = 0; i < 60 && e.gold === 0; i++) t = play(e, 10, t);
      expect(e.gold, JSON.stringify({ people: e.people, homes: e.homes, rate: e.rate, p: e.producers() })).toBeGreaterThan(0);
      expect(e.gold).toBe(w.sold);
      expect(discoveryPays(e, 10)).toEqual(prizeFor(10));
      // After: a Discovery pays its gold as before.
      const goldBefore = e.gold;
      const hall = entry('town-hall');
      const n = w.found.length;
      see(e, (b) => {
        stallTown(b);
        hall.build(b);
      });
      const after = w.found.slice(n);
      expect(after.length).toBeGreaterThan(0);
      expect(after.every((f) => f.gold > 0)).toBe(true);
      expect(e.gold).toBe(goldBefore + after.reduce((a, f) => a + f.gold, 0));
      // The sale is marked in the save (so it stays sold when the gold is spent).
      expect((e.snapshot() as { content: Record<string, { sold?: boolean }> }).content[HOME_BAG]!.sold).toBe(true);
    });
  }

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

  test('the first spar’s barrel waits for the first sale too: Blocks while gold is known and nothing sold, gold once sold', () => {
    const at = (sold: boolean) => {
      const base = createEmpire(7, null, 0).snapshot() as unknown as Record<string, unknown>;
      const e = createEmpire(7, { ...base, content: { [HOME_BAG]: { once: ['gold'], sold } } }, 0);
      see(e, (b) => b.house(10, 10, { w: 2, d: 1 }));
      expect(e.knows('gold')).toBe(true);
      play(e, FIRST_DARK + 1);
      const gold = e.gold, blocks = e.blocks;
      expect(e.feedSpar()).toBe('barrel');
      return { gold: e.gold - gold, blocks: e.blocks - blocks };
    };
    expect(at(false)).toEqual({ gold: 0, blocks: BEFORE_GOLD.barrelBlocks });
    expect(at(true)).toEqual({ gold: FIRE_NIGHT.barrelGold, blocks: 0 });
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
