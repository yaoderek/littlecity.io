// The long race (Sea 44), sailed on the chart's real rock by a hand on the keys: what is solid is what is drawn,
// it never sticks, and every boat gets home.
import { describe, expect, test } from 'vitest';
import { geography } from '@/world/big/geography/geography';
import { marks, wayAt } from './courses';
import { hold, jostle, newDash, paceOf, sail, DASH, type Dash } from './dash';
import { ENTRANTS } from './dock';
import { LONG } from './long.course';
import { startLong, type LongRun, type LongTick } from './long.run';
import { layShore } from './shore';

const land = geography(5), solid = (x: number, z: number): boolean => land.height[Math.floor(x) + Math.floor(z) * land.size]! > 0;
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Keys only: on, or over to one side or the other; `wild` columns off her line, now this side and now that. */
function race(kind: (typeof ENTRANTS)[number], o: { short?: boolean; wild?: number } = {}, each?: (r: LongRun, k: LongTick) => void): LongRun {
  const r = startLong(LONG, solid, kind), d = r.hers, S = LONG.short;
  for (let n = 0; !r.over && n < 200 * 60; n++) {
    let { line, i } = r.path();
    if (o.short && r.short !== false && r.at >= S.from - 1 && r.at < S.to) {
      line = S.line;
      if (!r.short) i = Math.max(0, r.at - S.from);
    }
    const look = Math.min(line.length - 1, Math.round(i + (3.2 + paceOf(d) * 0.38) / 3)), p = line[look]!, [ux, uz] = wayAt(line, look), off = (o.wild ?? 0) * Math.sin(r.t * 1.7);
    const e = wrap(Math.atan2(-(p.x - uz * off - d.x), -(p.z + ux * off - d.z)) - d.h) - d.w * 0.1;
    const k = r.go(1 / 60, { steer: e > 0.07 ? -1 : e < -0.07 ? 1 : 0, throttle: 1 });
    each?.(r, k);
  }
  return r;
}

describe('her boat', () => {
  const wall = layShore((x) => x > 20, 0, -40, 40, 100), going = (deg: number): Dash => {
    const b = newDash(14, 40, (-deg * Math.PI) / 180, 4, 1.3);
    [b.vx, b.vz] = [-Math.sin(b.h) * DASH.top, -Math.cos(b.h) * DASH.top];
    return b;
  };
  test.each([12, 30, 50])('a wall met at %d degrees slides her along it and costs her a little', (deg) => {
    const b = going(deg);
    let least = 99, stopped = false;
    for (let i = 0; i < 330; i++) {
      sail(b, 0, 1, 1, [0, 0], 1 / 60);
      stopped ||= hold(b, wall, [])?.stopped ?? false;
      least = Math.min(least, paceOf(b));
      expect(wall.off(b.x, b.z)).toBeGreaterThan(b.r - 0.15);
    }
    expect(stopped).toBe(false);
    expect(least).toBeGreaterThan(DASH.top * (deg < 40 ? 0.7 : 0.45));
    expect(Math.abs(wrap(b.h))).toBeLessThan(0.12);
  });
  test('only head on is she stopped, and she is off again at once', () => {
    const b = going(90);
    let stops = 0, since = 0;
    for (let i = 0; i < 180; i++) {
      sail(b, 0, 1, 1, [0, 0], 1 / 60);
      if (hold(b, wall, [])?.stopped) stops++;
      if (stops && ++since === 120) expect(paceOf(b)).toBeGreaterThan(3);
    }
    expect(stops).toBeGreaterThan(0);
  });
  test.each([5, 25, 60, 170])('two boats that meet at %d degrees are shoved apart, both, and neither is held', (deg) => {
    const a = newDash(0, 0, 0, 4, 1.3), b = newDash(1.6, -1.5, (deg * Math.PI) / 180, 4, 1.3);
    for (const o of [a, b]) [o.vx, o.vz] = [-Math.sin(o.h) * 7, -Math.cos(o.h) * 7];
    let hits = 0, least = 9;
    for (let i = 0; i < 90; i++) {
      for (const o of [a, b]) sail(o, 0, 1, 1, [0, 0], 1 / 60);
      if (jostle(a, b)) hits++;
      least = Math.min(least, paceOf(a), paceOf(b));
    }
    expect(hits).toBeGreaterThan(0);
    expect(least).toBeGreaterThan(4.5);
  });
});

describe('the course', () => {
  test('the shore she slides along is the shore that is drawn: within half a column of its edge, all along', () => {
    const shore = layShore(solid, 570, 780, 770, 1015);
    for (let x = 580; x < 760; x++) for (let z = 790; z < 1005; z++) {
      const here = solid(x + 0.5, z + 0.5), d = shore.off(x + 0.5, z + 0.5);
      if (here) expect(d, `${x},${z}`).toBeLessThan(0.35);
      else expect(d, `${x},${z}`).toBeGreaterThan(-0.45);
    }
  });
  test('both ways are open water with room for a boat to either side, whatever has come down on them', () => {
    const shore = layShore(solid, 570, 760, 810, 1030), rounds = [...LONG.stacks, ...LONG.slides.map((s) => ({ ...s.to, r: s.r * 0.82 }))];
    for (const l of [LONG.line, LONG.short.line]) l.forEach((p, i) => {
      expect(shore.off(p.x, p.z), `shore at ${i}`).toBeGreaterThan(1.7);
      // (Across the way there is somewhere a way through of three columns.)
      const [ux, uz] = wayAt(l, i), room = (s: number): number => Math.min(shore.off(p.x - uz * s, p.z + ux * s), ...rounds.map((q) => Math.hypot(p.x - uz * s - q.x, p.z + ux * s - q.z) - q.r));
      expect(Math.max(...[-3, -2, -1, 0, 1, 2, 3].map(room)), `room at ${i}`).toBeGreaterThan(1.5);
    });
    expect(marks(LONG).map((m) => m.gate)).toEqual(LONG.way.flat());
    for (const m of marks(LONG)) for (const s of [-1, 1]) expect(solid(m.x - m.uz * m.half * s, m.z + m.ux * m.half * s), `buoy of ${m.gate}`).toBe(false);
  });
});

test.each(ENTRANTS)('a %s gets home by either way, never fined and hardly ever stopped', (kind) => {
  for (const short of [true, false]) {
    let stops = 0;
    const r = race(kind, { short }, (_, k) => void (stops += k.touched.filter((q) => q.who === 'her' && q.by.stopped).length));
    expect(r.over).toBe('home');
    expect(r.fined).toBe(0);
    expect(stops).toBeLessThan(4);
  }
});

test('sailed roughly, all over the water, into rock and rivals: she is never held for more than a moment', () => {
  let slow = 0, most = 0;
  const r = race('sloop', { wild: 4.5 }, (q) => {
    slow = q.t > 3 && paceOf(q.hers) < 1.5 ? slow + 1 / 60 : 0;
    most = Math.max(most, slow);
  });
  expect(r.over).toBe('home');
  expect(most).toBeLessThan(1);
});
