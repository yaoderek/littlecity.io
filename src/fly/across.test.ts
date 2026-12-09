// Fly mode over Empire's sea (design 8.5): what is in the way belongs to the island the eye is over, at
// that island's offset, whether it is the focus or not, drawn or not yet; the water is a floor
// everywhere; the mist round the known sea is a soft wall; a change of focus moves what fly mode holds.

import { describe, expect, test } from 'vitest';
import { CELL_H, SEA_Y } from '@/core/grid';
import { townOf } from '@/life/people/testing';
import { flatTerrain } from '@/scenario';
import { groundSolid, outside, solidAcross, type PlacedSolid } from './across';
import { clearAt, FLIGHT, startFlight, stepFlight, type FlightState } from './flight';
import { cornerMoved, shiftFlight, shiftPath } from './space';
import { createSolidMap } from './solid';

/** An island with a two-storey house over columns 10–11 × 10–11 (ground level 1 from column 4 to 43). */
const island = (() => {
  const t = townOf((b) => b.house(10, 10, { floors: 2, w: 2, d: 2 }), flatTerrain(7));
  return { shape: t.shape, map: createSolidMap(t.shape, t.dressing) };
})();
const GROUND = CELL_H;

/** Two regions side by side: the focus at the origin, its east neighbour at x 48, nothing else. */
const pair = (east: PlacedSolid['map']) => {
  const focus: PlacedSolid = { map: island.map, ox: 0, oz: 0 };
  const there: PlacedSolid = { map: east, ox: 48, oz: 0 };
  return solidAcross((x, z) => (z < 0 || z >= 48 ? null : x >= 0 && x < 48 ? focus : x >= 48 && x < 96 ? there : null));
};

describe('what is in the way over the sea', () => {
  test('a neighbour island is solid at its own offset, not the focus’s', () => {
    const map = pair(island.map);
    // The neighbour's house stands at x 58–59, its ground from x 52.
    expect(map.hidden(58.5, GROUND + 0.4, 10.5)).toBe(true);
    expect(map.hidden(53, GROUND - 0.2, 20)).toBe(true);
    // Its open street, and the channel between the two (sea level, nothing).
    expect(map.hidden(57.5, GROUND + 0.4, 10.5)).toBe(false);
    expect(map.hidden(48.5, SEA_Y + 0.3, 20)).toBe(false);
    // The focus's own house is where it always was.
    expect(map.hidden(10.5, GROUND + 0.4, 10.5)).toBe(true);
    expect(map.top).toBeGreaterThan(GROUND + 2 * CELL_H);
  });
  test('the water is a floor everywhere, past every island and past the sea’s border', () => {
    const map = pair(island.map);
    for (const [x, z] of [[-30, -30], [48.5, 5], [200, 10], [20, 400]] as const) {
      expect(map.hidden(x, SEA_Y - 0.01, z)).toBe(true);
      expect(map.hidden(x, SEA_Y + 0.05, z)).toBe(false);
    }
  });
  test('an island with no plans yet is solid as its land and its blocks', () => {
    const g = groundSolid(island.shape.terrain, island.shape.world);
    expect(g.hidden(20, GROUND - 0.1, 20)).toBe(true);
    expect(g.hidden(20, GROUND + 0.1, 20)).toBe(false);
    expect(g.hidden(10.5, GROUND + CELL_H + 0.4, 10.5)).toBe(true);
    const map = pair(g);
    expect(map.hidden(58.5, GROUND + 0.4, 10.5)).toBe(true);
    expect(map.hidden(68, GROUND - 0.1, 20)).toBe(true);
  });
  test('flying east into the neighbour’s house, the eye stops at its wall', () => {
    const map = pair(island.map);
    const f = startFlight(map, [53, GROUND + 0.4, 10.4], -90, 0);
    f.wide = { lo: [-60, SEA_Y + FLIGHT.radius, -60], hi: [160, 48, 110] };
    for (let i = 0; i < 180; i++) {
      stepFlight(map, f, { forward: 1, strafe: 0, rise: 0 }, 1 / 60);
      expect(clearAt(map, f.eye)).toBe(true);
    }
    expect(f.eye[0]).toBeLessThanOrEqual(58 - FLIGHT.radius + 1e-6);
    expect(f.eye[0]).toBeGreaterThan(57.5);
  });
  test('diving at full speed onto the open sea between islands, the eye stays above the water', () => {
    const map = pair(island.map);
    const f = startFlight(map, [48.5, 6, 30], -90, -80, FLIGHT.maxScale);
    f.wide = { lo: [-60, SEA_Y + FLIGHT.radius, -60], hi: [160, 48, 110] };
    for (let i = 0; i < 300; i++) {
      stepFlight(map, f, { forward: 1, strafe: 0, rise: -1 }, 1 / 30);
      expect(f.eye[1]).toBeGreaterThanOrEqual(SEA_Y + FLIGHT.radius - 1e-9);
    }
  });
});

