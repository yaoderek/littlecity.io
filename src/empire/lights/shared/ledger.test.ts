// The ledger's one-time piece (`ctx.givePiece`): a piece given is held, in her tray whatever the chapter, and
// saved like a bought one; nonsense gives nothing.
import { describe, expect, test } from 'vitest';
import { createEmpire, type SpecialPiece } from '../../lights-api';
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
    expect(e.specials().some((s) => s.piece === 'flag')).toBe(false); // a Flag is bought from chapter 5
    give('flag');
    give('lighthouse');
    expect(heldOf(e, 'flag')).toBe(1);
    expect(heldOf(e, 'lighthouse')).toBe(1);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0, [rules]);
    expect(heldOf(back, 'flag')).toBe(1);
    // Given, not bought: the next one's price is not raised.
    expect(back.specials().find((s) => s.piece === 'lighthouse')!.price).toBe(createEmpire(1, { ...(e.snapshot() as object), owned: {} }, 0).specials().find((s) => s.piece === 'lighthouse')!.price);
  });

  test('nonsense gives nothing', () => {
    const { e, give } = given();
    give('flag', 0);
    give('flag', -2);
    give('flag', Number.NaN);
    give('nothing' as SpecialPiece);
    expect(e.specials().find((s) => s.piece === 'flag')).toBeUndefined();
    expect((e.snapshot() as { owned: object }).owned).toEqual({});
  });
});
