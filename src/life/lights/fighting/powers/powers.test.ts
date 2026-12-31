// The powers (Fighting, order 08a): found by file name, priced and sold by name, each one bought 15% dearer; today's
// three unchanged through the Empire's own powers()/buyPower/usePower;
// an old save's powers load and mean the same.
import { describe, expect, it } from 'vitest';
import { POWER } from '@/empire/lights/tuning';
import { POWERS } from './powers';
import { powersTown } from './town';

describe('the powers', () => {
  it('are every power in the folder, the cheapest first', () => {
    expect(POWERS.map((p) => p.name)).toEqual(['lightning', 'bomb', 'big-one']);
    expect(POWERS.map((p) => p.price)).toEqual(POWERS.map((p) => p.price).sort((a, b) => a - b));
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
    const poor = powersTown({ gold: POWER.lightning - 1 });
    expect(poor.p.buyPower('lightning')).toBe(false);
    expect(poor.e.gold).toBe(POWER.lightning - 1);
  });

  it('an old save with powers held and bought loads and means the same', () => {
    const { e, p } = powersTown({ gold: 0, saved: { powers: { lightning: 2, 'big-one': 1 }, powersBought: { lightning: 3, bomb: 1, 'big-one': 1 } } });
    expect(e.powers()).toEqual([
      { power: 'lightning', price: Math.round(POWER.lightning * 1.15 ** 3), held: 2 },
      { power: 'bomb', price: Math.round(POWER.bomb * 1.15), held: 0 },
      { power: 'big-one', price: Math.round(POWER['big-one'] * 1.15), held: 1 },
    ]);
    expect(p.list().map((x) => [x.power, x.held])).toEqual([['lightning', 2], ['bomb', 0], ['big-one', 1]]);
    expect(e.usePower('big-one')).toBe(true);
    expect(e.usePower('big-one')).toBe(false);
  });

});
    expect(p.usePower('fog', { x: 10, z: 10 })).toBe(null);
    p.buyPower('lightning');
    p.buyPower('wave');
    expect(p.usePower('fog')).toBe(null);
    expect(p.usePower('fog', { x: 60, z: 10 })).toBe(null);
    expect(p.usePower('wave', { x: 10, z: 10 })).toBe(null);
    expect(p.usePower('nothing', { x: 10, z: 10 })).toBe(null);
    expect([p.held('fog'), p.held('wave')]).toEqual([1, 1]);
  });
});