describe('the soft wall of mist', () => {
  const sea = solidAcross(() => null);
  /** The known sea: one region at the origin. */
  const mist = (x: number, z: number): number => outside([[0, 0]], 48, x, z);
  const flight = (): FlightState => {
    const f = startFlight(sea, [24, 6, 24], 90, 0, FLIGHT.maxScale); // west, fast
    f.wide = { lo: [-60, SEA_Y + FLIGHT.radius, -60], hi: [108, 48, 108] };
    f.mist = mist;
    return f;
  };
  test('the eye slows as it goes in and stops softly short of the wall, never past it', () => {
    const f = flight();
    const xs: number[] = [];
    for (let i = 0; i < 600; i++) {
      stepFlight(sea, f, { forward: 1, strafe: 0, rise: 0 }, 1 / 60);
      xs.push(f.eye[0]);
      expect(mist(f.eye[0], f.eye[2])).toBeLessThan(FLIGHT.mist);
    }
    // It went well in, then crept: no hard stop at the edge of the known sea.
    expect(f.eye[0]).toBeLessThan(-FLIGHT.mist * 0.8);
    const step = (i: number): number => Math.abs(xs[i]! - xs[i - 1]!);
    const at = (x: number): number => xs.findIndex((v) => v < x);
    expect(step(at(-2))).toBeGreaterThan(step(at(-FLIGHT.mist * 0.7)) * 2);
  });
  test('turned round, it flies straight back out at full speed', () => {
    const f = flight();
    for (let i = 0; i < 600; i++) stepFlight(sea, f, { forward: 1, strafe: 0, rise: 0 }, 1 / 60);
    const x = f.eye[0];
    f.yaw = -90;
    for (let i = 0; i < 60; i++) stepFlight(sea, f, { forward: 1, strafe: 0, rise: 0 }, 1 / 60);
    expect(f.eye[0]).toBeGreaterThan(x + 10);
  });
  test('along the wall it slides', () => {
    const f = flight();
    for (let i = 0; i < 600; i++) stepFlight(sea, f, { forward: 1, strafe: 0, rise: 0 }, 1 / 60);
    const z = f.eye[2];
    f.yaw = 45; // north-west: into the wall and along it
    for (let i = 0; i < 60; i++) stepFlight(sea, f, { forward: 1, strafe: 0, rise: 0 }, 1 / 60);
    expect(f.eye[2]).toBeLessThan(z - 5);
    expect(mist(f.eye[0], f.eye[2])).toBeLessThan(FLIGHT.mist);
  });
  test('how far out of the known squares a point is', () => {
    expect(outside([[0, 0], [48, 0]], 48, 60, 20)).toBe(0);
    expect(outside([[0, 0]], 48, -3, 20)).toBe(3);
    expect(outside([[0, 0]], 48, 51, 52)).toBe(5);
    expect(outside([], 48, 0, 0)).toBe(Infinity);
  });
});

describe('render space moving under the flight', () => {
  test('a change of focus by anybody moves the eye, its box and the way out by the corner’s difference', () => {
    expect(cornerMoved(null, [576, 576])).toBeNull();
    expect(cornerMoved([576, 576], [576, 576])).toBeNull();
    const d = cornerMoved([576, 576], [624, 528])!;
    expect(d).toEqual([48, -48]);
    const f = startFlight(island.map, [50, 6, -2], 0, 0);
    const before = { eye: [...f.eye], lo: [...f.box.lo], hi: [...f.box.hi] };
    shiftFlight(f, d[0], d[1]);
    expect(f.eye).toEqual([before.eye[0]! - 48, 6, before.eye[2]! + 48]);
    expect(f.box.lo).toEqual([before.lo[0]! - 48, before.lo[1], before.lo[2]! + 48]);
    expect(f.box.hi).toEqual([before.hi[0]! - 48, before.hi[1], before.hi[2]! + 48]);
    expect(shiftPath([[50, 6, -2], [24, 3, 24]], 48, -48)).toEqual([[2, 6, 46], [-24, 3, 72]]);
  });
  test('the same sea point stays the same point: the eye over the neighbour’s house is over it after the shift', () => {
    const map = pair(island.map);
    const f = startFlight(map, [58.5, GROUND + 3, 10.5], 0, 0);
    expect(map.hidden(f.eye[0], GROUND + 0.4, f.eye[2])).toBe(true);
    // The neighbour becomes the focus: its corner is now the origin, its island the focus's.
    shiftFlight(f, 48, 0);
    const now = solidAcross((x, z) => (x >= 0 && x < 48 && z >= 0 && z < 48 ? { map: island.map, ox: 0, oz: 0 } : null));
    expect(now.hidden(f.eye[0], GROUND + 0.4, f.eye[2])).toBe(true);
  });
});
