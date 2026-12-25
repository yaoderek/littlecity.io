// The Drowned Bell's toll (Fighting 31, 33), on whichever ship of hers it is. Owner: Fighting. Pure.
//
// It tolls by itself as soon as an armed enemy lies within TOLL.reach of her and it is wound. Every armed enemy in the ring is
// dazed: until TOLL.daze seconds on, its gun is laid no better than wide and its shots fall round about. Then the bell is wound
// again: more than half the time they aim as well as ever, and it never hurts anyone.
import { dazeFoe, enemy, foesOf } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { keepLate, shipsWith } from '../gift';

export const TOLL = { reach: 17, daze: 6.5, wind: 14, kept: 8 } as const;

export interface Toll {
  ship: string;
  x: number;
  z: number;
  at: number;
  /** The enemies it dazed. */
  foes: string[];
}

export function bells(ctx: Ctx) {
  const tolls: Toll[] = [], next = new Map<string, number>();
  return {
    tolls: tolls as readonly Toll[],
    step(): boolean {
      const t = ctx.s.played;
      keepLate(tolls, t, TOLL.kept);
      let rang = false;
      for (const o of shipsWith(ctx, 'drowned-bell')) {
        if (t < (next.get(o.key) ?? 0)) continue;
        const near = foesOf(ctx).filter((f) => f.armed && enemy(f) && f.taken < f.hits && Math.hypot(f.x - o.x, f.z - o.z) <= TOLL.reach);
        if (!near.length) continue;
        for (const f of near) dazeFoe(ctx, f.id, t + TOLL.daze);
        tolls.push({ ship: o.key, x: o.x, z: o.z, at: t, foes: near.map((f) => f.id) });
        next.set(o.key, t + TOLL.wind);
        rang = true;
      }
      return rang;
    },
  };
}
