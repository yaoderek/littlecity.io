// The films (Slice 06): every one is well made, its shots go slowly, and what she has seen is kept.
import { describe, expect, it } from 'vitest';
import rules, { FILMS } from './films.rules';
import { collectFilms, defineFilm } from './film';
import { COMING, COMING_SECONDS, toGo } from '../fighting/town-attack/acting';
import { FLIGHT, flight, flightSeconds, orbitOf, overland, paceAt, smooth, stillToGo } from './flight';
import { FILM_LIST } from './index';
import { eyeAt, pointOf, shotAt, type Shot } from './shots';

const SHOTS: readonly Shot[] = [
  { till: 2, from: { eye: [0, 2, -4], at: [0, 0, 0], fov: 40 }, to: { eye: [1, 2, -4], at: [0, 0, 0], fov: 40 } },
  { till: 5, from: { eye: [6, 1, 0], at: [0, 1, 0], fov: 30 }, to: { eye: [5, 1, 0], at: [0, 1, 0], fov: 30 }, move: 'rest' },
];

describe('(Slice 06) the films', () => {
  it('are found by their names, each once, its name said and its still inside it', () => {
    const ids = FILM_LIST.map((f) => f.id);
    for (const id of ['kraken', 'serpent', 'storm', 'storm-out', 'ironclad', 'raid']) expect(ids).toContain(id);
    // Every wonder on the chart has its first meeting.
    expect(ids.filter((id) => id.startsWith('wonder-')).length).toBe(11);
    expect(new Set(FILM_LIST.map((f) => f.id)).size).toBe(FILM_LIST.length);
    for (const f of FILM_LIST) {
      expect(f.name().length, f.id).toBeGreaterThan(1);
      expect(f.named === Infinity || f.named < f.seconds - 1.2, f.id).toBe(true);
      expect(f.still, f.id).toBeLessThan(f.seconds);
    }
  });
  it('are 4 to 12 seconds long, and no two share a name', () => {
    const def = { id: 'x', name: () => 'X', seconds: 3, named: 1, still: 1, shots: () => SHOTS, open: () => ({ step() {}, close() {} }) };
    expect(() => defineFilm(def)).toThrow();
    const a = defineFilm({ ...def, seconds: 5 });
    expect(() => collectFilms({ a: { default: a }, b: { default: defineFilm({ ...def, seconds: 6 }) } })).toThrow();
  });
  it('cut from shot to shot, and never leap within one', () => {
    expect(shotAt(SHOTS, 1.99).i).toBe(0);
    expect(shotAt(SHOTS, 2).i).toBe(1);
    expect(shotAt(SHOTS, 99)).toEqual({ i: 1, u: 1 });
    const f = { x: 100, z: 50, heading: 30, side: 1 as const };
    for (let t = 0; t < 5; t += 1 / 60) {
      if (shotAt(SHOTS, t).i !== shotAt(SHOTS, t + 1 / 60).i) continue;
      const a = eyeAt(SHOTS, t, f, 1.6), b = eyeAt(SHOTS, t + 1 / 60, f, 1.6);
      expect(Math.hypot(a.eye[0] - b.eye[0], a.eye[2] - b.eye[2])).toBeLessThan(0.05);
    }
  });
  it('travel from shot to shot where one says so, and never leap on the way, nor before their start nor past their end', () => {
    const go: readonly Shot[] = [SHOTS[0]!, { ...SHOTS[1]!, into: 1.2 }], f = { x: 100, z: 50, heading: 30, side: 1 as const }, d = 1 / 240;
    const v = (t: number): number[] => {
      const a = eyeAt(go, t, f, 1.6), b = eyeAt(go, t + d, f, 1.6);
      return [...a.eye.map((x, i) => (b.eye[i]! - x) / d), (b.fov - a.fov) / d];
    };
    // (Its speed never jumps: not at the cut that was, nor where it arrives.)
    for (let t = -1.5; t < 6; t += d) for (const [i, x] of v(t + d).entries()) expect(Math.abs(x - v(t)[i]!), `${t}`).toBeLessThan(0.35);
  });
  it('are told from her: ahead is her bow, and the other side is its mirror', () => {
    const f = { x: 10, z: 20, heading: 0, side: 1 as const };
    const ahead = pointOf(f, [0, 0, 5]), right = pointOf(f, [3, 0, 0]), left = pointOf({ ...f, side: -1 }, [3, 0, 0]);
    expect([ahead[0], ahead[2]]).toEqual([10, 15]);
    expect(right[0] - 10).toBeCloseTo(-(left[0] - 10));
    expect(Math.abs(right[0] - 10)).toBeCloseTo(3);
  });
  it('have a wider lens on a narrow picture', () => {
    const f = { x: 0, z: 0, heading: 0, side: 1 as const };
    expect(eyeAt(SHOTS, 0, f, 0.46).fov).toBeGreaterThan(eyeAt(SHOTS, 0, f, 1.6).fov + 10);
  });
  it('are remembered with where they were; a broken or older save reads as none seen', () => {
    expect(rules.read(undefined)).toEqual({ seen: {} });
    expect(rules.read({ seen: { kraken: { x: 'a' }, serpent: { x: 1, z: 2, heading: 3 }, storm: null } })).toEqual({ seen: { serpent: { x: 1, z: 2, heading: 3 } } });
    const mine = { seen: { storm: { x: 1, z: 2, heading: 3, kind: 'galleon', look: 7 } } };
    expect(rules.read(JSON.parse(JSON.stringify(mine)))).toEqual(mine);
    // (A ship no game has: the place is kept, the ship is not.)
    expect(rules.read({ seen: { storm: { x: 1, z: 2, heading: 3, kind: 'submarine', look: 7 } } })).toEqual({ seen: { storm: { x: 1, z: 2, heading: 3 } } });
    expect(FILMS.apart).toBeGreaterThan(FILMS.grace);
  });
});

