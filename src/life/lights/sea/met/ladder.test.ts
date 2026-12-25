// The ladder of sea foes (Sea 36): each beaten by a skiff with one gun, by its own habit, where it is first met.
import { PAY } from '@/empire/lights/sea/pay';
import { describe, expect, test } from 'vitest';
import { contentOf } from '@/empire/lights/shared/content';
import { flightOf } from '../acts/gun.rules';
import crab, { CRAB } from './crab/crab.rules';
import ghost, { GHOST } from './ghost-ship/ghost-ship.rules';
import jellies, { JELLY } from './jellies/jellies.rules';
import { HOME, seaWith, type TestSea } from './kit/testing';
import manta, { MANTA } from './manta/manta.rules';
import turtle, { TURTLE } from './old-turtle/old-turtle.rules';
import sharks, { SHARK } from './sharks/sharks.rules';

const AT = { x: HOME.x + 105, z: HOME.z + 30 };
const SEEDS = [1, 2, 3, 4, 5];
/* eslint-disable @typescript-eslint/no-explicit-any */
function met(rules: any, seed: number, o: Parameters<typeof seaWith>[1] = {}) {
  const s = seaWith([rules], { seed, kind: 'skiff', at: AT, ...o }), k = contentOf(s.e, rules) as any;
  s.helm.throttle = 1;
  s.run(3);
  s.d.prepare(rules.name);
  s.run(0.2);
  expect(k.now, `${rules.name} is met`).not.toBeNull();
  return { s, k };
}
/** Her hand laid on where a thing will be as the ball comes down. */
const at = (s: TestSea, f: { x: number; z: number; yaw?: number; v?: number }): void => {
  const T = flightOf(Math.hypot(f.x - s.boat.x, f.z - s.boat.z)), v = f.v ?? 0, a = f.yaw ?? 0;
  s.shoot({ x: f.x + Math.sin(a) * v * T, z: f.z + Math.cos(a) * v * T });
};
/** Her helm: round a point at about `r` columns. */
const about = (s: TestSea, p: { x: number; z: number }, r: number, throttle = 1): void => {
  const a = Math.atan2(s.boat.x - p.x, s.boat.z - p.z), d = Math.hypot(s.boat.x - p.x, s.boat.z - p.z);
  s.steerTo(a + Math.PI / 2 + Math.max(-1.2, Math.min(1.2, (d - r) * 0.25)));
  s.helm.throttle = throttle;
};
/** Turned hard away from where something will come down. */
const clear = (s: TestSea, p: { x: number; z: number }): void => {
  const r = (s.boat.heading * Math.PI) / 180, fx = -Math.sin(r), fz = -Math.cos(r), side = (p.x - s.boat.x) * -fz + (p.z - s.boat.z) * fx;
  s.helm.throttle = 1;
  s.helm.steer = side > 0 ? 1 : -1;
};

