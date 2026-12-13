// The first day and the first night run on by her play (Home 06a4, ./runon.ts): the quick player's dusk is
// called and comes without a jump; the slow player's dusk falls where it fell; no later day or night is
// touched; the dawn is called by the last spar and its note, and not for a fire let go out; a save opened
// again, or an older one, is read without a throw and its hour is never jumped.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { Stage } from '@/app/lights-ready';
import { skyNow } from '@/app/lights';
import { loadContentRules } from '@/empire/lights/shared/content';
import { FIRE_NIGHT } from '@/empire/lights/home/tuning';
import { FIRST_DARK } from '@/empire/lights/sky';
import type { Empire } from '@/empire/lights-api';
import { partPhases } from '@/life/signals';
import { TIME } from '@/style/time';
import { setBuildGate } from '@/world/world';
import { firstRoof } from '../home/scenes/second-block.scene';
import { DAWN_IN, DAY_RUN, DUSK_IN, NIGHT_RUN, NIGHT_WAIT, newRunOn, stepRunOn, type RunFacts } from './runon';
import { runFacts } from './runon.system';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const LOOP = TIME.day + TIME.dusk + TIME.night + TIME.dawn;
const DT = 0.1;
const P = partPhases();
const wrap = (p: number): number => ((p % 1) + 1) % 1;
/** Seconds of sky from one phase on to another. */
const ahead = (from: number, to: number): number => wrap(to - from) * LOOP;
const day = (over: Partial<RunFacts> = {}): RunFacts => ({ first: 'day', roof: true, found: true, spars: 5, night: 0, embers: false, reading: false, ...over });
const night = (over: Partial<RunFacts> = {}): RunFacts => ({ first: 'night', roof: true, found: true, spars: 0, night: 0.4, embers: false, reading: false, ...over });

/**
 * The sky as the shell runs it for `secs` seconds from `phase` (its own pace, and the run's word where it has
 * one). Answers where it ends, the second the sky's part first read `until`, and the longest step of one frame
 * in seconds of sky.
 */
function play(f: (t: number) => RunFacts, phase: number, secs: number, until: 'dusk' | 'dawn' | 'night'): { phase: number; at: number | null; step: number; nights: number[] } {
  const st = newRunOn();
  let at: number | null = null, step = 0;
  const nights: number[] = [];
  for (let t = 0; t < secs; t += DT) {
    const before = phase;
    phase = wrap(phase + DT / LOOP);
    const on = stepRunOn(st, f(t), phase, DT);
    if (on) {
      phase = on.phase;
      if (on.night !== null) nights.push(on.night);
    }
    step = Math.max(step, ahead(before, phase));
    if (at === null && skyNow(phase).part === until) at = t;
  }
  return { phase, at, step, nights };
}

describe('the first dusk is called by her play', () => {
  // A new Empire's sky opens at the dawn's start; she has her roof and her Discovery fifteen seconds in.
  const quick = wrap(P.dawn.start + 15 / LOOP);

  test('the roof up and the first Discovery found: dusk begins about 45 seconds later, and never at a jump', () => {
    const r = play(() => day(), quick, 60, 'dusk');
    expect(r.at).not.toBeNull();
    expect(r.at!).toBeGreaterThan(DAY_RUN - 1);
    expect(r.at!).toBeLessThan(DAY_RUN + 1);
    // No frame moves the sky more than a second and a quarter of its own time (by the sky's own pace, 0.1 s).
    expect(r.step).toBeLessThan(1.25);
    // Left to itself the dusk was five minutes off.
    expect(ahead(quick, P.dusk.start)).toBeGreaterThan(290);
  });

  test('the run begins and ends gently, and ends in the dusk with most of the dusk still to come', () => {
    const st = newRunOn();
    const first = stepRunOn(st, day(), quick, DT)!;
    expect(ahead(quick, first.phase)).toBeLessThan(0.05);
    // Played to the frame the run lets go of the sky: a little after the dusk began, well before a minute.
    let phase = quick, secs = 0;
    for (let on: ReturnType<typeof stepRunOn> = first; on; secs += DT) {
      phase = on.phase;
      on = stepRunOn(st, day(), wrap(phase + DT / LOOP), DT);
    }
    expect(secs).toBeGreaterThan(DAY_RUN);
    expect(secs).toBeLessThan(60);
    const sky = skyNow(phase);
    expect(sky.part).toBe('dusk');
    expect(sky.progress).toBeGreaterThan(DUSK_IN - 0.01);
    expect(sky.progress).toBeLessThan(DUSK_IN + 0.03);
  });

  test('no roof, or no Discovery: the afternoon is as long as it is today', () => {
    for (const f of [day({ found: false }), day({ roof: false })]) {
      const r = play(() => f, quick, 330, 'dusk');
      expect(r.at! + 15).toBeCloseTo(TIME.dawn + TIME.day, 0);
      expect(r.step).toBeLessThan(0.11);
    }
  });

  test('the slow player: a Discovery found when dusk is under a minute off changes nothing', () => {
    const late = wrap(P.dusk.start - 30 / LOOP);
    const st = newRunOn();
    expect(stepRunOn(st, day(), late, DT)).toBeNull();
    const r = play(() => day(), late, 60, 'dusk');
    expect(r.at!).toBeCloseTo(30, 0);
    expect(r.step).toBeLessThan(0.11);
  });

  test('a slower player still has her 45 seconds: found two minutes before dusk, dusk begins 45 seconds on', () => {
    const r = play(() => day(), wrap(P.dusk.start - 120 / LOOP), 60, 'dusk');
    expect(r.at!).toBeGreaterThan(DAY_RUN - 1);
    expect(r.at!).toBeLessThan(DAY_RUN + 1);
  });

  test('a later day is never called: the same town past its first night keeps the day\'s length', () => {
    const r = play(() => day({ first: 'done' }), quick, 330, 'dusk');
    expect(r.at! + 15).toBeCloseTo(TIME.dawn + TIME.day, 0);
    const n = play(() => night({ first: 'done' }), wrap(P.night.start + 40 / LOOP), 80, 'dawn');
    expect(n.at!).toBeCloseTo(TIME.night - 40, 0);
  });
});

