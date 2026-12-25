// A save made before the weapons and powers slots (order 08a) loads and means the same: today's powers held and
// bought at the same prices, her long gun fitted and nothing else, the gun's bag and the powers kept as they were.
import { describe, expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import powers from '@/life/lights/fighting/powers/powers.rules';
import gun from '@/life/lights/sea/acts/gun.rules';
import { POWER } from './tuning';

const OLD = { powers: { lightning: 1, bomb: 2 }, powersBought: { lightning: 4, bomb: 2, 'big-one': 1 }, content: { gun: { fitted: true, shots: 7 } } };

describe('an old save with powers and a fitted gun', () => {
  it('loads and means the same', () => {
    const rules = [gun, powers];
    const base = createEmpire(5, null, 0, rules).snapshot() as Record<string, unknown>;
    const e = createEmpire(5, { ...base, chapter: 4, boatRepaired: true, gold: 500, ...OLD }, 0, rules);
    expect(e.powers()).toEqual([
      { power: 'lightning', price: Math.round(POWER.lightning * 1.15 ** 4), held: 1 },
      { power: 'bomb', price: Math.round(POWER.bomb * 1.15 ** 2), held: 2 },
      { power: 'big-one', price: Math.round(POWER['big-one'] * 1.15), held: 0 },
    ]);
    const g = contentOf(e, gun)!;
    expect(g.fittedOn()).toEqual(['long-gun']);
    expect(g.fittedOn({ kind: 'cog', ship: 2 })).toEqual(['long-gun']);
    expect(g.guns()).toBe(1);
    const p = contentOf(e, powers)!;
    expect(p.held('fog')).toBe(0);
    const snap = e.snapshot() as typeof OLD & { gold: number };
    expect(snap.powers).toEqual(OLD.powers);
    expect(snap.powersBought).toEqual(OLD.powersBought);
    expect(snap.content.gun).toEqual(OLD.content.gun);
    expect((snap.content as Record<string, unknown>)['@powers']).toBeUndefined();
    expect(snap.gold).toBe(500);
  });
});
