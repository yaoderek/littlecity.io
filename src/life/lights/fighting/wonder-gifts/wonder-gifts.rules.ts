// What a wonder gives her when it is won (Fighting 31), and its items that change a ship (Fighting 33, Derek 2026-12-24: "an item that
// transforms your ship, when equipped"). Owner: Fighting. Pure.
//
// Each wonder won gives one thing nobody else has (./gifts.ts): an item, or the Colossus's fist. It is given where it was won,
// before her eyes: a few seconds after (or, won in an older save, the next time she sails there) the giving begins near her on open water.
//
//   an item   comes up out of the wonder and floats there, glowing, till she sails through it: it is hers, and can be fitted there and
//             then (`fit` with `now`), or kept in her store. If she is slow to come it drifts to her; sailed away from, or the game
//             left, it is given again next time. Fitted and moved between ships at any dock, one a ship, the fist counting as one
//             (what each costs her: src/empire/lights/sea/items). Her ship gone down, it is in the store again
//   the fist  is on her bow; gone down with a ship, it is cast again from a ship's card
//
// The bag (`state.content['wonder-gifts']`): the wonders that have given, the ship each item is on, and the ship the fist is on or
// whether it went down.
import { atHelmOf, goneOf } from '@/empire/lights/fighting/foes';
import { FIRST, hasItem, isItem, itemFits, itemOn, ITEM_IDS, ITEM_KINDS, ITEMS, ITEMS_BAG, type ItemDef, type ItemId } from '@/empire/lights/sea/items';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf, drawnHullOf } from '@/empire/voyage/sailing';
import type { DrawnItem } from '@/parts/actors/ships/items';
import { slotBox, slotOf } from '@/world/big/chart';
import { fleetOf } from '../fleet/fleet.rules';
import { hullLeft, mendShip } from '../duel/duel.rules';
import { fightOf } from '../wonder-fights/fights';
import { beckoning, type Beckoned } from './angler/beckon';
import { bells, type Toll } from './cathedral/toll';
import { FIST, FIST_KINDS, fist, type Punch } from './colossus/fist';
import { isles, type Bomb, type IsleNow } from './floating-isles/isle';
import type { Given, Giving } from './gift';
import { WONDER_GIFTS } from './gifts';
import { shipsWith } from './gift';
import type { Power, Used } from './power';
import { beastGives, isBeast } from './beast';
import { seizing, type Seized } from './kraken/seize';
import { dashing, DASH, type Dash } from './serpent/dash';
import { sirensAt } from '../../sea/sirens/sirens.rules';
import { calling, type Called } from './sirens/calling';
import { mending } from './world-tree/mending';

/** Columns from a wonder's water she is there; and off her ship a gift comes to lie, nearest first. */
export const GIVING = { near: 16, off: [9, 11, 13, 16, 19] } as const;
/** An item afloat: her hull within `take` columns of it takes it; after `waits` seconds it drifts to her, `drift` columns a second; left `gone` columns behind, it is given again another time. */
export const ADRIFT = { take: 2.4, waits: 25, drift: 0.7, gone: 90 } as const;

/** No gift comes up this near the middle of the Sirens' rocks (columns). */
const ROCKS = 20;

export interface GiftsBag {
  given: string[];
  /** Each item of hers: the id of the ship it is on (null, or not here: in her store). */
  on: Partial<Record<ItemId, number | null>>;
  /** The fist: the id of the ship it is on (null: none), and whether it went down with one. */
  fist: { on: number | null; lost: boolean };
}
export type FistWhy = 'none' | 'lost' | 'ship' | 'gold';
/** Why an item cannot go on a ship: not hers, no ship for it (too small, building, gone), or one of the two ships is not at a dock. */
export type ItemWhy = 'none' | 'ship' | 'dock';

/** An item floating where it was given. */
export interface Adrift {
  wonder: string;
  item: ItemId;
  x: number;
  z: number;
  /** Since when (seconds of play). */
  at: number;
}

