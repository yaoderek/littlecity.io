// A gun of hers fired near a town (Neighbours 02b): every town not joined within TOWN_REACH of where the ball was
// fired from loses STANDING.gun (-10). Owner: Neighbours. Pure.
//
// Called once a shot (a galleon's six balls at one click are one shot) by every gun of hers: the ship's gun at the
// helm and by itself (src/life/lights/sea/acts/gun.rules.ts `fire`, `fireAt`), the fleet's ships firing by
// themselves (src/life/lights/fighting/fleet/fleet.rules.ts), a Cannon in her hand (src/empire/jobs/gun.ts) and the
// flagship's broadside (src/empire/jobs/flagship.ts). A foe's gun never calls it. Rules call `gunFiredAt(ctx, …)`;
// the shell's jobs, holding the empire, call `neighboursOf(e).gunFired(x, z)`, which is the same.

import { TOWN_REACH } from '../../light';
import type { Ctx } from '../shared/context';
import { STANDING } from './tuning';

/** A gun of hers was fired from (x, z): every town within her reach of it, not joined, -10. Answers the towns so cooled. */
export function gunFiredAt(ctx: Ctx, x: number, z: number): readonly string[] {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return [];
  const hit: string[] = [];
  for (const t of ctx.townList) {
    if ((t.x - x) ** 2 + (t.z - z) ** 2 > TOWN_REACH * TOWN_REACH || ctx.townOf(t.id).joined) continue;
    ctx.addStanding(t.id, STANDING.gun);
    hit.push(t.id);
  }
  if (hit.length) ctx.emit('changed', null);
  return hit;
}

/** The part of an empire a job holding a gun calls (a fake empire without it is passed over). */
export function gunFiredBy(empire: unknown, x: number, z: number): void {
  const n = empire as { gunFired?: (x: number, z: number) => unknown } | null;
  if (typeof n?.gunFired === 'function') n.gunFired(x, z);
}
