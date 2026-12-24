// A moment in which nothing hurts her or her town: the grace after a film (src/life/lights/films). Pure, never saved.
// Owner: Slice.

import type { Ctx } from './context';

const till = new WeakMap<object, number>();

/** Nothing hurts her until `played` (seconds of play). */
export function spare(ctx: Ctx, played: number): void {
  till.set(ctx, played);
}
/** She is spared now. */
export function spared(ctx: Ctx): boolean {
  const t = till.get(ctx);
  return t !== undefined && ctx.s.played < t;
}
