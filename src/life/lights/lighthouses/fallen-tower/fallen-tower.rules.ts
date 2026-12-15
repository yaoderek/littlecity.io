// The Fallen Tower, number 3 of the chain (docs/studio/areas/lighthouses.md, "The ten"): a ruined tower on an
// island's headland. Its gift: a Monument found under the fallen stones, in her tray once (a Flag until the Flag was cut, Slice 03b).
// (Slice 01: lit the plain way, E at it with its gold; nothing is carried out to it any more.)
//
// The chain does the rest (src/empire/lights/lighthouses/claim.ts): its place, dead, lit; the gold taken whole;
// the gift called once. Its gold is the chain's (CHAIN.gold), so the director re-prices it in one file.
//
// Its bag (`state.content.fallen-tower`) holds nothing: the chain keeps everything that is saved.

import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import type { LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { defineRules } from '@/empire/lights/shared/content';

/** Its number in the chain. */
export const N = 3;
/** Under the fallen stones: a Monument into her tray, once, when it is relit. */
export const UNDER_THE_STONES = 1;

export default defineRules<object, LighthouseHandle>({
  name: 'fallen-tower',
  read: () => ({}),
  install({ ctx }) {
    const me = ctx.claimLighthouse({
      n: N,
      name: 'fallen-tower',
      gold: CHAIN.gold[N - 1]!,
      gift: () => ctx.givePiece('monument', UNDER_THE_STONES),
    });
    return {
      api: {
        get place() {
          return me.place;
        },
        state: () => me.state(),
        begin: () => me.begin(),
      },
    };
  },
});
