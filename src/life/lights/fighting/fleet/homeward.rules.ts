// (Home 32.5) "Send home": a ship of hers sails to her berth by herself and moors there. Pure. Owner: Home.
//
// Sent from the tag by her, a map, her card or the Fleet tab, one ship or all. She sails by the fleet's own order
// (`Fleet.send`), firing at what bears on the way, and is let go of near her berth: a shipyard's ship to where Ships lays
// her (she comes in by her lane, ../../ships/fleet.system.ts), the first boat eased alongside and moored. Never sent out of
// a fight; a foe met on the way does not stop her: she runs on (`met`, said once a journey). Taking her helm, or "Join
// fleet", calls her off.
// (Sea 48) Her way is laid over the whole sea (src/empire/voyage/way-home.ts), round the land and off every gun
// (./guns-known.ts), and sailed leg by leg; laid again when something is built across it or she has made no way for
// `again` seconds, or when a patrol is about to cross it: she waits till it has passed. After `giveUp`, or where no water leads home, she lies where she is.
// Its bag: who is on her way; loaded again, they sail on (their ways laid anew).

import { hyp } from '@/core/hyp';
import { enemy, foesOf } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { hullOf, turnFrom } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import { shoresOf, wayHome, type Point } from '@/empire/voyage/way-home';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { portOf } from '@/empire/lights/home/realm';
import { recallShip } from '@/empire/lights/sea/rules';
import { battleOf } from '../mate/danger';
import { FLEET_FIGHT, fleetOf, type FleetShip, type FleetShipView } from './fleet.rules';
import { gunsKnown, patrolAhead } from './guns-known';

export const HOMEWARD = {
  /** Columns from her berth at which she is let go to come in. */
  near: 5,
  /** The same where a hull in her way has stopped her short. */
  about: 14,
  /** Seconds the first boat takes alongside from there. */
  ease: 4,
  /** Seconds with no nearer to home before her way is laid again, and before she gives it up. */
  again: 12,
  giveUp: 60,
  /** Columns from a leg's end at which she turns onto the next. */
  turn: 2.5,
  /**
   * A patrol about to cross her way this many columns ahead: it is laid again, every `wary` seconds; still across it, she
   * lies waiting till it has passed, `wait` seconds at the most, and then goes on for `bold` seconds whatever comes.
   */
  ahead: 40,
  wary: 4,
  wait: 120,
  bold: 60,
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
  /** The way home from a place for a hull this broad, worked out a piece a call: undefined, not done yet; the ends of its legs; null, no water leads there. */
  way(from: Point, to: Point, beam: number): () => Point[] | null | undefined;
  /** She lies waiting on her way for a patrol to pass. */
  waiting(ship: FleetShip): boolean;
  /** A patrol is about to cross what is next of this way. */
  wary(from: Point, legs: readonly Point[]): boolean;
  /** Ships on their way that a foe came at, in order: one entry a journey. */
  readonly met: readonly FleetShip[];
  /** The shell tells where each ship's berth is, and where a trading ship is drawn. */
  berths(fn: ((ship: FleetShip) => Berth | null) | null, drawn?: (ship: FleetShip) => Berth | null): void;
  /** Where a ship lies when she is home, or null: no pier is known yet. */
  berth(ship: FleetShip): Berth | null;
}

const byCtx = new WeakMap<object, Homeward>();
/** Its API on this context (../../towns/rounds asks it for ways over the sea), or null: not installed. */
export const homewardOf = (ctx: object): Homeward | null => byCtx.get(ctx) ?? null;

