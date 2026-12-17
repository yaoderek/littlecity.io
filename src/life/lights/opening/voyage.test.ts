// Her last voyage (Home 14): on the storm's sea she is where the water is, her way changes only as the water takes
// her, the great wave carries her to the water's edge, and she ends lying exactly as the wreck lies.
import { afterAll, describe, expect, test } from 'vitest';
import { columnIndex, inColumnBounds, SEA_Y, setMapSize } from '@/core/grid';
import { stormLift, stormRows, type SeaStorm } from '@/render/sea-storm';
import { generateLanding } from '@/world/big/empire-world';
import { layBeach } from '../beach';
import { OPENING } from './beats';
import { BOW_REACH, stormCourse } from './course';
import { AT_REST, GREAT, shoreAway, voyageOf, WASH } from './voyage';

afterAll(() => setMapSize(48));

function landing(seed: number) {
  const g = generateLanding(seed);
  const wreck = layBeach(g.terrain, g.landing, seed).wreck;
  const land = (cx: number, cz: number): boolean => !inColumnBounds(cx, cz) || (g.terrain.height[columnIndex(cx, cz)] ?? 0) > 0;
  const c = stormCourse(land, wreck);
  return { c, land, wreck, v: voyageOf(c, { land }, wreck) };
}

describe('the storm\'s sea (Home 14)', () => {
  test('nothing told is a flat sea; the rows the shader takes are all nothing', () => {
    const rows = Array.from({ length: 5 }, () => ({ v: [9, 9, 9, 9], set(x: number, y: number, z: number, w: number) { this.v = [x, y, z, w]; } }));
    stormRows(null, rows);
    expect(rows.every((r) => r.v.every((n) => n === 0))).toBe(true);
  });
  test('the swell is water going up and down about the sea\'s level, less against a bank, and the same sea for the same clock', () => {
    const { v, c } = landing(7);
    const s = v.sea(3, 1), p = c.at(4);
    let lo = Infinity, hi = -Infinity, sum = 0, n = 0;
    for (let a = -8; a <= 8; a += 0.25) for (let b = -3; b <= 3; b += 0.5) {
      const h = stormLift(s, p.x + v.dir.x * a - v.dir.z * b, p.z + v.dir.z * a + v.dir.x * b, 4);
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
      sum += h;
      n++;
    }
    expect(hi).toBeGreaterThan(0.2);
    expect(hi).toBeLessThan(0.6);
    expect(lo).toBeLessThan(-0.1);
    expect(Math.abs(sum / n)).toBeLessThan(0.08);
    expect(Math.abs(stormLift(s, p.x, p.z, 0.2))).toBeLessThan(Math.abs(stormLift(s, p.x, p.z, 4)) + 1e-9);
    expect(stormLift(v.sea(3, 1), p.x, p.z, 4)).toBe(stormLift(s, p.x, p.z, 4));
    // The swells run in toward the landing: the sea a moment later is the sea now, moved on in (not out).
    const like = (shift: number): number => {
      const now = v.sea(1.0, 1), then = { ...v.sea(1.2, 1) };
      let sum = 0;
      const first = { ...now };
      for (let a = 0; a < 14; a += 0.1) sum += stormLift(first, p.x + v.dir.x * a, p.z + v.dir.z * a, 4) * stormLift(then, p.x + v.dir.x * (a + shift), p.z + v.dir.z * (a + shift), 4);
      return sum;
    };
    expect(like(0.8)).toBeGreaterThan(like(-0.8) + 0.3);
    expect(like(0.8)).toBeGreaterThan(like(0) * 1.2);
  });
  test('the great wave rises astern, is at the water\'s edge at the strike, breaks there and is gone; then two washes up the strand, and the sand dries', () => {
    const { v } = landing(7);
    const S = OPENING.strike, sea = (t: number): SeaStorm => ({ ...v.sea(t, 1) });
    expect(sea(S + GREAT.rises - 0.1).great).toBe(0);
    expect(sea(S - 2).great).toBeCloseTo(GREAT.height, 6);
    const along = (s: SeaStorm): number => (s.landX - s.ox) * s.dirX + (s.landZ - s.oz) * s.dirZ;
    expect(sea(S).greatAt).toBeCloseTo(along(sea(S)), 6);
    expect(sea(S - 1).greatAt).toBeCloseTo(along(sea(S)) - GREAT.speed, 6);
    expect(sea(S - 1.5).broken).toBe(0);
    expect(sea(S).broken).toBe(1);
    expect(sea(S + GREAT.gone).great).toBe(0);
    // The washes: the first with the wave, well past where she lies; drained; the second, to past where the wreck lies.
    expect(sea(S - 1).washK).toBe(0);
    const top1 = sea(S + WASH.one.top), top2 = sea(S + WASH.two.top);
    expect(top1.washK).toBe(1);
    expect(top1.wash).toBeGreaterThan(v.up + BOW_REACH);
    expect(sea(S + WASH.one.back).washK).toBeLessThan(0.02);
    expect(top2.wash).toBeGreaterThan(v.up + 1);
    expect(top2.wash).toBeLessThan(top1.wash);
    expect(sea(S + WASH.two.back + 0.01).washK).toBe(0);
    expect(sea(S + 3).wetK).toBe(1);
    expect(sea(S + WASH.dry).wetK).toBe(0);
    // Nothing of it outlasts the film.
    expect(S + WASH.dry).toBeLessThan(OPENING.length);
  });
});

