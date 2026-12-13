// Ideas and Blocks before gold (Home 02): what the town knows, each a fact of the save; no gold until gold is known.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { Edit } from '@/core/world';
import { ENTRIES } from '@/guide/entries';
import saved from '../sea/fixtures/save-2026-12-13.json';
import { createEmpire, type EmpireEvents, IDEAS } from '../../lights-api';
import { FIRST_DAWN, FIRST_DARK } from '../sky';
import { knowingGold, orchardTown, play, played, town } from '../testing';
import { BEFORE_GOLD, FIRST_DUSK, RIPEN, SPECIAL, WRECK_BLOCKS } from '../tuning';
import type { Ctx } from '../shared/context';
import { newState } from '../shared/state';
import { HOME_BAG, ideasOf } from './ideas';
import { skyFromDawn } from './rules';

const entry = (id: string) => ENTRIES.find((e) => e.id === id)!;

describe('ideas', () => {
  test('a new Empire knows none of them', () => {
    const e = createEmpire(1, null, 0);
    for (const idea of IDEAS) expect(e.knows(idea)).toBe(false);
  });

  test('a home standing is the roof; more than two people are people; a spar fed is the fire', () => {
    const e = createEmpire(1, null, 0);
    played((b) => b.house(10, 10, { w: 4, d: 2 }), e);
    expect(e.knows('roof')).toBe(true);
    expect(e.knows('people')).toBe(false);
    const t = play(e, 120);
    expect(e.people).toBeGreaterThan(2);
    expect(e.knows('people')).toBe(true);
    expect(e.knows('fire')).toBe(false);
    play(e, FIRST_DARK + 1 - t.play, t);
    e.feedSpar();
    expect(e.knows('fire')).toBe(true);
  });

  test('a Discovery made is the shape', () => {
    const e = createEmpire(1, null, 0);
    played((b) => entry('kickabout-green').build(b), e, entry('kickabout-green').seed);
    expect(e.knows('shape')).toBe(true);
  });

  test('the almanac, apples eaten and a wish answered are taught by the shell once, and kept in the save', () => {
    const e = createEmpire(1, null, 0);
    for (const idea of ['almanac', 'orchard', 'wish'] as const) {
      expect(e.knows(idea)).toBe(false);
      e.teach(idea);
      expect(e.knows(idea)).toBe(true);
    }
    // The facts are not taught: gold is known by gold.
    e.teach('gold');
    expect(e.knows('gold')).toBe(false);
    const again = createEmpire(1, e.snapshot(), 0);
    for (const idea of ['almanac', 'orchard', 'wish'] as const) expect(again.knows(idea)).toBe(true);
    expect(again.knows('gold')).toBe(false);
  });

  test('a seller standing is gold, and stays known; a Block bought is buying', () => {
    const e = createEmpire(1, null, 0);
    const empty = town(() => {});
    e.see(empty.world, empty.shape, empty.dressing, null);
    const t = town((b) => {
      b.house(10, 10, { w: 2, d: 2 });
      b.put('stall', 20, 10);
    });
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.knows('gold')).toBe(true);
    e.see(empty.world, empty.shape, empty.dressing, null);
    expect(e.knows('gold')).toBe(true);
    expect(e.knows('buying')).toBe(false);
    for (let i = 0; i < 40 && e.gold < e.blockPrice(1); i++) e.jobPaid('fishing', 1, key(5, 1, 5));
    expect(e.buyBlocks(1)).toBe(true);
    expect(e.knows('buying')).toBe(true);
  });

  test('a loaf carried to where it is sold or eaten is the chain, and stays known', () => {
    const s = newState(1, 0);
    const ctx = { s, homes: 0, found: [], links: [] as { good: string; share: number }[], flags: 0, homeTownsAt: [] } as unknown as Ctx;
    const ideas = ideasOf(ctx);
    expect(ideas.knows('chain')).toBe(false);
    ctx.links = [{ good: 'loaves', share: 0.5 }] as unknown as Ctx['links'];
    ideas.notice();
    ctx.links = [];
    expect(ideas.knows('chain')).toBe(true);
    expect(s.content[HOME_BAG]).toEqual({ once: ['chain'] });
  });

  test('the Flag planted is the flag', () => {
    const e = createEmpire(1, null, 0);
    played((b) => b.put('flag', 18, 10), e);
    expect(e.knows('flag')).toBe(true);
  });

  test('an old save knows what its numbers show, and opens as it was', () => {
    const e = createEmpire(1, saved, 0);
    expect(e.gold).toBe(saved.gold);
    expect(e.chapter).toBe(saved.chapter);
    for (const idea of ['gold', 'almanac', 'fire'] as const) expect(e.knows(idea)).toBe(true);
    expect(e.knows('wish')).toBe(false);
    // An old save with no gold but a stall standing knows gold, and its stall earns.
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const old = createEmpire(1, { ...base, content: undefined, chapter: 2, gold: 0, people: 4, night: { first: 'done' } }, 0);
    played((b) => {
      b.house(10, 10, { w: 2, d: 2 });
      b.put('stall', 20, 10);
    }, old);
    play(old, 20);
    expect(old.knows('gold')).toBe(true);
    expect(old.rate).toBeGreaterThan(0);
  });
});

