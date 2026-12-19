// The home berth's tests (Sea order 03d), cut into files of ten seeds (each world takes about two seconds).
//
//   holds      landings 1 and 2: the berth and its heading exactly as printed before 03d (./before.json, the
//              trunk at 0b2f885e, `printed(homeBerth(seed, landing).berth)`; landing 3's "before" is kept for
//              the Result's record)
//   measure    landing 3: from her berth, W held with D, with A and let be, 60 s calm: never held 6 s (4 on
//              the seeds the director looks at)
import { describe, expect, test } from 'vitest';
import before from './before.json';
import { stepBoat, type Boat, type Solid } from '@/empire/voyage/sailing';
import { homeBerth, printed } from './world';
import { FULL } from '../../../../../tests/helpers/tier';

const BEFORE = before as Record<string, Record<string, string>>;

// (Platform 32) All fifty in the full run; seed 7 alone in the gate (the seed the director plays).
const seeds = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((s) => FULL || s === 7);

export function holds(from: number, to: number): void {
  describe('landings 1 and 2: her berth never moves (order 03d)', () => {
    if (!seeds(from, to).length) return void test.skip(`seeds ${from} to ${to}: the full run's`);
    test.each(seeds(from, to))('seed %i: the berth and heading on landings 1 and 2 are as before', (seed) => {
      for (const landing of [1, 2] as const) expect(`${landing}: ${printed(homeBerth(seed, landing).berth)}`).toBe(`${landing}: ${BEFORE[landing]![seed]}`);
    }, 60_000);
  });
}

const CALM = { dirX: 1, dirZ: 0, strength: 0 };
/** Seeds the director looks at: held under 4 seconds there, not only under 6. */
const WATCHED = new Set([7, 1, 23, 12]);

/**
 * W held (and `steer`) for `seconds` from her berth, calm: the longest stretch, after her first 2 seconds, in
 * which she never made over 1 column a second (slide.test.ts's own measure), and where she went.
 */
export function held(solid: Solid, boat: Boat, steer: number, seconds: number): { slowest: number; track: [number, number][] } {
  const dt = 1 / 30;
  let slow = 0, slowest = 0;
  const track: [number, number][] = [];
  boat.throttle = 1;
  for (let t = 0; t < seconds; t += dt) {
    const x = boat.x, z = boat.z;
    stepBoat(boat, steer, CALM, solid, dt);
    const made = Math.hypot(boat.x - x, boat.z - z) / dt;
    slow = t > 2 && made <= 1 ? slow + dt : 0;
    slowest = Math.max(slowest, slow);
    if (Math.round(t / dt) % 30 === 0) track.push([Math.round(boat.x * 10) / 10, Math.round(boat.z * 10) / 10]);
  }
  return { slowest, track };
}

export function measure(from: number, to: number): void {
  describe('landing 3: from her berth, under way in a few seconds whichever way the helm is thrown (order 03d)', () => {
    if (!seeds(from, to).length) return void test.skip(`seeds ${from} to ${to}: the full run's`);
    test.each(seeds(from, to))('seed %i: W with D, W with A, W let be: never held 6 seconds in a minute (4 on seeds 7, 1, 23, 12)', (seed) => {
      const { solid, berth } = homeBerth(seed, 3);
      const most = WATCHED.has(seed) ? 4 : 6;
      const runs = (
        [
          ['D', 1],
          ['A', -1],
          ['let be', 0],
        ] as const
      ).map(([name, steer]) => ({ name, ...held(solid, { x: berth.x, z: berth.z, heading: berth.heading, speed: 0, throttle: 1 }, steer, 60) }));
      console.log(`berth seed ${seed}: ${BEFORE[3]![seed]} -> ${printed(berth)} (moved ${moved(BEFORE[3]![seed]!, berth).toFixed(1)}); held ${runs.map((r) => `${r.name} ${r.slowest.toFixed(2)}`).join(', ')}`);
      for (const r of runs) expect(r.slowest, `seed ${seed}, W with ${r.name}, from ${printed(berth)}: ${JSON.stringify(r.track.slice(0, 20))}`).toBeLessThan(most);
    }, 60_000);
  });
}

const moved = (was: string, now: { x: number; z: number }): number => {
  const [x, z] = was.split(',').map(Number);
  return Math.hypot(now.x - x!, now.z - z!);
};
