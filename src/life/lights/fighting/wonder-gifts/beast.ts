// The sea's great beasts drop an item too (Fighting 33). They have no place on the chart: the item comes up where she is, as soon as the
// first one she beats is gone (its own rewards are its rules', and stay); beaten in an older save, the next time she is on open water. Owner: Fighting. Pure.
import type { Ctx } from '@/empire/lights/shared/context';

export const BEASTS = ['kraken', 'serpent', 'angler', 'sirens'] as const;
export type Beast = (typeof BEASTS)[number];
export const isBeast = (wonder: string): wonder is Beast => (BEASTS as readonly string[]).includes(wonder);

/** Water this far round her is open: not in a harbour, nor close under a shore (columns). */
const OPEN = 13;

/** One was beaten once, its end is over, and she lies on open water. */
export function beastGives(ctx: Ctx, beast: Beast, x: number, z: number): boolean {
  const b = ctx.s.content[beast] as { won?: unknown; last?: unknown } | undefined;
  if (typeof b?.won !== 'number' || b.won < 1 || typeof b.last !== 'number' || b.last > ctx.s.played) return false;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    if (ctx.isWater?.(Math.floor(x + Math.cos(a) * OPEN), Math.floor(z + Math.sin(a) * OPEN)) === false) return false;
  }
  return true;
}
