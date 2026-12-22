// Firstlight, the first light (docs/studio/areas/lighthouses.md, "The near sea"): a wild headland with no guard. She
// has only to reach it; it teaches what a light gives: its power, the chart filling in wide as she sails. With it
// comes the keeper's store, a stack of blocks home once.
//
// Its bag (`state.content.firstlight`) holds nothing: the lights keep everything that is saved.

import { key } from '@/core/grid';
import type { LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { defineRules } from '@/empire/lights/shared/content';

/** Its number. */
export const N = 1;
/** The keeper's store: blocks home, once, when it is lit. */
export const KEEPERS_STORE = 24;

export type Firstlight = LighthouseHandle;

export default defineRules<object, Firstlight>({
  name: 'firstlight',
  read: () => ({}),
  install({ ctx }) {
    const me: LighthouseHandle = ctx.claimLighthouse({
      n: N,
      name: 'firstlight',
      gift: () => {
        const at = me.place;
        ctx.addBlocks(KEEPERS_STORE, at ? key(at.x, 0, at.z) : null, 'lighthouse');
      },
    });
    return { api: me };
  },
});
