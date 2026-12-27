// Whether her fleet is home to fight (Fighting 42). Pure. Derek, 2026-12-26: "make it so raids only happen when your fleet is
// in the harbor and you can actually defend".
//
//   away   most of her guns afloat lie further from her home pier than they could sail back in BACK seconds, or the ship in
//          her own hand does
//   none   no ship of hers has a gun: only small raids come (./town-attack.rules.ts `small`)
//   home   else
//
// Ships on a trade route, or moored at another pier, count neither way; nor does (Platform 37) her first boat, left lying
// out at sea with nobody at its helm: at home in the town she would never be raided again.

import { hyp } from '@/core/hyp';
import { atHelmOf } from '@/empire/lights/fighting/foes';
import { CRAFT } from '@/empire/lights/sea/tuning';
import type { Ctx } from '@/empire/lights/shared/context';
import { fleetOf } from '../fleet/fleet.rules';
import { fleetGuns } from './town';

export type FleetIs = 'home' | 'away' | 'none';
/** Seconds of sailing from home a ship may be and still be home in time. */
export const BACK = 30;

const near = (kind: string): number => (CRAFT[kind as keyof typeof CRAFT] ?? CRAFT.cog).top * BACK;

export function fleetIs(ctx: Ctx): FleetIs {
  const fleet = fleetOf(ctx), home = fleet?.home ?? ctx.homeTownsAt[0];
  if (!fleet || !home) return fleetGuns(ctx) > 0 ? 'home' : 'none';
  const her = atHelmOf(ctx);
  if (her && hyp(her.x - home.x, her.z - home.z) > near(her.craft?.kind ?? 'first')) return 'away';
  let all = 0, out = 0;
  for (const s of fleet.ships()) {
    if (s.guns <= 0 || s.lies === 'moored' || (s.ship === 'first' && s.lies === 'sea')) continue;
    all += s.guns;
    if (hyp(s.x - home.x, s.z - home.z) > near(s.kind)) out += s.guns;
  }
  return all === 0 ? 'none' : out * 2 > all ? 'away' : 'home';
}