describe('(Slice 06) from play into a film and home', () => {
  const HELM = { eye: [104, 5.2, 57], yaw: 28, pitch: -17, fov: 48 } as const, SHOT = { eye: [96, 2.6, 44], yaw: 171, pitch: 4, fov: 36 } as const, MID = { x: 100, z: 50 };
  const apart = (a: { eye: readonly number[]; yaw: number; pitch: number; fov: number }, b: typeof a): number => Math.max(...a.eye.map((x, i) => Math.abs(x - b.eye[i]!)), Math.abs(((a.yaw - b.yaw + 540) % 360) - 180), Math.abs(a.pitch - b.pitch), Math.abs(a.fov - b.fov));
  it('the first picture is her own and so is the last, to a hair, and it leaves and lands at rest', () => {
    expect(apart(flight(HELM, SHOT, 0, MID), HELM)).toBe(0);
    expect(apart(flight(HELM, SHOT, 1, MID), SHOT)).toBe(0);
    // (Close to either end it is close to that end: no jump hides between the two.)
    expect(apart(flight(HELM, SHOT, 1e-7, MID), HELM)).toBeLessThan(1e-4);
    expect(apart(flight(HELM, SHOT, 1 - 1e-7, MID), SHOT)).toBeLessThan(1e-4);
    expect(smooth(1 / 90) * 90).toBeLessThan(0.05);
  });
  it('goes round what it is about, never through it, and never leaps', () => {
    const far = { eye: [100, 3, 90], yaw: 0, pitch: 0, fov: 50 } as const, over = { eye: [101, 9, 30], yaw: 180, pitch: 0, fov: 40 } as const;
    let was = flight(far, over, 0, MID);
    for (let s = 0.005; s <= 1; s += 0.005) {
      const e = flight(far, over, s, MID);
      expect(Math.hypot(e.eye[0] - MID.x, e.eye[2] - MID.z)).toBeGreaterThan(19);
      expect(apart(e, was)).toBeLessThan(3);
      was = e;
    }
  });
  it('a long way goes up and over and comes down, never leaps in the picture, and starts and ends on the very views', () => {
    const there = { eye: [700, 1.6, 300], yaw: 200, pitch: 0.5, fov: 44 } as const, a = orbitOf(HELM), b = orbitOf(there);
    expect(apart(overland(a, b, 0), HELM)).toBeLessThan(1e-9);
    expect(apart(overland(a, b, 1), there)).toBeLessThan(1e-9);
    expect(apart(overland(a, b, 1e-6), HELM)).toBeLessThan(0.01);
    expect(apart(overland(a, b, 1 - 1e-6), there)).toBeLessThan(0.01);
    let was = overland(a, b, 0), top = 0, turned = 0;
    for (let i = 1; i <= 200; i++) {
      const e = overland(a, b, i / 200), up = Math.max(e.eye[1], was.eye[1], 4);
      // (How far it goes in a step, for how high it is: what the picture moves by.)
      expect(Math.hypot(...e.eye.map((x, k) => x - was.eye[k]!)) / up, `${i}`).toBeLessThan(0.35);
      if (e.eye[1] < was.eye[1] && turned === 0) turned = i;
      // (Up once and down once.)
      if (turned > 0) expect(e.eye[1], `${i}`).toBeLessThanOrEqual(was.eye[1] + 0.05);
      top = Math.max(top, e.eye[1]);
      was = e;
    }
    expect(top).toBeGreaterThan(120);
  });
  it('the raid is over in five seconds, both ways with it, and they are still coming as she looks', () => {
    const raid = FILM_LIST.find((f) => f.id === 'raid')!;
    expect(raid.way!.in + raid.seconds + raid.way!.out).toBeLessThanOrEqual(5);
    expect(toGo(raid.way!.in + 0.5)).toBeGreaterThan(COMING.from * 0.4);
    expect(toGo(0)).toBeCloseTo(COMING.from, 6);
    expect(toGo(COMING_SECONDS + 0.01)).toBe(0);
    for (let t = 0; t < 8; t += 1 / 60) expect(toGo(t) - toGo(t + 1 / 60)).toBeGreaterThanOrEqual(0);
  });
  it('takes 1 to 1.8 seconds, skipped about half a one', () => {
    for (const b of [HELM, SHOT, { ...SHOT, eye: [400, 60, 400] as const }]) {
      expect(flightSeconds(HELM, b)).toBeGreaterThanOrEqual(1);
      expect(flightSeconds(HELM, b)).toBeLessThanOrEqual(1.8);
    }
    expect(flightSeconds(HELM, SHOT, true)).toBeLessThan(0.6);
    expect(flightSeconds(HELM, { ...SHOT, eye: [400, 60, 400] }, true)).toBeLessThanOrEqual(0.75);
  });
  it('the world slows to a stand and she comes to rest where the film was told she would', () => {
    expect([paceAt(0), paceAt(FLIGHT.slows)]).toEqual([1, 0]);
    let gone = 0;
    const d = 1e-4, all = stillToGo(0);
    for (let t = 0; t < FLIGHT.slows; t += d) {
      gone += paceAt(t) * d;
      expect(Math.abs(gone + stillToGo(t + d) - all)).toBeLessThan(1e-3);
    }
  });
});
