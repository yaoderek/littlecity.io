// The living ship's holes grow shut (Fighting 31). Owner: Fighting. Pure. A hit every MENDS.every seconds, in a fight or out of it.
import type { Ctx } from '@/empire/lights/shared/context';
import { mendShip } from '../../duel/duel.rules';
import { keepLate, shipsOf } from '../gift';

export const MENDS = { every: 4, kept: 4 } as const;

export function mending(ctx: Ctx) {
  const mends: { ship: string; at: number }[] = [], grown = new Map<string, number>();
  return {
    mends: mends as readonly { ship: string; at: number }[],
    step(dt: number): boolean {
      const t = ctx.s.played;
      keepLate(mends, t, MENDS.kept);
      let did = false;
      for (const o of shipsOf(ctx, 'greenship')) {
        const g = (grown.get(o.key) ?? 0) + dt;
        grown.set(o.key, g >= MENDS.every ? 0 : g);
        if (g < MENDS.every || !mendShip(ctx, o.craft, 1)) continue;
        mends.push({ ship: o.key, at: t });
        did = true;
      }
      return did;
    },
  };
}
