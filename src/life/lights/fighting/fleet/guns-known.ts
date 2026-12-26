// Every gun that would fire on a ship of hers, wherever it stands in the world (Sea 48): what a way home is laid round.
// The foes' own list (`foesOf`) has a tower's only while a ship of hers is near it. Pure. Owner: Fighting.

import { enemy, foesOf } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import type { Danger } from '@/empire/voyage/way-home';
import { SLOTS } from '@/world/big/chart';
import { fightOf } from '../wonder-fights/fights';
import { standingGuns, WGUN } from '../wonder-guns/wonder-guns.rules';

/** Columns she keeps outside a gun's reach. */
const ROOM = 3;

export function gunsKnown(ctx: Ctx): Danger[] {
  const out: Danger[] = standingGuns(ctx).map((g) => ({ x: g.x, z: g.z, r: (g.arms?.reach ?? WGUN.reach) + ROOM }));
  // (A wonder with a fight of its own: the water it wakes in.)
  for (const s of SLOTS) {
    const f = fightOf(ctx, s.id);
    if (f && !f.won()) out.push({ x: s.x, z: s.z, r: s.across / 2 + WGUN.sight + ROOM });
  }
  for (const f of foesOf(ctx)) if (f.armed && enemy(f) && f.taken < f.hits) out.push({ x: f.x, z: f.z, r: f.armed.reach + ROOM });
  return out;
}
