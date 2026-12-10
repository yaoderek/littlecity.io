import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { aimedAt, aimedLanding, offHull, type Gun } from '@/life/cannon/fire';
import { AIM, elevationFor, leadFor, missOf, steer } from './gun';

const gun: Gun = { id: 1 as Gun['id'], cell: key(20, 1, 20), x: 20.5, y: 0.8, z: 20.5, rest: 0 };

describe("the gun's aim", () => {
  test('the pointer across turns the gun, up raises it; the barrel stops at its run down and up', () => {
    const a = steer({ heading: 0, elevation: 0.2 }, { dx: 100, dy: -50, moveX: 0, moveY: 0 }, 1 / 60);
    expect(a.heading).toBeCloseTo(100 * AIM.turnPerPx);
    expect(a.elevation).toBeCloseTo(0.2 + 50 * AIM.risePerPx);
    expect(steer(a, { dx: 0, dy: -1e5, moveX: 0, moveY: 0 }, 0).elevation).toBe(AIM.maxRise);
    expect(steer(a, { dx: 0, dy: 1e5, moveX: 0, moveY: 0 }, 0).elevation).toBe(AIM.minRise);
  });

  test('the elevation for a distance puts the ball down there', () => {
    const heading = 1.1;
    for (const d of [6, 9, 12, 15]) {
      const e = elevationFor(gun, heading, d)!;
      expect(e).not.toBeNull();
      const l = aimedLanding(gun, heading, e);
      expect(Math.hypot(l.x - gun.x, l.z - gun.z)).toBeCloseTo(d, 2);
    }
    // Further than the gun can throw at its highest: out of reach.
    expect(elevationFor(gun, heading, 200)).toBeNull();
  });

  test('led right, a ball meets a ship sailing across the line of fire amidships; laid on where she is now, it falls astern of her', () => {
    // A longship 11 squares off, sailing east at the raid's pace.
    const ship = { x: 20.5, z: 9.5, vx: 1.7, vz: 0 };
    const hull = { bow: 2.8, stern: -2.75, halfBeam: 0.68 };
    const lead = leadFor(gun, ship)!;
    expect(lead).not.toBeNull();
    const down = aimedLanding(gun, lead.heading, lead.elevation);
    const there = { x: ship.x + ship.vx * down.t, z: ship.z + ship.vz * down.t, yaw: Math.PI / 2, hull };
    expect(offHull(there, down.x, down.z)).toBeLessThan(0);
    expect(Math.hypot(down.x - there.x, down.z - there.z)).toBeLessThan(0.05);
    // The ball flies the arc it is fired on: it is at the landing when it lands.
    const p = aimedAt(gun, lead.heading, lead.elevation, down.t);
    expect(Math.hypot(p[0] - down.x, p[2] - down.z)).toBeLessThan(1e-6);
    // Not led: laid on her as she is, the ball comes down where she was, her flight's way astern.
    const flat = leadFor(gun, { ...ship, vx: 0 })!;
    const late = aimedLanding(gun, flat.heading, flat.elevation);
    expect(ship.x + ship.vx * late.t - late.x).toBeGreaterThan(ship.vx * late.t * 0.9);
  });

  test('a miss is called short, over or wide of the nearest ship, as seen from the gun', () => {
    const ships = [{ x: 20.5, z: 8.5, yaw: Math.PI / 2, hull: { bow: 1.4, stern: -1.4, halfBeam: 0.4 } }];
    expect(missOf(gun, ships, 20.5, 11)).toBe('short');
    expect(missOf(gun, ships, 20.5, 6)).toBe('over');
    expect(missOf(gun, ships, 23.5, 8.5)).toBe('wide');
    expect(missOf(gun, ships, 40, 40)).toBeNull();
  });
});
