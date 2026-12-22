// A great wave under a ship as she is drawn (Fighting 25): met end on her bow climbs it, tips over and comes down; broadside it
// rolls her. Added to her own swell by the ships' drawings (../../ships/fleet.system.ts, ../../sea/boat.system.ts). Owner: Fighting.

import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import type { Swell } from '@/life/boats/afloat';
import { empireOf } from '@/life/lights/empire';
import wonderFights from './wonder-fights.rules';

/** Half a wave's breadth as a hull feels it (columns), and how much of its slope she takes. */
const WIDE = 1.9, TAKES = 0.62;
const out: Swell = { heave: 0, roll: 0, pitch: 0 };

/** The waves' swell at (x, z) for a ship whose bow points along `yaw` (sin x, cos z), in one object reused every call. */
export function waveSwellOf(stage: LifeStage, x: number, z: number, yaw: number): Readonly<Swell> {
  out.heave = out.roll = out.pitch = 0;
  const e = empireOf(stage), waves = e ? contentOf(e, wonderFights)?.crests : undefined;
  if (!waves?.length) return out;
  for (const w of waves) {
    const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz) || 1, s = (d - w.r) / WIDE;
    if (Math.abs(s) > 3) continue;
    const h = w.high * Math.exp(-s * s), slope = Math.atan(((-2 * s) / WIDE) * h) * TAKES;
    // (Along her bow it lifts her bow, across it rolls her.)
    const along = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / d, across = (Math.cos(yaw) * dx - Math.sin(yaw) * dz) / d;
    out.heave += h * 0.8;
    out.pitch += slope * along;
    out.roll += slope * across;
  }
  return out;
}
