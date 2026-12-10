import { describe, expect, test } from 'vitest';
import type { Game } from '@/app/game';
import type { Edit, EditResult } from '@/core/world';
import { createEmpire } from './testing/fake';
import { lightsGame, LIGHTS_REFUSED, type LightsRefusal } from './gate';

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

const house = (cell: number): Edit => ({ type: 'placeBlock', cell, kind: 'house', color: 'auto', from: null });
const stall = (cell: number): Edit => ({ type: 'placeBlock', cell, kind: 'stall', color: 'auto', from: null });
const path = (cell: number): Edit => ({ type: 'placeFloor', cell, floor: 'path' });

describe('the hand through the Empire', () => {
  test('a house costs a block; with none left it is refused for blocks, and the ghost says no first', () => {
    const empire = createEmpire(1, { blocks: 1 }, 0);
    const { game, done } = fakeGame();
    const refusals: LightsRefusal[] = [];
    const hand = lightsGame(game, () => empire, (r) => refusals.push(r));
    expect(hand.edit(house(1)).ok).toBe(true);
    expect(empire.blocks).toBe(0);
    expect(hand.can(house(2))).toEqual({ ok: false, reason: LIGHTS_REFUSED });
    expect(hand.edit(house(2))).toEqual({ ok: false, reason: LIGHTS_REFUSED });
    expect(refusals).toEqual([{ why: 'blocks' }]);
    expect(done).toEqual([house(1)]);
  });

  test('ground is free with no blocks', () => {
    const empire = createEmpire(1, { blocks: 0 }, 0);
    const { game, done } = fakeGame();
    const hand = lightsGame(game, () => empire, () => {});
    expect(hand.can(path(3)).ok).toBe(true);
    expect(hand.edit(path(3)).ok).toBe(true);
    expect(done).toEqual([path(3)]);
  });

  test('the game’s own rules (the mist) are asked first: the Empire is not charged', () => {
    const empire = createEmpire(1, { blocks: 3 }, 0);
    const { game } = fakeGame(() => 'The mist is too thick to build here: bring a light closer.');
    const hand = lightsGame(game, () => empire, () => {});
    expect(hand.edit(house(1))).toEqual({ ok: false, reason: 'The mist is too thick to build here: bring a light closer.' });
    expect(empire.blocks).toBe(3);
  });

  test('a special piece is bought as it is placed; without the gold it is refused and nothing is spent', () => {
    const rich = createEmpire(1, { gold: 100, chapter: 2 }, 0);
    const a = fakeGame();
    expect(lightsGame(a.game, () => rich, () => {}).edit(stall(5)).ok).toBe(true);
    expect(rich.gold).toBe(60);
    expect(a.done).toEqual([stall(5)]);

    const poor = createEmpire(1, { gold: 10, chapter: 2 }, 0);
    const b = fakeGame();
    const refusals: LightsRefusal[] = [];
    expect(lightsGame(b.game, () => poor, (r) => refusals.push(r)).edit(stall(5)).ok).toBe(false);
    expect(refusals).toEqual([{ why: 'special', piece: 'stall' }]);
    expect(poor.gold).toBe(10);
    expect(b.done).toEqual([]);
  });
});
