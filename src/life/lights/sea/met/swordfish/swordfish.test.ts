// Swordfish (Sea 36): a school from her first gun on, one turning on her at a time with its lane drawn long enough before
// it darts; a plain turn is clear of it; one ball each; a nibble at most; sailed on, they let her go.
import { PAY } from '@/empire/lights/sea/pay';
import { describe, expect, test } from 'vitest';
import { flightOf } from '../../acts/gun.rules';
import { HOME, seaWith, type TestSea } from '../kit/testing';
import { contentOf } from '@/empire/lights/shared/content';
import swordfish, { SWORD, type Sword } from './swordfish.rules';

function met(o: Parameters<typeof seaWith>[1] = {}) {
  const s = seaWith([swordfish], o), k = contentOf(s.e, swordfish)!;
  s.helm.throttle = 1;
  s.run(3);
  s.d.prepare('swordfish');
  s.run(0.2);
  return { s, k };
}
const chosen: { lane: object | null; side: number } = { lane: null, side: 1 };
/** A plain player: turns out of the lane (`late` seconds after it is drawn), and shoots the one that turns on her. */
function play(s: TestSea, k: ReturnType<typeof met>['k'], late = 0.5, shoots = true): void {
  const f = k.now?.fish.find((q) => q.phase === 'turn' || q.phase === 'dart');
  s.helm.throttle = 1;
  s.helm.steer = 0.25;
  if (!f?.lane) return;
  const l = f.lane, a = Math.atan2(l.x1 - l.x0, l.z1 - l.z0);
  if (shoots && f.phase === 'turn' && f.pt > 0.25 && SWORD.sign - f.pt > 0.2) {
    // (Where it will be as the ball comes down: still lying there, or on its way down the lane.)
    const d = Math.hypot(l.x0 - s.boat.x, l.z0 - s.boat.z), q = Math.max(0, f.pt + flightOf(d) - SWORD.sign) * SWORD.dart[0];
    s.shoot({ x: l.x0 + Math.sin(a) * q * 0.8, z: l.z0 + Math.cos(a) * q * 0.8 });
  }
  if (f.phase === 'turn' && f.pt < late) return;
  // Out of the lane, to the side she lies on and her bow is on; chosen once, and held to.
  if (chosen.lane !== l) {
    const r = (s.boat.heading * Math.PI) / 180, ux = Math.sin(a), uz = Math.cos(a);
    const across = (s.boat.x - l.x0) * uz - (s.boat.z - l.z0) * ux, bow = -Math.sin(r) * uz + Math.cos(r) * ux;
    Object.assign(chosen, { lane: l, side: across + bow * 3 < 0 ? -1 : 1 });
  }
  s.steerTo(a + 1.4 * chosen.side);
}

describe('swordfish', () => {
  test('only with a gun aboard, never in a harbour’s water; from her first gun on', () => {
    expect(met({ kind: 'skiff', up: { hull: 0, guns: 0, sails: 0 } }).k.now).toBeNull();
    expect(met({ at: { x: HOME.x, z: HOME.z + 20 } }).k.now).toBeNull();
    const { k } = met({ at: { x: HOME.x, z: HOME.z + 75 } });
    expect(k.now).not.toBeNull();
    expect(k.now!.fish.length).toBeGreaterThanOrEqual(3);
    expect(k.now!.fish.length).toBeLessThanOrEqual(5);
  });

  test('one at a time turns on her, its lane drawn at least 1.5 s before it darts, never from off her screen', () => {
    const { s, k } = met();
    const since = new Map<number, number>();
    let darts = 0;
    s.run(60, () => {
      s.helm.steer = 0.3;
      const now = k.now?.fish ?? [];
      const busy = now.filter((f) => f.phase === 'turn' || f.phase === 'dart');
      expect(busy.length).toBeLessThanOrEqual(1);
      for (const f of busy) {
        if (f.phase === 'turn' && !since.has(f.i)) since.set(f.i, s.played());
        if (f.phase === 'dart' && since.has(f.i)) {
          expect(s.played() - since.get(f.i)!).toBeGreaterThan(1.5);
          since.delete(f.i);
          darts++;
        }
      }
    });
    expect(darts).toBeGreaterThan(3);
    const b = met();
    for (let i = 0; i < 5; i++) b.k.seen(i, false);
    b.s.run(30, () => expect(b.k.now?.fish.some((f: Readonly<Sword>) => f.phase === 'turn') ?? false).toBe(false));
  });

  test.each([1, 2, 3, 4, 5])('seed %i: a skiff with one gun, a plain hand: the school shot or off, her hull hardly touched', (seed) => {
    const { s, k } = met({ seed, kind: 'skiff', at: { x: HOME.x + 75, z: HOME.z + 20 } });
    const n = k.now!.fish.length;
    s.run(90, () => play(s, k), () => !k.now);
    expect(k.now).toBeNull();
    expect(k.shot).toBeGreaterThanOrEqual(Math.min(2, n));
    expect(s.hull().hits).toBeLessThanOrEqual(1);
  });

  test('a turn alone is clear of every dart; sailing straight on she is nibbled, never more than a hit for two', () => {
    const a = met();
    let bites = 0;
    a.s.run(70, () => {
      play(a.s, a.k, 0.5, false);
      bites = Math.max(bites, a.k.told.filter((t) => t.what === 'bite').length);
    }, () => !a.k.now);
    expect(bites).toBe(0);
    const b = met();
    const seen = new Set<object>();
    b.s.run(20, () => b.k.told.forEach((t) => t.what === 'bite' && seen.add(t)));
    expect(seen.size).toBeGreaterThan(0);
    expect(b.s.hull().hits).toBe(Math.floor(seen.size * SWORD.bite));
  });

  test('sailed on, they let her go; one ball each, with its gold; no health bar and no timber', () => {
    const { s, k } = met();
    s.run(5);
    const f = s.own('swordfish');
    expect(f.every((q) => q.hits === 1 && q.passes)).toBe(true);
    const gold = s.e.gold;
    let hit = false;
    s.run(12, () => play(s, k), () => (hit = k.shot > 0));
    expect(hit).toBe(true);
    expect(s.e.gold - gold).toBeGreaterThanOrEqual(PAY.beasts.sword[0] - 1);
    s.run(40, () => (s.helm.steer = 0), () => !k.now);
    expect(k.now).toBeNull();
    expect(((s.e.snapshot() as { content: { wreckage?: { afloat: unknown[] } } }).content.wreckage?.afloat ?? []).length).toBe(0);
    for (const bag of [null, 'x', [], { met: -2, shot: 'y' }]) expect(swordfish.read(bag)).toEqual({ met: 0, shot: 0 });
  });
});
