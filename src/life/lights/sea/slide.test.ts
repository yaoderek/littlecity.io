// Never stuck (Sea, order 03): at the two places the Survey stuck, seed 7, with W held she is making way again
// within 6 seconds. The sea as the shell opens `ready=voyage` (the towns' piers standing in the water).
// (Sea order 03d: the places re-found on landing 3 after the berth was given sea room. From the berth, about
// 59, 105.6 off the west strand, she circles on open water with the helm hard over; the tightest notch by the
// home shore is the inlet north of the pier at 62.5, 93.5 (of the water within 16 columns of the berth where
// her hull fits, the one most closed in: 13 of 16 headings shut within 4 columns, her hull swinging right
// round). The full measure from the berth, seeds 1 to 50, is ./berth/.)

import { describe, expect, it } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { keyX, keyY, keyZ } from '@/core/grid';
import { hullFits, SLIDE, stepBoat, type Boat } from '@/empire/voyage/sailing';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

const NOW = 1_700_000_000_000;
const CALM = { dirX: 1, dirZ: 0, strength: 0 };

const r = readyScene('voyage', 7, NOW, []);
const atSea = new Set<number>();
for (const c of r.boot.world.blocks.keys()) if (keyY(c) === 0) atSea.add(keyX(c) + keyZ(c) * EMPIRE_SIZE);
const { solid } = solidOf(EMPIRE_SIZE, r.boot.terrain.height, atSea);
const berth = berthOf(r.boot.plan, solid, layBeach(r.boot.terrain, r.boot.plan.landing, 7).wreck);

/** W held (and `steer`) for `seconds`: the longest stretch, after her first 2 seconds, in which she never made over 1 column a second, and where she went. */
function held(boat: Boat, steer: number, seconds: number): { slowest: number; track: [number, number][] } {
  const dt = 1 / 30;
  let slow = 0, slowest = 0;
  const track: [number, number][] = [];
  boat.throttle = 1;
  for (let t = 0; t < seconds; t += dt) {
    const x = boat.x, z = boat.z, h = boat.heading;
    stepBoat(boat, steer, CALM, solid, dt);
    expect(hullFits(solid, boat.x, boat.z, boat.heading) || !hullFits(solid, x, z, boat.heading), `at ${t.toFixed(2)} s, steer ${steer}: ${x}, ${z}, ${h} to ${boat.x}, ${boat.z}, ${boat.heading}`).toBe(true);
    const made = Math.hypot(boat.x - x, boat.z - z) / dt;
    slow = t > 2 && made <= 1 ? slow + dt : 0;
    slowest = Math.max(slowest, slow);
    if (Math.round(t / dt) % 30 === 0) track.push([Math.round(boat.x * 10) / 10, Math.round(boat.z * 10) / 10]);
  }
  return { slowest, track };
}

describe('never stuck: W held against a shore, she slides along it', () => {
  it('keeps 40% of her speed, her bow eased off at 20 degrees a second at most', () => {
    expect(SLIDE.keep).toBeGreaterThanOrEqual(0.4);
    expect(SLIDE.ease).toBeLessThanOrEqual(20);
  });

  it('W and D held from the berth off the west strand (59, 105.6): circling on open water, never held 6 seconds in a minute', () => {
    const boat: Boat = { x: berth.x, z: berth.z, heading: berth.heading, speed: 0, throttle: 1 };
    const { slowest, track } = held(boat, 1, 60);
    expect(slowest, JSON.stringify(track)).toBeLessThan(6);
  });

  it('in the inlet north of the pier (62.5, 93.5), every way she is pointed, W alone: out and making way within 6 seconds', () => {
    for (const heading of [0, 45, 90, 135, 180, 225, 270, 315]) {
      const at = fit(62.5, 93.5, heading);
      expect(at, `heading ${heading}`).not.toBeNull();
      if (!at) continue;
      const { slowest, track } = held({ ...at, heading, speed: 0, throttle: 1 }, 0, 30);
      expect(slowest, `heading ${heading}: ${JSON.stringify(track)}`).toBeLessThan(6);
    }
  });

  // (Sea order 03b. A key held is told from a course steering: a course asks `steerToward` for its helm, a key
  // does not. A key held hard over against a shore for a second and a half hands her to the slide.)
  it('between the rock stack and the pier at Haverstock (68, 136) with the helm held hard over (A or D), every way she can be pointed: never held 6 seconds', () => {
    let tried = 0;
    for (const heading of [0, 45, 90, 135, 180, 225, 270, 315])
      for (const steer of [1, -1]) {
        const at = fit(68, 136, heading);
        if (!at) continue;
        tried++;
        const { slowest, track } = held({ ...at, heading, speed: 0, throttle: 1 }, steer, 30);
        expect.soft(slowest, `heading ${heading}, steer ${steer}: ${JSON.stringify(track)}`).toBeLessThan(6);
      }
    expect(tried).toBeGreaterThan(8);
  });

  it('between the rock stack and the pier at Haverstock (68, 136), every way she can be pointed, the helm let be: never held 6 seconds', () => {
    let tried = 0;
    for (const heading of [0, 45, 90, 135, 180, 225, 270, 315])
      for (const steer of [0]) {
        const at = fit(68, 136, heading);
        if (!at) continue;
        tried++;
        const { slowest, track } = held({ ...at, heading, speed: 0, throttle: 1 }, steer, 30);
        expect(slowest, `heading ${heading}, steer ${steer}: ${JSON.stringify(track)}`).toBeLessThan(6);
      }
    expect(tried).toBeGreaterThan(4);
  });
});

/** The water nearest a place where her hull fits at a heading (within 3 columns). */
function fit(x: number, z: number, heading: number): { x: number; z: number } | null {
  let best: { x: number; z: number; d: number } | null = null;
  for (let dz = -3; dz <= 3; dz += 0.5)
    for (let dx = -3; dx <= 3; dx += 0.5) {
      const d = Math.hypot(dx, dz);
      if (d > 3 || (best && d >= best.d) || !hullFits(solid, x + dx, z + dz, heading)) continue;
      best = { x: x + dx, z: z + dz, d };
    }
  return best;
}
