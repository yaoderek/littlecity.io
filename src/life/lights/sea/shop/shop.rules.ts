// The Shop (Sea 29): her ships' equipment unlocked, bought and fitted. Pure. Owner: Sea.
//
// What the items are, what they cost and do: src/empire/lights/sea/gear.ts. These rules keep the bag
// (`state.content.shop`: the unlocked items, the pieces in her store, what each ship has fitted) and take the gold.
// The ship's card (src/ui/lights/dock.ts) is where she does it: the Shop tab unlocks and buys (a piece bought from a
// ship's card goes straight onto her when it fits), the Ship tab fits and takes off.
//
// A ship that is gone (a shipyard ship no longer hers) loses what was fitted to her: the fight drops it as it
// sinks her (`dropGear`, beside `dropUpgrades`), and the tick tidies any left over.

import { defineRules } from '@/empire/lights/shared/content';
import { shipKey } from '@/empire/lights/sea/upgrades';
import { BLUE, buyWhy, DRAGON, fitGear, fitWhy, GEAR, GEAR_IDS, hasOwn, hasRare, lookOn, openIn, PATCHED, readGear, SLOTS, unfitGear, unlockWhy, type BuyWhy, type FitWhy, type GearBag, type GearId, type GearKind, type Look, type UnlockWhy } from '@/empire/lights/sea/gear';

export type ShipRef = 'first' | number;

export interface Shop {
  /** The bag as it is now (read only). */
  readonly bag: Readonly<GearBag>;
  /** Unlocked. */
  open(id: GearId): boolean;
  /** Pieces in her store (bought, not fitted). */
  stock(id: GearId): number;
  /** What she has fitted. */
  on(ship: ShipRef): readonly GearId[];
  /** (Fighting 23) Kraken spears aboard her. */
  spears(ship: ShipRef): number;
  /** Her kind (null: no such ship of hers afloat). */
  kindOf(ship: ShipRef): GearKind | null;
  /** Her slots (0: no such ship). */
  slots(ship: ShipRef): number;
  /** (Sea 43) How she looks: her sails' colour, her lanterns. */
  look(ship: ShipRef): Look;
  /** (Sea 43) Dyes her sails (0: her own canvas) or strings her lanterns, for nothing once the item is unlocked. False: it is not, or no such ship. */
  wear(ship: ShipRef, look: { dye?: number; lanterns?: boolean }): boolean;
  /** Unlocks an item (its unlock gold taken). Null: unlocked now; else why not. */
  unlock(id: GearId): UnlockWhy | null;
  /**
   * Buys one piece (its price taken). With `ship`, it is fitted to her at once when it may be (`fitted`), else kept in
   * the store. `why` null: bought.
   */
  buy(id: GearId, ship?: ShipRef | null): { why: BuyWhy | null; fitted: boolean };
  /** Fits a piece from the store to her. Null: fitted; 'ship': no such ship of hers. */
  fit(id: GearId, ship: ShipRef): FitWhy | 'ship' | null;
  /** Why a piece from the store could not be fitted to her now (as `fit`, nothing done). */
  fitWhy(id: GearId, ship: ShipRef): FitWhy | 'ship' | null;
  /** Takes a piece off her, back into the store. */
  unfit(id: GearId, ship: ShipRef): boolean;
  /**
   * (Fighting 23) Puts `id` in one of her slots, in place of `replacing` (null: an empty slot): `replacing` goes back to
   * the store, and `id` is fitted from the store, else bought (its price taken). Nothing changes if it cannot be done
   * (`why`: not unlocked, not the gold, not her kind, or no slot).
   */
  put(id: GearId, ship: ShipRef, replacing: GearId | null): { why: BuyWhy | FitWhy | 'ship' | null; bought: boolean };
}

