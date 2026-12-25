// The bow chaser (Fighting, order 08a): it fires ahead, where the long gun cannot, and never to her side; reach 14 (11 till Fighting 32),
// reload 5.0 s; the act's word is its own; fitted once at her pier for 150 gold, one other beside the long gun.
import { describe, expect, it } from 'vitest';
import { addLines } from '@/i18n';
import type { ActWorld } from '@/life/lights/sea/acts/act';
import gunAct from '@/life/lights/sea/acts/gun.act';
import gunLines from '@/life/lights/sea/acts/gun.lines';
import { atPier, gunSea, HER, off } from '../sea';
import lines from './bow-chaser.lines';
import chaser from './bow-chaser.rules';

addLines(gunLines.byLang);
addLines(lines.byLang);

const CHASER = { fits: { first: ['bow-chaser'] } };

describe('the bow chaser', () => {
  it('costs 150 gold, bears within 35° of her bow, reach 14 (11 till Fighting 32), laid in 2.0 s, reloaded in 5.0 s, one hit', () => {
    expect(chaser).toMatchObject({ name: 'bow-chaser', price: 150, bears: { kind: 'bow', arc: 35 }, reach: 14, lay: 2.0, reload: 5.0, hit: { hull: 1, cuts: false } });
  });

  it('fires dead ahead, where the long gun cannot, and never to her side', () => {
    const s = gunSea({ gun: CHASER });
    for (const [deg, want] of [[0, 'bow-chaser'], [34.9, 'bow-chaser'], [-34.9, 'bow-chaser'], [35.1, 'long-gun'], [90, 'long-gun'], [-90, 'long-gun'], [180, null]] as const) {
      s.put(off(deg, 8));
      expect(s.g.aimed('target-1'), `${deg}°`).toBe(want);
    }
    // Without the chaser the foe ahead is off the long gun's bearing.
    const bare = gunSea();
    bare.put(off(0, 8));
    expect(bare.g.state('target-1')).toBe('side');
    // Her side, the long gun loading: the chaser does not fire there; the word is "Loading".
    s.put(off(90, 8));
    s.run(2);
    expect(s.g.fire('target-1')).toBe(true);
    expect(s.g.aimed('target-1')).toBe('long-gun');
    expect(s.g.state('target-1')).toBe('loading');
    // Only the chaser fitted: her side is "Turn her side", ahead "Fire".
    const only = gunSea({ gun: { fitted: false, ...CHASER } });
    only.put(off(90, 8));
    expect(only.g.state('target-1')).toBe('side');
    only.put(off(0, 8));
    expect(only.g.state('target-1')).toBe('fire');
  });

  it('reaches 14 columns from her bow; hits laid tight, then loads for 5.0 s', () => {
    const s = gunSea({ gun: CHASER });
    s.put(off(0, 14 + 1.5));
    expect(s.g.aimed('target-1')).toBe('bow-chaser');
    s.put(off(0, 14.1 + 1.5));
    expect(s.g.aimed('target-1')).toBe(null);
    expect(s.g.state('target-1')).toBe('side');
    s.put(off(0, 6));
    s.run(2);
    expect(s.g.ring('target-1')).toBeCloseTo(0.5, 5);
    expect(s.g.fire('target-1')).toBe(true);
    expect(s.g.balls[0]).toMatchObject({ gun: 'bow-chaser' });
    s.run(1);
    expect(s.struck).toEqual(['target-1']);
    s.run(3.9);
    expect(s.g.state('target-1')).toBe('loading');
    s.run(0.1);
    expect(s.g.state('target-1')).toBe('fire');
  });

  it('the act says its own word over the foe ahead', () => {
    const s = gunSea({ gun: CHASER });
    s.put(off(0, 8));
    const w = { empire: s.e, voyage: { boat: { x: HER.x, z: HER.z, heading: 0, speed: 0, throttle: 0 }, craft: { kind: 'first', ship: null } } } as unknown as ActWorld;
    const [t] = gunAct.targets(w);
    expect(gunAct.word(w, t!)).toBe('Fire the chaser');
    s.put(off(90, 8));
    expect(gunAct.word(w, t!)).toBe('Fire');
  });

  it('is fitted once, at her pier, for 150 gold; the first boat and a cog carry one beside the long gun, a galleon both', () => {
    const s = gunSea({ gun: { fitted: true } });
    expect(s.g.unfitGun('bow-chaser', { ...atPier, x: 54 })).toBe('away');
    expect(s.g.unfitGun('bow-chaser', { ...atPier, helm: true })).toBe('helm');
    expect(s.e.gold).toBe(1000);
    expect(s.g.fitGun('bow-chaser', atPier)).toBe(true);
    expect(s.e.gold).toBe(850);
    expect(s.g.fittedOn()).toEqual(['long-gun', 'bow-chaser']);
    expect(s.g.unfitGun('bow-chaser', atPier)).toBe('fitted');
    expect(s.g.unfitGun('swivel', atPier)).toBe('full');
    const cog = { kind: 'cog', ship: 4 } as const;
    expect(s.g.fitGun('bow-chaser', atPier, cog)).toBe(true);
    expect(s.g.unfitGun('swivel', atPier, cog)).toBe('full');
    const galleon = { kind: 'galleon', ship: 5 } as const;
    expect(s.g.fitGun('bow-chaser', atPier, galleon)).toBe(true);
    expect(s.g.fitGun('swivel', atPier, galleon)).toBe(true);
    expect(s.g.fittedOn(galleon)).toEqual(['long-gun', 'bow-chaser', 'swivel']);
    expect(s.g.unfitGun('bow-chaser', atPier, { kind: 'skiff', ship: 6 })).toBe('fits');
    expect(s.e.gold).toBe(1000 - 150 * 3 - 120);
    // Kept through a save.
    const back = gunSea({ gun: (s.e.snapshot() as { content: Record<string, unknown> }).content.gun as Record<string, unknown> });
    expect(back.g.fittedOn(galleon)).toEqual(['long-gun', 'bow-chaser', 'swivel']);
    expect(back.g.fittedOn()).toEqual(['long-gun', 'bow-chaser']);
  });
});
