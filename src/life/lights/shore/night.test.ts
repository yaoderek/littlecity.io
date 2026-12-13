// Home 05's first night: the Empire's own night in the grade, the pool of firelight's reach and strength, and
// the lantern after the third spar.
import { afterEach, describe, expect, test } from 'vitest';
import type { TimeSignal } from '@/life/api';
import { partPhases, timeAt } from '@/life/signals';
import { empireNightOn, gradeAt, gradeColor, leafy, useEmpireNight } from '@/render/grade';
import { POOL_GONE, POOL_R, POOL_STEP, poolReach, poolStrength, sparsBurnt, sparTall } from './firepool.system';
import { lanternWanted } from './lantern.system';
import { ANCHOR_OFF, FIRST_FAR, onRun, stations } from './promised';

afterEach(() => useEmpireNight(false));

const NIGHT: TimeSignal = { phase: 0.8, part: 'night', isDay: false, isDusk: false, isNight: true, isDawn: false, light: 0, seconds: 0 };
const night = (spars: number, glow = 1) => ({ chapter: 1, night: 0.4, spars, glow }) as unknown as Parameters<typeof poolReach>[0];

describe('the Empire’s night', () => {
  test('Free build’s night is as it was until an Empire turns its own on, and again after', () => {
    expect(empireNightOn()).toBe(false);
    const free = JSON.stringify(gradeAt(NIGHT));
    useEmpireNight(true);
    const empire = JSON.stringify(gradeAt(NIGHT));
    expect(empire).not.toBe(free);
    useEmpireNight(false);
    expect(JSON.stringify(gradeAt(NIGHT))).toBe(free);
  });
});

describe('the pool of firelight', () => {
  test('eight columns wide for a fire just lit, wider by each spar, drawn in over embers', () => {
    expect(sparsBurnt(night(5))).toBe(0);
    expect(poolReach(night(5)) * 2).toBe(POOL_R * 2);
    expect(POOL_R * 2).toBe(8);
    expect(poolReach(night(4))).toBeCloseTo(POOL_R + POOL_STEP);
    expect(poolReach(night(2))).toBeGreaterThan(poolReach(night(3)));
    expect(poolReach(night(4, 0.2))).toBeLessThan(poolReach(night(4, 1)));
  });
  test('nothing by day, full in the dark', () => {
    expect(poolStrength(night(5), 0)).toBe(0);
    expect(poolStrength(night(5), 1)).toBeCloseTo(1);
    expect(poolStrength(night(5, 0.2), 1)).toBeLessThan(1);
  });
});

describe('each spar is seen to matter', () => {
  test('the flames stand taller by each spar burnt in the first night, and their own height on any other', () => {
    expect(sparTall(night(5))).toBe(1);
    expect(sparTall(night(4))).toBeGreaterThan(1.15);
    expect(sparTall(night(3)) - sparTall(night(4))).toBeGreaterThan(0.15);
    expect(sparTall(night(2)) - sparTall(night(3))).toBeGreaterThan(0.15);
    expect(sparTall({ chapter: 2, night: 0.4, spars: 0 } as unknown as Parameters<typeof sparTall>[0])).toBe(1);
  });
});

describe('the lantern', () => {
  test('shows once three spars are burnt in the first night, never before or after it', () => {
    expect(lanternWanted(night(3))).toBe(false);
    expect(lanternWanted(night(2))).toBe(true);
    expect(lanternWanted(night(0))).toBe(true);
    expect(lanternWanted({ chapter: 2, night: 0.4, spars: 0 } as unknown as Parameters<typeof lanternWanted>[0])).toBe(false);
  });
  test('the promised boat lies far out inside the picture, nearer with each spar, and at anchor off her berth', () => {
    const fire = { x: 50, z: 50 }, run = { far: { x: 50, z: 86 }, berth: { x: 50, z: 56 } };
    // No picture to ask: the farthest place within FIRST_FAR columns of the fire.
    const open = stations(run, 30, fire, null);
    expect(Math.hypot(onRun(run, open.spar[0], 30).z - fire.z)).toBeLessThanOrEqual(FIRST_FAR);
    expect(Math.hypot(onRun(run, open.spar[0] - 0.25, 30).z - fire.z)).toBeGreaterThan(FIRST_FAR);
    expect(open.spar[0]).toBeLessThan(open.spar[1]);
    expect(open.spar[1]).toBeLessThan(open.spar[2]);
    expect(open.spar[2]).toBeLessThan(open.anchor);
    expect(open.anchor).toBe(30 - ANCHOR_OFF);
    // The picture ends at z = 66: she first shows inside it.
    const framed = stations(run, 30, fire, (p) => p.z <= 66);
    expect(onRun(run, framed.spar[0], 30).z).toBeLessThanOrEqual(66);
    expect(framed.spar[0]).toBeGreaterThan(open.spar[0]);
    // Nothing of her run is in the picture: she still keeps off her anchorage by night.
    expect(stations(run, 30, fire, () => false).spar[0]).toBe(30 - ANCHOR_OFF - 2);
  });
});

