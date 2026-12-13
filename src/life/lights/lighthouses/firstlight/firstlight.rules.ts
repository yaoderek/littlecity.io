// Firstlight, number 1 of the chain (docs/studio/areas/lighthouses.md, "The ten"): a wild headland with no
// guard and nothing to carry. She has only to reach it and pay its gold; it teaches the four gifts, and its
// own gift is the keeper's store, a stack of blocks home once.
//
// The chain does the rest (src/empire/lights/lighthouses/claim.ts): its place, dead or lit, the gold taken
// whole by Sea's relight, and the gift called once. Its price is the chain's (CHAIN.gold), so the director
// re-prices it in one file; the gift's size is here.
//
// Its bag (`state.content.firstlight`) holds nothing: the chain keeps everything that is saved.

import { key } from '@/core/grid';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import type { LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { defineRules } from '@/empire/lights/shared/content';

/** Its number in the chain. */
export const N = 1;
/** The keeper's store: blocks home, once, when it is relit. */
export const KEEPERS_STORE = 24;

export type Firstlight = LighthouseHandle;

export default defineRules<object, Firstlight>({
  name: 'firstlight',
  read: () => ({}),
  install({ ctx }) {
    const me: LighthouseHandle = ctx.claimLighthouse({
      n: N,
      name: 'firstlight',
      gold: CHAIN.gold[N - 1]!,
      gift: () => {
        const at = me.place;
        ctx.addBlocks(KEEPERS_STORE, at ? key(at.x, 0, at.z) : null, 'lighthouse');
      },
    });
    return { api: me };
  },
});
