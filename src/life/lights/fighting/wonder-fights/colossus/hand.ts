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

/** How far it is bent down to the water to take her (0 upright to 1), and to where (about its middle). */
export function bent(k: Readonly<ColossusNow>): { u: number; x: number; z: number } | null {
  const G = COLOSSUS.grab, q = k.grab;
  if (!q) return null;
  const u = k.phase === 'grab-sign' ? easeInOut(clamp01(k.pt / (k.signs * 0.72))) : k.phase === 'grab' ? 1 : k.phase === 'held' ? 1 - easeInOut(clamp01(k.pt / G.lifts)) : 0;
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
        else set(-9 + 5 * u, 42 - 14 * u * u, -6 - 9 * Math.sin(u * Math.PI * 0.7));
      } else set(-15, 38, -4);
      return flung && k.pt < 0.2 ? 1000 : 9;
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
