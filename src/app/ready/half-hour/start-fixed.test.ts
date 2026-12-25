// (Slice 04f) The start fixed, its scenes opened as the address opens them (`readyBoot`): the orchard told plainly, the
// yard's house on seed 12 too, and a dock taken up that never blocks (her boat still hers, afloat; Set sail next).
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { advance, factsAt, progressFrom, STEPS } from '@/ui/lights/guide/steps';
import { readyBoot } from '../../lights-ready';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;
type Saved = { empire: { chapter: number; gold: number; boatRepaired?: boolean }; guide: unknown; voyage?: { boat?: { x: number; z: number } } };
const open = (ready: string, seed?: number) => {
  const say: string[] = [];
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${ready}${seed === undefined ? '' : `&seed=${seed}`}`), NOW, say);
  expect(say).toEqual([]);
  return { boot, s: JSON.parse(JSON.stringify(boot.state)) as Saved };
};
const said = (state: Saved, over: Parameters<typeof factsAt>[0]): string | null => {
  const p = progressFrom(state.guide, false, state.empire.chapter).progress;
  const f = factsAt({ chapter: state.empire.chapter, gold: state.empire.gold, inHand: null, houses: 2, taught: p.taught, ...over });
  let id: string | null = null;
  for (let i = 0; i < 6; i++) id = advance(STEPS, f, p, 1).step?.id ?? null;
  return id;
};
const dockOf = (boot: ReturnType<typeof readyBoot>): number => [...boot.world.blocks.values()].filter((b) => b.kind === 'dock').length;

describe('(Slice 04f) the start fixed: its scenes', () => {
  test('stall-empty: the orchard asked for (not the Almanac), told one square apart', () => {
    const { s } = open('stall-empty');
    expect(said(s, { stall: { price: 60, blocks: 1, held: 0, built: 1, earning: 0 }, boat: { repaired: false, cost: 150 } })).toBe('stall-empty');
  });

  test('fell-tree: the felling asked for (past the bread chain), chopped with the axe by a left-click', () => {
    const { s } = open('fell-tree');
    expect(said(s, { stall: { price: 60, blocks: 1, held: 0, built: 1, earning: 1 }, orchards: 1, blocks: 2, sailTo: 'wreck', boat: { repaired: true, cost: 150 } })).toBe('fell');
  });

  for (const seed of [7, 12])
    test(`dock-gone, seed ${seed}: her dock taken up, her boat mended and still hers; the next step is Set sail, then the yard`, { timeout: 120_000 }, () => {
      const { boot, s } = open('dock-gone', seed);
      expect(s.empire.boatRepaired).toBe(true);
      expect(s.empire.chapter).toBeGreaterThanOrEqual(3);
      expect(dockOf(boot)).toBeGreaterThan(0);
      const boat = { repaired: true, cost: 150, pier: false };
      expect(said(s, { boat })).toBe('set-sail');
      // No dock asked for, ever; sailed out and home with something: the shipyard.
      expect(said(s, { boat, seen: new Set(['sailed', 'brought', 'almanac-more', 'felled'] as const), yard: { part: 'slip', short: 0 } })).toBe('yard-part');
    });

  test('yard-grow opens on seed 12 too (a place for the slip and its small house)', { timeout: 120_000 }, () => {
    const { s } = open('yard-grow', 12);
    expect(s.empire.chapter).toBeGreaterThanOrEqual(3);
  });
});
