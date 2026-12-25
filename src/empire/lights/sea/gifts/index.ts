// The wonders' ships together, and one column of their table for the ships' own tables (Fighting 31). Owner: Fighting. Pure.
import type { GiftDef, GiftKind } from './define';
import { ITEMS_BAG } from '../items';
import { isleship } from './isleship';

export type { GiftDef, GiftKind } from './define';

export const GIFTS: Readonly<Record<GiftKind, GiftDef>> = { isleship };
export const GIFT_KINDS = Object.keys(GIFTS) as readonly GiftKind[];

export const isGift = (kind: string): kind is GiftKind => Object.hasOwn(GIFTS, kind);

/** One thing said of every wonder's ship, by kind: what the ships' tables take in. */
export function ofGifts<T>(say: (g: GiftDef, kind: GiftKind) => T): Record<GiftKind, T> {
  return Object.fromEntries(GIFT_KINDS.map((k) => [k, say(GIFTS[k], k)])) as Record<GiftKind, T>;
}

/** A yard offers a wonder's ship only when that wonder gave her one and she has none now: there is one of each. */
export function giftOffered(content: Readonly<Record<string, unknown>> | undefined, ships: readonly { kind: string }[], kind: GiftKind): boolean {
  const given = (content?.[ITEMS_BAG] as { given?: unknown } | undefined)?.given;
  return Array.isArray(given) && given.includes(GIFTS[kind].wonder) && !ships.some((s) => s.kind === kind);
}
