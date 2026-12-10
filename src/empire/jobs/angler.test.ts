import { describe, expect, it } from 'vitest';
import { ANGLE, castDistance, createAngler, stepAngler, type Angler, type AnglerEvent, type AnglerInput, type AnglerWorld } from './angler';
import { chances, FISH, lengthOf, pickCatch, worthOf, type Waters } from './catch';

const waters: Waters = { atSea: false, season: 'summer', part: 'day', rain: 0 };
/** A pier at the origin looking along +z over open water (everything with z > 0.5). */
const world: AnglerWorld = { x: 0, z: 0, bearing: 0, waters, water: (_x, z) => z > 0.5 };
const idle: AnglerInput = { held: false, pressed: false, released: false, dx: 0, dy: 0, touch: false };
const DT = 1 / 60;

function run(a: Angler, seconds: number, input: Partial<AnglerInput> = {}, w = world): AnglerEvent[] {
  const all: AnglerEvent[] = [];
  for (let t = 0; t < seconds; t += DT) all.push(...stepAngler(a, w, { ...idle, ...input }, DT));
  return all;
}
function cast(a: Angler, hold: number): AnglerEvent[] {
  const ev = [...stepAngler(a, world, { ...idle, held: true, pressed: true }, DT)];
  ev.push(...run(a, hold - DT, { held: true }));
  ev.push(...stepAngler(a, world, { ...idle, released: true }, DT));
  ev.push(...run(a, 1.2));
  return ev;
}

describe('the cast', () => {
  it('throws 2 to 9 squares for 0.3 to 1.5 seconds of hold', () => {
    expect(castDistance(0.1)).toBe(2);
    expect(castDistance(0.3)).toBe(2);
    expect(castDistance(0.9)).toBeCloseTo(5.5);
    expect(castDistance(1.5)).toBe(9);
    expect(castDistance(4)).toBe(9);
  });
  it('lands the float the way the eye looks, in the water', () => {
    const a = createAngler(7, world, 4);
    const ev = cast(a, 1.5);
    expect(ev.some((e) => e.type === 'cast')).toBe(true);
    const plop = ev.find((e) => e.type === 'plop');
    expect(plop && plop.type === 'plop' && plop.water).toBe(true);
    expect(a.float!.z).toBeGreaterThan(8);
    expect(Math.abs(a.float!.x)).toBeLessThan(0.01);
    expect(a.phase).toBe('wait');
  });
  it('a finger dragging while held looks round instead of casting', () => {
    const a = createAngler(7, world, 0);
    stepAngler(a, world, { ...idle, held: true, pressed: true, touch: true }, DT);
    stepAngler(a, world, { ...idle, held: true, touch: true, dx: ANGLE.lookNotCast + 5 }, DT);
    expect(a.phase).toBe('ready');
  });
  it('a cast onto dry land waits for nothing; holding reels it back', () => {
    const a = createAngler(3, world, 0);
    const back: AnglerWorld = { ...world, bearing: Math.PI }; // turned round to face the land
    stepAngler(a, back, { ...idle, held: true, pressed: true }, DT);
    run(a, 0.6, { held: true }, back);
    stepAngler(a, back, { ...idle, released: true }, DT);
    run(a, 1.2, {}, back);
    expect(a.float?.water).toBe(false);
    expect(run(a, 20, {}, back).some((e) => e.type === 'bite')).toBe(false);
    expect(run(a, 3, { held: true }, back).some((e) => e.type === 'retrieved')).toBe(true);
    expect(a.phase).toBe('ready');
  });
});

describe('the wait and the bite', () => {
  it('bites within 3 to 9 seconds, nibbling first now and then', () => {
    let nibbled = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const a = createAngler(seed, world, 3);
      cast(a, 1);
      const ev = run(a, 16);
      const bite = ev.findIndex((e) => e.type === 'bite');
      expect(bite).toBeGreaterThanOrEqual(0);
      nibbled += ev.slice(0, bite).filter((e) => e.type === 'nibble').length;
    }
    expect(nibbled).toBeGreaterThan(0);
  });
  it('never waits longer than 9 seconds for a bite, even for a fish swimming up from far off', () => {
    for (let seed = 1; seed <= 60; seed++) {
      // No fish about: the one that takes it comes from far.
      const a = createAngler(seed, world, 0);
      cast(a, 1.5);
      expect(a.waiting!.biteAt).toBeLessThanOrEqual(ANGLE.waitMost);
      expect(run(a, ANGLE.waitMost + 0.1).some((e) => e.type === 'bite')).toBe(true);
    }
  });
  it('a float landed by a fish halves the wait, and that fish is the one that bites', () => {
    const a = createAngler(5, world, 0);
    a.shadows.push({ id: 99, kind: 'cod', x: 0, z: 5.6, heading: 0, speed: 0, mode: 'roam' });
    a.nextShadow = 100;
    cast(a, 0.9);
    expect(a.waiting?.shadow).toBe(99);
    expect(a.waiting?.kind).toBe('cod');
    expect(a.waiting!.biteAt).toBeLessThanOrEqual(ANGLE.waitMost * ANGLE.nearShare);
  });
  it('pulling on a nibble scares the fish off', () => {
    for (let seed = 1; seed < 40; seed++) {
      const a = createAngler(seed, world, 3);
      cast(a, 1);
      if (!a.waiting || a.waiting.nibbles.length === 0) continue;
      const until = a.waiting.nibbles[0]! + 0.05;
      run(a, until - a.t);
      const ev = stepAngler(a, world, { ...idle, pressed: true, held: true }, DT);
      expect(ev.some((e) => e.type === 'scared')).toBe(true);
      return;
    }
    throw new Error('no nibble in 40 casts');
  });
  it('a bite not struck within 0.7 seconds is missed; struck in time it is on', () => {
    const a = createAngler(11, world, 3);
    cast(a, 1);
    const ev = run(a, 16);
    expect(ev.some((e) => e.type === 'bite')).toBe(true);
    // run() went on past the window
    expect(ev.some((e) => e.type === 'missed')).toBe(true);
    const b = createAngler(11, world, 3);
    cast(b, 1);
    for (let i = 0; i < 16 * 60 && b.phase !== 'bite'; i++) stepAngler(b, world, idle, DT);
    run(b, 0.4);
    expect(stepAngler(b, world, { ...idle, pressed: true, held: true }, DT).some((e) => e.type === 'hooked')).toBe(true);
    expect(b.phase).toBe('fight');
  });
});

