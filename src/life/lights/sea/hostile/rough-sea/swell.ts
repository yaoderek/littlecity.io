// (Sea 30) Rough water under a ship as she is drawn: big swells pitch, roll and heave her, more the rougher it is
// (../rough-sea.rules.ts `roughAt`). Added to her own swell by the ships' drawings (src/life/lights/ships/fleet.system.ts;
// her first boat rides rough water as she rides a heavy sea, src/life/lights/sea/boat.system.ts). Owner: Sea.

import type { Swell } from '@/life/boats/afloat';
import { contentOf } from '@/empire/lights/shared/content';
import { empireOf } from '@/life/lights/empire';
import type { LifeStage } from '@/life/api';
import roughSea from './rough-sea.rules';

/** At the worst: radians she pitches and rolls, columns she heaves. Two uneven beats each, set by where she lies. */
export const ROUGH_SWELL = { pitch: 0.12, roll: 0.16, heave: 0.3 } as const;

/** How rough the water is at a point now (0 calm to 1), for a drawing. */
export function roughHere(stage: LifeStage, x: number, z: number): number {
  const e = empireOf(stage);
  return e ? (contentOf(e, roughSea)?.roughAt(x, z) ?? 0) : 0;
}

/** Adds rough water's swell at (x, z) to `out` (a ship's own swell), `seconds` the drawings' clock. */
export function roughSwell(stage: LifeStage, x: number, z: number, seconds: number, out: Swell): Swell {
  const k = roughHere(stage, x, z);
  if (k <= 0.001) return out;
  // (The swells roll in from one way, so ships lying near together rise one after another, not as one.)
  const ph = x * 0.52 + z * 0.33;
  out.pitch += k * ROUGH_SWELL.pitch * (Math.sin(seconds * 1.05 - ph) * 0.75 + Math.sin(seconds * 0.57 + 1.1 - ph * 0.5) * 0.25);
  out.roll += k * ROUGH_SWELL.roll * (Math.sin(seconds * 0.79 + 0.7 - ph * 0.8) * 0.7 + Math.sin(seconds * 1.63 + 2 - ph) * 0.3);
  out.heave += k * ROUGH_SWELL.heave * (Math.sin(seconds * 1.05 - 1.3 - ph) * 0.7 + Math.sin(seconds * 0.57 - ph * 0.5) * 0.3);
  return out;
}

const scratch: Swell = { heave: 0, roll: 0, pitch: 0 };
/** Rough water's swell alone at (x, z), in one object reused every call (read it before the next). */
export function roughSwellOf(stage: LifeStage, x: number, z: number, seconds: number): Readonly<Swell> {
  scratch.heave = scratch.roll = scratch.pitch = 0;
  return roughSwell(stage, x, z, seconds, scratch);
}
