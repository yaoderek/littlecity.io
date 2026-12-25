// Her first tools (Fighting 37): given once and never lost, and a thief sunk by one gives her gold back once.
import { describe, expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { townBySea } from '../town-attack/harness';
import rules, { toolHits } from './tools.rules';

describe('the first tools', () => {
  it('a broken or older bag reads as nothing given, a whole one as it was', () => {
    for (const v of [undefined, null, 7, 'x', { given: 'yes', guard: 3 }]) expect(rules.read(v)).toEqual({ given: false, taught: false, guard: 'no' });
    expect(rules.read({ given: true, taught: true, guard: 'wanted' })).toEqual({ given: true, taught: true, guard: 'wanted' });
  });
  it('a boss is never beaten by one', () => {
    for (const p of ['lightning', 'bomb', 'big-one'] as const) for (const taken of [0, 5, 39]) expect(taken + toolHits(p, { hits: 40, taken, boss: true })).toBeLessThan(40);
  });
  it('one of each is given once, on top of what she held, and a save keeps it', () => {
    const base = createEmpire(1, null, 0, [rules]).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, powers: { lightning: 2 }, powersBought: { lightning: 2 } }, 0, [rules]);
    const held = (x: typeof e): number[] => x.powers().map((p) => p.held);
    expect(contentOf(e, rules)!.gift()).toBe(true);
    expect(held(e)).toEqual([3, 1, 1]);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0, [rules]);
    expect(contentOf(back, rules)!.gift()).toBe(false);
    expect(held(back)).toEqual([3, 1, 1]);
  });
  it('a thief sunk by the Big One gives her gold back, once and whole', () => {
    const { e, api, run } = townBySea({ earners: [{ kind: 'stall', rate: 1 }], houses: 7 }, 1, [rules]);
    const tools = contentOf(e, rules)!;
    run(1);
    expect(api.flee('brig', 250)).toBe(true);
    run(1);
    const had = e.gold, l = api.now!.loot!;
    api.sure(() => tools.harm('big-one', l.x, l.z));
    expect(e.gold - had).toBe(250);
    run(30);
    expect(e.gold - had).toBeLessThan(260);
    expect(api.now?.loot ?? null).toBeNull();
  });
});
