// (Sea 37) What sails a way laid for it keeps off every other hull too: a raid's longship and its boats (`seaKeep`, on
// the raid's own ways: gold thieves, torchmen, Red Sails landings), and an assault's longships from their harbour (the
// nations' `Voyage`). Each through ships lying across its way and one crossing it: no overlap at any tick, and each gets
// to its way's end. (Before: straight through them; the last test shows it.)
import { describe, expect, test } from 'vitest';
import { drawnHullOf, hullGap, type Afloat, type HullBox } from '@/empire/voyage/sailing';
import { LONGSHIP } from '@/parts/raid/longship';
import { pathAt, pathOf } from '@/rules/life/ship-routes';
import type { Vessel } from '@/life/raid/vessel';
import { Voyage, Way } from '../nations/plan';
import { seaKeep } from './keep';

const COG = drawnHullOf('cog'), DT = 0.05;
const ship = (what: string, x: number, z: number, heading: number): Afloat => ({ what, x, z, heading, long: COG[0], beam: COG[1] });
/** Ships lying about the way from (0, 0) to (0, 50), one crossing it back and forth. */
const crowd = (): Afloat[] => [ship('ship:1', 0, 12, 90), ship('ship:2', 2.4, 21, 0), ship('ship:3', -1.5, 28, 45), ship('trader', 6, 36, 90)];
const cross = (h: Afloat, others: readonly HullBox[]): void => {
  const v = (h.heading === 90 ? -1 : 1) * 0.7 * DT, next = { ...h, x: h.x + v };
  if (others.every((o) => hullGap(next, o) >= 0.3 || hullGap(next, o) >= hullGap(h, o))) h.x = next.x;
  if (Math.abs(h.x) > 8) h.heading = h.x > 0 ? 90 : 270;
};
const boxOf = (p: { x: number; z: number; yaw: number }, hull: { stern: number; bow: number; halfBeam: number }): HullBox => {
  const m = (hull.bow + hull.stern) / 2;
  return { x: p.x + Math.sin(p.yaw) * m, z: p.z + Math.cos(p.yaw) * m, heading: ((((p.yaw * 180) / Math.PI + 180) % 360) + 360) % 360, long: hull.bow - hull.stern, beam: 2 * hull.halfBeam };
};

describe('raiders on a way of their own (Sea 37)', () => {
  const SHIP = { stern: LONGSHIP.stern, bow: LONGSHIP.bow, halfBeam: LONGSHIP.halfBeam }, BOAT = { stern: -1, bow: 1, halfBeam: 0.35 };
  for (const [name, hull, pace] of [['longship', SHIP, 1.6], ['rowing boat', BOAT, 0.9]] as const)
    test(`a raid's ${name}: round them, into none, to the shore and out again`, () => {
      const hulls = crowd(), keep = seaKeep(() => hulls), path = pathOf([[0, 0], [0, 25], [0, 50]]), back = pathOf([[0, 50], [1, 25], [0, -4]]);
      const v = { x: 0, z: 0, yaw: 0, hull, length: hull.bow - hull.stern } as unknown as Vessel;
      let worst = 0, t = 0, leap = 0;
      for (const p of [path, back]) {
        let s = 0;
        v.yaw = pathAt(p, 0).yaw;
        for (const end = t + 240; s < p.length - 1e-6 && t < end; t += DT) {
          cross(hulls[3]!, [boxOf(v, hull)]);
          const was = { x: v.x, z: v.z };
          const q = keep.along(v, (d) => pathAt(p, d), p.length, s, Math.min(p.length, s + pace * DT), DT);
          s = q.s;
          Object.assign(v, { x: q.x, z: q.z, yaw: q.yaw });
          leap = Math.max(leap, Math.hypot(v.x - was.x, v.z - was.z));
          for (const h of hulls) worst = Math.max(worst, -hullGap(boxOf(v, hull), h));
        }
        expect(s).toBeCloseTo(p.length, 3);
      }
      expect(worst).toBeLessThanOrEqual(1e-6);
      expect(leap).toBeLessThan(0.3);
      expect(t).toBeLessThan(200);
    });

  const assault = (hulls: Afloat[] | null) => {
    const v = new Voyage(new Way([{ x: 0, z: 0 }, { x: 0, z: 60 }]), [-2.5, 0, 2.5].map((x) => new Way([{ x, z: -8 }, { x: 0, z: 0 }])), 1.6, { delay: 4 });
    const box = (k: number): HullBox => boxOf(v.ship(k), LONGSHIP);
    if (hulls) v.hulls = (k) => [...hulls, ...[0, 1, 2].filter((o) => o !== k).map(box)];
    const run = (over: () => boolean): { worst: number; t: number } => {
      let worst = 0, t = 0;
      const lying = hulls ?? crowd();
      for (; t < 300 && !over(); t += DT) {
        cross(lying[3]!, [0, 1, 2].map(box));
        v.step(DT);
        for (let k = 0; k < 3; k++) for (const h of lying) worst = Math.max(worst, -hullGap(box(k), h));
      }
      return { worst, t };
    };
    return { v, run };
  };
  test('an assault: three longships round them to the hand-over, and home again', () => {
    const { v, run } = assault(crowd());
    const out = run(() => v.arrived);
    expect(out.worst).toBeLessThanOrEqual(1e-6);
    expect(out.t).toBeLessThan(200);
    v.goHome();
    const home = run(() => v.docked);
    expect(home.worst).toBeLessThanOrEqual(1e-6);
    expect(home.t).toBeLessThan(250);
  });
  test('(what it was: told of no hulls, they sail straight through)', () => {
    const { v, run } = assault(null);
    expect(run(() => v.arrived).worst).toBeGreaterThan(0.5);
  });
});
