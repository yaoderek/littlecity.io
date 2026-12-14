// (Sea 17) The salvage boat's road: from twelve bearings round the wreck, a hull laid across the straight line and a
// pier beside it, on ten seeds, the boat rowed along it touches no rectangle (no hull, no solid column) at any step,
// its heading never turns faster than half a turn a second, and E to the pay stays inside 10 s.

import { describe, expect, test } from 'vitest';
import { overlapOf, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { rand } from '@/core/rand';
import { alongside, BOAT, layRoad, rowingOn, rowOn, rowPose, ROW, type Road, type RoadWorld } from './road';

const SIZE = 120;
const HER: [number, number] = [3.1, 1.25];

/** The corners of a hull's rectangle. */
function corners(h: HullBox): [number, number][] {
  const r = (h.heading * Math.PI) / 180;
  const fx = -Math.sin(r), fz = -Math.cos(r);
  const sx = -fz, sz = fx;
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [h.x + (fx * h.long * a! + sx * h.beam * b!) / 2, h.z + (fz * h.long * a! + sz * h.beam * b!) / 2]);
}
function segDist(p: [number, number], a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
}
/** The gap between two rectangles (0 when they touch or overlap). */
function gapOf(a: HullBox, b: HullBox): number {
  if (overlapOf(a, b) > 0) return 0;
  const ca = corners(a), cb = corners(b);
  let d = Infinity;
  for (const p of ca) for (let i = 0; i < 4; i++) d = Math.min(d, segDist(p, cb[i]!, cb[(i + 1) % 4]!));
  for (const p of cb) for (let i = 0; i < 4; i++) d = Math.min(d, segDist(p, ca[i]!, ca[(i + 1) % 4]!));
  return d;
}

interface Scene {
  her: HullBox;
  wreck: HullBox;
  w: RoadWorld;
  cols: Set<number>;
}

/** Open sea; the wreck in the middle; her at `bearing` `far` off; a ship across the line between; a pier beside it. */
function sceneOf(bearing: number, seed: number, far: number): Scene {
  const r = (k: string): number => rand(seed, bearing, k);
  const wreck: HullBox = { x: 60, z: 60, heading: r('wreck') * 360, long: 4.4, beam: 1.5 };
  const b = (bearing * Math.PI) / 180;
  const ux = Math.sin(b), uz = Math.cos(b);
  const her: HullBox = { x: 60 + ux * far, z: 60 + uz * far, heading: r('her') * 360, long: HER[0], beam: HER[1] };
  // A ship across the straight line, half way, square to it.
  const across: HullBox = { x: 60 + ux * far * 0.5, z: 60 + uz * far * 0.5, heading: (((Math.atan2(-uz, ux) * 180) / Math.PI) % 360 + 360) % 360, long: 3.1, beam: 1.25 };
  const cols = new Set<number>();
  // A pier of four columns square to the line, off to one side a third of the way out from her.
  const side = r('side') < 0.5 ? 1 : -1;
  for (let k = 0; k < 4; k++) {
    const x = 60 + ux * far * 0.68 + uz * side * (2.2 + k), z = 60 + uz * far * 0.68 - ux * side * (2.2 + k);
    cols.add(Math.floor(x) * 65536 + Math.floor(z));
  }
  const solid: Solid = (x, z) => x < 2 || z < 2 || x >= SIZE - 2 || z >= SIZE - 2 || cols.has(Math.floor(x) * 65536 + Math.floor(z));
  return { her, wreck, w: { solid, hulls: [her, wreck, across], size: SIZE }, cols };
}

