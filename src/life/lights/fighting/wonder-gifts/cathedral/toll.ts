// The bell ship's bell (Fighting 31). Owner: Fighting. Pure.
//
// It tolls by itself as soon as an armed enemy lies within TOLL.reach of her and it is wound. Every armed enemy in the ring is
// dazed: until TOLL.daze seconds on, its gun is laid no better than wide and its shots fall round about. Then the bell is wound
// again: a third of the time and more they aim as well as ever, and it never hurts anyone.
import { dazeFoe, enemy, foesOf } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { keepLate, shipsOf } from '../gift';

export const TOLL = { reach: 17, daze: 8, wind: 12.5, kept: 8 } as const;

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
      for (const o of shipsOf(ctx, 'bellship')) {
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
