// The trader's boat as a model (CONTRACTS Stage 3): she sets out in time to come in as the rules have her land,
// lies at the player's shore while they have her here, sails home when she leaves, comes about for a call, and
// plies a friendly town's route between calls. Never a jump.
import { describe, expect, test } from 'vitest';
import { CRUISE, PACE_MAX, SeaRoute, TraderBoat, type TraderWord } from './trader';

/** Runs the boat against a rules' clock: a call lands at `landAt` seconds and she leaves `waits` later. */
function run(boat: TraderBoat, seconds: number, word: (t: number) => TraderWord, dt = 0.1): { t: number; state: string; p: number }[] {
  const log: { t: number; state: string; p: number }[] = [];
  let last: number | null = null;
  for (let t = 0; t <= seconds; t += dt) {
    boat.step(dt, word(t));
    // Never a jump: at most her fastest pace's way in a step (the first frame places her).
    if (last !== null) expect(Math.abs(boat.p - last) * boat.length).toBeLessThanOrEqual(PACE_MAX * dt + 1e-6);
    last = boat.p;
    log.push({ t, state: boat.state, p: boat.p });
  }
  return log;
}
const call = (landAt: number, leaveAt: number, route = false) => (t: number): TraderWord => ({
  due: t < landAt ? landAt - t : null,
  here: t >= landAt && t < leaveAt,
  route,
});

describe('the trader’s boat', () => {
  test('she sets out from her pier, comes in as the rules land her, waits, and sails home', () => {
    const boat = new TraderBoat(150);
    const log = run(boat, 400, call(90, 210));
    const at = (t: number) => log.find((l) => l.t >= t - 1e-6)!;
    // Out before the call (150 columns at her cruise is over 80 s).
    expect(at(5).state).toBe('out');
    // In and moored within a few seconds of the rules' landing.
    const moored = log.find((l) => l.state === 'moored')!;
    expect(moored.t).toBeGreaterThan(80);
    expect(moored.t).toBeLessThan(96);
    expect(at(150)).toMatchObject({ state: 'moored', p: 1 });
    // She casts off when the rules say she has left, and is home again.
    expect(at(212).state).toBe('back');
    expect(at(399)).toMatchObject({ state: 'home', p: 0 });
  });

  test('a call due sooner than her way takes: she hurries (never past her top), and is in close to the landing', () => {
    const boat = new TraderBoat(160);
    const log = run(boat, 120, call(45, 165));
    const moored = log.find((l) => l.state === 'moored')!;
    expect(moored.t).toBeGreaterThan(44);
    expect(moored.t).toBeLessThan(60);
  });

  test('she arrives early: she lies in until the rules have her here, then moors', () => {
    const boat = new TraderBoat(30);
    const word = (t: number): TraderWord => ({ due: t < 100 ? 100 - t : null, here: t >= 100 && t < 220, route: false });
    // A long way off the call she lies at home; she goes when it is near.
    const log = run(boat, 230, word);
    expect(log.find((l) => l.t >= 10)!.state).toBe('home');
    const firstOut = log.find((l) => l.state === 'out')!;
    expect(firstOut.t).toBeGreaterThan(70);
    expect(log.find((l) => l.t >= 101)!.state).toBe('moored');
  });

  test('opened with her already here (a saved game): she lies at the shore from the first frame', () => {
    const boat = new TraderBoat(100);
    boat.step(0.016, { due: null, here: true, route: false });
    expect(boat.state).toBe('moored');
    expect(boat.p).toBe(1);
  });

  test('a call while she is going home: she comes about', () => {
    const boat = new TraderBoat(100);
    // Here 0–10 s, a second call landing at 60 s.
    const word = (t: number): TraderWord => ({ due: t >= 10 && t < 60 ? 60 - t : null, here: t < 10 || (t >= 60 && t < 120), route: false });
    const log = run(boat, 100, word);
    expect(log.find((l) => l.t >= 11)!.state).toBe('back');
    expect(log.some((l) => l.t > 11 && l.state === 'out')).toBe(true);
    expect(log.find((l) => l.t >= 75)!.state).toBe('moored');
  });

  test('a friendly town’s route: she plies it between calls, touching at the player’s shore', () => {
    const boat = new TraderBoat(60);
    const log = run(boat, 300, () => ({ due: null, here: false, route: true }));
    const trips = log.filter((l, i) => i > 0 && l.state === 'out' && log[i - 1]!.state === 'home').length;
    expect(trips).toBeGreaterThanOrEqual(2);
    expect(log.some((l) => l.state === 'moored')).toBe(true);
    // At her cruise: 60 columns in about 33 s and a little easing.
    const out = log.findIndex((l) => l.state === 'out');
    const inAt = log.findIndex((l, i) => i > out && l.state === 'moored');
    expect((inAt - out) * 0.1).toBeGreaterThan(60 / CRUISE);
    expect((inAt - out) * 0.1).toBeLessThan(60 / CRUISE + 6);
  });
});

describe('her route', () => {
  test('a smooth line from the first column to the last, heading along it', () => {
    const size = 64;
    const cols: number[] = [];
    for (let x = 5; x <= 30; x++) cols.push(x + 10 * size);
    for (let z = 11; z <= 30; z++) cols.push(30 + z * size);
    const r = SeaRoute.fromColumns(cols, size);
    expect(r.at(0)).toMatchObject({ x: 5.5, z: 10.5 });
    expect(r.at(r.length)).toMatchObject({ x: 30.5, z: 30.5 });
    expect(r.length).toBeGreaterThan(38);
    expect(r.length).toBeLessThan(46);
    expect(r.at(2).yaw).toBeCloseTo(Math.PI / 2, 1);
    expect(r.at(r.length - 1).yaw).toBeCloseTo(0, 1);
    // No step in it longer than a column and a half.
    for (let s = 0; s < r.length; s += 0.5) {
      const a = r.at(s), b = r.at(s + 0.5);
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThanOrEqual(0.51);
    }
  });
});
