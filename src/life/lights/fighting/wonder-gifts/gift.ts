// What every wonder's gift shares (Fighting 31, 33). Owner: Fighting. Pure. How to add one: ./README.md.
import { goneOf, shipsSeen, type SeenShip } from '@/empire/lights/fighting/foes';
import type { GiftKind } from '@/empire/lights/sea/gifts';
import { itemOn, type ItemId } from '@/empire/lights/sea/items';
import type { Ctx } from '@/empire/lights/shared/context';

/** What a wonder gives: an item that changes any ship, a ship of her own kind, or the fist for a bow. */
export type Given = ItemId | GiftKind | 'fist';

/** Where a gift comes from and goes to while it is given (columns; `y`: the height it starts from, world units). */
export interface Giving {
  wonder: string;
  gift: Given;
  /** Seconds of play it began, and how long it lasts. */
  at: number;
  lasts: number;
  fromX: number;
  fromZ: number;
  /** Where the ship lies, or the item floats, at the end and the way her bow points; the fist: her ship's bow, as she goes. */
  x: number;
  z: number;
  heading: number;
}

export interface WonderGift {
  /** The wonder's slot on the chart. */
  wonder: string;
  gift: Given;
  /** Seconds after it is won before it gives, and the seconds the giving lasts. */
  after: number;
  lasts: number;
  /** Where it comes from (columns). */
  from: Readonly<{ x: number; z: number }>;
}

/** Her ships afloat of one kind, not going down. */
export const shipsOf = (ctx: Ctx, kind: string): SeenShip[] => shipsSeen(ctx).filter((o) => o.craft.kind === kind && !goneOf(ctx, o.craft));

/** Her ships afloat with this item on them, not going down (there is one of each: one or none). */
export const shipsWith = (ctx: Ctx, item: ItemId): SeenShip[] => (ctx.s.ships.some((s) => itemOn(ctx.s.content, s.id) === item) ? shipsSeen(ctx).filter((o) => itemOn(ctx.s.content, o.craft.ship) === item && !goneOf(ctx, o.craft)) : []);

/** Keeps the last few seconds of a list of things that happened, in place. */
export function keepLate<T extends { at: number }>(list: T[], now: number, kept: number): void {
  while (list.length && list[0]!.at < now - kept) list.shift();
}
