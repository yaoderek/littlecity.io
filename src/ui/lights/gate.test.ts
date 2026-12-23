import { describe, expect, test } from 'vitest';
import type { Game } from '@/app/game';
import { keyY } from '@/core/grid';
import type { Edit, EditResult, World } from '@/core/world';
import { randomEdit } from '@/scenario/edits';
import { generateTerrain } from '@/terrain/terrain';
import { layerEdits } from '@/world/over';
import { applyEdit, canApply, emptyWorld } from '@/world/world';
import type { Empire, SpecialPiece } from './api';
import { editsToReach, lightsGame, LIGHTS_REFUSED, refusedByMist, type LightsRefusal } from './gate';

/** A game that takes everything but what `no` refuses, and remembers what it was given. */
function fakeGame(no: (e: Edit) => string | null = () => null) {
  const done: Edit[] = [];
  const can = (e: Edit): EditResult => {
    const why = no(e);
    return why ? { ok: false, reason: why } : { ok: true };
  };
  const game = {
    can,
    edit: (e: Edit) => (can(e).ok ? (done.push(e), { ok: true }) : can(e)),
    editAll: (es: readonly Edit[]) => (done.push(...es), es.length),
    editRun: (es: readonly Edit[]) => (done.push(...es), es.length),
  } as unknown as Game;
  return { game, done };
}

/**
 * The Empire as the gate sees it (the contract's `allows`: the longest affordable prefix, no side effects;
 * spending is read from the world later, so `spend` stands in for `see`).
 */
function fakeEmpire(o: { blocks: number; gold: number; stall?: number }) {
  let blocks = o.blocks;
  let gold = o.gold;
  let held = 0;
  const costs = (e: Edit): 'block' | SpecialPiece | null =>
    e.type === 'placeBlock' ? (e.kind === 'house' ? 'block' : e.kind === 'stall' ? 'stall' : null) : null;
  const empire = {
    get blocks() {
      return blocks;
    },
    get gold() {
      return gold;
    },
    specials: () => (o.stall ? [{ piece: 'stall' as const, price: o.stall, held }] : []),
    allows(edits: readonly Edit[]) {
      let b = blocks, h = held;
      const ok: Edit[] = [];
      for (const e of edits) {
        const c = costs(e);
        if (c === 'block' && b-- <= 0) break;
        if (c === 'stall' && h-- <= 0) break;
        ok.push(e);
      }
      if (ok.length === 0 && edits.length > 0) return { ok: false as const, why: costs(edits[0]!) === 'block' ? ('blocks' as const) : ('special' as const) };
      return { ok: true as const, edits: ok };
    },
    buySpecial(piece: SpecialPiece) {
      if (piece !== 'stall' || !o.stall || gold < o.stall) return false;
      gold -= o.stall;
      held++;
      return true;
    },
  } as unknown as Empire;
  const spend = (es: readonly Edit[]): void => {
    for (const e of es) {
      const c = costs(e);
      if (c === 'block') blocks--;
      if (c === 'stall') held--;
    }
  };
  return { empire, spend };
}

const house = (cell: number): Edit => ({ type: 'placeBlock', cell, kind: 'house', color: 'auto', from: null });
const stall = (cell: number): Edit => ({ type: 'placeBlock', cell, kind: 'stall', color: 'auto', from: null });
const path = (cell: number): Edit => ({ type: 'placeFloor', cell, floor: 'path' });