/** Row the whole trip as finds.system does (heave, put off, out, load, back): each step's boat, and E to the pay. */
function rowTrip(s: Scene, road: Road, look: (box: HullBox, yawStep: number) => void): number {
  const dt = 1 / 60;
  let t = ROW.heave;
  let rowing = rowingOn(road.out, road.putOff);
  let rowed = 0;
  let paid = 0;
  const go = (r: typeof rowing, home: boolean): void => {
    let was = r.yaw;
    for (let i = 0; i < 2000; i++) {
      const done = rowOn(r, dt, rowed);
      rowed += dt;
      t += dt;
      const p = rowPose(r);
      look({ x: p.x, z: p.z, heading: ((((p.yaw * 180) / Math.PI + 180) % 360) + 360) % 360, long: BOAT.long, beam: BOAT.beam }, Math.abs(Math.atan2(Math.sin(p.yaw - was), Math.cos(p.yaw - was))));
      was = p.yaw;
      if (home && !paid && alongside(r)) paid = t;
      if (done) return;
    }
    throw new Error('never came to rest');
  };
  go(rowing, false);
  t += ROW.load;
  const end = rowPose(rowing);
  rowing = rowingOn(road.back, end.yaw, road.putOff);
  go(rowing, true);
  void s;
  return paid || t;
}

describe('the salvage road', () => {
  test('twelve bearings, ten seeds, a ship across the line and a pier: no step touches a hull or a solid column', () => {
    let roads = 0, worst = Infinity, fastest = 0;
    for (let seed = 1; seed <= 10; seed++)
      for (let bearing = 0; bearing < 360; bearing += 30) {
        const s = sceneOf(bearing, seed, 7.5);
        const road = layRoad(s.her, s.wreck, s.w);
        if (!road) continue;
        roads++;
        rowTrip(s, road, (box, step) => {
          fastest = Math.max(fastest, step * 60);
          for (const h of s.w.hulls) worst = Math.min(worst, gapOf(box, h));
          for (const c of s.cols) worst = Math.min(worst, gapOf(box, { x: Math.floor(c / 65536) + 0.5, z: (c % 65536) + 0.5, heading: 0, long: 1, beam: 1 }));
        });
      }
    expect(roads).toBe(120);
    // Half the boat's beam of water round it at every step.
    expect(worst).toBeGreaterThanOrEqual(BOAT.gap - 1e-6);
    // Never faster than half a turn a second.
    expect(fastest).toBeLessThanOrEqual(Math.PI);
  });

  // (Sea 17, the second builder: at ROW's numbers 7.5 columns off is 8.1 s at worst, 8 off 9.2 s, and 5 off is 6.0 s
  // on average; 4 columns off, a wreck lying across her, is up to 10.9 s, the road going round its end.)
  test('E to the pay: under 10 s from the edge of reach, about 5 s from close by', () => {
    const times = (far: number): number[] => {
      const out: number[] = [];
      for (let seed = 1; seed <= 10; seed++)
        for (let bearing = 0; bearing < 360; bearing += 30) {
          const s = sceneOf(bearing, seed, far);
          s.w = { ...s.w, hulls: [s.her, s.wreck] };
          s.cols.clear();
          const road = layRoad(s.her, s.wreck, s.w);
          if (road) out.push(rowTrip(s, road, () => {}));
        }
      return out;
    };
    // The edge of reach: the wreck's mark FIND_REACH (6) from her bow or stern is at most 7.5 from her middle, and
    // the hull lies up to 0.4 from its mark.
    const edge = times(8);
    const close = times(5);
    expect(edge.length).toBe(120);
    expect(Math.max(...edge)).toBeLessThanOrEqual(10);
    const mean = close.reduce((a, b) => a + b, 0) / close.length;
    expect(mean).toBeLessThanOrEqual(6);
  });

  test('a wreck walled in by land has no road', () => {
    const s = sceneOf(0, 1, 7);
    const solid: Solid = (x, z) => Math.hypot(x - 60, z - 60) > 3.2 && Math.hypot(x - 60, z - 60) < 6;
    expect(layRoad(s.her, s.wreck, { solid, hulls: [s.her, s.wreck], size: SIZE })).toBeNull();
  });
});
