// The Colossus's fist on a bow (Fighting 31). Owner: Fighting. Pure.
//
// One fist, on the bow of one frigate, galleon or ironclad of hers. Sailed bow on into an enemy at FIST.pace or more, it strikes
// it FIST.hits times over; then it glows hot and strikes nothing for FIST.cool seconds. She must come within every gun to use it,
// and each blow shakes her own bow too (FIST.own hits).
import { foeById, enemy, shipsSeen, strikeFoe, goneOf } from '@/empire/lights/fighting/foes';
import { bumpsOf, hullWhat } from '@/empire/lights/fighting/hulls';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf } from '@/empire/voyage/sailing';
import { hurtShip } from '../../duel/duel.rules';
import { keepLate } from '../gift';

export const FIST = { hits: 8, own: 1, pace: 1.1, cool: 20, price: 3000, kept: 5 } as const;
export const FIST_KINDS: readonly string[] = ['frigate', 'galleon', 'ironclad'];

export interface Punch {
  ship: string;
  foe: string;
  x: number;
  z: number;
  at: number;
}

/** `on`: the id of the ship that carries it, or null. */
export function fist(ctx: Ctx, on: () => number | null) {
  const punches: Punch[] = [];
  let cold = 0, seen = -1, was: { x: number; z: number; t: number } | null = null, pace = 0;
  return {
    punches: punches as readonly Punch[],
    /** How hot it still is: 1 just struck, 0 cold and ready. */
    heat: (): number => Math.max(0, Math.min(1, (cold - ctx.s.played) / FIST.cool)),
    step(dt: number): boolean {
      const t = ctx.s.played, id = on();
      keepLate(punches, t, FIST.kept);
      const o = id === null ? undefined : shipsSeen(ctx).find((q) => q.craft.ship === id && !goneOf(ctx, q.craft));
      if (!o || !(dt > 0)) {
        was = null;
        return false;
      }
      const [fx, fz] = directionOf(o.heading);
      // (Her pace along her keel, the fastest of the last moments: the bump has stopped her when it is told.)
      const v = was && t > was.t ? ((o.x - was.x) * fx + (o.z - was.z) * fz) / (t - was.t) : 0;
      pace = Math.max(v < 12 ? v : 0, pace * Math.exp(-2 * dt));
      was = { x: o.x, z: o.z, t };
      const what = hullWhat(o.craft);
      let struck = false;
      for (const b of bumpsOf(ctx)) {
        if (b.at <= seen || b.what !== what || !b.other.startsWith('foe:')) continue;
        seen = b.at;
        const f = foeById(ctx, b.other.slice(4));
        if (!f || !enemy(f) || t < cold || pace < FIST.pace) continue;
        for (let k = 0; k < FIST.hits && f.taken + k < f.hits; k++) if (!strikeFoe(ctx, f.id)) break;
        punches.push({ ship: o.key, foe: f.id, x: b.x, z: b.z, at: t });
        hurtShip(ctx, o.craft, FIST.own);
        cold = t + FIST.cool;
        struck = true;
      }
      return struck;
    },
  };
}