function hooked(seed: number, kind: 'sprat' | 'halibut'): Angler {
  const a = createAngler(seed, world, 0);
  a.shadows.push({ id: 50, kind, x: 0, z: 5.6, heading: 0, speed: 0, mode: 'roam' });
  a.nextShadow = 51;
  cast(a, 0.9);
  a.waiting!.kind = kind;
  a.waiting!.nibbles = [];
  for (let i = 0; i < 16 * 60 && a.phase !== 'bite'; i++) stepAngler(a, world, idle, DT);
  stepAngler(a, world, { ...idle, pressed: true, held: true }, DT);
  return a;
}

describe('the fight', () => {
  it('runs two to five times, by the fish', () => {
    expect(hooked(1, 'sprat').fight!.runsLeft).toBe(2);
    expect(hooked(1, 'halibut').fight!.runsLeft).toBe(5);
  });
  it('a small fish reeled steadily is landed', () => {
    const a = hooked(2, 'sprat');
    const ev = run(a, 12, { held: true });
    expect(ev.some((e) => e.type === 'landed')).toBe(true);
    expect(ev.some((e) => e.type === 'snap')).toBe(false);
  });
  it('reeling hard through every run of a big fish breaks the line', () => {
    const a = hooked(3, 'halibut');
    const ev = run(a, 40, { held: true });
    expect(ev.some((e) => e.type === 'snap')).toBe(true);
  });
  it('letting go in the runs and reeling between lands even a halibut', () => {
    const a = hooked(4, 'halibut');
    const all: AnglerEvent[] = [];
    for (let i = 0; i < 90 * 60 && a.phase === 'fight'; i++) all.push(...stepAngler(a, world, { ...idle, held: a.fight!.run <= 0 }, DT));
    expect(all.some((e) => e.type === 'landed')).toBe(true);
  });
  it('letting go in a run gives the fish line', () => {
    const a = hooked(5, 'halibut');
    for (let i = 0; i < 600 && a.fight!.run <= 0; i++) stepAngler(a, world, idle, DT);
    const before = a.fight!.d;
    run(a, 0.3);
    expect(a.fight!.d).toBeGreaterThan(before);
  });
});

describe('the catch', () => {
  it('twelve fish worth 3 to 40', () => {
    expect(FISH).toHaveLength(12);
    for (const f of FISH) {
      expect(worthOf(f.kind, f.cm[0], false)).toBeGreaterThanOrEqual(3);
      expect(worthOf(f.kind, f.cm[1], false)).toBeLessThanOrEqual(40);
    }
  });
  it('the shoals fish only off a Rich shoals island or at sea; night fish only at night', () => {
    const kinds = (w: Waters): string[] => chances(w).map((c) => c.kind);
    expect(kinds(waters)).not.toContain('halibut');
    expect(kinds({ ...waters, atSea: true })).toContain('halibut');
    expect(kinds({ ...waters, atSea: true })).toContain('dory');
    expect(kinds(waters)).not.toContain('eel');
    expect(kinds({ ...waters, part: 'night' })).toContain('eel');
    expect(kinds({ ...waters, season: 'winter', part: 'night' })).toContain('cod');
    expect(kinds(waters)).toEqual(expect.arrayContaining(['boot', 'bottle', 'chest']));
  });
  it('is the same for the same seed', () => {
    expect(pickCatch(9, 3, waters)).toBe(pickCatch(9, 3, waters));
    expect(lengthOf('cod', 9, 3)).toBe(lengthOf('cod', 9, 3));
  });
  it('halves once the shoal thins', () => {
    expect(worthOf('cod', 80, true)).toBe(Math.round(worthOf('cod', 80, false) / 2));
  });
});
