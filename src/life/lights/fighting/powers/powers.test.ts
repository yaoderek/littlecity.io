// The powers (Fighting, order 08a): found by file name, priced and sold by name, each one bought 15% dearer; today's
// three unchanged through the Empire's own powers()/buyPower/usePower; the Big One breaks claimed stone and nothing
// else does; an old save's powers load and mean the same.
import { describe, expect, it } from 'vitest';
import { POWER } from '@/empire/lights/tuning';
import { broken } from '@/empire/lights/fighting/rules';
import { POWERS } from './powers';
import { powersTown } from './town';

describe('the powers', () => {
  it('are every power in the folder, the cheapest first, at their prices', () => {
    expect(POWERS.map((p) => [p.name, p.price])).toEqual([
      ['lightning', 60],
      ['fog', 150],
      ['bomb', 200],
      ['wave', 400],
      ['big-one', 1000],
    ]);
    expect([POWER.lightning, POWER.bomb, POWER['big-one'], POWER.growth]).toEqual([60, 200, 1000, 1.15]);
    expect(POWERS.filter((p) => p.raid).map((p) => p.name)).toEqual(['lightning', 'bomb', 'big-one']);
  });

  it('each one bought makes the next of it 15% dearer, every power alike', () => {
    const { e, p } = powersTown({ gold: 100000 });
    for (const def of POWERS) {
      const prices: number[] = [];
      for (let i = 0; i < 3; i++) {
        prices.push(p.price(def.name));
        expect(p.buyPower(def.name)).toBe(true);
      }
      expect(prices).toEqual([0, 1, 2].map((n) => Math.round(def.price * 1.15 ** n)));
      expect(p.held(def.name)).toBe(3);
    }
    expect(e.gold).toBe(100000 - POWERS.reduce((sum, d) => sum + [0, 1, 2].reduce((a, n) => a + Math.round(d.price * 1.15 ** n), 0), 0));
    expect(p.buyPower('nothing')).toBe(false);
    const poor = powersTown({ gold: 149 });
    expect(poor.p.buyPower('fog')).toBe(false);
    expect(poor.e.gold).toBe(149);
  });

  it("today's three work as before through the Empire: the same list, prices, holding and spending", () => {
    const { e, p } = powersTown({ gold: 1000 });
    expect(e.powers()).toEqual([
      { power: 'lightning', price: 60, held: 0 },
      { power: 'bomb', price: 200, held: 0 },
      { power: 'big-one', price: 1000, held: 0 },
    ]);
    expect(e.buyPower('lightning')).toBe(true);
    expect(e.buyPower('bomb')).toBe(true);
    expect(e.gold).toBe(740);
    expect(e.powers()[0]).toEqual({ power: 'lightning', price: 69, held: 1 });
    expect(p.held('lightning')).toBe(1);
    expect(e.usePower('lightning')).toBe(true);
    expect(e.usePower('lightning')).toBe(false);
    // Bought through the drawer, held in the same place.
    expect(p.buyPower('lightning')).toBe(true);
    expect(e.powers()[0]).toEqual({ power: 'lightning', price: 79, held: 1 });
    const snap = e.snapshot() as { powers: unknown; powersBought: unknown; content: Record<string, unknown> };
    expect(snap.powers).toEqual({ lightning: 1, bomb: 1 });
    expect(snap.powersBought).toEqual({ lightning: 2, bomb: 1 });
    expect(snap.content['@powers']).toBeUndefined();
  });

  it('an old save with powers held and bought loads and means the same', () => {
    const { e, p } = powersTown({ gold: 0, saved: { powers: { lightning: 2, 'big-one': 1 }, powersBought: { lightning: 3, bomb: 1, 'big-one': 1 } } });
    expect(e.powers()).toEqual([
      { power: 'lightning', price: Math.round(60 * 1.15 ** 3), held: 2 },
      { power: 'bomb', price: 230, held: 0 },
      { power: 'big-one', price: 1150, held: 1 },
    ]);
    expect(p.list().map((x) => [x.power, x.held])).toEqual([['lightning', 2], ['fog', 0], ['bomb', 0], ['wave', 0], ['big-one', 1]]);
    expect(e.usePower('big-one')).toBe(true);
    expect(e.usePower('big-one')).toBe(false);
  });

  it('the Big One breaks claimed stone within 6 columns of where it falls, and nothing else breaks it', () => {
    const stone = { x: 40, z: 40 };
    const { ctx, p } = powersTown({ gold: 100000, stone });
    for (const name of ['lightning', 'bomb', 'fog', 'wave', 'big-one']) p.buyPower(name);
    expect(p.usePower('lightning', stone)!.broke).toEqual([]);
    expect(p.usePower('bomb', stone)!.broke).toEqual([]);
    expect(p.usePower('fog', stone)!.broke).toEqual([]);
    expect(p.usePower('wave', { ...stone, to: { x: 50, z: 40 } })!.broke).toEqual([]);
    expect(broken(ctx, 'sealed')).toBe(false);
    // The Big One far off breaks nothing; on the stone it breaks it.
    expect(p.usePower('big-one', { x: 47, z: 40 })!.broke).toEqual([]);
    expect(broken(ctx, 'sealed')).toBe(false);
    p.buyPower('big-one');
    expect(p.usePower('big-one', { x: 45, z: 43 })!.broke).toEqual(['sealed']);
    expect(broken(ctx, 'sealed')).toBe(true);
    expect(broken(ctx, 'other')).toBe(false);
  });

  it('a stone broken stays broken through a save; the Big One spent with no place (the raid today) breaks none', () => {
    const stone = { x: 40, z: 40 };
    const a = powersTown({ gold: 5000, stone });
    a.p.buyPower('big-one');
    expect(a.e.usePower('big-one')).toBe(true);
    expect(broken(a.ctx, 'sealed')).toBe(false);
    a.p.buyPower('big-one');
    a.p.usePower('big-one', stone);
    const b = powersTown({ stone, saved: a.e.snapshot() as Record<string, unknown> });
    expect(broken(b.ctx, 'sealed')).toBe(true);
  });

  it('a power not held, unknown, or put nowhere it may be is refused and nothing is spent', () => {
    const { p } = powersTown({ gold: 5000, shore: 50 });
    expect(p.usePower('fog', { x: 10, z: 10 })).toBe(null);
    p.buyPower('fog');
    p.buyPower('wave');
    expect(p.usePower('fog')).toBe(null);
    expect(p.usePower('fog', { x: 60, z: 10 })).toBe(null);
    expect(p.usePower('wave', { x: 10, z: 10 })).toBe(null);
    expect(p.usePower('nothing', { x: 10, z: 10 })).toBe(null);
    expect([p.held('fog'), p.held('wave')]).toEqual([1, 1]);
  });
});