describe('the Empire’s dawn and dusk (Home 05b)', () => {
  const p = partPhases();
  const at = (part: 'dawn' | 'dusk', w: number) => gradeAt(timeAt(p[part].start + (p[part].end - p[part].start) * w, 0));
  const paper: [number, number, number] = [0.98, 0.96, 0.9], grass: [number, number, number] = [0.62, 0.76, 0.44];
  const sat = (c: readonly number[]) => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
  test('no moment between night and day is grey-violet: from a fifth of the dawn on the page is warm, and never washed', () => {
    useEmpireNight(true);
    for (let w = 0.2; w <= 0.96; w += 0.02) {
      const g = at('dawn', w);
      const page = gradeColor(paper, g), ground = gradeColor(grass, g);
      expect(page[0] - page[2], `paper at ${w.toFixed(2)}`).toBeGreaterThan(0.08);
      expect(ground[0], `grass at ${w.toFixed(2)}`).toBeGreaterThan(ground[2]);
      expect(sat(ground), `grass at ${w.toFixed(2)}`).toBeGreaterThan(0.25);
    }
  });
  test('dawn goes rose, then apricot, then gold; dusk the same going down', () => {
    useEmpireNight(true);
    const hue = (part: 'dawn' | 'dusk', w: number) => {
      const t = at(part, w).tint;
      return t[1] / t[0];
    };
    // Green over red in the light's colour: low for rose, higher for gold, 1 for the day's white.
    expect(hue('dawn', 0.25)).toBeLessThan(hue('dawn', 0.5));
    expect(hue('dawn', 0.5)).toBeLessThan(hue('dawn', 0.75));
    expect(hue('dusk', 0.28)).toBeGreaterThan(hue('dusk', 0.52));
    expect(at('dusk', 0.76).tint[0]).toBeGreaterThan(at('dusk', 0.76).tint[1]);
    expect(JSON.stringify(at('dusk', 1 - 1e-9).tint.map((v) => v.toFixed(3)))).toBe(JSON.stringify(gradeAt(NIGHT).tint.map((v) => v.toFixed(3))));
  });
  test('Home 05d: at the half of dawn and of dusk the grass is green, the sand apricot; Free build has no such thing', () => {
    const turf: [number, number, number] = [0xb9 / 255, 0xdc / 255, 0x94 / 255], sand: [number, number, number] = [0xf0 / 255, 0xe2 / 255, 0xb6 / 255];
    expect(leafy(turf)).toBe(1);
    expect(leafy(sand)).toBe(0);
    expect(leafy(paper)).toBe(0);
    expect(leafy([0xa7 / 255, 0xd1 / 255, 0xf0 / 255])).toBe(0);
    useEmpireNight(true);
    for (const [part, w] of [['dawn', 0.5], ['dusk', 0.52]] as const) {
      const g = at(part, w);
      const ground = gradeColor(turf, g), beach = gradeColor(sand, g);
      // Green over red on the grass (khaki was red over green); red well over green on the sand.
      expect(ground[1], `grass at the half of ${part}`).toBeGreaterThan(ground[0] * 1.06);
      expect(beach[1] / beach[0], `sand at the half of ${part}`).toBeLessThan(0.7);
      expect(beach[2], `sand at the half of ${part}`).toBeLessThan(beach[1]);
    }
    // The first and last steps are as they were: no share of their own for green things.
    for (const v of at('dawn', 0.25).leaf ?? [1, 1, 1]) expect(v).toBeCloseTo(1, 9);
    for (const v of at('dawn', 0.75).leaf ?? [1, 1, 1]) expect(v).toBeCloseTo(1, 9);
    for (const v of at('dusk', 0.28).leaf ?? [1, 1, 1]) expect(v).toBeCloseTo(1, 9);
    for (const v of at('dusk', 0.76).leaf ?? [1, 1, 1]) expect(v).toBeCloseTo(1, 9);
    useEmpireNight(false);
    for (const w of [0, 0.25, 0.5, 0.75, 1]) for (const part of ['dawn', 'dusk'] as const) expect('leaf' in at(part, w)).toBe(false);
  });
  test('Free build’s dawn and dusk are as they were with the Empire’s switched off', () => {
    const free = [0.1, 0.25, 0.5, 0.75, 0.9].map((w) => JSON.stringify([at('dawn', w), at('dusk', w)]));
    useEmpireNight(true);
    const empire = [0.1, 0.25, 0.5, 0.75, 0.9].map((w) => JSON.stringify([at('dawn', w), at('dusk', w)]));
    useEmpireNight(false);
    expect(empire).not.toEqual(free);
    expect([0.1, 0.25, 0.5, 0.75, 0.9].map((w) => JSON.stringify([at('dawn', w), at('dusk', w)]))).toEqual(free);
  });
  test('the pool pales through the dawn and is gone before the ground is in colour', () => {
    const e = { chapter: 2, night: 1, spars: 0 } as unknown as Parameters<typeof poolStrength>[0];
    expect(poolStrength(e, 0.9, 0.2)).toBeLessThan(poolStrength(e, 0.9, 0.05));
    expect(poolStrength(e, 0.9, POOL_GONE)).toBe(0);
    expect(poolStrength(e, 0.6, 0.5)).toBe(0);
  });
});
