// When something big last went off, for whoever would cover it (Platform 37; Derek: the explosions are what he likes best in
// the game, nothing may lie over one). Owner: Fighting.
//
// The missile's and a bomb's blast and what still comes down are asked of those who keep them; the rest says so here.

import type { LifeStage } from '@/life/api';
import { mischiefOf } from '@/life/mischief/director';
import { comingDown } from '../../lighthouses/fall/falls';
import { flownOn } from '../../sea/missile/pilot';

/** Seconds a blast is hers to look at, from its last hit or its last piece down: its smoke is thinning by then. */
export const LOOK = 4;

const quiet = new WeakMap<LifeStage, number>();

/** A blast of the small kind, as it goes off (./small/small.show.ts) and in each frame it is on its way: a mortar's shell in the
 *  air, a glider's bomb, a fire ship alight. */
export const wentOff = (stage: LifeStage): void => void quiet.set(stage, 0);

/** Something is blowing up now: a bomb on its way down, a wave on its way out, a tower still falling. */
function now(stage: LifeStage): boolean {
  const m = mischiefOf(stage), o = flownOn(stage);
  // (Told as it goes off: the eye may stay longer with it, which is the pilot's.)
  return m.bombs.length > 0 || m.blowing || comingDown(stage) || (o?.phase === 'blast' && o.t < 0.3);
}

/** Asked once a frame, by the films alone (`dt` seconds since): a blast is still to be looked at. */
export function lookingOn(stage: LifeStage, dt: number): boolean {
  const t = now(stage) ? 0 : (quiet.get(stage) ?? LOOK) + dt;
  quiet.set(stage, t);
  return t < LOOK;
}
