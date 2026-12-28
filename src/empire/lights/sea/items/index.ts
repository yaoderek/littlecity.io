// The beaten giants' items together (Fighting 33): whose each is, which ship it is on, and what it costs her. Owner: Fighting. Pure.
//
//   hers     once its wonder has given it (`given` in the bag). There is one of each, and it is never lost
//   (Sea 45) a treasure's (`map`) is hers once hauled up, and goes on any ship, her first boat too (`FIRST` in the bag)
//   on       the ship it is fitted to: any from the cog up, one item a ship (the Colossus's fist counts as one). Not on a ship, it is
//            in her store; the ship gone down, it floats free and is in her store again
//
// The bag is `state.content['wonder-gifts']` (src/life/lights/fighting/wonder-gifts/wonder-gifts.rules.ts keeps it). A new item is a
// file here and a line in ITEMS.
import type { ItemDef } from './define';
import { anglersLamp } from './anglers-lamp';
import { drownedBell } from './drowned-bell';
import { krakensArm } from './krakens-arm';
import { livingHeart } from './living-heart';
import { serpentsCrest } from './serpents-crest';
import { sirensShell } from './sirens-shell';
import { skyAnchor } from './sky-anchor';
import { TREASURE_ITEMS } from './treasures';

export type { ItemDef } from './define';

export const ITEMS = { 'living-heart': livingHeart, 'drowned-bell': drownedBell, 'sky-anchor': skyAnchor, 'krakens-arm': krakensArm, 'serpents-crest': serpentsCrest, 'anglers-lamp': anglersLamp, 'sirens-shell': sirensShell, ...TREASURE_ITEMS } as const satisfies Record<string, ItemDef>;
export type ItemId = keyof typeof ITEMS;
export const ITEM_IDS = Object.keys(ITEMS) as readonly ItemId[];
export const isItem = (id: unknown): id is ItemId => typeof id === 'string' && Object.hasOwn(ITEMS, id);
const defOf = (id: ItemId): ItemDef => ITEMS[id];

/** The ships a giant's item can be fitted to. */
export const ITEM_KINDS: readonly string[] = ['cog', 'pathfinder', 'frigate', 'galleon', 'ironclad'];

/** The save's bag of what the wonders gave her. */
export const ITEMS_BAG = 'wonder-gifts';
type Content = Readonly<Record<string, unknown>> | undefined;
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

/** (Sea 45) Her first boat in the bag (her other ships' ids begin at 1). */
export const FIRST = 0;
/** This item goes on a ship of this kind: a treasure on any of hers, a giant's on a big one. */
export const itemFits = (id: ItemId, kind: string): boolean => (defOf(id).map ? kind !== 'dinghy' : ITEM_KINDS.includes(kind));
/** (Sea 54) What she sold to a trader, by its id: not hers till she buys it back (src/life/lights/towns/stall/stall.rules.ts keeps the list). */
export function isSold(content: Content, id: string): boolean {
  const sold = rec(content?.stall).sold;
  return Array.isArray(sold) && sold.some((q) => rec(q).id === id);
}
/** (Sea 54) A trader sold her this building's plans (the same list-keeper). */
export function hasPlans(content: Content, kind: string): boolean {
  const plans = rec(content?.stall).plans;
  return Array.isArray(plans) && plans.includes(kind);
}
/** It is hers: its giant beaten and the item taken, or its treasure hauled up. */
export function hasItem(content: Content, id: ItemId): boolean {
  const d = defOf(id), list = d.map ? rec(content?.treasure).dug : rec(content?.[ITEMS_BAG]).given;
  return Array.isArray(list) && list.includes(d.map ?? d.wonder) && !isSold(content, id);
}

/** The item on this ship of hers (its id; `first`: her first boat), or null. */
export function itemOn(content: Content, ship: number | 'first' | null | undefined): ItemId | null {
  const n = ship === 'first' ? FIRST : ship;
  if (typeof n !== 'number') return null;
  const on = (content?.[ITEMS_BAG] as { on?: Partial<Record<ItemId, number | null>> } | undefined)?.on;
  if (on) for (const id of ITEM_IDS) if (on[id] === n) return id;
  return null;
}
/** The same of a craft at sea. */
export const itemOf = (content: Content, c: { kind: string; ship?: number | null }): ItemId | null => itemOn(content, c.kind === 'first' ? 'first' : c.ship);
export const itemPace = (id: ItemId | null): number => (id ? (defOf(id).pace ?? 1) : 1);
/** Her guns a side with what her item leaves her. */
export function itemGuns(content: Content, ship: number | 'first' | null | undefined, guns: number): number {
  const id = itemOn(content, ship), share = id ? defOf(id).guns : undefined;
  return share && guns > 0 ? Math.max(1, Math.ceil(guns * share)) : guns;
}
export const itemHull = (id: ItemId | null): number => (id ? (defOf(id).hull ?? 1) : 1);

// ── An older save ──
/** Three of the wonders' gifts were ships (Fighting 31): what each became. */
const WERE_SHIPS: Readonly<Record<string, ItemId>> = { bellship: 'drowned-bell', greenship: 'living-heart', isleship: 'sky-anchor' };
const NAMED_IN = new RegExp(`"(${Object.keys(WERE_SHIPS).join('|')})(-\\d+)?"`);
const NAMED = new RegExp(`^(${Object.keys(WERE_SHIPS).join('|')})(?=-\\d+$|$)`);

/**
 * A save from when the bell ship, the living ship and the isle ship were ships: each is a galleon now, wherever the save speaks of it (her name goes by
 * her number, her damage, gear, upgrades, place and orders by her key: all hers still), and what made her so is an item in the store.
 * The saved object is not touched; one with none of them in it is handed back as it is.
 */
export function giftShipsToItems<T>(saved: T): T {
  const o = rec(saved), bag = rec(rec(o.content)[ITEMS_BAG]);
  const given = Array.isArray(bag.given) ? bag.given : [];
  const ships = (Array.isArray(o.ships) ? o.ships : []).map((s) => rec(s).kind).filter((k): k is string => typeof k === 'string' && Object.hasOwn(WERE_SHIPS, k));
  // (Written with items in it already, and none of the three left: nothing to do. A ship gone down is in other bags, with its wonder still in `given`.)
  if (!ships.length && !NAMED_IN.test(JSON.stringify([o.content, o.sea, o.expedition]))) return saved;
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
  const all = [...new Set([...given, ...ships.map((k) => defOf(WERE_SHIPS[k]!).wonder!)])];
  out.content = { ...rec(out.content), [ITEMS_BAG]: { ...bag, given: all } };
  return out as T;
}