describe('the hand through the Empire', () => {
  test('a house costs a block; with none left the ghost says no and the click is refused for blocks', () => {
    const { empire, spend } = fakeEmpire({ blocks: 1, gold: 0 });
    const { game, done } = fakeGame();
    const refusals: LightsRefusal[] = [];
    const hand = lightsGame(game, () => empire, (r) => refusals.push(r));
    expect(hand.can(house(1)).ok).toBe(true);
    expect(hand.edit(house(1)).ok).toBe(true);
    spend(done);
    expect(hand.can(house(2))).toEqual({ ok: false, reason: LIGHTS_REFUSED });
    expect(hand.edit(house(2))).toEqual({ ok: false, reason: LIGHTS_REFUSED });
    expect(refusals).toEqual([{ why: 'blocks' }]);
    expect(done).toEqual([house(1)]);
  });

  test('ground is free with no blocks', () => {
    const { empire } = fakeEmpire({ blocks: 0, gold: 0 });
    const { game, done } = fakeGame();
    const hand = lightsGame(game, () => empire, () => {});
    expect(hand.can(path(3)).ok).toBe(true);
    expect(hand.edit(path(3)).ok).toBe(true);
    expect(done).toEqual([path(3)]);
  });

  test('a run is cut to what the blocks pay for', () => {
    const { empire } = fakeEmpire({ blocks: 2, gold: 0 });
    const { game, done } = fakeGame();
    expect(lightsGame(game, () => empire, () => {}).editRun([house(1), house(2), house(3)])).toBe(2);
    expect(done).toEqual([house(1), house(2)]);
  });

  test('the game’s own rules (the mist) are asked first', () => {
    const { empire } = fakeEmpire({ blocks: 3, gold: 0 });
    const { game } = fakeGame(() => 'The mist is too thick to build here: build nearer first, every house lights the land around it.');
    const hand = lightsGame(game, () => empire, () => {});
    expect(hand.edit(house(1))).toEqual({ ok: false, reason: 'The mist is too thick to build here: build nearer first, every house lights the land around it.' });
  });

  test('the preview knows a refusal was the mist\'s (no wire cube over the mist: art-1 fix 13)', () => {
    const { empire } = fakeEmpire({ blocks: 3, gold: 0 });
    const misty = lightsGame(fakeGame(() => 'The mist is too thick to build here: build nearer first, every house lights the land around it.').game, () => empire, () => {});
    expect(misty.can(house(1)).ok).toBe(false);
    expect(refusedByMist()).toBe(true);
    const water = lightsGame(fakeGame(() => 'not on the water').game, () => empire, () => {});
    water.can(house(1));
    expect(refusedByMist()).toBe(false);
    lightsGame(fakeGame().game, () => empire, () => {}).can(house(1));
    expect(refusedByMist()).toBe(false);
  });

  test('a special piece is bought as it is placed; without the gold it is refused and nothing is spent', () => {
    const rich = fakeEmpire({ blocks: 0, gold: 100, stall: 40 });
    const a = fakeGame();
    const hand = lightsGame(a.game, () => rich.empire, () => {});
    expect(hand.can(stall(5)).ok).toBe(true);
    expect(rich.empire.gold).toBe(100);
    expect(hand.edit(stall(5)).ok).toBe(true);
    expect(rich.empire.gold).toBe(60);
    expect(a.done).toEqual([stall(5)]);

    const poor = fakeEmpire({ blocks: 0, gold: 10, stall: 40 });
    const b = fakeGame();
    const refusals: LightsRefusal[] = [];
    const poorHand = lightsGame(b.game, () => poor.empire, (r) => refusals.push(r));
    expect(poorHand.can(stall(5)).ok).toBe(false);
    expect(poorHand.edit(stall(5)).ok).toBe(false);
    expect(refusals).toEqual([{ why: 'special', piece: 'stall' }]);
    expect(poor.empire.gold).toBe(10);
    expect(b.done).toEqual([]);
  });
});

