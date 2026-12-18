// (World 15, Derek 2026-12-18: "if you go in the wrong direction you just end up finding nothing when you explore, and
// that's really unacceptable.") Home lies near the chart's middle, so whichever way she sails out there is something
// a short sail off: in each of the eight ways out from home's fire (45 degrees each) a place of the chart (a village, a
// house, a wreck, a key with a chest, a lookout tower), a survivor town, a Red Sails fort or outpost, a lighthouse to
// relight or a wonder, within ROUND columns (her island runs about 40 from the fire, so that is under ~120 off her
// shore); and every wonder lies further out, the Great Lighthouse furthest.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { BLOCK, blockOf, inNear, NEAR_AT } from './chart';
import { generateEmpireWorld, LANDING } from './empire-world';

afterAll(() => setMapSize(48));

/** Columns from home's fire within which each way out finds something. */
const ROUND = 165;
const WAYS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

describe('round home, something every way out', () => {
  test.each([7, 1, 12])('seed %i', (seed) => {
    const g = generateEmpireWorld(seed, { landing: LANDING });
    const p = g.plan, f = p.landing.fire;
    expect(inNear(f.x, f.z)).toBe(true);
    expect(blockOf(f.x, f.z)).toEqual([NEAR_AT.x / BLOCK, NEAR_AT.z / BLOCK]);
    const things = [
      ...(p.places ?? []).map((q) => ({ id: `${q.kind} ${q.id}`, x: q.x, z: q.z })),
      ...p.towns.map((t) => ({ id: `town ${t.id}`, x: t.x, z: t.z })),
      ...p.nations.flatMap((n) => [{ id: `fort ${n.id}`, x: n.x, z: n.z }, ...n.outposts.map((o, i) => ({ id: `outpost ${n.id} ${i}`, x: o.x, z: o.z }))]),
      ...p.lighthouses.map((l) => ({ id: `light ${l.id}`, x: l.x, z: l.z })),
      ...p.wonders.map((w) => ({ id: `wonder ${w.id}`, x: w.x, z: w.z })),
    ];
    const nearest = WAYS.map((way, s) => {
      let best = Infinity;
      for (const t of things) {
        const d = Math.hypot(t.x - f.x, t.z - f.z);
        // Bearing clockwise from north (-z), each way's sector centred on it.
        const a = ((Math.atan2(t.x - f.x, -(t.z - f.z)) * 180) / Math.PI + 360 + 22.5) % 360;
        if (d > 20 && Math.floor(a / 45) === s) best = Math.min(best, d);
      }
      return [way, Math.round(best)] as const;
    });
    for (const [way, d] of nearest) expect(d, `${way}: ${nearest.map((n) => n.join(' ')).join(', ')}`).toBeLessThanOrEqual(ROUND);
    // The wonders further out than all that, the Great Lighthouse the furthest.
    const far = (w: { x: number; z: number }): number => Math.hypot(w.x - f.x, w.z - f.z);
    const great = p.wonders.find((w) => w.id === 'great-lighthouse')!;
    for (const w of p.wonders) {
      expect(far(w), w.id).toBeGreaterThan(ROUND);
      if (w !== great) expect(far(w), w.id).toBeLessThan(far(great));
    }
  }, 120_000);
});
