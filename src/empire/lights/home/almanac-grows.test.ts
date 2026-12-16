// (Slice 04d) The Almanac's tries scale with her economy: small buildings of kinds she has first, new kinds one at a
// time, bigger buildings as she finds more and can spend more (Derek, 2026-12-16: "There should be a clear
// progression … This should scale with your economy").

import { describe, expect, test } from 'vitest';
import { COLLECTION } from '@/guide/collection';
import { createEmpire } from '../../lights-api';
import { capOf, recipeOf, suggest, workOf } from './discover';

const entry = (id: string) => COLLECTION.find((e) => e.id === id)!;
const work = (id: string): number => workOf(recipeOf(entry(id)));
/** The bar at the start: House and Dock, the Tree; the Almanac's kinds not yet. */
const START_BAR = new Set(['house', 'dock', 'tree', 'auto', 'windmill', 'stall', 'lighthouse']);
const isNew = (k: string): boolean => !START_BAR.has(k);
const stallOnly = (p: string): boolean => p === 'stall';

describe('the Almanac grows with her town', () => {
  test('at the start: small things (two to four Blocks of work), no Plinth, Country lane or Market cross', () => {
    const ids = suggest(new Set(), 3, stallOnly, 3, undefined, true, { budget: 3, made: 0, isNew });
    expect(ids.length).toBe(3);
    for (const id of ids) expect(work(id)).toBeLessThanOrEqual(capOf({ budget: 3, made: 0 }));
    expect(ids).not.toContain('plinth');
    expect(ids).not.toContain('country-lane');
    expect(ids).not.toContain('market-cross');
    // At most one of the three brings a new kind, and only one.
    const fresh = ids.map((id) => recipeOf(entry(id)).kinds.filter(isNew).length);
    expect(fresh.filter((n) => n > 0).length).toBeLessThanOrEqual(1);
    for (const n of fresh) expect(n).toBeLessThanOrEqual(1);
  });

  test('bigger buildings come as she finds more and can spend more', () => {
    expect(capOf({ budget: 3, made: 0 })).toBeLessThan(work('country-lane'));
    expect(capOf({ budget: 10, made: 3 })).toBeGreaterThanOrEqual(work('country-lane'));
    expect(capOf({ budget: 20, made: 6 })).toBeGreaterThanOrEqual(work('market-cross'));
    // The small ones found, the next are bigger, and never past what the town can take on.
    const small = new Set(COLLECTION.filter((e) => work(e.id) <= 4).map((e) => e.id));
    const later = suggest(small, 20, stallOnly, 3, undefined, true, { budget: 20, made: small.size, isNew: () => false });
    for (const id of later) expect(work(id)).toBeGreaterThan(4);
    const early = suggest(small, 2, stallOnly, 3, undefined, true, { budget: 2, made: 1, isNew: () => false });
    for (const id of early) expect(work(id)).toBeLessThanOrEqual(Math.max(capOf({ budget: 2, made: 1 }), ...early.map(work)));
  });

  test("the empire's own suggestions at the start keep to the small ones", () => {
    const e = createEmpire(7, null, 0);
    const ids = e.suggestions({ isNew }).map((s) => s.entry);
    expect(ids.length).toBe(3);
    for (const id of ids) expect(work(id)).toBeLessThanOrEqual(6);
  });
});