describe('the ladder of the sea', () => {
  test.each(SEEDS)('jellyfish, seed %i: a ball pops one and its neighbours; sailed into, slowed and stung; gone round, nothing', (seed) => {
    const { s, k } = met(jellies, seed);
    const n = k.now.all.length;
    expect(n).toBeGreaterThanOrEqual(6);
    s.run(90, () => {
      const l = k.now?.all.filter((j: any) => j.dead === null) ?? [];
      if (!l.length) return;
      l.sort((p: any, q: any) => Math.hypot(p.x - s.boat.x, p.z - s.boat.z) - Math.hypot(q.x - s.boat.x, q.z - s.boat.z));
      about(s, l[0], 11, 1);
      at(s, l[0]);
    }, () => !k.now);
    expect(k.now).toBeNull();
    expect(k.popped).toBeGreaterThanOrEqual(n * 0.7);
    expect(s.hull().hits).toBe(0);
    const b = met(jellies, seed);
    let slow = 1, stung = 0;
    b.s.run(14, () => {
      const l = b.k.now?.all.filter((j: any) => j.dead === null) ?? [];
      if (l.length) b.s.steerTo(Math.atan2(l[0].x - b.s.boat.x, l[0].z - b.s.boat.z));
      slow = Math.min(slow, b.k.pace);
      stung = Math.max(stung, b.k.told.filter((t: any) => t.what === 'sting' || t.what === 'hurt').length);
    });
    expect(slow).toBeLessThan(0.75);
    expect(slow).toBeGreaterThanOrEqual(JELLY.slow);
    expect(stung).toBeGreaterThan(0);
  });

  test('jellyfish: one ball sets off its neighbours, but seldom the whole field', () => {
    const goes: number[] = [];
    let whole = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { k } = met(jellies, seed), all: any[] = k.now.all;
      for (const j of all) {
        const gone = new Set([j]);
        for (const q of gone) for (const o of all) if (Math.hypot(o.x - q.x, o.z - q.z) < JELLY.chain) gone.add(o);
        goes.push(gone.size);
        if (gone.size === all.length) whole++;
      }
    }
    const mean = goes.reduce((p, q) => p + q, 0) / goes.length;
    expect(mean, `${mean} a ball`).toBeGreaterThan(2.5);
    expect(goes.filter((n) => n > 1).length / goes.length, 'more than one').toBeGreaterThan(0.75);
    expect(whole / goes.length, 'all of them').toBeLessThan(0.35);
    // And so it goes in play: one ball, and more than one is gone a second later.
    let most = 0;
    for (let seed = 1; seed <= 5; seed++) {
      const { s, k } = met(jellies, seed);
      let shots = 0;
      s.run(25, () => {
        const j = k.now?.all.find((q: any) => Math.hypot(q.x - s.boat.x, q.z - s.boat.z) < 13 && k.now.all.some((o: any) => o !== q && Math.hypot(o.x - q.x, o.z - q.z) < JELLY.chain));
        if (j && !shots && s.shoot(j)) shots = 1;
        if (!shots && k.now) about(s, k.now.all[0], 10);
      });
      most = Math.max(most, k.popped);
    }
    expect(most).toBeGreaterThan(1);
  });

  test.each(SEEDS)('sharks, seed %i: none rushes while she keeps way on; stopped, one lines up and can be shot', (seed) => {
    const a = met(sharks, seed);
    let rushed = 0;
    a.s.run(40, () => {
      if (a.k.now) about(a.s, a.k.now.wreck, 9);
      rushed += a.k.told.filter((t: any) => t.what === 'turn').length;
    });
    expect(rushed).toBe(0);
    const { s, k } = met(sharks, seed);
    const n = k.now.all.length;
    s.run(150, () => {
      if (!k.now) return;
      const w = k.now.wreck, d = Math.hypot(w.x - s.boat.x, w.z - s.boat.z), f = k.now.all.find((q: any) => q.phase === 'turn' || q.phase === 'rush');
      if (f?.phase === 'turn' && f.pt > 0.2 && f.pt < 1) at(s, { x: f.x, z: f.z });
      if (f && f.pt > 0.7) clear(s, f);
      else if (d > 12) s.steerTo(Math.atan2(w.x - s.boat.x, w.z - s.boat.z));
      else s.helm.throttle = 0;
    }, () => !k.now);
    expect(k.beaten).toBe(n);
    expect(s.hull().hits).toBeLessThanOrEqual(2);
    expect(s.e.gold).toBeGreaterThan(n * PAY.beasts.shark[0] - 1);
  });

  // A shore to the south of her course for the crab.
  const shore = (x: number, z: number): boolean => !(z < AT.z - 38 && Math.abs(x - AT.x) < 40);
  test.each(SEEDS)('the crab, seed %i: shut, a ball rings off it; claws up, it is hurt; its rock is steered clear of', (seed) => {
    const { s, k } = met(crab, seed, { water: shore });
    let clangs = 0, hits = 0;
    const saw = new Set<object>();
    s.run(125, () => {
      for (const t of k.told) {
        if (saw.has(t)) continue;
        saw.add(t);
        if (t.what === 'clang') clangs++;
        if (t.what === 'hit') hits++;
      }
      if (!k.now) return;
      const rock = k.now.rocks[0];
      if (rock && Math.hypot(rock.x - s.boat.x, rock.z - s.boat.z) < 4.5) clear(s, rock);
      else about(s, k.now, 12, 0.6);
      if ((k.now.phase === 'lift' && k.now.pt < 1) || (clangs === 0 && k.now.phase === 'shut')) s.shoot({ x: k.now.x, z: k.now.z });
    }, () => !k.now);
    expect(k.beaten).toBe(1);
    expect(clangs).toBeGreaterThan(0);
    expect(hits).toBeGreaterThanOrEqual(CRAB.hits[0] - 1);
    expect(s.hull().hits).toBeLessThanOrEqual(2);
  });
  test('no shore, no crab', () => {
    const s = seaWith([crab], { kind: 'skiff', at: AT });
    s.helm.throttle = 1;
    s.d.prepare('crab');
    s.run(3);
    expect(contentOf(s.e, crab)!.now).toBeNull();
  });

  test.each(SEEDS)('the manta, seed %i: peaceful to the end unless shot; shot, it is beaten where it falls', (seed) => {
    const a = met(manta, seed);
    let leapt = 0;
    a.s.run(70, () => {
      expect(a.s.d.fighting).toBe(false);
      leapt = Math.max(leapt, a.k.told.filter((t: any) => t.what === 'leap').length);
    }, () => !a.k.now);
    expect(a.k.now).toBeNull();
    expect(a.s.hull().hits).toBe(0);
    expect(leapt).toBeGreaterThan(0);
    const { s, k } = met(manta, seed);
    s.run(148, () => {
      const m = k.now;
      if (!m) return;
      if (m.mark && m.pt > 0.4) clear(s, m.mark);
      else if (m.angry) Object.assign(s.helm, { steer: 0.3, throttle: 0.6 });
      if (!m.angry || (m.phase === 'winded' && m.pt < 1.6)) at(s, m);
    }, () => !k.now);
    expect(k.beaten).toBe(1);
    expect(s.hull().hits).toBeLessThanOrEqual(2);
    expect(s.e.gold).toBeGreaterThanOrEqual(PAY.beasts.manta[0] - 1);
  });

  test.each(SEEDS)('the ghost ship, seed %i: stared at it goes; as it fires it stands, and is beaten', (seed) => {
    const a = met(ghost, seed);
    let faded = false;
    a.s.run(20, () => {
      a.k.aimed(a.k.now && { x: a.k.now.x, z: a.k.now.z });
      faded ||= a.k.now?.phase === 'gone';
    });
    expect(faded).toBe(true);
    const { s, k } = met(ghost, seed);
    expect(s.d.effect.sight).toBe(GHOST.sight);
    s.run(165, () => {
      const g = k.now;
      if (!g) return;
      const solid = g.phase === 'flare' || g.phase === 'stand';
      k.aimed(solid ? { x: g.x, z: g.z } : null);
      if (g.balls[0]) clear(s, g.balls[0]);
      else Object.assign(s.helm, { steer: 0.2, throttle: 1 });
      if (g.phase === 'flare' || (g.phase === 'stand' && g.pt < 0.8)) at(s, g);
    }, () => !k.now);
    expect(k.beaten).toBe(1);
    expect(s.hull().hits).toBeLessThanOrEqual(2);
  });

  test.each(SEEDS)('the old turtle, seed %i: alongside slowly, one chest; come at fast, it goes under', (seed) => {
    const go = (fast: boolean) => {
      const { s, k } = met(turtle, seed), gold = s.e.gold;
      s.run(100, () => {
        if (!k.now) return;
        const d = Math.hypot(k.now.x - s.boat.x, k.now.z - s.boat.z);
        s.steerTo(Math.atan2(k.now.x - s.boat.x, k.now.z - s.boat.z));
        s.helm.throttle = fast ? 1 : d > 13 ? 0.7 : d > TURTLE.half + 3 ? 0.25 : 0;
      }, () => !k.now);
      expect(k.now).toBeNull();
      expect(s.own('old-turtle')).toEqual([]);
      return { gifts: k.gifts, gold: s.e.gold - gold };
    };
    const kind = go(false);
    expect(kind.gifts).toBe(1);
    expect(kind.gold).toBeGreaterThanOrEqual(PAY.beasts.turtle[0] - 1);
    expect(go(true).gifts).toBe(0);
  });

  test('saves of any shape are read', () => {
    for (const r of [jellies, sharks, crab, manta, ghost, turtle] as any[]) for (const bag of [null, 3, [], { met: -1, beaten: 'x' }]) expect(Object.values(r.read(bag))).toEqual([0, 0]);
  });
});
