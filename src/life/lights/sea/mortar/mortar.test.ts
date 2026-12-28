// The mortar's rules (Sea 29): only with one fitted to the ship at the helm; a shell lobbed at a point held to its
// reach, never too near her; where it lands every hull in the circle is badly hurt; then a long reload, kept by ship.
import { describe, expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import gun from '../acts/gun.rules';
import shop from '../shop/shop.rules';
import mortar, { MORTAR, shellHurts } from './mortar.rules';

const FRIGATE = { kind: 'frigate' as const, ship: 2 };
const HER = { x: 100, z: 100, heading: 0, craft: FRIGATE };

function sea(o: { fitted?: boolean; hits?: number } = {}) {
  const target = { x: HER.x + 15, z: HER.z, taken: 0, hits: o.hits ?? 60 };
  const foe = defineRules({
    name: 'target',
    read: () => ({}),
    install({ ctx }) {
      ctx.claimFoes('target', () => [{ id: 'target-1', x: target.x, z: target.z, hits: target.hits, taken: target.taken, afloat: true, heading: 0 }], () => void target.taken++);
      return {};
    },
  });
  const all = [gun, shop, mortar, foe];
  const base = createEmpire(3, null, 0, all).snapshot() as Record<string, unknown>;
  const on = o.fitted === false ? {} : { '2': ['mortar'] };
  const ships = [{ id: 2, kind: 'frigate', state: 'idle', startedAt: 0, yard: 'y', route: null }];
  const e = createEmpire(3, { ...base, chapter: 6, boatRepaired: true, ships, content: { shop: { open: ['mortar'], on } } }, 0, all);
  const g = contentOf(e, gun)!, m = contentOf(e, mortar)!;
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
  return { e, m, target, run };
}

describe('the mortar', () => {
  it('only with one fitted to the ship at the helm', () => {
    const s = sea({ fitted: false });
    expect(s.m.armed()).toBe(false);
    expect(s.m.fire({ x: 115, z: 100 })).toBe(false);
    expect(sea().m.armed()).toBe(true);
  });

  it('held to its reach; never too near her', () => {
    const { m } = sea();
    const a = m.aim({ x: 100 + MORTAR.reach + 20, z: 100 })!;
    expect(a.held).toBe(true);
    expect(a.x).toBeCloseTo(100 + MORTAR.reach, 6);
    expect(m.aim({ x: 103, z: 100 })!.near).toBe(true);
    expect(m.fire({ x: 103, z: 100 })).toBe(false);
  });

  it('a shell badly hurts what it lands on, then loads again for a long while', () => {
    const s = sea();
    expect(s.m.fire({ x: s.target.x, z: s.target.z })).toBe(true);
    expect(s.m.shells).toHaveLength(1);
    s.run(MORTAR.flight + 1);
    expect(s.m.shells).toHaveLength(0);
    expect(s.m.falls[0]!.foes).toEqual(['target-1']);
    expect(s.target.taken).toBe(26);
    expect(s.m.fire({ x: s.target.x, z: s.target.z })).toBe(false);
    expect(s.m.aim({ x: s.target.x, z: s.target.z })!.wait).toBeGreaterThan(MORTAR.reload - 5);
    s.run(MORTAR.reload);
    expect(s.m.aim({ x: s.target.x, z: s.target.z })!.wait).toBe(0);
  });

  it('a boat goes down, a bigger ship never from whole; a shell wide of it does nothing to it', () => {
    const s = sea({ hits: 8 });
    s.m.fire({ x: s.target.x, z: s.target.z + MORTAR.radius + 3 });
    s.run(MORTAR.flight + 1);
    expect(s.target.taken).toBe(0);
    const t = sea({ hits: 9 }), big = [12, 31, 76, 215, 295].map((n) => Math.ceil(n / shellHurts(n, 0)));
    t.m.fire({ x: t.target.x, z: t.target.z });
    t.run(MORTAR.flight + 1);
    expect(t.target.taken).toBe(9);
    expect(big).toEqual([2, 2, 3, 5, 6]);
  });

  it('the reload is saved by ship', () => {
    const s = sea();
    s.m.fire({ x: s.target.x, z: s.target.z });
    const snap = s.e.snapshot() as { content: { mortar: { next: Record<string, number> } } };
    expect(snap.content.mortar.next['2']).toBeGreaterThan(MORTAR.reload - 1);
  });
});
