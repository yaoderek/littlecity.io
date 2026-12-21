// (Neighbours 09) Chapter 4's goal steps leave the Missions' first line when done: the Cannon once one stands, the mend
// after a raid once its ruins are mended; and a town's line, tapped, says how and points at her (the guide's `town`).
import { describe, expect, test } from 'vitest';
import { addLines } from '@/i18n';
import stepLines from '@/life/lights/towns/town-step.lines';
import { factsAt as at, firstStep, STEPS, type Facts } from './steps';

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
