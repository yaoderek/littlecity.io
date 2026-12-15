// The Sealed Light, number 9 of the chain (docs/studio/areas/lighthouses.md, "The ten"): the Grey Court's tower,
// capped in stone, its door walled up: no way in from the sea or the shore. Only a power from above breaks it: the
// Big One (../../fighting/powers/big-one/), dropped within its reach of the tower, breaks the stone this claims at
// the tower (`ctx.claimStone`, answered by `broken`). While the cap stands the price cannot be paid (its guard,
// `ready`) and no Relight is offered; broken, it is a lighthouse like the others, for its gold (CHAIN.gold[8]).
// Its gift: a Monument piece in her tray, once (as the Dry Lamp gives its Lighthouse piece).
//
// Its taking begins (contested) the moment the cap is broken. Nothing here is ever lost: once broken it is kept in
// its own bag, whatever becomes of the powers' (a save whose powers' bag was lost keeps its broken cap).
//
// Its bag (`state.content.sealed-light`): `broken`, once the cap is down. An old save has none: sealed, untouched.
// A save in which number 9 is already lit reads it so (the chain says lit; the drawing shows it broken open).

import { broken as stoneBroken } from '@/empire/lights/fighting/rules';
import type { LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { defineRules } from '@/empire/lights/shared/content';

/** Its number in the chain. */
export const N = 9;
/** The stone it claims at the tower (the powers' name for its cap). */
export const STONE = 'sealed-light';
/** The power that breaks it (the only one with `breaks`). */
export const BREAKER = 'big-one';
/** From the Grey Court: Monument pieces into her tray, once, when it is relit. */
export const COURT = 1;

export interface SealedBag {
  broken: boolean;
}

export interface SealedLight extends LighthouseHandle {
  /** The cap is broken open: the lighthouse may be bought. */
  broken(): boolean;
  /** Where the stone is claimed (the tower's middle), or null until the chain's place is known. */
  stone(): { x: number; z: number } | null;
}

export default defineRules<SealedBag, SealedLight>({
  name: 'sealed-light',
  read: (saved) => ({ broken: !!saved && typeof saved === 'object' && (saved as { broken?: unknown }).broken === true }),
  install({ ctx, bag }) {
    let stone: { x: number; z: number } | null = null;
    const me: LighthouseHandle = ctx.claimLighthouse({
      n: N,
      name: 'sealed-light',
      gold: CHAIN.gold[N - 1]!,
      carried: CHAIN.carried[N] ?? [],
      ready: () => isBroken(),
      gift: () => ctx.givePiece('monument', COURT),
    });
    const isBroken = (): boolean => bag.broken || me.state() === 'lit' || stoneBroken(ctx, STONE);
    // Its stone, claimed at the tower once its place is known (claims last a session: made again on each open).
    const claim = (): void => {
      const at = me.place;
      if (stone || !at) return;
      stone = { x: at.x + 0.5, z: at.z + 0.5 };
      ctx.claimStone(STONE, stone);
    };
    claim();
    return {
      api: {
        get place() {
          return me.place;
        },
        state: () => me.state(),
        given: (what) => me.given(what),
        begin: () => me.begin(),
        broken: isBroken,
        stone: () => {
          claim();
          return stone;
        },
      },
      tick() {
        claim();
        let changed = false;
        // Broken: kept in its own bag, so it never comes back whatever becomes of the powers'.
        if (!bag.broken && stoneBroken(ctx, STONE)) {
          bag.broken = true;
          changed = true;
        }
        // Broken open: its taking has begun.
        if (bag.broken && me.place && me.state() === 'dead') {
          me.begin();
          changed = true;
        }
        return changed;
      },
    };
  },
});