export default defineRules<GearBag, Shop>({
  name: 'shop',
  read: readGear,
  install({ ctx, bag }) {
    const s = ctx.s;
    // (Home 45) The bright lamp is gone: what it cost comes back, once (the bag kept from here on holds none).
    s.gold += bag.owed ?? 0;
    delete bag.owed;
    const kindOf = (ship: ShipRef): GearKind | null => {
      if (ship === 'first') return s.boatRepaired ? 'first' : null;
      const sh = s.ships.find((x) => x.id === ship);
      return sh && sh.state !== 'building' ? sh.kind : null;
    };
    const changed = (): void => ctx.emit('changed', null);
    const api: Shop = {
      get bag() {
        return bag;
      },
      open: (id) => openIn(bag, id),
      stock: (id) => bag.store[id] ?? 0,
      on: (ship) => bag.on[shipKey(ship)] ?? [],
      spears: (ship) => bag.spears[shipKey(ship)] ?? 0,
      kindOf,
      slots: (ship) => {
        const k = kindOf(ship);
        return k ? SLOTS[k] : 0;
      },
      look: (ship) => lookOn(bag, shipKey(ship)),
      wear(ship, l) {
        if (!kindOf(ship) || (!!l.dye && (l.dye === PATCHED ? !hasRare(bag, 'patched') : l.dye === DRAGON ? !hasOwn(bag, 'dragonsails') : l.dye === BLUE ? !hasOwn(bag, 'bluesails') : !bag.open.includes('dye'))) || (l.lanterns !== undefined && !bag.open.includes('lanterns'))) return false;
        const key = shipKey(ship), now: Look = { ...lookOn(bag, key) };
        if (l.dye !== undefined) {
          if (l.dye >= 1 && l.dye <= BLUE) now.dye = Math.floor(l.dye);
          else delete now.dye;
        }
        if (l.lanterns !== undefined) {
          if (l.lanterns) now.lanterns = true;
          else delete now.lanterns;
        }
        if (now.dye || now.lanterns) bag.looks[key] = now;
        else delete bag.looks[key];
        changed();
        return true;
      },
      unlock(id) {
        if (!GEAR_IDS.includes(id)) return 'open';
        const why = unlockWhy(bag, id, s.gold);
        if (why) return why;
        s.gold -= GEAR[id].unlock;
        bag.open.push(id);
        changed();
        return null;
      },
      buy(id, ship = null) {
        if (!GEAR_IDS.includes(id)) return { why: 'locked', fitted: false };
        const why = buyWhy(bag, id, s.gold);
        if (why) return { why, fitted: false };
        s.gold -= GEAR[id].price;
        const k = ship === null ? null : kindOf(ship);
        const on = k !== null && fitGear(bag, id, shipKey(ship), k, false);
        if (!on) bag.store[id] = (bag.store[id] ?? 0) + 1;
        changed();
        return { why: null, fitted: on };
      },
      fitWhy(id, ship) {
        const k = kindOf(ship);
        return k ? fitWhy(bag, id, shipKey(ship), k) : 'ship';
      },
      fit(id, ship) {
        const k = kindOf(ship);
        if (!k) return 'ship';
        const why = fitWhy(bag, id, shipKey(ship), k);
        if (why) return why;
        fitGear(bag, id, shipKey(ship), k);
        changed();
        return null;
      },
      unfit(id, ship) {
        if (!unfitGear(bag, id, shipKey(ship))) return false;
        changed();
        return true;
      },
      put(id, ship, replacing) {
        const k = kindOf(ship), key = shipKey(ship);
        if (!k) return { why: 'ship', bought: false };
        if (!bag.open.includes(id)) return { why: 'locked', bought: false };
        if (replacing === id) return { why: null, bought: false };
        const had = replacing !== null && unfitGear(bag, replacing, key);
        const back = (): void => void (had && fitGear(bag, replacing!, key, k));
        const fromStore = (bag.store[id] ?? 0) >= 1;
        const fw = fitWhy(bag, id, key, k, fromStore);
        if (fw) {
          back();
          return { why: fw, bought: false };
        }
        if (!fromStore) {
          const bw = buyWhy(bag, id, s.gold);
          if (bw) {
            back();
            return { why: bw, bought: false };
          }
          s.gold -= GEAR[id].price;
        }
        fitGear(bag, id, key, k, fromStore);
        changed();
        return { why: null, bought: !fromStore };
      },
    };
    let since = 0;
    return {
      tick(dt) {
        // Now and then: what is fitted to a shipyard ship no longer hers is gone with her.
        if ((since += dt) < 2) return false;
        since = 0;
        let gone = false;
        for (const k of [...Object.keys(bag.on), ...Object.keys(bag.spears), ...Object.keys(bag.looks)]) {
          if (k === 'first') continue;
          if (!s.ships.some((x) => String(x.id) === k)) {
            delete bag.on[k];
            delete bag.spears[k];
            delete bag.looks[k];
            gone = true;
          }
        }
        return gone;
      },
      api,
    };
  },
});
