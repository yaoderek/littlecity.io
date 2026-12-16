// (Slice 04b) The start's two prepared scenes, opened as the address opens them (`readyBoot`): the guide's memory
// they write comes through the door, the empire is where the step wants it, and the guide says that step.
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { advance, factsAt, progressFrom, STEPS } from '@/ui/lights/guide/steps';
import { readyBoot } from '../../lights-ready';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;
const open = (ready: string) => {
  const say: string[] = [];
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${ready}`), NOW, say);
  expect(say).toEqual([]);
  return JSON.parse(JSON.stringify(boot.state)) as { empire: { chapter: number; gold: number; boatRepaired?: boolean }; guide: unknown };
};
const stall = { price: 60, blocks: 2, held: 0, built: 0, earning: 0 };
/** The step the guide says on these facts, from the scene's memory. */
const said = (state: ReturnType<typeof open>, over: Parameters<typeof factsAt>[0]): string | null => {
  const p = progressFrom(state.guide, false, state.empire.chapter).progress;
  const f = factsAt({ chapter: state.empire.chapter, gold: state.empire.gold, inHand: null, stall, houses: 2, boat: { repaired: false, cost: 150 }, taught: p.taught, ...over });
  let id: string | null = null;
  for (let i = 0; i < 6; i++) id = advance(STEPS, f, p, 1).step?.id ?? null;
  return id;
};

describe('the start in Derek’s order: its scenes', () => {
  test('almanac-step: chapter 2, two houses, no gold; the note asks for the Almanac', () => {
    const s = open('almanac-step');
    expect(s.empire.chapter).toBe(2);
    expect(s.empire.gold).toBe(0);
    expect(said(s, {})).toBe('almanac');
  });

  test('mend-mission: the mend asked, no gold, no stall; the note asks for a stall anywhere', () => {
    const s = open('mend-mission');
    expect(s.empire.chapter).toBe(2);
    expect(s.empire.gold).toBe(0);
    expect(s.empire.boatRepaired ?? false).toBe(false);
    expect(said(s, {})).toBe('stall');
  });
});
