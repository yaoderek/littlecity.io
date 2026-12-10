// The landing: two squads take the weakened fort by themselves; one squad does not; the flagship's balls open
// the gate and tumble the palisade's defenders; nobody is lost from sight (beaten soldiers sit down).

import { describe, expect, test } from 'vitest';
import type { FortSite } from './fort';
import { LandFight } from './landing';
import { LAND } from './tuning';

/** A fort on flat land: the beach at z = 20, the gate at z = 10.4, the beacon at z = 6 (all x = 50). */
const FORT: FortSite = {
  nation: 'red-sails',
  beacon: { x: 50, z: 6 },
  gate: { x: 50, z: 10.6, heading: 180 },
  beach: { x: 50, z: 20 },
  anchorage: { x: 50, z: 28 },
  harbour: { x: 64, z: 30 },
  palisade: [],
  posts: [-0.25, 0.25, -0.5, 0.5, -0.8, 0.8].map((o) => ({ x: 50 + Math.sin(o) * 4.1, z: 6 + Math.cos(o) * 4.1, heading: 180 })),
  real: false,
};
const land = (_x: number, z: number): boolean => z < 20.5;

function run(squads: number, garrison: number, shoot = false): { phase: string; seconds: number; ours: number; theirs: number; f: LandFight } {
  const f = new LandFight(FORT, squads * 8, garrison, land);
  let t = 0;
  for (; t < 400 && f.phase !== 'relight' && f.phase !== 'away'; t += 1 / 30) {
    if (shoot && f.phase === 'gate' && Math.round(t * 30) % 90 === 0) f.ball(FORT.gate.x, FORT.gate.z);
    f.step(1 / 30);
  }
  return { phase: f.phase, seconds: t, ours: f.standing('ours'), theirs: f.standing('theirs'), f };
}

describe('the landing', () => {
  test('two squads of eight take a garrison of sixteen by themselves (the gate broken by axes), and the soldier climbs to the beacon', () => {
    const r = run(2, 16);
    expect(r.phase).toBe('relight');
    expect(r.theirs).toBe(0);
    expect(r.ours).toBeGreaterThan(0);
    expect(r.seconds).toBeGreaterThan(LAND.breakGate);
    expect(r.f.relight()).toBe(true);
    expect(r.f.phase).toBe('lit');
  });

  test('the flagship’s balls throw the gate open sooner', () => {
    const slow = run(2, 16).seconds, quick = run(2, 16, true).seconds;
    expect(quick).toBeLessThan(slow - 20);
  });

  test('one squad against sixteen is beaten: the survivors row off', () => {
    expect(run(1, 16).phase).toBe('away');
  });

  test('a ball on the palisade sends its defenders tumbling; the beaten sit down, none is gone', () => {
    const f = new LandFight(FORT, 16, 16, land);
    const n = f.fighters.length;
    const p = FORT.posts[4]!;
    f.ball(p.x, p.z);
    expect(f.standing('theirs')).toBeLessThan(16);
    expect(f.fighters.filter((x) => x.doing === 'down').length).toBeGreaterThan(0);
    expect(f.fighters.length).toBe(n);
  });
});
