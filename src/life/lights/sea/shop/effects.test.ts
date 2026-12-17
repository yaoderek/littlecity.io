// Her equipment at work (Sea 29): long guns reach further, heavy shot strikes one and a half a hit, chain shot tears a
// foe's sails (its pace falls a while), fire shot burns it (a hit every few seconds while it burns).
import { describe, expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { paceOf } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { GEAR_FX } from '@/empire/lights/sea/gear';
import gun, { GUN } from '../acts/gun.rules';
import shop from './shop.rules';

const HER = { x: 100, z: 100, heading: 0, craft: { kind: 'first' as const, ship: null } };

function sea(gear: string[]) {
  const target = { x: HER.x + 8, z: HER.z, taken: 0 };
  let ctxOf: Ctx | null = null;
  const foe = defineRules({
    name: 'target',
    read: () => ({}),
    install({ ctx }) {
      ctxOf = ctx;
      ctx.claimFoes('target', () => [{ id: 'target-1', x: target.x, z: target.z, hits: 99, taken: target.taken, afloat: true, heading: 0 }], () => void target.taken++);
      return {};
    },
  });
  const all = [gun, shop, foe];
  const base = createEmpire(3, null, 0, all).snapshot() as Record<string, unknown>;
  const e = createEmpire(3, { ...base, chapter: 3, boatRepaired: true, gold: 0, content: { gun: { fitted: true, shots: 0 }, shop: { open: gear, on: { first: gear } } } }, 0, all);
  const g = contentOf(e, gun)!;
  let play = 0;
  const run = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      g.her(HER);
      play = Math.round((play + 0.1) * 10) / 10;
      e.tick(play * 1000, play);
    }
  };
  g.her(HER);
  e.tick(0, 0);
  const fire = (): boolean => g.fireAt({ x: target.x, z: target.z });
  return { e, g, target, run, fire, ctx: () => ctxOf! };
}

describe('her equipment at work', () => {
  it('long guns: her reach grows by GEAR_FX.long', () => {
    expect(sea([]).g.reach()).toBe(GUN.reach);
    expect(sea(['long']).g.reach()).toBe(GUN.reach + GEAR_FX.long);
  });

  it('heavy shot: two hits strike three', () => {
    const s = sea(['heavy']);
    expect(s.fire()).toBe(true);
    s.run(3);
    expect(s.target.taken).toBe(1);
    s.run(GUN.reload + 6);
    expect(s.fire()).toBe(true);
    s.run(3);
    expect(s.target.taken).toBe(3);
  });

  it('chain shot: the struck foe sails at half its pace for a while', () => {
    const s = sea(['chain']);
    s.fire();
    s.run(3);
    expect(s.target.taken).toBe(1);
    expect(paceOf(s.ctx(), 'target-1')).toBe(GEAR_FX.chain.pace);
    s.run(GEAR_FX.chain.seconds);
    expect(paceOf(s.ctx(), 'target-1')).toBe(1);
  });

  it('fire shot: the struck foe burns, a hit every few seconds until it burns out', () => {
    const s = sea(['fire']);
    s.fire();
    s.run(2);
    expect(s.target.taken).toBe(1);
    expect(s.g.burning().map((b) => b.id)).toEqual(['target-1']);
    s.run(GEAR_FX.fire.seconds + 1);
    expect(s.target.taken).toBe(1 + Math.floor(GEAR_FX.fire.seconds / GEAR_FX.fire.every));
    expect(s.g.burning()).toEqual([]);
  });
});
