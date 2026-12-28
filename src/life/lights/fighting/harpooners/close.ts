// (Sea 56) Boarders on a ship of hers, as her gun reads it (../../sea/acts/gun.rules.ts). Pure. Owner: Sea.
//
// Derek, 2026-12-28: "if they board you, you have a short timer, maybe 3-5 seconds to sink them. OTHERWISE YOUR BOAT
// BECOMES THEIR BOAT". While the count runs (./harpooners.rules.ts) her crew load like mad (`CLOSE.reload`), and with the
// boarders on the ship she steers every shot goes into the hull lying against hers (`at`). What her own hand's ball strikes
// is told from her fleet's (`handStrikes`): one broadside of hers counts the same whatever she sails.

import type { PirateKind } from './band';

export const CLOSE = {
  /** The count: seconds from the boarders' landing till the ship is theirs. */
  count: 5,
  /** Seconds her guns take to load again while it runs. */
  reload: 1.1,
  /** Broadsides of hers that tear their ship loose: from the one she steers; from another of her fleet, which she fires at from afar. */
  need: 3,
  needFar: 2,
  /** The share of its hull one broadside of hers stoves in at that range (from afar a half more): a hunter goes down inside the count. */
  holes: { hunter: 0.36, big: 0.16, flagship: 0.11 } as Readonly<Record<PirateKind, number>>,
  far: 1.5,
} as const;

/** `at`: the point of their hull her shots go into (null: the boarders are on another ship of hers, she aims herself). */
export interface Close {
  at: { x: number; z: number } | null;
}
const asks = new WeakMap<object, () => Close | null>();
/** The Harpooners' rules say it here. */
export const claimClose = (ctx: object, f: () => Close | null): void => void asks.set(ctx, f);
/** The count runs on a ship of hers now, or null. */
export const closeOf = (ctx: object): Close | null => asks.get(ctx)?.() ?? null;

const byHand = new WeakSet<object>();
/** The gun's rules: her own hand's ball strikes now. */
export const striking = (ctx: object, on: boolean): void => void (on ? byHand.add(ctx) : byHand.delete(ctx));
export const handStrikes = (ctx: object): boolean => byHand.has(ctx);
