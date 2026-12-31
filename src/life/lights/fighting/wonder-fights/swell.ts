// A great wave under a ship as she is drawn (Fighting 25): met end on her bow climbs it, tips over and comes down; broadside it
// rolls her. Added to her own swell by the ships' drawings (../../ships/fleet.system.ts, ../../sea/boat.system.ts). Owner: Fighting.

import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import type { Swell } from '@/life/boats/afloat';
import { empireOf } from '@/life/lights/empire';
import { leanInWhirl } from '../../sea/hostile/whirlpool/lean';
import type { Crest } from './fights';
import wonderFights from './wonder-fights.rules';

/** Half a wave's breadth as a hull feels it (columns), and how much of its slope she takes. */
const WIDE = 1.9, TAKES = 0.62;
const out: Swell = { heave: 0, roll: 0, pitch: 0 };
/** (Sea 44) What a race's water does to her as well: its waves, a ledge she leaps from. Adds to `out`; one at a time. */
type Toss = (x: number, z: number, yaw: number, out: Swell) => void;
const tosses = new WeakMap<LifeStage, Toss>();
export const tossedBy = (stage: LifeStage, fn: Toss | null): void => void (fn ? tosses.set(stage, fn) : tosses.delete(stage));

/** (Slice 08) The wall of water in the first storm's film, under whatever ship is there. */
const walls = new WeakMap<LifeStage, Toss>();
export const liftedBy = (stage: LifeStage, fn: Toss | null): void => void (fn ? walls.set(stage, fn) : walls.delete(stage));

/** (Sea 51) A storm's great wave, under whatever ship is there. */
const heaves = new WeakMap<LifeStage, Toss>();
export const heavedBy = (stage: LifeStage, fn: Toss | null): void => void (fn ? heaves.set(stage, fn) : heaves.delete(stage));

/** (Fighting 51) Swells running out from something of the sea's own (the Angler, as it comes and goes): drawn by it, felt by every ship. */
const rings = new WeakMap<LifeStage, () => readonly Crest[]>();
export const ringsBy = (stage: LifeStage, list: (() => readonly Crest[]) | null): void => void (list ? rings.set(stage, list) : rings.delete(stage));

/** (Fighting 60) A giant has a ship in its hand, or has flung her: how high she is and how she lies. */
const hands = new WeakMap<LifeStage, Toss>();
export const heldBy = (stage: LifeStage, fn: Toss | null): void => void (fn ? hands.set(stage, fn) : hands.delete(stage));

/** The waves' swell at (x, z) for a ship whose bow points along `yaw` (sin x, cos z), in one object reused every call. */
export function waveSwellOf(stage: LifeStage, x: number, z: number, yaw: number): Readonly<Swell> {
  out.heave = out.roll = out.pitch = 0;
  tosses.get(stage)?.(x, z, yaw, out);
  walls.get(stage)?.(x, z, yaw, out);
  heaves.get(stage)?.(x, z, yaw, out);
  hands.get(stage)?.(x, z, yaw, out);
  leanInWhirl(x, z, yaw, out);
  const e = empireOf(stage), waves = e ? contentOf(e, wonderFights)?.crests : undefined;
  if (waves?.length) lift(waves, x, z, yaw);
  const more = rings.get(stage)?.();
  if (more?.length) lift(more, x, z, yaw);
  return out;
}
function lift(waves: readonly Crest[], x: number, z: number, yaw: number): void {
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
}
