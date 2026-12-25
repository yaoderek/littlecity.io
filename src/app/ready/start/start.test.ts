// (Slice 04b) The start's two prepared scenes, opened as the address opens them (`readyBoot`): the guide's memory
// they write comes through the door, the empire is where the step wants it, and the guide says that step.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { advance, factsAt, progressFrom, STEPS } from '@/ui/lights/guide/steps';
import { readyBoot } from '../../lights-ready';

// (The content's rules, as the page's boot loads them before a scene is made.)
beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;
const open = (ready: string) => {
  const say: string[] = [];
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${ready}`), NOW, say);
  expect(say).toEqual([]);
  return JSON.parse(JSON.stringify(boot.state)) as { empire: { chapter: number; gold: number; boatRepaired?: boolean; content?: Record<string, unknown> }; guide: unknown };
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

  test('(Slice 04c) orchard-sold: the orchard sells, some gold, the boat not mended; the note is the mend (Home 32)', () => {
    const s = open('orchard-sold');
    expect(s.empire.gold).toBeGreaterThan(0);
    expect(s.empire.gold).toBeLessThan(150);
    expect(s.empire.boatRepaired ?? false).toBe(false);
    expect(said(s, { stall: { ...stall, built: 1, earning: 1 }, orchards: 1 })).toBe('boat-mend');
  });

  test('(Slice 04c) fell-tree: mended and home from her first sail, two Blocks; the note asks her to fell a tree', () => {
    const s = open('fell-tree');
    expect(s.empire.boatRepaired).toBe(true);
    expect(said(s, { stall: { ...stall, built: 1, earning: 1 }, orchards: 1, blocks: 2, sailTo: 'wreck', boat: { repaired: true, cost: 150 } })).toBe('fell');
  });

  test('(Slice 04c) a new empire starts its bar with House and Dock: no block kind the Almanac has not shown', () => {
    const s = open('almanac-step');
    const bag = s.empire.content?.['block-kinds'] as { kinds?: unknown } | undefined;
    expect(bag?.kinds).toEqual([]);
  });
});

