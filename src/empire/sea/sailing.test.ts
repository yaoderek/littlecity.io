import { describe, expect, test } from 'vitest';
import { clearAhead, HELM, stepBoat, steerToward, targetSpeed, windFactor, type Boat, type SeaWind, type Solid } from './sailing';

const open: Solid = () => false;
/** A shore: everything at sz < 100 is land. */
const shoreNorth: Solid = (_x, z) => z < 100;
const calm: SeaWind = { dirX: 0, dirZ: -1, strength: 0.5 }; // blowing north
const boat = (over: Partial<Boat> = {}): Boat => ({ pos: { sx: 500, sz: 500 }, heading: 0, speed: 0, sail: 2, ...over });
const run = (b: Boat, seconds: number, steer = 0, solid = open, wind = calm, opts = { fit: true }): number => {
  let held = 0;
  for (let t = 0; t < seconds; t += 1 / 60) held = stepBoat(b, 'cog', { steer }, wind, solid, 1 / 60, opts);
  return held;
};

describe('sailing', () => {
  test('the wind rule: 0.55 into the wind, 1 before it', () => {
    expect(windFactor(0, calm)).toBeCloseTo(1); // heading north, wind toward north
    expect(windFactor(180, calm)).toBeCloseTo(0.55);
    expect(windFactor(90, calm)).toBeCloseTo(0.775);
  });

  test('three sail settings; full sail before the wind is the ship\'s speed', () => {
    expect(targetSpeed('cog', boat({ sail: 0 }), calm, true, false)).toBe(0);
    expect(targetSpeed('cog', boat({ sail: 1 }), calm, true, false)).toBeCloseTo(4);
    expect(targetSpeed('cog', boat({ sail: 2 }), calm, true, false)).toBeCloseTo(8);
    expect(targetSpeed('cog', boat({ sail: 2 }), calm, false, false)).toBeCloseTo(8 * HELM.crawl);
    expect(targetSpeed('cog', boat({ sail: 2 }), calm, true, true)).toBeCloseTo(32);
  });

  test('she gathers way over seconds and sails where she points', () => {
    const b = boat();
    run(b, 0.5);
    expect(b.speed).toBeGreaterThan(0.5);
    expect(b.speed).toBeLessThan(5);
    run(b, 10);
    expect(b.speed).toBeCloseTo(8, 0);
    expect(b.pos.sz).toBeLessThan(450); // north is −z
    expect(b.pos.sx).toBeCloseTo(500);
  });

  test('steering right turns her clockwise (north to east), and a becalmed boat still turns', () => {
    const b = boat({ sail: 0 });
    run(b, 1, 1);
    expect(b.heading).toBeGreaterThan(300); // from 0 toward 270 (east)
    const moving = boat({ speed: 8 });
    run(moving, 1, 1);
    expect(360 - moving.heading).toBeGreaterThan(360 - b.heading);
  });

  test('land stops her gently, a hull off the shore; turned away, she sails on', () => {
    const b = boat({ pos: { sx: 500, sz: 130 }, speed: 8 });
    let peak = 0;
    let last = b.speed;
    for (let t = 0; t < 20; t += 1 / 60) {
      stepBoat(b, 'cog', { steer: 0 }, calm, shoreNorth, 1 / 60);
      // No sudden stop: speed never falls by more than a little in one frame.
      peak = Math.max(peak, last - b.speed);
      last = b.speed;
    }
    expect(peak).toBeLessThan(0.15);
    expect(b.speed).toBeLessThan(0.05);
    expect(b.pos.sz).toBeGreaterThanOrEqual(100 + HELM.hull * 0.6);
    expect(b.pos.sz).toBeLessThan(100 + HELM.hull + 1);
    const rest = { ...b.pos };
    run(b, 8, 1, shoreNorth);
    expect(Math.hypot(b.pos.sx - rest.sx, b.pos.sz - rest.sz)).toBeGreaterThan(3);
  });

  test('clearAhead measures open water along her line', () => {
    expect(clearAhead(shoreNorth, { sx: 0, sz: 110 }, 0, 50)).toBeCloseTo(10, 0);
    expect(clearAhead(shoreNorth, { sx: 0, sz: 110 }, 180, 50)).toBe(50);
  });

  test('the autopilot works round an island in the way and gets there', () => {
    // An island 20 across between her and the goal.
    const island: Solid = (x, z) => Math.hypot(x - 500, z - 400) < 10;
    const b = boat({ pos: { sx: 500, sz: 480 } });
    const goal = { sx: 500, sz: 300 };
    for (let t = 0; t < 120 && Math.hypot(b.pos.sx - goal.sx, b.pos.sz - goal.sz) > 6; t += 1 / 30) {
      stepBoat(b, 'cog', { steer: steerToward(b, goal, island) }, calm, island, 1 / 30, { fit: true, auto: true });
    }
    expect(Math.hypot(b.pos.sx - goal.sx, b.pos.sz - goal.sz)).toBeLessThan(8);
  });

  test('pinned bow-on in a slot with no room to swing, she drops back stern first and turns out', () => {
    // A shore to the north with a notch her bow sits in: no room to swing either way.
    const slot: Solid = (x, z) => z < 100 || (z < 101.2 && Math.abs(x - 500) > 1);
    const b = boat({ pos: { sx: 500, sz: 101.9 }, heading: 0, sail: 2 });
    run(b, 20, 1, slot);
    expect(Math.abs(((b.heading + 180) % 360) - 180)).toBeGreaterThan(60);
    expect(b.pos.sz).toBeGreaterThan(101.9);
  });
});
