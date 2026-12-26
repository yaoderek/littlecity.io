// (Look 07) The cloud every missile goes through: hung on its line as it is launched, where it has levelled out. Pure.
// It stays where it is hung (src/render/air-clouds.ts draws it, and lets it go); a missile steered off the line misses it.
import { SEA_Y } from '@/core/grid';
import { flyOn, type Air, type Flight, type Hands } from './flight';

export const AHEAD = {
  /** The missile's age (seconds) in the middle of it: the first it can be, clear of the climb and the boost's first instant, and the latest. */
  first: 1, last: 1.4,
  /** From its middle to open air again, and how long what is ahead is then seen before it is hit, where the flight is long enough. */
  out: 0.2, clear: 3,
  /** With less than this between the launch and what is ahead there is none: it would hide the target itself. */
  least: 1.8,
  /** Its middle is this far over the line (world units): she goes in under its crown. The lowest it hangs over the sea. */
  over: 1.5, low: 9,
} as const;

const STILL: Hands = { x: 0, y: 0, dx: 0, dy: 0, boost: false };

/** Where it hangs for a missile just launched, flown on in the mind with nobody's hands on it; null: no room for one. */
export function cloudFor(f: Flight, air: Air): { x: number; y: number; z: number } | null {
  const g = { ...f }, way: [number, number, number, number][] = [], reach = AHEAD.last + AHEAD.out + AHEAD.clear;
  let hit = Infinity;
  while (g.age < reach) {
    if (flyOn(g, STILL, air, 1 / 60)) {
      hit = g.age;
      break;
    }
    way.push([g.age, g.x, g.y, g.z]);
  }
  if (hit < AHEAD.least) return null;
  const at = Math.max(AHEAD.first, Math.min(AHEAD.last, hit - AHEAD.clear - AHEAD.out)), p = way.find((q) => q[0] >= at)!;
  return { x: p[1], y: Math.max(SEA_Y + AHEAD.low, p[2] + AHEAD.over), z: p[3] };
}
