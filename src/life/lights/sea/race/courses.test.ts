// The courses of the Stacks (Sea 44), sailed on the chart's real rock: each by every boat that may enter, alone and in the field.
import { describe, expect, test } from 'vitest';
import { CRAFT } from '@/empire/lights/sea/tuning';
import { headingOf, hullFits, hullOf, overlapOf, type Boat, type HullBox } from '@/empire/voyage/sailing';
import { depthIn } from '@/empire/voyage/solid';
import { geography } from '@/world/big/geography/geography';
import { COURSES, grid, marks, MEDALS, medalFor, SHARE, timeFor, type Course } from './courses';
import { boxAt, ENTRANTS, HARBOUR, JETTY_HULL, MOORED } from './dock';
import { pilot, pilotAt } from './pilot';
import { boxOfFall, boxOfRival, startRace } from './run';

const land = geography(5), solid = (x: number, z: number): boolean => land.height[Math.floor(x) + Math.floor(z) * land.size]! > 0;
const DT = 1 / 30;

/** One race sailed by a helmsman of this boat who never tires; the deepest any rival ever lay in rock or in another hull. */
function sail(c: Course, kind: (typeof ENTRANTS)[number], dir: number) {
  const wind = { dirX: Math.cos(dir), dirZ: Math.sin(dir), strength: 0.6 }, run = startRace(c), s = grid(c, c.rivals.length + 1).at(-1)!, [long, beam] = hullOf(kind);
  const b: Boat & { long: number; beam: number } = { x: s.x, z: s.z, heading: headingOf(...s.heading), speed: 0, throttle: 0, long, beam }, p = pilotAt(c.line, 0);
  let rock = 0, hull = 0, struck = 0;
  while (!run.over && run.t < 200) {
    if (run.t >= 0) pilot(b, p, { kind, pace: 1, look: 11 }, c.line, wind, solid, [...run.rocks.filter((r) => r.down && !r.gone).map((r) => boxOfFall(r.fall)), ...(run.maw?.hulls() ?? [])], run.rivals.map(boxOfRival), null, DT, run.pace, marks(c), run.maw?.shun());
    struck += run.step(DT, b, { wind: () => wind, solid, hulls: [JETTY_HULL] }).struck.filter((q) => q === 'her').length;
    const boxes: HullBox[] = run.rivals.map(boxOfRival);
    for (let i = 0; i < boxes.length; i++) {
      rock = Math.max(rock, depthIn(solid, boxes[i]!), overlapOf(boxes[i]!, JETTY_HULL));
      for (let k = 0; k < i; k++) hull = Math.max(hull, overlapOf(boxes[i]!, boxes[k]!));
    }
  }
  return { run, rock, hull, struck };
}
/** Alone, the field out of the way: the good line. */
const alone = (c: Course): Course => ({ ...c, rivals: [] });

describe.each(COURSES.map((c) => [c.id, c] as const))('%s', (_, c) => {
  test('its line, gates, grid and falls lie on open water; the gates come in their order', () => {
    for (const p of c.line) expect(solid(p.x, p.z), `${p.x},${p.z}`).toBe(false);
    const all = marks(c);
    expect(all.map((m) => m.gate)).toEqual(c.way.flat());
    for (let i = 1; i < all.length; i++) expect(all[i]!.at).toBeGreaterThan(all[i - 1]!.at);
    for (const m of all) {
      expect(Math.hypot(c.line[m.at]!.x - m.x, c.line[m.at]!.z - m.z)).toBeLessThan(2);
      for (const s of [-1, 1]) expect(solid(m.x - m.uz * m.half * s, m.z + m.ux * m.half * s), `buoy of ${m.gate}`).toBe(false);
    }
    grid(c, 5).forEach((s, i) => expect(hullFits(solid, s.x, s.z, headingOf(...s.heading)), `slot ${i}`).toBe(true));
    for (const f of c.falls) expect(solid(f.x, f.z), `${f.x},${f.z}`).toBe(false);
  });

  test('a good line takes about a minute and a quarter, and the medals are measured from it', () => {
    const t = [0, 2, 4].map((d) => sail(alone(c), 'sloop', d).run.t), mean = t.reduce((a, b) => a + b) / 3;
    expect(mean).toBeGreaterThan(60);
    expect(mean).toBeLessThan(100);
    expect(Math.abs(mean / c.good - 1), `good is ${mean.toFixed(1)}`).toBeLessThan(0.03);
    expect(MEDALS.map((m) => c.good / timeFor(c, m))).toEqual(MEDALS.map((m) => expect.closeTo(SHARE[m], 2)));
    expect([timeFor(c, 'bronze') + 1, timeFor(c, 'bronze'), timeFor(c, 'silver'), timeFor(c, 'gold')].map((q) => medalFor(c, q))).toEqual([null, 'bronze', 'silver', 'gold']);
  });

  test.each(ENTRANTS)('a %s gets round it in the field; no rival touches rock, the dock or another', (kind) => {
    const { run, rock, hull } = sail(c, kind, 1);
    expect(run.over).toBe('home');
    expect(run.done).toBe(run.marks.length);
    expect(run.t).toBeLessThan(140);
    expect(rock).toBeLessThan(0.12);
    expect(hull).toBeLessThan(0.12);
  });

  test('the rivals all come home, near one another, the quickest between bronze and gold', () => {
    const { run } = sail(c, 'sloop', 3), far = { x: 700, z: 700, heading: 0, speed: 0, throttle: 0, long: 4, beam: 1 };
    for (let i = 0; i < 60 / DT && run.rivals.some((s) => s.time === null); i++) run.step(DT, far, { wind: () => ({ dirX: 1, dirZ: 0, strength: 0.6 }), solid, hulls: [] });
    const t = run.rivals.map((s) => s.time ?? Infinity);
    expect(Math.max(...t)).toBeLessThan(125);
    expect(Math.min(...t)).toBeLessThan(timeFor(c, 'bronze'));
    expect(Math.min(...t)).toBeGreaterThan(timeFor(c, 'gold'));
  });
});

test('at the dock: every mooring on open water, clear of the others and the jetty; the harbour for her ships too', () => {
  const boxes = [...MOORED.map(boxAt), JETTY_HULL];
  for (const b of MOORED.map(boxAt)) expect(depthIn(solid, b)).toBeLessThan(0.02);
  for (let i = 0; i < boxes.length; i++) for (let k = 0; k < i; k++) expect(overlapOf(boxes[i]!, boxes[k]!), `${i} ${k}`).toBeLessThanOrEqual(0);
  for (const h of HARBOUR) expect(hullFits(solid, h.x, h.z, h.heading)).toBe(true);
  expect(ENTRANTS.every((k) => CRAFT[k].top >= 2.8)).toBe(true);
});