describe('the first dawn is called by her play', () => {
  const fed = wrap(P.night.start + 40 / LOOP);

  test('the last spar on the fire and its note read: the dawn begins within 20 seconds, never at a jump, the rules\' night held', () => {
    const r = play(() => night(), fed, 30, 'dawn');
    expect(r.at!).toBeGreaterThan(NIGHT_WAIT);
    expect(r.at!).toBeLessThan(20);
    expect(r.step).toBeLessThan(1.25);
    expect(new Set(r.nights)).toEqual(new Set([0.4]));
    const end = play(() => night(), fed, NIGHT_WAIT + NIGHT_RUN + 0.3, 'dawn');
    expect(skyNow(end.phase).part).toBe('dawn');
    expect(skyNow(end.phase).progress).toBeLessThan(DAWN_IN + 0.03);
  });

  test('a spar still on the sand, a fire let go out, or the note unread: the night is as long as it is today', () => {
    for (const f of [night({ spars: 1 }), night({ embers: true }), night({ reading: true })]) {
      const r = play(() => f, fed, 80, 'dawn');
      expect(r.at!).toBeCloseTo(TIME.night - 40, 0);
      expect(r.step).toBeLessThan(0.11);
    }
  });

  test('the note read late: the dawn is called from then', () => {
    const r = play((t) => night({ reading: t < 10 }), fed, 40, 'dawn');
    expect(r.at!).toBeGreaterThan(10 + NIGHT_WAIT);
    expect(r.at!).toBeLessThan(30);
  });

  test('dawn a few seconds off already: nothing is done', () => {
    const r = play(() => night(), wrap(P.night.end - 12 / LOOP), 20, 'dawn');
    expect(r.at!).toBeCloseTo(12, 0);
    expect(r.step).toBeLessThan(0.11);
  });
});

describe('what the run reads of a real Empire', () => {
  test('a new town: nothing until the roof and the first Discovery; then the day is called', () => {
    const st = new Stage(7);
    expect(runFacts(st.e, false)).toMatchObject({ first: 'day', roof: false, found: false });
    const [x, z] = firstRoof(st);
    expect(runFacts(st.e, false)).toMatchObject({ first: 'day', roof: true, found: false });
    // The second Block beside the first roof: the first shape, her first Discovery.
    st.b.block('house', x + 1, st.b.onTerrain(x, z) - 1, z, { color: 2 });
    st.look();
    st.tick(1);
    expect(runFacts(st.e, false)).toMatchObject({ first: 'day', roof: true, found: true });
  }, 120_000);

  test('the first night: five spars fed and the fire bright is the call; the rules\' night held, the fire does not fall to embers as the hours are hurried', () => {
    const st = new Stage(7);
    firstRoof(st);
    st.tickTo(FIRST_DARK + 4);
    expect(runFacts(st.e, false)).toMatchObject({ first: 'night', spars: 5 });
    for (let i = 0; i < 5; i++) st.e.feedSpar();
    const f = runFacts(st.e, false);
    expect(f).toMatchObject({ first: 'night', spars: 0, embers: false, reading: false });
    expect(runFacts(st.e, true).reading).toBe(true);
    // As the shell tells it while the night runs on (src/app/main.ts followSky): never past where it was held.
    const held = f.night;
    for (let p = held; p < 1; p += 0.02) st.e.sky('night', Math.min(p, held));
    expect(st.e.glow).toBe(1);
    expect(runFacts(st.e, false).embers).toBe(false);
    // Told the hurried hours themselves, the same fire is down to embers before the dawn: why it is held.
    for (let p = held; p < 1; p += 0.02) st.e.sky('night', p);
    expect(st.e.glow).toBe(FIRE_NIGHT.glow[2]);
    expect(runFacts(st.e, false).embers).toBe(true);
    // The dawn: the first night is over, and nothing more is ever called.
    st.e.sky('dawn', 0.05);
    expect(runFacts(st.e, false).first).toBe('done');
  }, 120_000);

  test('an older Empire, or a fake with none of the newer things: read without a throw, and its hour is not jumped', () => {
    const old = { chapter: 1, night: 0, homes: 1 } as unknown as Empire;
    expect(runFacts(old, false)).toMatchObject({ first: 'day', roof: true, found: false, spars: 0, embers: false });
    expect(runFacts({ chapter: 4, night: 0, homes: 9 } as unknown as Empire, false).first).toBe('done');
    // A save opened again in its first afternoon with its roof and its Discovery: the first frame moves the sky by nothing that is seen.
    const mid = wrap(P.day.start + 100 / LOOP);
    const on = stepRunOn(newRunOn(), day(), mid, DT)!;
    expect(ahead(mid, on.phase)).toBeLessThan(0.05);
  });
});