describe('the Empire looks a frame after an edit (Platform 33)', () => {
  /** What was laid is paid for only when the Empire looks at the town, as main.ts has it look. */
  const later = (blocks: number) => {
    const { empire, spend } = fakeEmpire({ blocks, gold: 0 });
    const { game, done } = fakeGame();
    let seen = 0;
    const look = (): void => void spend(done.slice(seen, (seen = done.length)));
    const said: LightsRefusal[] = [];
    return { empire, done, said, hand: lightsGame(game, () => empire, (r) => said.push(r), () => null, look) };
  };

  test('two clicks in one frame with one Block left: the second is refused', () => {
    const { empire, done, said, hand } = later(1);
    expect(hand.edit(house(1)).ok).toBe(true);
    expect(hand.edit(house(2)).ok).toBe(false);
    expect(done).toEqual([house(1)]);
    expect(said).toEqual([{ why: 'blocks' }]);
    expect(empire.blocks).toBe(0);
  });

  test('a run after a click is cut to what the click left', () => {
    const { done, hand } = later(3);
    expect(hand.edit(house(1)).ok).toBe(true);
    expect(hand.editAll([house(2), house(3), house(4)])).toBe(2);
    expect(done).toEqual([house(1), house(2), house(3)]);
  });

  test('a redo right after a click asks for what the click left', () => {
    const { empire, spend } = fakeEmpire({ blocks: 1, gold: 0 });
    const laid = (cells: number[]): World => ({ blocks: new Map(cells.map((c) => [c, { kind: 'house' }])), edges: new Map(), floors: new Map() }) as unknown as World;
    let owed: Edit[] = [house(1)], redone = 0;
    const game = { ...fakeGame().game, world: laid([1]), peek: () => laid([1, 2]), redo: () => (redone++, true) } as unknown as Game;
    const hand = lightsGame(game, () => empire, () => {}, () => null, () => (spend(owed), (owed = []), undefined));
    expect(hand.redo()).toBe(false);
    expect(redone).toBe(0);
  });
});

describe('undo and redo through the Empire', () => {
  const world = (cells: number[]): World =>
    ({ version: 1, seed: 1, nextSeq: 1, blocks: new Map(cells.map((c) => [c, { kind: 'house', color: 0, rot: 0, seq: 1 }])), floors: new Map(), edges: new Map() }) as unknown as World;
  const travelling = (now: World, before: World) => {
    let at = now;
    const game = {
      get world() {
        return at;
      },
      peek: (way: 'undo' | 'redo') => (way === 'undo' ? before : null),
      undo: () => ((at = before), true),
      redo: () => false,
    } as unknown as Game;
    return { game, at: () => at };
  };

  test('an undone erase that would put back a house the blocks no longer cover is refused', () => {
    const { empire } = fakeEmpire({ blocks: 0, gold: 0 });
    const g = travelling(world([]), world([5]));
    const refusals: LightsRefusal[] = [];
    expect(lightsGame(g.game, () => empire, (r) => refusals.push(r)).undo()).toBe(false);
    expect(g.at().blocks.size).toBe(0);
    expect(refusals).toEqual([{ why: 'blocks' }]);
  });

  test('with a block in hand it goes through; undoing a placement (taking a house away) is always allowed', () => {
    const paid = travelling(world([]), world([5]));
    expect(lightsGame(paid.game, () => fakeEmpire({ blocks: 1, gold: 0 }).empire, () => {}).undo()).toBe(true);
    expect(paid.at().blocks.size).toBe(1);
    const away = travelling(world([5]), world([]));
    expect(lightsGame(away.game, () => fakeEmpire({ blocks: 0, gold: 0 }).empire, () => {}).undo()).toBe(true);
  });

  test('editsToReach lists what is new or changed', () => {
    expect(editsToReach(world([1]), world([1, 2])).map((e) => e.type)).toEqual(['placeBlock']);
    expect(editsToReach(world([1, 2]), world([1]))).toEqual([]);
  });

  // (Platform 33) Told from what the edits between touched, or, that not known, from the two worlds whole: the same.
  test('an undo and a redo, known by their edits, ask for what the whole worlds ask for', () => {
    const island = generateTerrain(7);
    layerEdits(true, 0);
    try {
      let w = emptyWorld(7), asked = 0;
      const past: World[] = [w];
      for (let i = 0; i < 400; i++) {
        const e = randomEdit(w, island, 33, i);
        if (!e || !canApply(w, island, e).ok) continue;
        w = applyEdit(w, island, e);
        past.push(w);
        const to = past[Math.max(0, past.length - 1 - (i % 5))]!, bare = (x: World): World => ({ ...x });
        for (const [a, b] of [[w, to], [to, w]] as const) {
          const got = editsToReach(a, b), want = editsToReach(bare(a), bare(b));
          const line = (es: readonly Edit[]): string[] => es.map((x) => JSON.stringify(x)).sort();
          expect(line(got)).toEqual(line(want));
          const ys = got.flatMap((x) => (x.type === 'placeBlock' ? [keyY(x.cell)] : []));
          expect(ys).toEqual([...ys].sort((p, q) => p - q));
          asked += got.length;
        }
      }
      expect(asked).toBeGreaterThan(200);
    } finally {
      layerEdits(false);
    }
  });
});