export interface WonderGifts {
  /** Every gift there is, and whether it was given. */
  all(): readonly { wonder: string; gift: Given; given: boolean }[];
  /** The one being given now, and seconds of play now. */
  readonly giving: Readonly<Giving> | null;
  readonly now: number;
  /** The last one given, for what is said of it. */
  readonly last: Readonly<{ wonder: string; gift: Given; at: number; on: number | null }> | null;
  readonly adrift: Readonly<Adrift> | null;
  /** The item is hers. */
  has(item: ItemId): boolean;
  /** The item on a ship of hers, or null. */
  worn(ship: number | 'first'): ItemId | null;
  /** What a ship of hers is changed by, as her drawing knows it: her item, or the fist. */
  dressed(ship: number): DrawnItem | null;
  /** The ship it is on (null: in her store). */
  on(item: ItemId): number | null;
  /** Why it cannot go on this ship, or off it (null), or null: it can. `now`: just taken out of the water, no dock wanted. */
  itemWhy(item: ItemId, ship: number | null, now?: boolean): ItemWhy | null;
  /** Fits it to a ship of hers (what that ship had goes to the store), or takes it off (null). */
  fit(item: ItemId, ship: number | null, now?: boolean): boolean;
  readonly tolls: readonly Toll[];
  readonly mends: readonly { ship: string; at: number }[];
  isle(ship: string): Readonly<IsleNow> | null;
  readonly bombs: readonly Bomb[];
  /** The enemy the kraken's arms hold, and the dash under way (or just over). */
  readonly seized: Readonly<Seized> | null;
  readonly dash: Readonly<Dash> | null;
  /** The Angler's Lamp burning, and whom it has taken in. */
  readonly beckoned: Readonly<Beckoned> | null;
  /** The Sirens' Shell sung through, and whom it calls. */
  readonly called: Readonly<Called> | null;
  /** The item of the ship she steers that waits for her word (G), how far it is ready (0 to 1) and whether it is at work; null: none. */
  power(): { item: ItemId; ready: number; on: boolean } | null;
  /** Her word: toward a point of the water, or (null) at what it finds itself. */
  use(p: { x: number; z: number } | null): Used;
  /** The fist: hers or not, the ship it is on, went down; its heat (1 just struck, 0 ready). */
  fist(): Readonly<{ hers: boolean; on: number | null; lost: boolean; heat: number }>;
  readonly punches: readonly Punch[];
  /** Why it cannot go on (or be cast for) this ship, or null: it can. */
  fistWhy(ship: number): FistWhy | null;
  putFist(ship: number | null): boolean;
  castFist(ship: number): boolean;
  /** (Sea 45) A treasure's item is held up for her to see: the card comes with it. */
  found(item: ItemId): void;
  /** (A prepared scene) A wonder's gift is hers already. */
  give(wonder: string): void;
}

