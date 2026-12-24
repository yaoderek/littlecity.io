// The Boatyard's boats together, and one column of their table for the ships' own tables (Sea 43). Owner: Sea. Pure.
import { catamaran } from './catamaran';
import type { BoatDef, BoatKind } from './define';
import { explorer } from './explorer';
import { fireship } from './fireship';
import { salvager } from './salvager';
import { sloop } from './sloop';
import { smack } from './smack';
import { steamer } from './steamer';
import { submersible } from './submersible';
import { towboat } from './towboat';
import { whaler } from './whaler';

export type { BoatDef, BoatKind } from './define';

/** In the order her Boatyard comes to build them. */
export const BOATS: Readonly<Record<BoatKind, BoatDef>> = { sloop, smack, catamaran, whaler, explorer, steamer, towboat, salvager, fireship, submersible };
export const BOAT_KINDS = Object.keys(BOATS) as readonly BoatKind[];

export const isBoat = (kind: string): kind is BoatKind => Object.hasOwn(BOATS, kind);
export const boatOf = (kind: string): BoatDef | null => (isBoat(kind) ? BOATS[kind] : null);

/** One thing said of every boat, by kind: what the ships' tables take in. */
export function ofBoats<T>(say: (b: BoatDef, kind: BoatKind) => T): Record<BoatKind, T> {
  return Object.fromEntries(BOAT_KINDS.map((k) => [k, say(BOATS[k], k)])) as Record<BoatKind, T>;
}