describe('the fire\'s square (Home 06b5)', () => {
  // The fire stands in column (10, 20): cell keys from the grid.
  const FIRE = { x: 10.5, z: 20.5 };
  test('a tap on the fire with a House in hand lays no House: the square is refused, nothing is spent', async () => {
    const { key } = await import('@/core/grid');
    const { empire } = fakeEmpire({ blocks: 5, gold: 0 });
    const { game, done } = fakeGame();
    const refusals: LightsRefusal[] = [];
    const hand = lightsGame(game, () => empire, (r) => refusals.push(r), () => FIRE);
    for (const y of [0, 1, 3]) {
      expect(hand.can(house(key(10, y, 20))).ok).toBe(false);
      expect(hand.edit(house(key(10, y, 20))).ok).toBe(false);
    }
    expect(hand.edit({ type: 'placeFloor', cell: key(10, 0, 20), floor: 'plaza' }).ok).toBe(false);
    expect(done).toEqual([]);
    expect(refusals).toEqual([]);
    // Beside it, a House is laid as ever.
    expect(hand.edit(house(key(11, 0, 20))).ok).toBe(true);
    // A run across it leaves the fire's square out.
    expect(hand.editRun([house(key(9, 0, 20)), house(key(10, 0, 20)), house(key(12, 0, 20))])).toBe(2);
    expect(done.map((e) => (e as { cell: number }).cell)).toEqual([key(11, 0, 20), key(9, 0, 20), key(12, 0, 20)]);
  });

  test('(Sea 31) a piece priced in Blocks (the Windmill) shows its ghost with the Blocks there, whatever the gold', () => {
    const mill = (cell: number): Edit => ({ type: 'placeBlock', cell, kind: 'windmill', color: 'auto', from: null });
    const make = (blocks: number) => {
      let held = 0;
      let b = blocks;
      const empire = {
        get blocks() {
          return b;
        },
        gold: 3,
        specials: () => [{ piece: 'windmill' as const, price: 90, held }],
        priceInBlocks: (p: SpecialPiece) => (p === 'windmill' ? 2 : null),
        allows: (edits: readonly Edit[]) => (held > 0 ? { ok: true as const, edits } : { ok: false as const, why: 'special' as const }),
        buySpecial: (p: SpecialPiece) => (p === 'windmill' && b >= 2 ? ((b -= 2), held++, true) : false),
      } as unknown as Empire;
      return empire;
    };
    const { game } = fakeGame();
    const hand = lightsGame(game, () => make(2), () => {});
    expect(hand.can(mill(4)).ok).toBe(true);
    expect(lightsGame(game, () => make(1), () => {}).can(mill(4)).ok).toBe(false);
    // The click buys it with the Blocks, as the ghost said.
    const e = make(2);
    const a = fakeGame();
    expect(lightsGame(a.game, () => e, () => {}).edit(mill(4)).ok).toBe(true);
    expect(e.blocks).toBe(0);
    expect(a.done).toEqual([mill(4)]);
  });
});
