// (Home 36) What the guide says by itself, and when it falls silent.
import { describe, expect, test } from 'vitest';
import { addLines } from '@/i18n';
import orchard from './orchard.lines';
import start from './start.lines';
import { advance, factsAt, missionStep, speaksOf, STEPS, type Facts, type Progress } from './steps';
import { missionOver, openStops } from './todo';

for (const l of [start, orchard]) addLines(l.byLang);

const stall = { price: 0, blocks: 1, held: 0, built: 0, earning: 0 };
/** The start, as a player has it, one thing done after another. */
const START: [string | null, Partial<Facts>][] = [
  ['roof', { claimed: false }],
  ['house-2', { chapter: 2, goalDone: 0, houses: 1, stall }],
  ['fell', { houses: 2 }],
  ['claim', { seen: new Set(['felled']) }],
  ['stall', { claimed: true }],
  ['stall-empty', { stall: { ...stall, built: 1 } }],
  ['house-near', { orchards: 1, blocks: 1, stall: { ...stall, built: 1, earning: 1 }, helps: { sells: false, gain: 0.02, works: null } }],
  // (Home 47: her first block works alone asks nothing by itself.)
  [null, { helps: { sells: true, gain: 0, works: { name: 'Sawpit', gain: 0.1 } } }],
  ['boat-mend', { chapter: 3, gold: 30 }],
  ['set-sail', { boat: { repaired: true, cost: 20 } }],
  [null, { seen: new Set(['felled', 'sailed', 'brought', 'helm']), sailTo: 'wreck' }],
  [null, { yards: 1, ships: 1 }],
  [null, { chapter: 4, trader: true }],
  [null, { chapter: 5 }],
];

describe('the guide', () => {
  test('two houses, a tree, new ground, a stall, an orchard, a house near it, her boat to mend; then not a word by itself, only the hand on her mended boat', () => {
    const p: Progress = { taught: new Set(), showing: null, shownFor: 0 };
    let f = factsAt();
    const lines = new Set<string>();
    for (const [id, more] of START) {
      f = { ...f, ...more, taught: p.taught };
      let said = null;
      for (let i = 0; i < 12; i++) {
        said = advance(STEPS, f, p, 1, { speaks: speaksOf }).step;
        if (said && !said.hand) lines.add(said.text(f));
      }
      expect(said?.id ?? null).toBe(id);
    }
    expect(lines.size).toBeLessThanOrEqual(9);
    for (const l of lines) expect(l.split(/\s+/).length, l).toBeLessThan(12);
  });

  test('gold to spare and the start left undone: her boat is asked for, and nothing else till she has sailed', () => {
    const rich = { chapter: 2, houses: 2, gold: 840, claimed: true, seen: new Set<never>(['felled' as never]), stall: { ...stall, built: 1 } };
    const says = (f: Facts): string | null => advance(STEPS, f, { taught: new Set(['roof', 'house-2', 'fell', 'claim', 'stall']), showing: null, shownFor: 0 }, 1, { speaks: speaksOf }).step?.id ?? null;
    expect(says(factsAt(rich))).toBe('boat-mend');
    expect(says(factsAt({ ...rich, gold: 0, boat: { repaired: true, cost: 25 } }))).toBe('set-sail');
  });

  test('a danger still speaks', () => {
    const p: Progress = { taught: new Set(), showing: null, shownFor: 0 };
    expect(advance(STEPS, factsAt({ chapter: 5, raid: true, raidSaid: 'Raiders!' }), p, 1, { speaks: speaksOf }).step?.id).toBe('raid');
  });

  test('in the guided part the Missions hold the one thing asked; after it, the mend, and she is told nothing', () => {
    const two = factsAt({ chapter: 2, houses: 2, stall, claimed: false });
    expect(openStops(two).guided).toBe('fell');
    const quiet = factsAt({ chapter: 2, houses: 3, claimed: true, orchards: 1, stall: { ...stall, built: 1, earning: 1 }, seen: new Set(['felled']) });
    expect(openStops(quiet)).toMatchObject({ guided: null, stops: [{ id: 'mend' }] });
  });

  test('a mission clicked says its step; done, it is over and the next only a line', () => {
    const f = factsAt({ chapter: 3, houses: 2, orchards: 1, gold: 30, stall: { ...stall, built: 1, earning: 1 }, seen: new Set(['felled']) });
    expect(missionStep(STEPS, ['boat-mend'], f)?.id).toBe('boat-mend');
    expect(missionOver(f, 'mend')).toBe(false);
    const mended = { ...f, boat: { repaired: true, cost: 20 } };
    expect(missionOver(mended, 'mend')).toBe(true);
    expect(openStops(mended).stops[0]!.id).toBe('set-sail');
  });
});
