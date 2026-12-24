// The films (Slice 06): every one is well made, its shots go slowly, and what she has seen is kept.
import { describe, expect, it } from 'vitest';
import rules, { FILMS } from './films.rules';
import { collectFilms, defineFilm } from './film';
import { PAPER } from './films.show';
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
  it('the attack on her town: from the first dark of the paper to her hands again in under 7 seconds', () => {
    const f = FILM_LIST.find((x) => x.id === 'raid')!;
    expect(PAPER.close + 0.25 + f.seconds + PAPER.leave).toBeLessThan(7);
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
