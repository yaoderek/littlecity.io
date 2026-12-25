// The kinds of ship she may build (Home 37). Owner: Home. Pure.
//
// Derek, 2026-12-24: "You have to first unlock a type of ship before building it. The cog can come unlocked first." A kind is
// unlocked once, with SHIPS[kind].unlock gold (./rules.ts `unlockShip`), and kept in Sea's part of the save (`s.sea.unlocked`).
// A kind that costs nothing to unlock (the skiff, the cog, a wonder's ship) always is; and so is every kind she has, or has had
// and lost: a save from before there was anything to unlock loses nothing, and a ship won or found is hers to build again.

import type { LightsState } from '../shared/state';
import { SHIP_KINDS, SHIPS } from './tuning';

type Kind = (typeof SHIP_KINDS)[number];
type Had = { ships: readonly { kind: string }[]; sea: Pick<LightsState['sea'], 'unlocked' | 'sunk'> };

export const isShipKind = (k: unknown): k is Kind => typeof k === 'string' && (SHIP_KINDS as readonly string[]).includes(k);

export function isUnlocked(s: Had, kind: Kind): boolean {
  return SHIPS[kind].unlock === 0 || s.sea.unlocked.includes(kind) || s.ships.some((x) => x.kind === kind) || s.sea.sunk.some((x) => x.kind === kind);
}

/** What she has now, kept as unlocked for good: a ship lost for good is not forgotten. */
export function keepUnlocked(s: Had): void {
  for (const x of [...s.ships, ...s.sea.sunk]) if (isShipKind(x.kind) && SHIPS[x.kind].unlock > 0 && !s.sea.unlocked.includes(x.kind)) s.sea.unlocked.push(x.kind);
}
