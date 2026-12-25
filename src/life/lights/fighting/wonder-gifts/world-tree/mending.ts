// The holes of the ship the Living Heart is on grow shut (Fighting 31, 33). Owner: Fighting. Pure. A hit every MENDS.every seconds, in a fight or out of it.
import type { Ctx } from '@/empire/lights/shared/context';
import { mendShip } from '../../duel/duel.rules';
import { keepLate, shipsWith } from '../gift';

export const MENDS = { every: 4, kept: 4 } as const;

export function mending(ctx: Ctx) {
  const mends: { ship: string; at: number }[] = [], grown = new Map<string, number>();
  return {
    mends: mends as readonly { ship: string; at: number }[],
    step(dt: number): boolean {
      const t = ctx.s.played;
      keepLate(mends, t, MENDS.kept);
      let did = false;
      for (const o of shipsWith(ctx, 'living-heart')) {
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
