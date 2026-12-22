// (Neighbours 09) Chapter 4's goal steps leave the Missions' first line when done: the Cannon once one stands, the mend
// after a raid once its ruins are mended; and a town's line, tapped, says how and points at her (the guide's `town`).
import { describe, expect, test } from 'vitest';
import { addLines } from '@/i18n';
import stepLines from '@/life/lights/towns/town-step.lines';
import { advance, factsAt as at, firstStep, STEPS, taughtBefore, type Facts, type Progress } from './steps';

/** A chapter 4 town: her boat mended at her dock, a yard and a ship launched, the helm taken. */
const factsAt = (o: Partial<Facts> = {}): Facts => at({ boat: { repaired: true, cost: 20, pier: true }, yards: 1, ships: 1, seen: new Set(['helm', 'sailed']), ...o });

addLines(stepLines.byLang);

describe("chapter 4's steps", () => {
  test('Set a Cannon: the first line till one stands', () => {
    expect(firstStep(STEPS, factsAt({ chapter: 4, goalDone: 1, cannons: 0 }))?.id).toBe('cannon');
    expect(firstStep(STEPS, factsAt({ chapter: 4, goalDone: 1, cannons: 1 }))?.id).not.toBe('cannon');
  });

  test('Mend what they burnt: the first line while a ruin of the raid stands, done once all are mended', () => {
    const seen = new Set(['raidBurnt', 'helm', 'sailed'] as const);
    expect(firstStep(STEPS, factsAt({ chapter: 5, seen, burnt: true }))?.id).toBe('mend');
    expect(firstStep(STEPS, factsAt({ chapter: 5, seen, burnt: false }))?.id).not.toBe('mend');
    expect(STEPS.find((s) => s.id === 'mend')!.done!(factsAt({ chapter: 5, seen, burnt: false }))).toBe(true);
  });

  test("a town's line tapped: how it is done, the hand on her banner, else the boat", () => {
    const town = STEPS.find((s) => s.id === 'town')!;
    const f = factsAt({ chapter: 4, town: { name: 'Haverstock', act: 'hail' } });
    expect(town.when(f)).toBe(false);
    expect(town.text(f)).toBe('Take the helm, sail to Haverstock’s pier and press E to hail her.');
    expect(town.point!(f)).toEqual([{ world: 'town' }, { world: 'boat' }]);
    expect(town.text(factsAt({ town: { name: 'Haverstock', act: 'join', gold: 800 } }))).toBe('Sail to Haverstock’s pier with 800 gold and press E to ask her to join.');
    expect(town.done!(factsAt({ town: null }))).toBe(true);
  });
});

// (Fighting 26b) "A trader is at your shore" stood on the note while the raiders were ashore.
test('while a raid is on only the raid speaks: between its lines the note is away, after it the trader comes back', () => {
  const p: Progress = { taught: new Set(taughtBefore(STEPS, 4)), showing: null, shownFor: 0 };
  const trader = factsAt({ chapter: 4, trader: true });
  expect(advance(STEPS, { ...trader, raid: true, raidSaid: 'Raiders!' }, p, 1).step?.id).toBe('raid');
  expect(advance(STEPS, { ...trader, raid: true, raidSaid: null }, p, 5).step).toBeNull();
  expect(advance(STEPS, { ...trader, raid: false, raidSaid: 'Burnt: 1 building.' }, p, 5).step?.id).toBe('raid');
  expect(advance(STEPS, trader, p, 5).step?.id).toBe('trader');
});
