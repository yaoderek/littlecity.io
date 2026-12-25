// The beaten giants' items together (Fighting 33): whose each is, which ship it is on, and what it costs her. Owner: Fighting. Pure.
//
//   hers     once its wonder has given it (`given` in the bag). There is one of each, and it is never lost
//   on       the ship it is fitted to: any from the cog up, one item a ship (the Colossus's fist counts as one). Not on a ship, it is
//            in her store; the ship gone down, it floats free and is in her store again
//
// The bag is `state.content['wonder-gifts']` (src/life/lights/fighting/wonder-gifts/wonder-gifts.rules.ts keeps it). A new item is a
// file here and a line in ITEMS.
import type { ItemDef } from './define';
import { drownedBell } from './drowned-bell';
import { livingHeart } from './living-heart';

export type { ItemDef } from './define';

export const ITEMS = { 'living-heart': livingHeart, 'drowned-bell': drownedBell } as const satisfies Record<string, ItemDef>;
export type ItemId = keyof typeof ITEMS;
export const ITEM_IDS = Object.keys(ITEMS) as readonly ItemId[];
export const isItem = (id: unknown): id is ItemId => typeof id === 'string' && Object.hasOwn(ITEMS, id);
const defOf = (id: ItemId): ItemDef => ITEMS[id];

/** The ships an item can be fitted to. */
export const ITEM_KINDS: readonly string[] = ['cog', 'pathfinder', 'frigate', 'galleon', 'ironclad'];

/** The save's bag of what the wonders gave her. */
export const ITEMS_BAG = 'wonder-gifts';
type Content = Readonly<Record<string, unknown>> | undefined;
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

/** The item on this ship of hers (its id), or null. */
export function itemOn(content: Content, ship: number | 'first' | null | undefined): ItemId | null {
  if (typeof ship !== 'number') return null;
  const on = (content?.[ITEMS_BAG] as { on?: Partial<Record<ItemId, number | null>> } | undefined)?.on;
  if (on) for (const id of ITEM_IDS) if (on[id] === ship) return id;
  return null;
}
export const itemPace = (id: ItemId | null): number => (id ? (defOf(id).pace ?? 1) : 1);
export const itemHull = (id: ItemId | null): number => (id ? (defOf(id).hull ?? 1) : 1);

// ── An older save ──
/** Two of the wonders' gifts were ships (Fighting 31): what each became. */
const WERE_SHIPS: Readonly<Record<string, ItemId>> = { bellship: 'drowned-bell', greenship: 'living-heart' };
const NAMED = new RegExp(`^(${Object.keys(WERE_SHIPS).join('|')})(?=-\\d+$|$)`);

/**
 * A save from when the bell ship and the living ship were ships: each is a galleon now, wherever the save speaks of it (her name goes by
 * her number, her damage, gear, upgrades, place and orders by her key: all hers still), and what made her so is an item in the store.
 * The saved object is not touched; one with neither ship in it is handed back as it is.
 */
export function giftShipsToItems<T>(saved: T): T {
  const o = rec(saved), bag = rec(rec(o.content)[ITEMS_BAG]);
  const given = Array.isArray(bag.given) ? bag.given : [];
  const ships = (Array.isArray(o.ships) ? o.ships : []).map((s) => rec(s).kind).filter((k): k is string => typeof k === 'string' && Object.hasOwn(WERE_SHIPS, k));
  // (Written with items in it already: `on`. A ship gone down is in other bags, with its wonder still in `given`.)
  if (!ships.length && (bag.on !== undefined || !given.some((w) => Object.values(WERE_SHIPS).some((id) => defOf(id).wonder === w)))) return saved;
  const name = (s: string): string => s.replace(NAMED, 'galleon');
  const turn = (v: unknown): unknown => {
    if (typeof v === 'string') return name(v);
    if (Array.isArray(v)) return v.map(turn);
    if (!v || typeof v !== 'object') return v;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [name(k), turn(x)]));
  };
  // (Only where her ships are spoken of: the world's blocks are as they were.)
  const out: Record<string, unknown> = { ...o };
  for (const k of ['ships', 'content', 'sea', 'expedition']) if (out[k] !== undefined) out[k] = turn(out[k]);
  const all = [...new Set([...given, ...ships.map((k) => defOf(WERE_SHIPS[k]!).wonder)])];
  out.content = { ...rec(out.content), [ITEMS_BAG]: { ...bag, given: all } };
  return out as T;
}
