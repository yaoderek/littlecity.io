// The swivel gun (Fighting, order 08a): bears all round, reach 7.5 (6 till Fighting 32), laid in 1.0 s, reloaded in 2.0 s; two hits make
// one on a hull; one hit on a foe whose grapnels are on her strikes at once, so the duel cuts them (and holds it off
// 10 s: duel.test.ts proves a hit does); the part of a hit is kept through a save.
import { describe, expect, it } from 'vitest';
import { gunSea, off } from '../sea';
import swivel from './swivel.rules';

/** (Home 32: the first boat's long gun is always aboard. It does not bear ahead: a foe off her bow is the swivel's alone.) */
const SWIVEL = { fitted: true, fits: { first: ['swivel'] } };

/** Lays the swivel tight on the target (1 s), fires, and lets the ball land. */
function shoot(s: ReturnType<typeof gunSea>): void {
  s.run(1);
  expect(s.g.state('target-1')).toBe('fire');
  expect(s.g.ring('target-1')).toBeCloseTo(0.5, 5);
  expect(s.g.fire('target-1')).toBe(true);
  s.run(1);
}

describe('the swivel gun', () => {
  it('costs 120 gold, bears all round, reach 7.5 (6 till Fighting 32), laid in 1.0 s, reloaded in 2.0 s, a hit counting a half and cutting grapnels', () => {
    expect(swivel).toMatchObject({ name: 'swivel', price: 120, bears: { kind: 'round' }, reach: 7.5, lay: 1.0, reload: 2.0, hit: { hull: 0.5, cuts: true } });
  });

  it('bears all round within 7.5 columns of her bow, middle or stern', () => {
    const s = gunSea({ gun: SWIVEL });
    // The long gun loading: the swivel bears wherever the foe lies.
    s.put(off(90, 5));
    s.run(2);
    expect(s.g.fire('target-1')).toBe(true);
    for (const deg of [0, 45, 90, 135, 180, -90]) {
      s.put(off(deg, 7.5));
      expect(s.g.aimed('target-1'), `${deg}°`).toBe('swivel');
    }
    s.put(off(90, 7.6));
    expect(s.g.aimed('target-1')).not.toBe('swivel');
    s.put(off(0, 9)); // 7.5 from her bow
    expect(s.g.aimed('target-1')).toBe('swivel');
  });

  it('two hits make one on a hull', () => {
    const s = gunSea({ gun: SWIVEL });
    s.put(off(0, 3));
    shoot(s);
    expect(s.struck).toEqual([]);
    shoot(s);
    expect(s.struck).toEqual(['target-1']);
    shoot(s);
    expect(s.struck).toHaveLength(1);
    // The half is kept through a save.
    const back = gunSea({ gun: { ...((s.e.snapshot() as { content: Record<string, unknown> }).content.gun as object) } });
    back.put(off(0, 3));
    back.target.taken = s.target.taken;
    shoot(back);
    expect(back.struck).toEqual(['target-1']);
  });

  it('one hit on a foe whose grapnels are on her strikes at once (the duel cuts them); the half is owed back', () => {
    const s = gunSea({ gun: SWIVEL, saved: { content: { duel: { hits: {}, broke: {}, grapnels: { foe: 'target-1', at: 0 } } } } });
    s.put(off(0, 3));
    shoot(s);
    expect(s.struck).toEqual(['target-1']);
    // The half struck early is owed back: over the fight it is still one hit for two.
    expect(((s.e.snapshot() as { content: Record<string, unknown> }).content.gun as { part?: Record<string, number> }).part).toEqual({ 'target-1': -0.5 });
  });

  it('the long gun and the swivel: the long gun fires first where both bear, the swivel while it loads', () => {
    const s = gunSea({ gun: { fitted: true, fits: { first: ['swivel'] } } });
    s.put(off(90, 4));
    expect(s.g.aimed('target-1')).toBe('long-gun');
    s.run(2);
    expect(s.g.fire('target-1')).toBe(true);
    expect(s.g.aimed('target-1')).toBe('swivel');
    expect(s.g.state('target-1')).toBe('fire');
  });
});
