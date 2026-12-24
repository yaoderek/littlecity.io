// The wonders' ships together, and one column of their table for the ships' own tables (Fighting 31). Owner: Fighting. Pure.
import { bellship } from './bellship';
import type { GiftDef, GiftKind } from './define';
import { greenship } from './greenship';
import { isleship } from './isleship';

export type { GiftDef, GiftKind } from './define';

export const GIFTS: Readonly<Record<GiftKind, GiftDef>> = { bellship, isleship, greenship };
export const GIFT_KINDS = Object.keys(GIFTS) as readonly GiftKind[];

export const isGift = (kind: string): kind is GiftKind => Object.hasOwn(GIFTS, kind);

/** One thing said of every wonder's ship, by kind: what the ships' tables take in. */
export function ofGifts<T>(say: (g: GiftDef, kind: GiftKind) => T): Record<GiftKind, T> {
  return Object.fromEntries(GIFT_KINDS.map((k) => [k, say(GIFTS[k], k)])) as Record<GiftKind, T>;
}

/** The save's bag of what the wonders gave her (src/life/lights/fighting/wonder-gifts/wonder-gifts.rules.ts keeps it). */
export const GIFTS_BAG = 'wonder-gifts';

/** A yard offers a wonder's ship only when that wonder gave her one and she has none now: there is one of each. */
export function giftOffered(content: Readonly<Record<string, unknown>> | undefined, ships: readonly { kind: string }[], kind: GiftKind): boolean {
  const given = (content?.[GIFTS_BAG] as { given?: unknown } | undefined)?.given;
  return Array.isArray(given) && given.includes(GIFTS[kind].wonder) && !ships.some((s) => s.kind === kind);
}
