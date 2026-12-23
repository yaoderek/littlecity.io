// (Platform 33) The hull test's broad phase, and the ways laid over kept water, against the plain look at every column:
// the same depth at every pose, the same way at every pair of points.
import { describe, expect, it } from 'vitest';
import { layRound, withHulls, wayRound, type DrawnWay } from './keepoff';
import { askAbout, columnIn, overlapOf, type HullBox, type Solid } from './sailing';
import { depthIn, lasting, nearestClear, SOLID_TOL } from './solid';

const rng = (seed: number) => () => ((seed = (Math.imul(seed ^ (seed >>> 15), 1 | seed) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;

/** A sea of 160 × 160 with islands and piers; past its edge everything is solid. */
function seaOf(r: () => number): (x: number, z: number) => boolean {
  const land = new Set<number>();
  for (let k = 0; k < 26; k++) {
    const cx = r() * 160, cz = r() * 160, w = 1 + r() * 9, d = 1 + r() * 9;
    for (let z = Math.floor(cz - d); z <= cz + d; z++) for (let x = Math.floor(cx - w); x <= cx + w; x++) if (((x - cx) / w) ** 2 + ((z - cz) / d) ** 2 <= 1) land.add(x + z * 4096);
  }
  return (x, z) => x < 2 || z < 2 || x >= 158 || z >= 158 || land.has(Math.floor(x) + Math.floor(z) * 4096);
}
const hull = (r: () => number, at = 160): HullBox => ({ x: r() * at, z: r() * at, heading: r() * 360, long: 2 + r() * 9, beam: 1 + r() * 3 });

/** The nearest clear pose as it was first written: every place tried whole, turn by turn. */
function plainClear(solid: Solid, box: HullBox, reach: number): { x: number; z: number; heading: number } | null {
  const fits = (x: number, z: number, heading: number): boolean => depthIn(solid, { ...box, x, z, heading }) <= SOLID_TOL;
  if (fits(box.x, box.z, box.heading)) return { x: box.x, z: box.z, heading: box.heading };
  for (let r = 0.25; r <= reach + 1e-9; r += 0.25) {
    const n = Math.max(8, Math.ceil((2 * Math.PI * r) / 0.25));
    for (const dh of [0, 15, -15, 30, -30, 45, -45, 60, -60, 75, -75, 90, 180]) {
      const h = (((box.heading + dh) % 360) + 360) % 360;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI, x = box.x + Math.cos(a) * r, z = box.z + Math.sin(a) * r;
        if (fits(x, z, h)) return { x, z, heading: h };
      }
    }
  }
  return null;
}

describe('the hull test and the ways, by what is kept of the sea (Platform 33)', () => {
  it('the nearest clear pose is the one every place tried whole finds, or none', () => {
    const r = rng(12);
    let moved = 0, none = 0;
    for (let k = 0; k < 4; k++) {
      const kept = lasting(seaOf(r)), over = withHulls(kept, [hull(r), hull(r)]);
      for (let i = 0; i < 40; i++) {
        const b = hull(r);
        const want = plainClear(over, b, 3);
        expect(nearestClear(over, b, 3)).toEqual(want);
        if (!want) none++;
        else if (want.x !== b.x || want.z !== b.z) moved++;
      }
    }
    expect(moved).toBeGreaterThan(15);
    expect(none).toBeGreaterThan(5);
  });
  it('every depth is the plain look’s, at the edges and past them too', () => {
    const r = rng(7);
    for (let k = 0; k < 6; k++) {
      const plain = seaOf(r), kept = lasting((x: number, z: number) => plain(x, z));
      const lying = [hull(r), hull(r), hull(r)];
      const plainOver = withHulls(plain, lying), keptOver = withHulls(kept, lying);
      for (let i = 0; i < 1500; i++) {
        const b = hull(r, 172);
        b.x -= 6;
        b.z -= 6;
        expect(depthIn(kept, b)).toBe(depthIn(plain, b));
        expect(depthIn(keptOver, b)).toBe(depthIn(plainOver, b));
      }
    }
  });
  it('a column’s square in a hull is measured to the last bit as two rectangles are', () => {
    const r = rng(91);
    let touch = 0;
    for (let i = 0; i < 400; i++) {
      const b = hull(r, 1024);
      if (i % 5 === 0) b.heading = 45 * Math.floor(r() * 8);
      askAbout(b);
      for (let z = -7; z <= 7; z++) for (let x = -7; x <= 7; x++) {
        const cx = Math.floor(b.x) + x, cz = Math.floor(b.z) + z;
        const want = overlapOf(b, { x: cx + 0.5, z: cz + 0.5, heading: 0, long: 1, beam: 1 });
        // (overlapOf has worked in the same scratch: asked about again.)
        askAbout(b);
        expect(columnIn(cx, cz)).toBe(want);
        if (want > 0) touch++;
      }
    }
    expect(touch).toBeGreaterThan(2000);
  });
  it('every way round, over the bare sea and round ships lying in it, and every clear pose, is the same', () => {
    const r = rng(33);
    let laid = 0;
    for (let k = 0; k < 5; k++) {
      const plain = seaOf(r), kept = lasting((x: number, z: number) => plain(x, z));
      for (let i = 0; i < 14; i++) {
        const lying: HullBox[] = Array.from({ length: i % 4 }, () => hull(r));
        const a = { ...hull(r), long: 0, beam: 0 }, b = hull(r), long = 4 + r() * 6, beam = 1.5 + r() * 2;
        // (A new reference each time: nothing kept from the way before.)
        const fresh: Solid = withHulls((x, z) => plain(x, z), lying), over = withHulls(kept, lying);
        expect(nearestClear(over, { ...a, long, beam }, 4)).toEqual(nearestClear(fresh, { ...a, long, beam }, 4));
        const want = wayRound(a, b, fresh, long, beam, 160, i % 2 === 0, i % 3 === 0);
        expect(wayRound(a, b, over, long, beam, 160, i % 2 === 0, i % 3 === 0)).toEqual(want);
        if (want.points.length > 2) laid++;
        const d = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z);
        const line: DrawnWay = { length: d, at: (s) => ({ x: a.x + ((b.x - a.x) * s) / d, z: a.z + ((b.z - a.z) * s) / d, yaw }) };
        expect(layRound(line, over, long, beam, 160)).toEqual(layRound(line, fresh, long, beam, 160));
      }
    }
    expect(laid).toBeGreaterThan(20);
  }, 60_000);
});