describe('her boat on it (Home 14)', () => {
  test.each([1, 7, 12, 23])('seed %i: afloat she is where the water is; her way never jumps; the great wave carries her to the edge; she ends as the wreck lies', (seed) => {
    const { v, c, land, wreck } = landing(seed);
    const S = OPENING.strike;
    // Afloat in the open, before the great wave: her hull within a hand of the water under her middle, and never still.
    let lo = Infinity, hi = -Infinity, bowUp = 0, bowDown = 0;
    for (let t = 0.5; t < S + GREAT.rises; t += 1 / 60) {
      const a = v.at(t), sea = v.sea(t, 1);
      const water = SEA_Y + stormLift(sea, a.x, a.z, shoreAway({ land }, a.x, a.z));
      expect(Math.abs(a.y - water), `off the water at ${t.toFixed(2)} s`).toBeLessThan(0.2);
      lo = Math.min(lo, a.y);
      hi = Math.max(hi, a.y);
      bowUp = Math.max(bowUp, a.pitch);
      bowDown = Math.min(bowDown, a.pitch);
      expect(a.aground).toBe(0);
    }
    expect(hi - lo, 'her heave').toBeGreaterThan(0.12);
    expect(bowUp, 'bow up on a swell\'s back').toBeGreaterThan(0.06);
    expect(bowDown, 'bow down on its face').toBeLessThan(-0.06);
    // Her way: no jump in her place, her speed or her trim from one frame to the next, the whole film through.
    let last = v.at(0), fastest = 0;
    for (let t = 1 / 60; t <= S + AT_REST + 0.5; t += 1 / 60) {
      const a = v.at(t);
      expect(a.s, `back at ${t.toFixed(2)} s`).toBeGreaterThanOrEqual(last.s - 1e-6);
      expect(Math.abs(a.speed - last.speed), `her speed jumps at ${t.toFixed(2)} s`).toBeLessThan(0.3);
      expect(Math.abs(a.y - last.y), `her hull jumps at ${t.toFixed(2)} s`).toBeLessThan(0.03);
      expect(Math.abs(a.pitch - last.pitch), `her trim jumps at ${t.toFixed(2)} s`).toBeLessThan(0.04);
      expect(Math.abs(a.roll - last.roll), `her heel jumps at ${t.toFixed(2)} s`).toBeLessThan(0.04);
      fastest = Math.max(fastest, a.speed);
      last = { ...a };
    }
    // The great wave takes her: she runs at about its speed, on its face (ahead of its crest), and is at the edge with it.
    expect(fastest).toBeGreaterThan(GREAT.speed * 0.8);
    expect(fastest).toBeLessThan(GREAT.speed * 1.1);
    const ride = v.at(S - 1), sea = v.sea(S - 1, 1);
    const ahead = (ride.x - sea.ox) * sea.dirX + (ride.z - sea.oz) * sea.dirZ - sea.greatAt;
    expect(ahead).toBeGreaterThan(0);
    expect(ahead).toBeLessThan(2.4);
    expect(ride.pitch, 'bow down on the great wave\'s face').toBeLessThan(-0.15);
    expect(Math.abs(v.at(S).s - c.afloat)).toBeLessThan(1.6);
    expect(v.grounds).toBeGreaterThan(S - 0.8);
    expect(v.grounds).toBeLessThan(S + 0.8);
    // Her stem is over water until the great wave has her at the edge.
    for (let t = 0; t < v.grounds - 0.6; t += 0.05) {
      const a = v.at(t);
      const bx = a.x + Math.sin(a.yaw) * BOW_REACH * 0.9, bz = a.z + Math.cos(a.yaw) * BOW_REACH * 0.9;
      expect(land(Math.floor(bx), Math.floor(bz)), `stem on the sand at ${t.toFixed(2)} s`).toBe(false);
    }
    // The next wash pushes her further up; and she ends lying exactly as the wreck lies.
    const first = v.at(S + WASH.two.from).s;
    expect(c.length - first, 'left for the next wash to push her').toBeGreaterThan(0.15);
    const end = v.at(S + AT_REST);
    expect(Math.hypot(end.x - wreck.x, end.z - wreck.z)).toBeLessThan(0.01);
    expect(end.y).toBeCloseTo(wreck.y, 3);
    expect(end.pitch).toBeCloseTo(wreck.pitch, 3);
    expect(end.roll).toBeCloseTo(wreck.roll, 3);
    expect(Math.abs(Math.sin((end.yaw - wreck.yaw) / 2))).toBeLessThan(1e-3);
    expect(end.speed).toBeLessThan(0.2);
  }, 120_000);
});
