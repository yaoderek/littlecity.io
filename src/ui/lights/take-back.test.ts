// (Home 40) Whatever she takes back, she gets back: each kind by a click and by an undo, and never more than it cost.
import { describe, expect, test } from 'vitest';
import { createGame, type Game } from '@/app/game';
import { key, type CellKey, type Dir4 } from '@/core/grid';
import type { PlacedKind } from '@/core/kinds';
import { isWhole, onWater, wholeCells } from '@/core/whole';
import type { Edit } from '@/core/world';
import { createEmpire, SPECIAL_PIECES, type Empire, type SpecialPiece } from '@/empire/lights-api';
import { town } from '@/empire/lights/testing';
import type { TownBuilder } from '@/scenario/builder';
import { lightsGame } from './gate';
import { standingOf, standingUnder } from './take-back';

/** Her town on `ground` (the world's own pieces), played through the gate as the hand does. */
function hers(o: { owned?: Partial<Record<SpecialPiece, number>>; blocks?: number; ground?: (b: TownBuilder) => void } = {}) {
  const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
  const t = town(o.ground ?? (() => {}));
  const e: Empire = createEmpire(1, { ...base, chapter: 5, gold: 0, baseSeq: t.world.nextSeq, blocksIn: o.blocks ?? 0, owned: o.owned ?? {} }, 0);
  const plain: Game = createGame({ world: t.world, terrain: t.terrain }, { show: () => {} });
  const look = (): void => {
    let d = plain.poll();
    for (let i = 0; !d && i < 200; i++) d = plain.poll();
    e.see(plain.world, plain.shape, d?.dressing ?? t.dressing, null);
  };
  look();
  const game = lightsGame(plain, () => e, () => {}, () => null, look);
  const held = (p: SpecialPiece): number => e.specials().find((s) => s.piece === p)?.held ?? 0;
  const take = (cell: CellKey): void => {
    const s = standingOf(game.world, e.pieces!(game.world)).find((x) => x.cells.includes(cell))!;
    expect(game.editAll(s.cells.map((c) => ({ type: 'eraseBlock', cell: c })))).toBeGreaterThan(0);
    look();
  };
  return { e, game, look, held, take };
}
const put = (kind: PlacedKind, x: number, z: number, y = 1): Edit => ({ type: 'placeBlock', cell: key(x, y, z), kind, color: 'auto', from: null });
const whole = (kind: PlacedKind, x: number, z: number): Edit[] =>
  isWhole(kind) ? wholeCells(kind, key(x, 1, z), 0 as Dir4)!.map((cell, part) => ({ type: 'placeBlock', cell, kind, color: part, rot: 0 as Dir4, from: null })) : [put(kind, x, z)];

describe('what she takes back comes back', () => {
  test('every special building that stands on land: by a click, by an undo, and set down again', () => {
    for (const kind of SPECIAL_PIECES.filter((p) => !onWater(p) && p !== 'boatyard')) {
      const { game, look, held, take } = hers({ owned: { [kind]: 1 } });
      expect(game.editAll(whole(kind, 20, 20)), kind).toBeGreaterThan(0);
      look();
      expect(held(kind), kind).toBe(0);
      expect(game.undo(), kind).toBe(true);
      look();
      expect(held(kind), `${kind}, undone`).toBe(1);
      expect(game.redo(), kind).toBe(true);
      look();
      take(whole(kind, 20, 20).map((x) => (x as { cell: CellKey }).cell).at(-1)!);
      expect(held(kind), `${kind}, taken back`).toBe(1);
      expect(game.editAll(whole(kind, 30, 20)), `${kind}, again`).toBeGreaterThan(0);
      look();
      expect(held(kind), kind).toBe(0);
    }
  });

  test('a Lighthouse of three storeys comes back whole', () => {
    const { game, look, held, take } = hers({ owned: { lighthouse: 3 } });
    for (const y of [1, 2, 3]) expect(game.edit(put('lighthouse', 20, 20, y)).ok).toBe(true);
    look();
    take(key(20, 2, 20));
    expect(held('lighthouse')).toBe(3);
    expect(game.world.blocks.size).toBe(0);
  });

  test('her last Block, laid over a wood of the world’s, is undone, and the wood stands again', () => {
    const { e, game, look } = hers({ blocks: 1, ground: (b) => void b.put('tree', 20, 20) });
    expect(game.edit(put('house', 20, 20)).ok).toBe(true);
    look();
    const left = e.blocks;
    expect(game.undo()).toBe(true);
    look();
    expect(game.world.blocks.get(key(20, 1, 20))?.kind).toBe('tree');
    expect(e.blocks - left).toBe(1);
  });

  test('a town opened again: an undo takes up what she laid last, and a redo lays it again', () => {
    const { e, game, look, held } = hers({ blocks: 3, owned: { stall: 1 } });
    game.edit(put('house', 20, 20));
    look();
    game.edit(put('stall', 24, 20));
    look();
    game.forget();
    expect(game.canUndo).toBe(true);
    expect(game.undo()).toBe(true);
    look();
    expect(held('stall')).toBe(1);
    expect(game.undo()).toBe(true);
    look();
    expect(e.blocks).toBe(3);
    expect(game.undo()).toBe(false);
    expect(game.redo() && game.redo()).toBe(true);
    look();
    expect([e.blocks, held('stall')]).toEqual([2, 0]);
  });

  test('a ruin gives nothing, and undoing its clearing takes nothing', () => {
    const { e, game, look } = hers({ blocks: 5 });
    game.edit(put('house', 20, 20));
    look();
    game.amend([{ type: 'setRuin', cell: key(20, 1, 20), ruin: 1 }]);
    look();
    const was = e.blocks;
    game.edit({ type: 'eraseBlock', cell: key(20, 1, 20) });
    look();
    expect(e.blocks).toBe(was);
    expect(game.undo()).toBe(true);
    look();
    expect(e.blocks).toBe(was);
  });

  test('an old save that stands with more than it counts gives back what is taken up', () => {
    const { game, look } = hers({ owned: { stall: 1 } });
    game.edit(put('stall', 20, 20));
    look();
    const e = createEmpire(1, { ...(createEmpire(1, null, 0).snapshot() as object), chapter: 5, baseSeq: 0, owned: {}, seen: true }, 0);
    e.see(game.world, game.shape, town(() => {}).dressing, null);
    const none = town(() => {});
    e.see(none.world, none.shape, none.dressing, null);
    expect(e.specials().find((s) => s.piece === 'stall')?.held).toBe(1);
  });
});

test('a building is met where it is drawn: over its squares too, and not through what stands before it', () => {
  const { game, look, e } = hers({ owned: { windmill: 2 } });
  for (const y of [1, 2]) game.edit(put('windmill', 20, 20, y));
  look();
  const all = standingOf(game.world, e.pieces!(game.world));
  const over = { origin: [20.5, 3.4, 40] as [number, number, number], dir: [0, 0, -1] as [number, number, number] };
  expect(standingUnder(all, over)?.cells).toHaveLength(2);
  expect(standingUnder(all, over, 5)).toBeNull();
});
