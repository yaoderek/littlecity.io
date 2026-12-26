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
import { turnEdits } from './turn';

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
      const { e, game, look, held, take } = hers({ owned: { [kind]: 1 } });
      expect(game.editAll(whole(kind, 20, 20)), kind).toBeGreaterThan(0);
      look();
      expect(held(kind), kind).toBe(0);
      // (What its discovery paid is hers; nothing after that makes a Block.)
      const blocks = e.blocks;
      expect(game.undo(), kind).toBe(true);
      look();
      expect(held(kind), `${kind}, undone`).toBe(1);
      expect(game.redo(), kind).toBe(true);
      look();
      take(whole(kind, 20, 20).map((x) => (x as { cell: CellKey }).cell).at(-1)!);
      expect(held(kind), `${kind}, taken back`).toBe(1);
      expect(game.editAll(whole(kind, 30, 20)), `${kind}, again`).toBeGreaterThan(0);
      look();
      expect(e.blocks, `${kind}: Blocks`).toBe(blocks);
      expect(held(kind), kind).toBe(0);
    }
  });

  test('a Lighthouse of three storeys comes back whole', () => {
    const { e, game, look, held, take } = hers({ owned: { lighthouse: 1 }, blocks: 2 });
    // (Its discovery pays Blocks of its own, which stay hers.)
    let won = 0;
    e.on('blocks', (p) => void (won += p.why === 'discovery' ? p.n : 0));
    for (const y of [1, 2, 3]) expect(game.edit(put('lighthouse', 20, 20, y)).ok).toBe(true);
    look();
    take(key(20, 2, 20));
    expect([held('lighthouse'), e.blocks]).toEqual([1, 2 + won]);
    expect(game.world.blocks.size).toBe(0);
  });

  test('her last Block, laid over a wood of the world’s, is undone, and the wood stands again', () => {
    const { e, game, look } = hers({ blocks: 1, ground: (b) => void b.put('tree', 20, 20) });
    expect(game.editAll([{ type: 'eraseBlock', cell: key(20, 1, 20) }, put('house', 20, 20)])).toBe(2);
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

describe('R turns what stands', () => {
  const turning = (h: ReturnType<typeof hers>, cell: CellKey): Edit[] | null => {
    const s = standingOf(h.game.world, h.e.pieces!(h.game.world)).find((x) => x.cells.includes(cell))!;
    return turnEdits(s, { game: h.game, kept: () => false, harbour: () => null });
  };
  test('a Factory comes round about its middle, the very same blocks, at no price; four turns bring it home, each one step to undo', () => {
    const h = hers({ owned: { factory: 1 } });
    h.game.editAll(whole('factory', 20, 20));
    h.look();
    const world = h.game.world, seqs = [...world.blocks.values()].map((b) => b.seq).sort();
    for (let i = 0; i < 4; i++) {
      const at = [...h.game.world.blocks.keys()][0]!;
      expect(h.game.editRun(turning(h, at)!)).toBe(1);
      h.look();
      expect([...h.game.world.blocks.values()].map((b) => b.seq).sort()).toEqual(seqs);
      expect(h.held('factory')).toBe(0);
      if (i === 0) expect([...h.game.world.blocks.keys()].sort()).not.toEqual([...world.blocks.keys()].sort());
    }
    expect([...h.game.world.blocks.keys()].sort()).toEqual([...world.blocks.keys()].sort());
    for (let i = 0; i < 4; i++) expect(h.game.undo()).toBe(true);
    expect(h.game.world).toBe(world);
  });

  test('a house goes to another side, and one with no other side to go to stays', () => {
    const free = hers({ blocks: 1 });
    free.game.edit(put('house', 20, 20));
    free.look();
    expect(turning(free, key(20, 1, 20))).toHaveLength(1);
    const shut = hers({ blocks: 1, ground: (b) => void [[19, 20], [21, 20], [20, 19]].forEach(([x, z]) => [1, 2].forEach((y) => b.block('marble', x!, y, z!))) });
    shut.game.edit(put('house', 20, 20));
    shut.look();
    expect(turning(shut, key(20, 1, 20))).toBeNull();
  });
});

test('a building is met where it is drawn: over its squares too, and not through what stands before it', () => {
  const { game, look, e } = hers({ owned: { windmill: 1 }, blocks: 1 });
  for (const y of [1, 2]) game.edit(put('windmill', 20, 20, y));
  look();
  const all = standingOf(game.world, e.pieces!(game.world));
  const over = { origin: [20.5, 3.4, 40] as [number, number, number], dir: [0, 0, -1] as [number, number, number] };
  expect(standingUnder(all, over)?.cells).toHaveLength(2);
  expect(standingUnder(all, over, 5)).toBeNull();
});
