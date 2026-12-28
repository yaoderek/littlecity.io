// Which of the enemy's guns may lay on her plane, and where each stands (Fighting 49). Pure. Owner: Fighting.
import { SEA_Y } from '@/core/grid';
import type { Foe } from '@/empire/lights/fighting/foes';
import { directionOf } from '@/empire/voyage/sailing';
import type { Gunner } from './guns';

/** A ship this long (columns) or longer has a warship's crew. */
const BIG = 4.6;
/** Its gun for the sky stands this share of its length aft of its middle, so high over its rail's guns (world units). */
const AFT = 0.3, OVER = 0.78;

export function gunnersOf(foes: readonly Foe[]): Gunner[] {
  const out: Gunner[] = [];
  for (const f of foes) {
    if (!f.armed || f.town !== undefined) continue;
    if (f.long === undefined || f.heading === null) {
      const y = f.muzzle ?? SEA_Y + 1;
      out.push({ id: f.id, x: f.x, y, z: f.z, crew: f.muzzle !== undefined ? 'fort' : 'small' });
      continue;
    }
    const [dx, dz] = directionOf(f.heading), back = f.long * AFT;
    out.push({ id: f.id, x: f.x - dx * back, y: (f.muzzle ?? SEA_Y + 0.45) + OVER, z: f.z - dz * back, crew: f.long >= BIG ? 'big' : 'small', deck: true });
  }
  return out;
}