export default defineRules<HomewardBag, Homeward>({
  name: 'homeward',
  read(saved) {
    const list = (saved as { ships?: unknown } | null | undefined)?.ships;
    return { ships: Array.isArray(list) ? [...new Set(list.filter((x): x is FleetShip => x === 'first' || Number.isInteger(x)))] : [] };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    type Where = (ship: FleetShip) => Berth | null;
    let berthOf: Where | null = null, drawnOf: Where | null = null;
    /** Her nearest to home yet, and since when; and the first boat's last few columns (not saved). */
    const best = new Map<FleetShip, { d: number; at: number; laid: number }>();
    const easing = new Map<FleetShip, { from: Berth; t: number }>();
    /** Her way (not saved): its legs' ends, the one she makes for, the sea it was laid on. */
    const ways = new Map<FleetShip, { legs: Point[]; i: number; sea: object }>();
    /** Waiting for a patrol to pass, since when; or bold till when. */
    const waits = new Map<FleetShip, { since: number; bold: number }>();
    const met: FleetShip[] = [], meeting = new Set<FleetShip>();
    let shores: { sea: object; of: Uint8Array } | null = null;
    const seaNow = () => craftSea(ctx.isWater, ctx.world);
    function* laying(from: Point, to: Point, beam: number): Generator<void, Point[] | null> {
      const sea = seaNow();
      if (!sea) return null;
      if (shores?.sea !== sea) shores = { sea, of: yield* shoresOf(EMPIRE_SIZE, sea) };
      return yield* wayHome(EMPIRE_SIZE, shores.of, from, to, beam / 2, gunsKnown(ctx));
    }
    const way: Homeward['way'] = (from, to, beam) => {
      const g = laying({ x: from.x, z: from.z }, to, beam);
      let done: Point[] | null | undefined;
      return () => {
        if (done !== undefined) return done;
        const r = g.next();
        return r.done ? (done = r.value) : undefined;
      };
    };
    /** The one way being laid (one at a time: a whole fleet sent home is no frame's work). */
    let now: { ship: FleetShip; more: ReturnType<Homeward['way']>; sea: object | null } | null = null;
    /** Nothing was built across what is left of her way. */
    const open = (w: { legs: Point[]; i: number }, from: Point, sea: (x: number, z: number) => boolean): boolean => {
      let a = from;
      for (const b of w.legs.slice(w.i)) {
        const n = Math.ceil(hyp(b.x - a.x, b.z - a.z));
        for (let k = 1; k <= n; k++) if (!sea(Math.floor(a.x + ((b.x - a.x) * k) / n), Math.floor(a.z + ((b.z - a.z) * k) / n))) return false;
        a = b;
      }
      return true;
    };
    const bold = (ship: FleetShip): boolean => (waits.get(ship)?.bold ?? -Infinity) > s.played;
    const view = (ship: FleetShip): FleetShipView | undefined => fleetOf(ctx)?.ships().find((v) => v.ship === ship);
    const drop = (ship: FleetShip): void => {
      bag.ships = bag.ships.filter((x) => x !== ship);
      best.delete(ship);
      easing.delete(ship);
      ways.delete(ship);
      waits.delete(ship);
      meeting.delete(ship);
    };
    const berth = (ship: FleetShip): Berth | null => {
      const b = berthOf?.(ship) ?? null;
      if (b && Number.isFinite(b.x) && Number.isFinite(b.z)) return b;
      const h = fleetOf(ctx)?.home;
      return h ? { ...h, heading: 0 } : null;
    };
    const foeBy = (v: FleetShipView): boolean => foesOf(ctx).some((f) => f.armed && f.afloat && enemy(f) && f.taken < f.hits && hyp(f.x - v.x, f.z - v.z) <= FLEET_FIGHT.engage);
    const fights = (v: FleetShipView): boolean => v.order?.kind === 'fire' || !!fleetOf(ctx)?.sailsOn(v.ship) || (v.following && !!battleOf(ctx)) || foeBy(v);
    /** (Sea 48) A ship out on a trade route: where she is drawn, once she is well away from home. */
    // (Home 46: not a container ship at her port: she is called off it from her own card alone, and "all home" leaves her at work.)
    const trading = (ship: FleetShip): Berth | null => {
      if (ship === 'first' || !ctx.s.ships.some((x) => x.id === ship && x.state === 'route' && portOf(x.route) === null)) return null;
      const at = drawnOf?.(ship), b = berth(ship);
      return at && b && hyp(at.x - b.x, at.z - b.z) > HOMEWARD.about ? at : null;
    };
    const api: Homeward = {
      send(ship) {
        // (Off her route first: she sails home from where she is.)
        const at = trading(ship);
        if (at && ship !== 'first') {
          const all = ctx.s.ships.filter((x) => x.state === 'route').flatMap((x) => ({ id: x.id, at: trading(x.id) }));
          if (!recallShip(ctx, ship)) return 'home';
          for (const o of all) {
            if (!o.at || ctx.s.ships.find((x) => x.id === o.id)?.state !== 'idle') continue;
            fleetOf(ctx)?.lay(o.id, o.at.x, o.at.z, o.at.heading);
            if (o.id !== ship) api.send(o.id);
          }
        }
        const v = view(ship);
        if (!v || !api.may(ship)) return 'home';
        if (fights(v)) return 'fight';
        const b = berth(ship);
        // (Where she lies, till her way is laid: the next tick.)
        if (!b || !fleetOf(ctx)!.send(ship, v.x, v.z)) return 'home';
        bag.ships.push(ship);
        ctx.emit('changed', null);
        return 'sent';
      },
      sendAll() {
        let sent = 0, fight = false;
        for (const ship of [...(fleetOf(ctx)?.ships() ?? []).map((v) => v.ship), ...ctx.s.ships.filter((x) => x.state === 'route').map((x) => x.id)]) {
          if (!api.may(ship)) continue;
          const r = api.send(ship);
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
        return !!trading(ship) || (!!v && v.out && !v.helm && v.lies !== 'home' && !bag.ships.includes(ship));
      },
      way,
      waiting: (ship) => waits.has(ship) && !bold(ship),
      wary: (from, legs) => patrolAhead(ctx, from, legs, HOMEWARD.ahead),
      met,
      berth,
      berths: (fn, drawn) => void ([berthOf, drawnOf] = [fn, drawn ?? null]),
    };
    byCtx.set(ctx, api);
    return {
      api,
      tick(dt) {
        const f = fleetOf(ctx);
        if (!f || !bag.ships.length) return false;
        if (now && !bag.ships.includes(now.ship)) now = null;
        for (const ship of [...bag.ships]) {
          const v = view(ship), b = berth(ship);
          const ease = easing.get(ship);
          // (Sunk, sold, at home, in her hand, or called to the fleet: no longer on her way.)
          if (!v || !v.out || v.helm || v.following || (v.lies === 'home' && !ease)) {
            drop(ship);
            continue;
          }
          if (!b) continue;
          if (!meeting.has(ship) && !ease && foesOf(ctx).some((q) => q.armed && enemy(q) && q.taken < q.hits && hyp(q.x - v.x, q.z - v.z) <= q.armed.reach)) {
            meeting.add(ship);
            met.push(ship);
          }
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
          const sea = seaNow();
          let w = ways.get(ship);
          if (w && sea && w.sea !== sea) {
            if (open(w, v, sea)) w.sea = sea;
            else w = undefined;
          }
          const p = best.get(ship);
          if (!w || now?.ship === ship || (p && (s.played - Math.max(p.at, p.laid) > HOMEWARD.again || (s.played - p.laid > HOMEWARD.wary && !bold(ship) && (waits.has(ship) || api.wary(v, w.legs.slice(w.i))))))) {
            // (She sails on by the way she has, or lies, till the new one is laid.)
            now ??= { ship, more: way(v, b, hullOf(v.kind as CraftKind)[1]), sea };
            const legs = now.ship === ship ? now.more() : undefined;
            if (legs === undefined) {
              if (!v.order) f.send(ship, v.x, v.z);
              continue;
            }
            const on = now.sea;
            now = null;
            if (!legs) {
              f.send(ship, null);
              drop(ship);
              continue;
            }
            ways.set(ship, (w = { legs, i: 0, sea: on! }));
            if (p) p.laid = s.played;
            f.send(ship, v.x, v.z);
          }
          while (w.i < w.legs.length && hyp(w.legs[w.i]!.x - v.x, w.legs[w.i]!.z - v.z) <= HOMEWARD.turn) w.i++;
          const to = w.legs[w.i] ?? b;
          // What is left of her way: nearer home by that, not as the crow flies.
          let left = 0, a: Point = v;
          for (const q of [...w.legs.slice(w.i), b]) {
            left += hyp(q.x - a.x, q.z - a.z);
            a = q;
          }
          if (!p || left < p.d - 0.5 || left > p.d + 20) best.set(ship, { d: left, at: s.played, laid: p?.laid ?? s.played });
          else if (s.played - p.at > HOMEWARD.giveUp) {
            f.send(ship, null);
            drop(ship);
            continue;
          }
          // (A patrol still about to cross before her: she lies where she is till it has.)
          const wait = waits.get(ship);
          if (!bold(ship) && api.wary(v, w.legs.slice(w.i))) {
            if (!wait || wait.bold > 0) waits.set(ship, { since: s.played, bold: 0 });
            else if (s.played - wait.since > HOMEWARD.wait) wait.bold = s.played + HOMEWARD.bold;
            const b0 = best.get(ship);
            if (b0) b0.at = s.played;
            if (v.order && (v.order.kind !== 'sail' || hyp(v.order.x - v.x, v.order.z - v.z) > 1)) f.send(ship, v.x, v.z);
            continue;
          }
          if (wait && !bold(ship)) waits.delete(ship);
          if (v.order?.kind !== 'sail' || v.order.x !== to.x || v.order.z !== to.z) f.send(ship, to.x, to.z);
        }
        return true;
      },
    };
  },
});
