// The squads' slot (Fighting 09a): every kind found by file name, `spears` first and as it always was; old saves
// with a squad trained and one training load and mean the same.

import { describe, expect, test } from 'vitest';
import { createEmpire, type EmpireEvents } from '@/empire/lights-api';
import { play } from '@/empire/lights/testing';
import { SQUAD } from '@/empire/lights/tuning';
import { firstSquad, kindsOf, SQUADS, SQUADS_BAG } from './squads';
import { withBarracks } from './testing';

describe('the squads, found by file name', () => {
  test('spears is the first kind, its numbers what a squad always was', () => {
    expect(SQUADS.map((q) => q.name)).toContain('spears');
    expect(firstSquad().name).toBe('spears');
    expect(firstSquad()).toMatchObject({ price: SQUAD.price, people: SQUAD.people, seconds: SQUAD.minutes * 60, home: 'barracks', ashore: { men: 8 } });
    expect(kindsOf()[0]).toEqual({ name: 'spears', price: 2000, people: 8, seconds: 120 });
  });

  test('every kind priced and named in its own folder', () => {
    for (const q of SQUADS) expect(q.price).toBeGreaterThan(0);
    expect(new Set(SQUADS.map((q) => q.name)).size).toBe(SQUADS.length);
  });
});

describe('an old save', () => {
  /** A save as one was made before the slot: one squad trained, one 30 s into its training (no squads bag). */
  function oldSave() {
    const { e, at } = withBarracks(SQUAD.price * 2 + 500);
    const [b] = e.barracks();
    expect(e.train(b!.key)).toBe(true);
    let t = play(e, 125, at);
    expect(e.squads()[0]!.state).toBe('ready');
    expect(e.train(b!.key)).toBe(true);
    t = play(e, 30, t);
    const snap = structuredClone(e.snapshot()) as Record<string, unknown>;
    const content = { ...(snap.content as Record<string, unknown>) };
    delete content[SQUADS_BAG];
    return { snap: { ...snap, content }, e, t };
  }

  test('loads with a squad trained and one training: the same squads, the same barracks, the same 120 s', () => {
    const { snap, e: before } = oldSave();
    expect((snap.content as Record<string, unknown>)[SQUADS_BAG]).toBeUndefined();
    const { e } = withBarracks(0, [], snap);
    expect(e.squads()).toEqual(before.squads());
    expect(e.barracks()).toEqual(before.barracks());
    expect(e.barracks()[0]!.training!.progress).toBeCloseTo(30 / 120, 5);
    const trained: EmpireEvents['trained'][] = [];
    e.on('trained', (p) => trained.push(p));
    // The clock runs on: 89 s more and it is not yet ready, 91 s and it is (120 s in all).
    const t = play(e, 89, { play: 0, now: ((snap as Record<string, unknown>).now as number) ?? 0 });
    expect(trained).toEqual([]);
    play(e, 2, t);
    expect(trained).toHaveLength(1);
    expect(e.squads().map((q) => q.state)).toEqual(['ready', 'ready']);
    // Training only the first kind writes no bag: saved again, it is the save it was.
    expect((e.snapshot() as { content: Record<string, unknown> }).content[SQUADS_BAG]).toBeUndefined();
  });

  test('a save with no squads loads as before', () => {
    const e = createEmpire(1, createEmpire(1, null, 0).snapshot(), 0);
    expect(e.squads()).toEqual([]);
  });
});
