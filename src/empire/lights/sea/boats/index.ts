// The light boats together, and one column of their table for the ships' own tables (Sea 43). Owner: Sea. Pure.
import { carrier } from './carrier';
import { catamaran } from './catamaran';
import type { BoatDef, BoatKind } from './define';
import { explorer } from './explorer';
import { firecracker } from './firecracker';
import { fireship } from './fireship';
import { freighter } from './freighter';
import { salvager } from './salvager';
import { sloop } from './sloop';
import { smack } from './smack';
import { steamer } from './steamer';
import { submersible } from './submersible';
import { towboat } from './towboat';
import { whaler } from './whaler';

export type { BoatDef, BoatKind } from './define';

export const BOATS: Readonly<Record<BoatKind, BoatDef>> = { sloop, smack, catamaran, whaler, explorer, steamer, towboat, salvager, fireship, submersible, firecracker, carrier, freighter };
export const BOAT_KINDS = Object.keys(BOATS) as readonly BoatKind[];

export const isBoat = (kind: string): kind is BoatKind => Object.hasOwn(BOATS, kind);
export const boatOf = (kind: string): BoatDef | null => (isBoat(kind) ? BOATS[kind] : null);

/** (Fighting 44) She carries rocket tubes, not guns. */
export const hasTubes = (kind: string): boolean => !!boatOf(kind)?.tubes;

/** (Fighting 48) Planes fly from her deck. */
export const hasDeck = (kind: string): boolean => !!boatOf(kind)?.deck;

/** (Home 46) Built in a dry dock alone: the container ship. */
export const inDryDock = (kind: string): boolean => !!boatOf(kind)?.docked;

/** One thing said of every boat, by kind: what the ships' tables take in. */
export function ofBoats<T>(say: (b: BoatDef, kind: BoatKind) => T): Record<BoatKind, T> {
  return Object.fromEntries(BOAT_KINDS.map((k) => [k, say(BOATS[k], k)])) as Record<BoatKind, T>;
}
