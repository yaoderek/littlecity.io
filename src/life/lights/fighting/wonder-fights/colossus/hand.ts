// The Colossus's west hand when it does something with it of its own (Fighting 60): reaching down out of the sky for her ship, holding
// her up before its face, flinging her off, a fist to the sky as it roars or whirls its ball. Pure. The rest of the time its fist
// goes where its ball has it (./pose.ts).

import { SEA_Y } from '@/core/grid';
import { easeInOut, easeOut } from '@/life/motion/ease';
import { clamp01 } from '../fights';
import type { Pose, V3 } from './bones';
import { COLOSSUS, type ColossusNow } from './colossus.rules';
import { PLACE } from './place';

const M = PLACE.middle;

/** Where it tears its stones up (its hand's middle, about the giant's middle): the west edge of its west headland. */
export const SCOOP: V3 = [-14.6, 5.9, -2.2];

/** How far it is bent down to the water to take her (0 upright to 1), and to where (about its middle). */
export function bent(k: Readonly<ColossusNow>): { u: number; x: number; z: number } | null {
  const G = COLOSSUS.grab, q = k.grab;
  if (!q) return null;
  const u = k.phase === 'grab-sign' ? easeInOut(clamp01(k.pt / (k.signs * 0.72))) : k.phase === 'grab' ? 1 : k.phase === 'held' ? k.hauled ? 1 : 1 - easeInOut(clamp01(k.pt / G.lifts)) : 0;
  // (Hauling her out, it comes along with her.)
  if (k.hauled && k.phase === 'held' && k.held) return { u, x: k.held.x - M.x, z: k.held.z - M.z };
  return { u, x: q.x - M.x, z: q.z - M.z };
}

/**
 * Where its west hand is wanted (its middle, about the giant's middle), into `out`, and how it is held (`p.hand`, `p.wrist`).
 * Answers how fast it goes there (a second); 0: it has nothing of its own to do.
 */
export function handFor(k: Readonly<ColossusNow>, p: Pose, t: number, heading: number, out: V3): number {
  const set = (x: number, y: number, z: number): void => void ([out[0], out[1], out[2]] = [x, y, z]);
  /** The way from its shoulder to (x, z), to the west. */
  const way = (x: number, z: number): number => Math.atan2(-(x + 5 - p.px), -(z + 9));
  switch (k.phase) {
    case 'grab-sign':
    case 'grab': {
      const q = k.grab;
      if (!q) return 0;
      const x = q.x - M.x, z = q.z - M.z, u = clamp01(k.pt / k.signs);
      p.hand = 'open';
      p.wrist = way(x, z);
      if (k.phase === 'grab') set(x, SEA_Y + 0.3, z);
      // (Back between its legs: low, in under itself, and out at her.)
      else if (z > 0) set(x * easeOut(u), SEA_Y + 6 - 2 * easeInOut(u) + 0.35 * Math.sin(t * 5) * u, z - 12 * (1 - easeOut(Math.min(1, u * 1.3))));
      // (Out over her first, high; then it hangs there, its fingers working, and sinks a little.)
      else set(x, SEA_Y + 13 - 6.5 * easeInOut(u) + 0.35 * Math.sin(t * 5) * u, z + 5 * (1 - easeOut(u)));
      return k.phase === 'grab' ? 16 : 3.2;
    }
    case 'held': {
      const h = k.held;
      if (!h) return 0;
      p.hand = 'cup';
      // (Her hull lies along it.)
      const r = (heading * Math.PI) / 180;
      p.wrist = -r;
      set(h.x - M.x, SEA_Y + h.y - 0.35, h.z - M.z);
      return 1000;
    }
    case 'thrown':
    case 'dropped': {
      const flung = k.phase === 'thrown', h = k.held, u = clamp01(k.pt / (flung ? 0.8 : 0.5));
      p.hand = 'open';
      if (!h) return 0;
      if (flung) {
        p.wrist = way(h.x - M.x, h.z - M.z);
        // (With her till she leaves it, then on through and down.)
        if (k.pt < 0.2) {
          p.hand = 'cup';
          p.wrist = (-heading * Math.PI) / 180;
          set(h.x - M.x, SEA_Y + h.y - 0.35, h.z - M.z);
        }
        else if (k.hauled) set(h.x - M.x, 10 + 6 * u, -20 - 2 * u);
        else set(-9 + 5 * u, 42 - 14 * u * u, -6 - 9 * Math.sin(u * Math.PI * 0.7));
      } else set(-15, 38, -4);
      return flung && k.pt < 0.2 ? 1000 : 9;
    }
    case 'hurl-sign': {
      // To the edge of its west headland, and shut on a handful of it; then up and back.
      const u = clamp01(k.pt / k.signs), hid = (k.stones[0]?.z ?? 0) > M.z;
      p.hand = u < 0.42 ? 'open' : 'cup';
      p.wrist = u < 0.42 ? 0.5 : 0;
      if (u < 0.46) set(...SCOOP);
      else if (hid) set(-15, 41, 5);
      else set(-15, 44, 3);
      return u < 0.46 ? 5 : 4.2;
    }
    case 'hurl': {
      const hid = (k.stones[0]?.z ?? 0) > M.z, u = clamp01(k.pt / 0.9);
      p.hand = 'open';
      p.wrist = hid ? 2.4 : 0.1;
      if (hid) set(-9 - 3 * u, 41 - 8 * u * u, 11);
      else set(-8 + 4 * u, 42 - 14 * u * u, -8 - 6 * Math.sin(u * Math.PI * 0.7));
      return 10;
    }
    case 'roar':
      if (k.chains.wrist < 1) return 0;
      p.hand = 'fist';
      set(-14 + 0.25 * Math.sin(t * 31), 46, -3 + 0.25 * Math.sin(t * 27));
      return 6;
    case 'whirl': {
      // Round over its head, small, as the ball goes round wide.
      const a = Math.atan2(k.ball.x - M.x + 4, k.ball.z - M.z + 3);
      p.hand = 'fist';
      set(-9 + Math.sin(a) * 2.6, 43.5 + 1.6 * Math.cos(a), -4 + Math.cos(a) * 3);
      return 12;
    }
    default:
      return 0;
  }
}
