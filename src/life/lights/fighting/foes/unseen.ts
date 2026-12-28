// What of Fighting's lies in the world from the first (a patrol, a guard by its pier) and is only laid once its water is
// known (Fighting 48): laid as the page opens, or out of her sight (the one rule: src/empire/lights/shared/births.ts), never
// before her eyes. Pure. Owner: Fighting.
import { inSight, SIGHT } from '@/empire/lights/shared/births';
import type { Ctx } from '@/empire/lights/shared/context';

/** Seconds of play from the page's opening in which the world is still being laid out; between two looks for one that waits. */
const OPENS = 3, AGAIN = 1;
const begun = new WeakMap<Ctx, number>();
/** Called in an install: the page opens now. */
export const pageOpens = (ctx: Ctx): void => void (begun.has(ctx) || begun.set(ctx, ctx.s.played));
/** Whether it may be laid there now. */
export const mayBeLaid = (ctx: Ctx, x: number, z: number, wide = 0): boolean => ctx.s.played - (begun.get(ctx) ?? -Infinity) < OPENS || !inSight(ctx, x, z, SIGHT.ship, wide);
/** Asked each tick: true once in AGAIN seconds (the first time at once). */
export function nowAndThen(ctx: Ctx): () => boolean {
  let next = -Infinity;
  return () => {
    if (ctx.s.played < next && next - ctx.s.played <= AGAIN) return false;
    next = ctx.s.played + AGAIN;
    return true;
  };
}
