// What a one-of-a-kind building of hers gives the town for good (Home 35: the mended ruins): gold a second and Blocks a
// minute, told in the town's own rates. Whoever keeps the buildings hands the list in, as the taken places do
// (../places/taken.ts); none without them. Owner: Home. Pure.
import type { CellKey } from '@/core/grid';
import type { Ctx } from '../shared/context';

export interface Given {
  key: string;
  /** Where its Blocks come up. */
  at: CellKey;
  /** Gold a second. */
  gold: number;
  /** Blocks a minute. */
  blocks: number;
}
const by = new WeakMap<object, () => readonly Given[]>();
export const setGiven = (ctx: Ctx, list: () => readonly Given[]): void => void by.set(ctx, list);
export const givenOf = (ctx: Ctx): readonly Given[] => by.get(ctx)?.() ?? [];
