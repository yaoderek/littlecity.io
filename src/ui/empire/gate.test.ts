// The gate on edits as the interface uses it (design 6.1, 9.3), against the interface's own stand-in empire.

import { describe, expect, test } from 'vitest';
import { createGame, type Game } from '@/app/game';
import { key } from '@/core/grid';
import type { Edit } from '@/core/world';
import type { Refusal } from '@/empire/api';
import { flatTerrain } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { gatedGame, GATE_REFUSED, refusalLine } from './gate';
import { powerOfItem, stockOfItem } from './stock';
import { createFakeEmpire } from './testing/fake';

const terrain = flatTerrain(1);
function setup(opts: { blocks?: number; rank?: 0 | 1 | 2 | 3 } = {}): { game: Game; hand: Game; refusals: Refusal[]; fake: ReturnType<typeof createFakeEmpire> } {
  const game = createGame({ world: emptyWorld(1), terrain, resolve: { rules: [] } }, { show: () => {} });
  const fake = createFakeEmpire({ world: () => game.world, people: () => 0, rank: opts.rank ?? 0, coins: 100 });
  if (opts.blocks !== undefined) fake.state.owned.blocks = opts.blocks;
  const refusals: Refusal[] = [];
  return { game, fake, refusals, hand: gatedGame(game, fake.gate, (r) => refusals.push(r)) };
}
const house = (x: number, z: number): Edit => ({ type: 'placeBlock', cell: key(x, 1, z), kind: 'house', color: 0, from: null });

describe('which stock a tray button draws on', () => {
  test('the six Blocks pieces share one stock; every other piece is its own; tools have none', () => {
    for (const id of ['auto', 'house', 'tower', 'lighthouse', 'arch', 'dock']) expect(stockOfItem(id)).toBe('blocks');
    for (const id of ['stairs', 'windmill', 'marble', 'pillar', 'path', 'plaza', 'garden', 'field', 'fence', 'wall', 'stall', 'tree', 'fountain', 'cannon', 'flag']) expect(stockOfItem(id)).toBe(id);
    for (const id of ['change', 'paint', 'erase', 'raise', 'dig', 'level', 'torch', 'hand']) expect(stockOfItem(id)).toBeNull();
  });
  test('UFO and the Raid tool are not powers', () => {
    expect(powerOfItem('ufo')).toBeNull();
    expect(powerOfItem('raid')).toBeNull();
    expect(powerOfItem('bomb')).toBe('bomb');
  });
});

describe('the gated game', () => {
  test('places while stock is left, then refuses with the stock that ran out', () => {
    const { game, hand, refusals, fake } = setup({ blocks: 2 });
    expect(hand.edit(house(10, 10)).ok).toBe(true);
    expect(fake.gate.left('blocks')).toBe(1);
    expect(hand.edit(house(12, 10)).ok).toBe(true);
    const third = hand.edit(house(14, 10));
    expect(third).toEqual({ ok: false, reason: GATE_REFUSED });
    expect(refusals).toEqual([{ why: 'stock', stock: 'blocks' }]);
    expect(game.world.blocks.size).toBe(2);
  });

  test('erasing gives the piece back', () => {
    const { hand, fake } = setup({ blocks: 1 });
    hand.edit(house(10, 10));
    expect(fake.gate.left('blocks')).toBe(0);
    expect(hand.edit({ type: 'eraseBlock', cell: key(10, 1, 10) }).ok).toBe(true);
    expect(fake.gate.left('blocks')).toBe(1);
  });

  test('a run places as many as the stock allows and stops', () => {
    const { game, hand } = setup({ blocks: 3 });
    const placed = hand.editRun([house(10, 10), house(11, 10), house(12, 10), house(13, 10), house(14, 10)]);
    expect(placed).toBeGreaterThan(0);
    expect(game.world.blocks.size).toBe(3);
  });

  test('a piece that could not go there anyway is refused for that reason, not the gate’s', () => {
    const { hand, refusals } = setup({ blocks: 0 });
    // A dock goes on the water only; this island is all land.
    const dockOnLand: Edit = { type: 'placeBlock', cell: key(10, 1, 10), kind: 'dock', color: 0, from: null };
    const v = hand.edit(dockOnLand);
    expect(v.ok).toBe(false);
    expect(v.ok ? '' : v.reason).not.toBe(GATE_REFUSED);
    expect(refusals).toEqual([]);
  });

  test('all-or-nothing edits (a piece taking a tree’s place) are not done by halves', () => {
    const { game, hand, refusals } = setup({ blocks: 0 });
    game.edit({ type: 'placeBlock', cell: key(10, 1, 10), kind: 'tree', color: 0, from: null });
    const n = hand.editAll([{ type: 'eraseBlock', cell: key(10, 1, 10) }, house(10, 10)]);
    expect(n).toBe(0);
    expect(game.world.blocks.get(key(10, 1, 10))?.kind).toBe('tree');
    expect(refusals[0]).toEqual({ why: 'stock', stock: 'blocks' });
  });

  test('can() answers for the ghost: a placement with no stock is crossed out', () => {
    const { hand, game } = setup({ blocks: 0 });
    expect(game.can(house(10, 10)).ok).toBe(true);
    expect(hand.can(house(10, 10)).ok).toBe(false);
  });

  test('every refusal that is not about stock has one short line', () => {
    for (const why of ['channel', 'unsettled', 'no-ship', 'foreign', 'keep', 'rank'] as const) {
      const line = refusalLine({ why });
      expect(line.length).toBeGreaterThan(5);
      expect(line.length).toBeLessThan(48);
    }
  });
});
