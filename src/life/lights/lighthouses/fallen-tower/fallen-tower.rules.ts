// The Fallen Tower, number 3 of the chain (docs/studio/areas/lighthouses.md, "The ten"): a ruined tower on an
// island's headland. Before its gold is taken she carries her own blocks out to it, a boatload at a time (the
// first boat takes ten), and it is rebuilt a course a trip. Its gift: a Flag found under the fallen stones, in
// her tray once, for a second town there.
//
// The chain does the rest (src/empire/lights/lighthouses/claim.ts): its place, dead, contested once blocks are
// set down, lit; the blocks set down (never lost); the gold taken last and whole; the gift called once. Its
// gold and its blocks are the chain's (CHAIN.gold, CHAIN.carried), so the director re-prices it in one file.
//
// Its bag (`state.content.fallen-tower`) holds nothing: the chain keeps everything that is saved.

import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import type { LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { defineRules } from '@/empire/lights/shared/content';

/** Its number in the chain. */
export const N = 3;
/** Under the fallen stones: Flags into her tray, once, when it is relit. */
export const UNDER_THE_STONES = 1;

export interface FallenTower extends LighthouseHandle {
  /** Blocks it wants carried out in all. */
  readonly blocks: number;
}

export default defineRules<object, FallenTower>({
  name: 'fallen-tower',
  read: () => ({}),
  install({ ctx }) {
    const carried = CHAIN.carried[N] ?? [];
    const me = ctx.claimLighthouse({
      n: N,
      name: 'fallen-tower',
      gold: CHAIN.gold[N - 1]!,
      carried,
      gift: () => ctx.givePiece('flag', UNDER_THE_STONES),
    });
    const blocks = carried.reduce((n, c) => n + (c.what === 'blocks' ? c.count : 0), 0);
    return {
      api: {
        get place() {
          return me.place;
        },
        state: () => me.state(),
        given: (what) => me.given(what),
        begin: () => me.begin(),
        blocks,
      },
    };
  },
});
