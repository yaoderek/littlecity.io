// (Home 32.5) "Send home": a ship of hers sails to her berth by herself and moors there. Pure. Owner: Home.
//
// Sent from her card or the Fleet tab, one ship or all. She sails by the fleet's own order (`Fleet.send`), firing at
// what bears on the way, and is let go of near her berth: a shipyard's ship to where Ships lays her (she comes in by her
// lane, ../../ships/fleet.system.ts), the first boat eased alongside and moored. Never sent out of a fight. Taking her
// helm, or "Join fleet", calls her off. Stopped `GIVE_UP` seconds with no way made (no water home), she lies there.
// Its bag: who is on her way; loaded again, they sail on.

import { hyp } from '@/core/hyp';
import { enemy, foesOf } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { turnFrom } from '@/empire/voyage/sailing';
import { battleOf } from '../mate/danger';
import { FLEET_FIGHT, fleetOf, type FleetShip, type FleetShipView } from './fleet.rules';

export const HOMEWARD = {
  /** Columns from her berth at which she is let go to come in. */
  near: 5,
  /** The same where a hull in her way has stopped her short. */
  about: 14,
  /** Seconds the first boat takes alongside from there. */
  ease: 4,
  /** Seconds with no nearer to home before she gives it up. */
  giveUp: 60,
} as const;

/** Where she is to lie. */
export interface Berth {
  x: number;
  z: number;
  heading: number;
}

export interface HomewardBag {
  ships: FleetShip[];
}

export interface Homeward {
  /** Sends her home. `fight`: not in the middle of one; `home`: she lies there (or cannot be sent now). */
  send(ship: FleetShip): 'sent' | 'fight' | 'home';
  /** Every ship of hers out but the one at the helm: how many were sent, and whether a fight kept one. */
  sendAll(): { sent: number; fight: boolean };
  /** She stops where she is. */
  stay(ship: FleetShip): void;
  /** She is on her way home. */
  going(ship: FleetShip): boolean;
  /** She can be sent: out, not at home, in nobody's hand and not on her way already. */
  may(ship: FleetShip): boolean;
  /** The shell tells where each ship's berth is as drawn. */
  berths(fn: ((ship: FleetShip) => Berth | null) | null): void;
}

export default defineRules<HomewardBag, Homeward>({
  name: 'homeward',
  read(saved) {
    const list = (saved as { ships?: unknown } | null | undefined)?.ships;
    return { ships: Array.isArray(list) ? [...new Set(list.filter((x): x is FleetShip => x === 'first' || Number.isInteger(x)))] : [] };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    let berthOf: ((ship: FleetShip) => Berth | null) | null = null;
    /** Her nearest to home yet, and since when; and the first boat's last few columns (not saved). */
    const best = new Map<FleetShip, { d: number; at: number }>();
    const easing = new Map<FleetShip, { from: Berth; t: number }>();
    const view = (ship: FleetShip): FleetShipView | undefined => fleetOf(ctx)?.ships().find((v) => v.ship === ship);
    const drop = (ship: FleetShip): void => {
      bag.ships = bag.ships.filter((x) => x !== ship);
      best.delete(ship);
      easing.delete(ship);
    };
    const berth = (ship: FleetShip): Berth | null => {
      const b = berthOf?.(ship) ?? null;
      if (b && Number.isFinite(b.x) && Number.isFinite(b.z)) return b;
      const h = fleetOf(ctx)?.home;
      return h ? { ...h, heading: 0 } : null;
    };
    const fights = (v: FleetShipView): boolean =>
      v.order?.kind === 'fire' || !!fleetOf(ctx)?.sailsOn(v.ship) || (v.following && !!battleOf(ctx)) || foesOf(ctx).some((f) => f.armed && f.afloat && enemy(f) && f.taken < f.hits && hyp(f.x - v.x, f.z - v.z) <= FLEET_FIGHT.engage);
    const api: Homeward = {
      send(ship) {
        const v = view(ship);
        if (!v || !api.may(ship)) return 'home';
        if (fights(v)) return 'fight';
        const b = berth(ship);
        if (!b || !fleetOf(ctx)!.send(ship, b.x, b.z)) return 'home';
        bag.ships.push(ship);
        ctx.emit('changed', null);
        return 'sent';
      },
      sendAll() {
        let sent = 0, fight = false;
        for (const v of fleetOf(ctx)?.ships() ?? []) {
          if (!api.may(v.ship)) continue;
          const r = api.send(v.ship);
          if (r === 'sent') sent++;
          else if (r === 'fight') fight = true;
        }
        return { sent, fight };
      },
      stay(ship) {
        if (!bag.ships.includes(ship)) return;
        drop(ship);
        fleetOf(ctx)?.send(ship, null);
        ctx.emit('changed', null);
      },
      going: (ship) => bag.ships.includes(ship),
      may(ship) {
        const v = view(ship);
        return !!v && v.out && !v.helm && v.lies !== 'home' && !bag.ships.includes(ship);
      },
      berths: (fn) => void (berthOf = fn),
    };
    return {
      api,
      tick(dt) {
        const f = fleetOf(ctx);
        if (!f || !bag.ships.length) return false;
        for (const ship of [...bag.ships]) {
          const v = view(ship), b = berth(ship);
          const ease = easing.get(ship);
          // (Sunk, sold, at home, in her hand, or called to the fleet: no longer on her way.)
          if (!v || !v.out || v.helm || v.following || (v.lies === 'home' && !ease)) {
            drop(ship);
            continue;
          }
          // (A fight has her: she goes on when it is over.)
          if (!b || f.sailsOn(ship)) continue;
          if (ease) {
            ease.t = Math.min(1, ease.t + dt / HOMEWARD.ease);
            const k = ease.t * ease.t * (3 - 2 * ease.t), a = ease.from;
            const at: Berth = { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, heading: (a.heading + turnFrom(a.heading, b.heading) * k + 360) % 360 };
            f.lies(ship, at.x, at.z, at.heading);
            if (ease.t >= 1) drop(ship);
            continue;
          }
          const d = hyp(b.x - v.x, b.z - v.z);
          if (d <= HOMEWARD.near || (d <= HOMEWARD.about && !v.order)) {
            if (ship === 'first') {
              f.tie(ship, v.x, v.z, v.heading, f.home ?? undefined);
              easing.set(ship, { from: { x: v.x, z: v.z, heading: v.heading }, t: 0 });
            } else {
              f.settle(ship);
              drop(ship);
            }
            continue;
          }
          const p = best.get(ship);
          if (!p || d < p.d - 0.5) best.set(ship, { d, at: s.played });
          else if (s.played - p.at > HOMEWARD.giveUp) {
            f.send(ship, null);
            drop(ship);
            continue;
          }
          if (v.order?.kind !== 'sail') f.send(ship, b.x, b.z);
        }
        return true;
      },
    };
  },
});
