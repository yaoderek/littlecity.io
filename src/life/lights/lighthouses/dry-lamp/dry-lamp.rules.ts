// The Dry Lamp, number 2 of the chain (docs/studio/areas/lighthouses.md, "The ten"): a bare tower on a rock
// in open water whose lamp has run dry. Before its gold is taken she carries casks of oil out to it, a
// boatload at a time (the first boat takes two), and it fills cask by cask. Its gift: a Lighthouse piece
// found in the lamp room, in her tray once.
//
// The chain does the rest (src/empire/lights/lighthouses/claim.ts): its place, dead, contested once oil is
// set down, lit; the casks set down (never lost); the gold taken last and whole; the gift called once. Its
// gold and its casks are the chain's (CHAIN.gold, CHAIN.carried), so the director re-prices it in one file.
//
// Its bag (`state.content.dry-lamp`) holds nothing: the chain keeps everything that is saved.

import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import type { LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { defineRules } from '@/empire/lights/shared/content';

/** Its number in the chain. */
export const N = 2;
/** From the lamp room: Lighthouse pieces into her tray, once, when it is relit. */
export const LAMP_ROOM = 1;

export interface DryLamp extends LighthouseHandle {
  /** Casks it wants carried out in all. */
  readonly casks: number;
}

export default defineRules<object, DryLamp>({
  name: 'dry-lamp',
  read: () => ({}),
  install({ ctx }) {
    const carried = CHAIN.carried[N] ?? [];
    const me = ctx.claimLighthouse({
      n: N,
      name: 'dry-lamp',
      gold: CHAIN.gold[N - 1]!,
      carried,
      gift: () => ctx.givePiece('lighthouse', LAMP_ROOM),
    });
    const casks = carried.reduce((n, c) => n + (c.what === 'oil' ? c.count : 0), 0);
    return {
      api: {
        get place() {
          return me.place;
        },
        state: () => me.state(),
        given: (what) => me.given(what),
        begin: () => me.begin(),
        casks,
      },
    };
  },
});
