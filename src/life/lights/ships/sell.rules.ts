// (Home 32.6) Selling a ship. Pure. Owner: Home.
//
// A shipyard's ship lying at a dock of hers is sold for half of what her building cost, gold and Blocks (src/empire/lights/
// sea/tuning.ts SHIPS; not her unlock, which stays hers, nor her upgrades, which go with her). What is fitted to her goes to
// the store: equipment, a giant's item, the Colossus's fist. Never the last ship she has afloat, one on a route, at sea, in
// her hand or in a fight; nor the first boat, which was never bought.

import { hyp } from '@/core/hyp';
import { enemy, foesOf } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { shipBlocks, SHIPS } from '@/empire/lights/sea/tuning';
import { keepUnlocked } from '@/empire/lights/sea/unlocks';
import { dropUpgrades } from '@/empire/lights/sea/upgrades';
import shop from '../sea/shop/shop.rules';
import { FLEET_FIGHT, fleetOf } from '../fighting/fleet/fleet.rules';
import gifts from '../fighting/wonder-gifts/wonder-gifts.rules';

/** The part of her building's price she is sold for. */
export const SELL = 0.5;

/** Why she is not sold: she is not one that is (`ship`), her last (`last`), not lying at a dock (`sea`), an enemy near (`fight`). */
export type SellWhy = 'ship' | 'last' | 'sea' | 'fight';

export interface SellShip {
  /** What she fetches, or null: not a ship that is sold. */
  price(ship: number): { gold: number; blocks: number } | null;
  why(ship: number): SellWhy | null;
  /** Sold, her gear put in the store first (`e`: the empire her gear's rules are asked through). */
  sell(ship: number, e: Empire): boolean;
}

export default defineRules<Record<string, never>, SellShip>({
  name: 'sell-ship',
  read: () => ({}),
  install({ ctx }) {
    const s = ctx.s;
    const find = (ship: number) => s.ships.find((x) => x.id === ship && x.state !== 'building');
    const api: SellShip = {
      price(ship) {
        const sh = find(ship);
        return sh ? { gold: Math.floor(SHIPS[sh.kind].build * SELL), blocks: Math.floor(shipBlocks(sh.kind) * SELL) } : null;
      },
      why(ship) {
        const f = fleetOf(ctx), all = f?.ships() ?? [], v = all.find((x) => x.ship === ship);
        if (!find(ship)) return 'ship';
        if (!v || (v.lies !== 'home' && v.lies !== 'moored')) return 'sea';
        if (all.length < 2) return 'last';
        if (foesOf(ctx).some((x) => x.armed && x.afloat && enemy(x) && x.taken < x.hits && hyp(x.x - v.x, x.z - v.z) <= FLEET_FIGHT.engage)) return 'fight';
        return null;
      },
      sell(ship, e) {
        const p = api.price(ship);
        if (!p || api.why(ship) !== null) return false;
        const gear = contentOf(e, shop), won = contentOf(e, gifts);
        for (const id of [...(gear?.on(ship) ?? [])]) gear!.unfit(id, ship);
        const item = won?.worn(ship);
        if (item) won!.fit(item, null, true);
        if (won?.fist().on === ship) won.putFist(null);
        keepUnlocked(s);
        dropUpgrades(s.sea.up, String(ship));
        s.ships = s.ships.filter((x) => x.id !== ship);
        if (s.flagship === ship) s.flagship = null;
        const quay = ctx.found.find((f) => f.kind === 'pier');
        if (quay) ctx.payGold(p.gold, quay.at, 'deal');
        else s.gold += p.gold;
        if (p.blocks) ctx.addBlocks(p.blocks, null, 'bought');
        ctx.restaff();
        ctx.emit('changed', null);
        return true;
      },
    };
    return { api };
  },
});
