// The tray's Blocks tile against the rules' count (blocks-shown.ts): it rises as the cards land, never lags
// behind once they have, and spending shows at once.

import { describe, expect, test } from 'vitest';
import { createGame } from '@/app/game';
import { key } from '@/core/grid';
import { createEmpire } from '@/empire/lights-api';
import { flatTerrain } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { CATCH_UP_MS, createGivesBack, createShownBlocks, WAIT_MOST_MS } from './blocks-shown';
import { lightsGame } from './gate';

describe('the Blocks tile', () => {
  test('her blocks (18) as her crew sets three crates down: the tile rises with each, and ends at the count', () => {
    const b = createShownBlocks(12, 0);
    // The rules count them at once; six cards are to come (two a crate), none flying yet.
    b.update(30, 0, { flying: 0, expected: 6 });
    expect(b.shown).toBe(12);
    b.update(30, 1500, { flying: 0, expected: 6 });
    expect(b.shown).toBe(12);
    // The first crate's two cards land.
    expect(b.landed(2, 30, 3000, { flying: 0, expected: 4 })).toBe(true);
    expect(b.shown).toBe(18);
    b.landed(2, 30, 6000, { flying: 0, expected: 2 });
    expect(b.shown).toBe(24);
    b.landed(2, 30, 9000, { flying: 0, expected: 0 });
    expect(b.shown).toBe(30);
  });

  test('an undo gives its block back on the tile at once; what the cards still owe waits for them', () => {
    const b = createShownBlocks(5, 0);
    b.update(9, 0, { flying: 0, expected: 4 });
    b.back(1, 10);
    expect(b.shown).toBe(6);
    b.update(10, 100, { flying: 0, expected: 4 });
    expect(b.shown).toBe(6);
    b.back(50, 10);
    expect(b.shown).toBe(10);
  });

  test('a discovery: its cards fly at once and the tile equals the count when the last lands', () => {
    const b = createShownBlocks(5, 0);
    b.update(9, 0, { flying: 3, expected: 0 });
    expect(b.shown).toBe(5);
    b.landed(1, 9, 1800, { flying: 2, expected: 0 });
    expect(b.shown).toBeGreaterThan(5);
    b.landed(2, 9, 1900, { flying: 0, expected: 0 });
    expect(b.shown).toBe(9);
  });

  test('blocks with no card (bought at the tag): equal within two seconds; a card that never comes holds it at most eight', () => {
    const b = createShownBlocks(0, 0);
    b.update(10, 0, { flying: 0, expected: 0 });
    b.update(10, CATCH_UP_MS - 1, { flying: 0, expected: 0 });
    expect(b.shown).toBe(0);
    b.update(10, CATCH_UP_MS, { flying: 0, expected: 0 });
    expect(b.shown).toBe(10);
    const c = createShownBlocks(0, 0);
    c.update(6, 0, { flying: 0, expected: 4 });
    c.update(6, WAIT_MOST_MS - 1, { flying: 0, expected: 4 });
    expect(c.shown).toBe(0);
    c.update(6, WAIT_MOST_MS, { flying: 0, expected: 4 });
    expect(c.shown).toBe(6);
  });

  test('bought at the tile\'s own tag: at once', () => {
    const b = createShownBlocks(3, 0);
    b.catchUp(13);
    expect(b.shown).toBe(13);
    expect(b.update(13, 10, { flying: 0, expected: 0 })).toBe(false);
  });

  test('spending shows at once, even while cards are on their way', () => {
    const b = createShownBlocks(20, 0);
    b.update(14, 100, { flying: 2, expected: 0 });
    expect(b.shown).toBe(14);
  });
});

/**
 * The page without the page: a real town behind the real gate, the real rules, who look at it `LOOK` frames after an edit
 * (src/app/main.ts `lookAtEdit`), and the tile once a frame. Seen 2026-12-23: twelve undos, and the number stood still
 * until three seconds after the last, as if they ate the Blocks.
 */
describe('the number after an undo, a redo and an erase', () => {
  const LOOK = 2;
  const page = () => {
    const empire = createEmpire(1, null, 0);
    let owed = 0, now = 0;
    /** Won, and the cards that bring them yet to fly. */
    const won = { blocks: 0, cards: 0 };
    const count = (): number => empire.blocks + won.blocks;
    const game = createGame({ world: emptyWorld(3), terrain: flatTerrain(3) }, { show() {}, changed: () => (owed = LOOK) });
    const look = (): void => {
      owed = 0;
      empire.see(game.world, game.shape, null, null);
    };
    look();
    const looked = (): void => {
      if (owed > 0) look();
    };
    const tile = createShownBlocks(count(), 0);
    const back = createGivesBack(tile, { count, looked, owing: () => owed > 0 });
    const hand = lightsGame(game, () => empire, () => {}, () => null, looked);
    const frames = (n: number): number => {
      for (let i = 0; i < n; i++) {
        now += 1000 / 60;
        if (owed > 0 && --owed === 0) look();
        back.frame();
        tile.update(count(), now, { flying: 0, expected: won.cards });
      }
      return tile.shown;
    };
    const at = (i: number) => key(10 + 3 * i, 1, 10);
    return {
      won, tile, frames, count,
      now: () => now,
      lay: (i: number) => hand.edit({ type: 'placeBlock', cell: at(i), kind: 'house', color: 1, from: null }),
      erase: (i: number) => back.doing(() => hand.edit({ type: 'eraseBlock', cell: at(i) })),
      undo: () => back.doing(() => hand.undo()),
      redo: () => back.doing(() => hand.redo()),
    };
  };

  test('each gives its Block back on the tile within two frames, as laying a house takes it', () => {
    const p = page(), had = p.tile.shown;
    for (let i = 1; i <= 3; i++) {
      p.lay(i);
      expect(p.frames(LOOK)).toBe(had - i);
    }
    for (let i = 1; i <= 3; i++) {
      p.undo();
      expect(p.frames(LOOK)).toBe(had - 3 + i);
    }
    for (let i = 1; i <= 3; i++) {
      p.redo();
      expect(p.frames(LOOK)).toBe(had - i);
    }
    p.erase(1);
    expect(p.frames(LOOK)).toBe(had - 2);
    p.undo();
    expect(p.frames(LOOK)).toBe(had - 3);
    // (An erase done again gives back too.)
    p.redo();
    expect(p.frames(LOOK)).toBe(had - 2);
  });

  test('undone a frame apart, quicker than the rules look (the key held): the number climbs all the while, and none is lost', () => {
    const p = page(), had = p.tile.shown;
    for (let i = 1; i <= 6; i++) p.lay(i);
    expect(p.frames(LOOK)).toBe(had - 6);
    for (let i = 1; i <= 6; i++) {
      p.undo();
      expect(p.frames(1)).toBeGreaterThanOrEqual(had - 7 + i);
    }
    expect(p.frames(LOOK)).toBe(had);
  });

  test('Blocks won, whose cards have yet to land, still wait for them', () => {
    const p = page(), had = p.tile.shown;
    p.lay(1);
    p.frames(LOOK);
    p.won.blocks = p.won.cards = 4;
    expect(p.frames(LOOK)).toBe(had - 1);
    p.undo();
    expect(p.frames(LOOK)).toBe(had);
    p.won.cards = 0;
    p.tile.landed(4, p.count(), p.now(), { flying: 0, expected: 0 });
    expect(p.frames(1)).toBe(had + 4);
  });
});