export default defineRules<GiftsBag, WonderGifts>({
  name: ITEMS_BAG,
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as { given?: unknown; on?: unknown; fist?: { on?: unknown; lost?: unknown } | null };
    const known = new Set(WONDER_GIFTS.map((g) => g.wonder));
    const on: GiftsBag['on'] = {}, taken = new Set<unknown>();
    // (One item a ship: a second on the same one is in the store.)
    for (const [k, v] of Object.entries(o.on && typeof o.on === 'object' ? o.on : {})) if (isItem(k)) {
      on[k] = Number.isInteger(v) && !taken.has(v) ? (v as number) : null;
      taken.add(v);
    }
    return {
      given: Array.isArray(o.given) ? [...new Set(o.given.filter((w): w is string => typeof w === 'string' && known.has(w)))] : [],
      on,
      fist: { on: Number.isInteger(o.fist?.on) ? (o.fist!.on as number) : null, lost: o.fist?.lost === true },
    };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    const fleet = () => fleetOf(ctx);
    const bell = bells(ctx), leaf = mending(ctx), isle = isles(ctx, () => fleet()?.focused ?? null);
    const arms = seizing(ctx, () => fleet()?.focused ?? null), crest = dashing(ctx), lamp = beckoning(ctx), shell = calling(ctx);
    /** The items that wait for her word. */
    const powers: Partial<Record<ItemId, Power>> = { 'sky-anchor': isle, 'krakens-arm': arms, 'serpents-crest': crest, 'anglers-lamp': lamp, 'sirens-shell': shell };
    // (Her dash is a share of her pace: the duel's `craftPace` asks, for the helm and the fleet.)
    Object.assign(ctx, { rushOf: (key: string) => (crest.rush(key) ? DASH.pace : 1) });
    const mine = (): { item: ItemId; how: Power; her: ReturnType<typeof shipsWith>[number] } | null => {
      const item = itemOn(s.content, atHelmOf(ctx)?.craft?.ship), how = item ? powers[item] : undefined, her = item && how ? shipsWith(ctx, item).find((o) => o.helm) : undefined;
      return item && how && her ? { item, how, her } : null;
    };
    const hand = fist(ctx, () => bag.fist.on);
    let giving: Giving | null = null, adrift: Adrift | null = null, last: WonderGifts['last'] = null;
    /** When each wonder was first seen won, she near it (seconds of play). */
    const since = new Map<string, number>();
    const won = (slot: string): boolean => fightOf(ctx, slot)?.won() || ctx.lighthouseLit(`wonder-${slot}`) || ((s.content.conquest as { won?: string[] } | undefined)?.won?.includes(slot) ?? false);
    const nearTo = (slot: string, x: number, z: number): boolean => {
      const [x0, z0, x1, z1] = slotBox(slotOf(slot)!);
      return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) <= GIVING.near;
    };
    /** Open water for a hull near (x, z), toward `to` first but a little to one side of the way there; clear of hers. */
    const water = (hull: readonly [number, number], x: number, z: number, heading: number, to: { x: number; z: number }): { x: number; z: number } | null => {
      const [long, beam] = hull, [fx, fz] = directionOf(heading), a0 = Math.atan2(to.z - z, to.x - x) + 0.7;
      const rocks = sirensAt(ctx);
      const free = (cx: number, cz: number): boolean => {
        // (The Sirens' rocks are no land of the map's.)
        if (rocks && Math.hypot(cx - rocks.x, cz - rocks.z) < ROCKS) return false;
        for (let a = -long / 2 - 1; a <= long / 2 + 1; a += 0.8) for (let b = -beam / 2 - 1; b <= beam / 2 + 1; b += 0.8) if (!ctx.isWater?.(Math.floor(cx + fx * a - fz * b), Math.floor(cz + fz * a + fx * b))) return false;
        return !ctx.s.ships.some((q) => {
          const w = fleet()?.where(q.id);
          return !!w && Math.hypot(w.x - cx, w.z - cz) < 6;
        });
      };
      for (const r of GIVING.off)
        for (let k = 0; k < 12; k++) {
          const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 6), cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
          if (free(cx, cz)) return { x: cx, z: cz };
        }
      return null;
    };
    const shipBy = (id: number | null) => (id === null ? undefined : s.ships.find((q) => q.id === id));
    const bears = (id: number): boolean => {
      const q = shipBy(id);
      return !!q && q.state !== 'building' && FIST_KINDS.includes(q.kind) && !goneOf(ctx, { kind: q.kind, ship: q.id });
    };
    /** A ship of hers for the fist: hers at the helm, or the first that can bear it. */
    const bowFor = (): number | null => {
      const h = atHelmOf(ctx)?.craft?.ship;
      return typeof h === 'number' && bears(h) ? h : null;
    };
    const carries = (id: number, item: ItemId): boolean => {
      if (id === FIRST) return itemFits(item, 'first') && s.boatRepaired && !goneOf(ctx, { kind: 'first', ship: null });
      const q = shipBy(id);
      return !!q && q.state !== 'building' && itemFits(item, q.kind) && !goneOf(ctx, { kind: q.kind, ship: q.id });
    };
    /** Her thinner hull is never holed through by the fitting alone: one hit is left her. */
    const keepAfloat = (id: number): void => {
      const q = shipBy(id), h = q && hullLeft(ctx, { kind: q.kind, ship: id });
      if (h && h.hits >= h.of) mendShip(ctx, { kind: q.kind, ship: id }, h.hits - h.of + 1);
    };
    /** Sailed through: the hull she steers, from bow to stern. */
    const through = (a: { x: number; z: number }, her: { x: number; z: number; heading: number; craft?: { kind: string } | null }): boolean => {
      const [long] = drawnHullOf((her.craft?.kind ?? 'first') as Parameters<typeof drawnHullOf>[0]), [fx, fz] = directionOf(her.heading);
      const along = Math.max(-long / 2, Math.min(long / 2, (a.x - her.x) * fx + (a.z - her.z) * fz));
      return Math.hypot(a.x - her.x - fx * along, a.z - her.z - fz * along) <= ADRIFT.take;
    };
    const grant = (g: Pick<Giving, 'wonder' | 'gift' | 'x' | 'z' | 'heading'>): void => {
      if (bag.given.includes(g.wonder)) return;
      bag.given.push(g.wonder);
      let on: number | null = null;
      if (g.gift === 'fist') api.putFist((on = bowFor()));
      else bag.on[g.gift] = null;
      last = { wonder: g.wonder, gift: g.gift, at: s.played, on };
      ctx.emit('changed', null);
    };
    /** (The fist is a giant's item too: what the ship had goes to the store.) */
    const fistOn = (ship: number | null): void => {
      if (ship !== null) for (const id of ITEM_IDS) if (bag.on[id] === ship) bag.on[id] = null;
      bag.fist.on = ship;
    };
    const api: WonderGifts = {
      all: () => WONDER_GIFTS.map((g) => ({ wonder: g.wonder, gift: g.gift, given: bag.given.includes(g.wonder) })),
      get giving() {
        return giving;
      },
      get adrift() {
        return adrift;
      },
      has: (item) => hasItem(s.content, item),
      worn: (ship) => itemOn(s.content, ship),
      dressed(ship) {
        const id = itemOn(s.content, ship);
        // (A treasure's changes no ship's hull: it is hung on her, ../../sea/treasure/worn.ts.)
        return id === null ? (bag.fist.on === ship ? 'bronze-fist' : null) : (ITEMS[id] as ItemDef).map ? null : (id as DrawnItem);
      },
      on: (item) => bag.on[item] ?? null,
      itemWhy(item, ship, now = false) {
        if (!api.has(item)) return 'none';
        if (ship !== null && !carries(ship, item)) return 'ship';
        const f = fleet(), was = api.on(item);
        return now || !f || [ship, was].every((id) => id === null || f.docked(id === FIRST ? 'first' : id)) ? null : 'dock';
      },
      fit(item, ship, now = false) {
        if (api.itemWhy(item, ship, now) !== null) return false;
        if (ship !== null) {
          for (const id of ITEM_IDS) if (bag.on[id] === ship) bag.on[id] = null;
          if (bag.fist.on === ship) bag.fist.on = null;
        }
        bag.on[item] = ship;
        if (ship !== null && ship !== FIRST) keepAfloat(ship);
        ctx.emit('changed', null);
        return true;
      },
      get now() {
        return s.played;
      },
      get last() {
        return last;
      },
      tolls: bell.tolls,
      mends: leaf.mends,
      isle: isle.isle,
      bombs: isle.bombs,
      get seized() {
        return arms.seized;
      },
      get beckoned() {
        return lamp.lit;
      },
      get called() {
        return shell.called;
      },
      get dash() {
        return crest.dash;
      },
      power() {
        const m = mine();
        return m && { item: m.item, ...m.how.now(m.her) };
      },
      use(p) {
        const m = mine();
        return m ? m.how.use(m.her, p) : 'no';
      },
      fist: () => ({ hers: bag.given.includes('colossus'), on: bag.fist.on, lost: bag.fist.lost, heat: hand.heat() }),
      punches: hand.punches,
      fistWhy: (ship) => (!bag.given.includes('colossus') ? 'none' : !bears(ship) ? 'ship' : bag.fist.lost ? (s.gold < FIST.price ? 'gold' : 'lost') : null),
      putFist(ship) {
        if (ship !== null && api.fistWhy(ship) !== null) return false;
        fistOn(ship);
        ctx.emit('changed', null);
        return true;
      },
      castFist(ship) {
        if (api.fistWhy(ship) !== 'lost') return false;
        s.gold -= FIST.price;
        bag.fist.lost = false;
        fistOn(ship);
        ctx.emit('changed', null);
        return true;
      },
      found(item) {
        bag.on[item] ??= null;
        last = { wonder: '', gift: item, at: s.played, on: null };
        ctx.emit('changed', null);
      },
      give(wonder) {
        if (!bag.given.includes(wonder) && WONDER_GIFTS.some((g) => g.wonder === wonder)) bag.given.push(wonder);
        ctx.emit('changed', null);
      },
    };
    // (Sea 45) A save from when a treasure was only worn by whichever ship she steered: the last one found goes on her biggest ship with
    // nothing on it, the rest are in the store.
    const olds = ITEM_IDS.filter((id) => (ITEMS[id] as ItemDef).map && bag.on[id] === undefined && api.has(id));
    if (olds.length) {
      for (const id of olds) bag.on[id] = null;
      const ships = [...s.ships].filter((q) => q.state !== 'building').sort((a, b) => ITEM_KINDS.indexOf(b.kind) - ITEM_KINDS.indexOf(a.kind)).map((q) => q.id);
      const bare = [...ships, FIRST].find((id) => itemOn(s.content, id) === null && bag.fist.on !== id && carries(id, olds[0]!));
      const dug = (s.content.treasure as { dug?: unknown[] } | undefined)?.dug ?? [];
      const best = olds.sort((a, b) => dug.indexOf(b) - dug.indexOf(a))[0]!;
      if (bare !== undefined && !olds.some((id) => typeof bag.on[id] === 'number')) bag.on[best] = bare;
    }
    return {
      api,
      tick(dt) {
        const t = s.played;
        let changed = false;
        // The ship the fist was on is gone: it lies on the bottom with her.
        if (bag.fist.on !== null && !shipBy(bag.fist.on)) {
          bag.fist = { on: null, lost: true };
          changed = true;
        }
        for (const id of ITEM_IDS) if (typeof bag.on[id] === 'number' && bag.on[id] !== FIRST && !shipBy(bag.on[id]!)) {
          bag.on[id] = null;
          changed = true;
        }
        if (adrift) {
          const her = atHelmOf(ctx), d = her ? Math.hypot(her.x - adrift.x, her.z - adrift.z) : 0;
          if (her && through(adrift, her)) {
            const a = adrift;
            adrift = null;
            grant({ wonder: a.wonder, gift: a.item, x: a.x, z: a.z, heading: her.heading });
            changed = true;
          } else if (d > ADRIFT.gone) adrift = null;
          else if (her && t - adrift.at > ADRIFT.waits) {
            const k = (ADRIFT.drift * dt) / Math.max(1, d), x = adrift.x + (her.x - adrift.x) * k, z = adrift.z + (her.z - adrift.z) * k;
            if (ctx.isWater?.(Math.floor(x), Math.floor(z)) ?? true) [adrift.x, adrift.z] = [x, z];
          }
        } else if (giving && t >= giving.at + giving.lasts) {
          if (isItem(giving.gift)) adrift = { wonder: giving.wonder, item: giving.gift, x: giving.x, z: giving.z, at: t };
          else grant(giving);
          giving = null;
          changed = true;
        } else if (!giving && bag.given.length < WONDER_GIFTS.length) {
          const her = atHelmOf(ctx);
          if (!her) since.clear();
          else
            for (const g of WONDER_GIFTS) {
              if (bag.given.includes(g.wonder) || !(isBeast(g.wonder) ? beastGives(ctx, g.wonder, her.x, her.z) : nearTo(g.wonder, her.x, her.z) && won(g.wonder))) {
                since.delete(g.wonder);
                continue;
              }
              if (!since.has(g.wonder)) since.set(g.wonder, t);
              if (t - since.get(g.wonder)! < g.after) continue;
              const at = isItem(g.gift) ? water([1.5, 1.5], her.x, her.z, her.heading, isBeast(g.wonder) ? { x: her.x + directionOf(her.heading)[0], z: her.z + directionOf(her.heading)[1] } : g.from) : { x: her.x, z: her.z };
              if (!at) continue;
              giving = { wonder: g.wonder, gift: g.gift, at: t, lasts: g.lasts, fromX: isBeast(g.wonder) ? at.x : g.from.x, fromZ: isBeast(g.wonder) ? at.z : g.from.z, x: at.x, z: at.z, heading: her.heading };
              changed = true;
              break;
            }
        }
        for (const did of [bell.step(), leaf.step(dt), isle.step(dt), hand.step(dt), arms.step(), crest.step(dt), lamp.step(dt), shell.step(dt)]) if (did) changed = true;
        return changed;
      },
    };
  },
});
