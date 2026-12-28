// The ledger's one-time piece (`ctx.givePiece`): a piece given is held, in her tray whatever the chapter, and
// saved like a bought one; nonsense gives nothing. And the Blocks’ price (`blockPrice`): the first ten bought
// ease in, then the old curve; worked out from the count bought, so old saves pay it too.
import { describe, expect, test } from 'vitest';
import { createEmpire, type SpecialPiece } from '../../lights-api';
import { BLOCK_PRICE } from '../tuning';
import { defineRules } from './content';
import type { Ctx } from './context';

function given() {
  let ctx: Ctx | null = null;
  const rules = defineRules<object>({
    name: 'test-giver',
    read: () => ({}),
    install(kit) {
      ctx = kit.ctx;
      return {};
    },
  });
  const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 3 }, 0, [rules]);
  return { e, give: (p: SpecialPiece, n?: number) => ctx!.givePiece(p, n), rules };
}

describe('givePiece', () => {
  test('a piece given is held and shown in the tray, before its chapter too; saved and read back', () => {
    const { e, give, rules } = given();
    const heldOf = (x: typeof e, p: SpecialPiece) => x.specials().find((s) => s.piece === p)?.held ?? 0;
    expect(e.specials().some((s) => s.piece === 'monument')).toBe(false); // a Monument is bought from chapter 5
    give('monument');
    give('lighthouse');
    expect(heldOf(e, 'monument')).toBe(1);
    expect(heldOf(e, 'lighthouse')).toBe(1);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0, [rules]);
    expect(heldOf(back, 'monument')).toBe(1);
    // Given, not bought: the next one's price is not raised.
    expect(back.specials().find((s) => s.piece === 'lighthouse')!.price).toBe(createEmpire(1, { ...(e.snapshot() as object), owned: {} }, 0).specials().find((s) => s.piece === 'lighthouse')!.price);
  });

  test('nonsense gives nothing', () => {
    const { e, give } = given();
    give('monument', 0);
    give('monument', -2);
    give('monument', Number.NaN);
    give('nothing' as SpecialPiece);
    expect(e.specials().find((s) => s.piece === 'monument')).toBeUndefined();
    expect((e.snapshot() as { owned: object }).owned).toEqual({});
  });
});

// Home 06a3: the first ten Blocks bought ease in; from the eleventh the price is the old curve to the coin.
describe('the Blocks’ price', () => {
  /** An empire that has bought `n` Blocks, with gold to spend (the count bought is what a save holds). */
  const bought = (n: number, gold = 0) => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    return createEmpire(1, JSON.parse(JSON.stringify({ ...base, gold, bought: { blocks: n, specials: {} } })), 0);
  };
  /** Before 06a3: `first × growth^i`, summed and rounded up. */
  const old = (from: number, n: number) => {
    let sum = 0;
    for (let i = from; i < from + n; i++) sum += BLOCK_PRICE.first * BLOCK_PRICE.growth ** i;
    return Math.ceil(sum - 1e-9);
  };

  test('the first ten ease in: 14, 20, 27, 36, 46, 58, 72, 88, 106, 127; the eleventh is 143', () => {
    expect(Array.from({ length: 11 }, (_, i) => bought(i).blockPrice(1))).toEqual([14, 20, 27, 36, 46, 58, 72, 88, 106, 127, 143]);
    // Several at once are summed, then rounded up (as one price).
    expect(bought(0).blockPrice(3)).toBe(Math.ceil(55 * 0.24 + 60.5 * 0.322 + 66.55 * 0.404));
    // Each next one dearer, all the way.
    for (let i = 1; i < 40; i++) expect(bought(i).blockPrice(1)).toBeGreaterThan(bought(i - 1).blockPrice(1));
  });

  test('from the eleventh on the price is the old one to the coin', () => {
    for (let i = 10; i < 60; i++) {
      expect(bought(i).blockPrice(1), `bought ${i}`).toBe(old(i, 1));
      expect(bought(i).blockPrice(5), `bought ${i}, five`).toBe(old(i, 5));
    }
  });

  test('an old save with 3 Blocks bought loads and pays the eased price for its next', () => {
    const e = bought(3, 100);
    expect(e.blockPrice(1)).toBe(36);
    expect(e.buyBlocks(1)).toBe(true);
    expect(e.gold).toBe(64);
    expect((e.snapshot() as { bought: { blocks: number } }).bought.blocks).toBe(4);
    expect(e.blockPrice(1)).toBe(46);
  });

  test('an old save with 30 Blocks bought loads and pays the old curve for its next', () => {
    const e = bought(30, 5000);
    expect(e.blockPrice(1)).toBe(old(30, 1));
    expect(e.buyBlocks(2)).toBe(true);
    expect(e.gold).toBe(5000 - old(30, 2));
    expect(e.blockPrice(1)).toBe(old(32, 1));
  });
});

// (Fighting 48) Refused with "No Blocks left" till then: the tree's felling was taken for a part of it already laid.
test('a building set over a tree is still to be bought, and is laid whole once it is', () => {
  const { e, give } = given();
  const edits = [{ type: 'eraseBlock', cell: 40 }, { type: 'placeBlock', cell: 40, kind: 'factory', color: 0, rot: 0, from: null }] as unknown as Parameters<typeof e.allows>[0];
  expect(e.allows(edits)).toEqual({ ok: false, why: 'special' });
  give('factory');
  expect(e.allows(edits)).toEqual({ ok: true, edits });
});