describe('blocks before gold', () => {
  test('a new Empire starts with 6 Blocks and no gold, at dawn; its first dusk comes no sooner than 240 s of play', () => {
    const e = createEmpire(1, null, 0);
    expect(e.blocks).toBe(WRECK_BLOCKS);
    expect(WRECK_BLOCKS).toBe(6);
    expect(e.gold).toBe(0);
    expect(e.firstDusk).toBe(FIRST_DUSK);
    expect(e.firstDusk).toBeGreaterThanOrEqual(240);
    expect(skyFromDawn(0).part).toBe('dawn');
    for (let t = 0; t < FIRST_DUSK; t += 5) expect(['dawn', 'day']).toContain(skyFromDawn(t).part);
    expect(skyFromDawn(FIRST_DUSK + 0.5).part).toBe('dusk');
  });

  test('nothing pays gold: a staffed orchard earns no rate, its crop no gold, the barrel a Block', () => {
    const e = createEmpire(1, null, 0);
    e.setFire(24, 24);
    played(orchardTown, e);
    const t = play(e, RIPEN + 30);
    expect(e.producers().some((p) => p.kind === 'orchard' && p.staffed)).toBe(true);
    expect(e.rate).toBe(0);
    expect(e.gold).toBe(0);
    const g = e.gather(e.ripe()[0]!.key, 'tap')!;
    e.carried(g.id, g.stops.length - 1);
    expect(e.gold).toBe(0);
    play(e, FIRST_DARK + 1 - t.play, t);
    const blocks = e.blocks;
    expect(e.feedSpar()).toBe('barrel');
    expect(e.gold).toBe(0);
    expect(e.blocks).toBe(blocks + BEFORE_GOLD.barrelBlocks);
  });

  test('a Discovery pays Blocks only, 2 to 4 for the first three', () => {
    for (const id of ['kickabout-green', 'orchard', 'chapel', 'town-hall']) {
      const e = createEmpire(1, null, 0);
      const found: EmpireEvents['discovered'][] = [];
      e.on('discovered', (p) => found.push(p));
      played((b) => entry(id).build(b), e, entry(id).seed);
      expect(found.length).toBeGreaterThan(0);
      for (const f of found.slice(0, 3)) {
        expect(f.gold).toBe(0);
        expect(f.blocks).toBeGreaterThanOrEqual(BEFORE_GOLD.prizeMin);
        expect(f.blocks).toBeLessThanOrEqual(BEFORE_GOLD.prizeMax);
      }
      expect(e.gold).toBe(0);
    }
  });

  test('Blocks cannot be bought before gold; the first Stall costs 4 Blocks; the next costs gold', () => {
    const e = createEmpire(1, null, 0);
    played((b) => b.house(10, 10, { w: 2, d: 1 }), e);
    play(e, FIRST_DAWN + 1);
    expect(e.chapter).toBe(2);
    expect(e.buyBlocks(1)).toBe(false);
    expect(e.blocks).toBeGreaterThanOrEqual(BEFORE_GOLD.stallBlocks);
    expect(e.priceInBlocks('stall')).toBe(BEFORE_GOLD.stallBlocks);
    const blocks = e.blocks;
    expect(e.buySpecial('stall')).toBe(true);
    expect(e.blocks).toBe(blocks - BEFORE_GOLD.stallBlocks);
    expect(e.gold).toBe(0);
    expect(e.specials().find((s) => s.piece === 'stall')!.held).toBe(1);
    expect(e.priceInBlocks('stall')).toBeNull();
    expect(e.buySpecial('stall')).toBe(false); // the next is gold's
    const stall: Edit = { type: 'placeBlock', cell: key(20, 1, 20), kind: 'stall', color: 0, from: null };
    expect(e.allows([stall]).ok).toBe(true);
  });

  test('once gold is known, gold is paid as before', () => {
    const e = knowingGold();
    played(orchardTown, e);
    play(e, 30);
    expect(e.rate).toBeGreaterThan(0);
    expect(SPECIAL.stall.price).toBeGreaterThan(0);
  });
});
