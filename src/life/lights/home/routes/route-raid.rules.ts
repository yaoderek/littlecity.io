// Raiders on her trade routes (Home 18, part 2). One black sloop at a time comes out of the open sea at a ship on a route:
//
//   hunts      it makes for her side, half as fast again as she sails, never over land
//   alongside  it holds her there a few seconds; then her cargo is gone (`realm.rob`: she earns nothing till she is mended)
//   flees      with her cargo, or driven off: by her escort's guns, or because she came into harbour
//   sunk       by the player's own guns: a wreck with a prize
//
// It comes only while the game is looked at (the drawing steps it: ./route-raid.show.ts), never where the great sea fort
// guards (`realm.open`), never at a ship close to either harbour, minutes apart. Owner: Home. Pure.
//
// Its bag (`state.content['route-raid']`): the raider now, when the next comes (seconds of play), how many have come.

import { PAY } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { ROUTE_RAID } from '@/empire/lights/home/tuning';
import { inSight, mayGo, watched } from '@/empire/lights/shared/births';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf, headingOf, type HullBox } from '@/empire/voyage/sailing';
import { hullsRound, hullsOf, mayLie, sailClear } from '@/empire/lights/fighting/hulls';
import { craftSea } from '@/empire/voyage/solid';
import { leaveWreck } from '../../fighting/wreckage/wreckage.rules';

export type RaidPhase = 'hunts' | 'alongside' | 'flees';
/** How the last one ended. */
export type RaidEnd = 'robbed' | 'driven' | 'sunk' | 'away';

export interface Raider {
  /** The route ship it is after. */
  ship: number;
  x: number;
  z: number;
  /** Bow, radians (0 toward +z). */
  yaw: number;
  phase: RaidPhase;
  /** Seconds in this phase. */
  t: number;
  taken: number;
  /** Which side of her it makes for. */
  side: 1 | -1;
  /** It has her cargo aboard. */
  laden: boolean;
  /** Seconds till her escort's next ball. */
  reload: number;
}

/** A ship on a route as she is drawn: where, her bow, under way; her escort where it is (null: none, or far off). */
export interface Trader {
  ship: number;
  x: number;
  z: number;
  yaw: number;
  sailing: boolean;
  guard: { id: number; x: number; z: number } | null;
}

/** What a step did, for the drawing. */
export interface RaidStep {
  came?: boolean;
  /** Her escort fired: from, and whether it was the ball that turned it. */
  shot?: { x: number; z: number; last: boolean };
  end?: RaidEnd;
}

export interface RouteRaidBag {
  raider: Raider | null;
  next: number | null;
  n: number;
}
export interface RouteRaid {
  readonly raider: Readonly<Raider> | null;
  /** Where the ship it is after was last drawn (the view goes there), or null. */
  readonly prey: { x: number; z: number } | null;
  /** The last raid's end and whose it was, and how many have ended (the interface says each once). */
  readonly last: { end: RaidEnd; ship: number; guard: number | null } | null;
  readonly ended: number;
  /** A ship of hers has been out on a route (kept, called home or not). */
  readonly traded: boolean;
  step(dt: number, traders: readonly Trader[]): RaidStep;
  /** A raider now, at this ship (scenes, tests), `from` columns off, first looked for on that `bearing`. False: no open water, or one is out already. */
  come(t: Trader, from?: number, bearing?: number): boolean;
}

export const RAIDER_ID = 'route-raider';
const LONG = 4, BEAM = 1.2;
/** Water between its side and hers as it robs her; columns abeam of her it makes for, and how close to a harbour none comes. */
const TOUCH = 0.06, ABEAM = 2.5, HARBOUR = 14;
/** Abeam of an escorted ship it keeps this far off: within her escort's reach on either side. */
const KEPT_OFF = 5;
/** Seconds it hunts her before it gives up (Sea 52: it may set out from a good way off). */
const HUNTS = 170;
const angle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export default defineRules<RouteRaidBag, RouteRaid>({
  name: 'route-raid',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Partial<RouteRaidBag>;
    const r = o.raider as Partial<Raider> | null | undefined;
    const raider: Raider | null =
      r && fin(r.ship) && fin(r.x) && fin(r.z) && (r.phase === 'hunts' || r.phase === 'alongside' || r.phase === 'flees')
        ? { ship: r.ship, x: r.x, z: r.z, yaw: fin(r.yaw) ? r.yaw : 0, phase: r.phase, t: fin(r.t) ? r.t : 0, taken: fin(r.taken) ? Math.max(0, Math.min(ROUTE_RAID.hits - 1, Math.floor(r.taken))) : 0, side: r.side === -1 ? -1 : 1, laden: r.laden === true, reload: 1 }
        : null;
    return { raider, next: fin(o.next) ? o.next : null, n: fin(o.n) ? o.n : 0 };
  },
  install({ ctx, bag, seed }) {
    let last: RouteRaid['last'] = null, ended = 0, prey: RouteRaid['prey'] = null;
    /** Where her ship has been since it came, a point each column or so: the way round any land between them. */
    let track: { x: number; z: number }[] = [];
    const sea = (): ((x: number, z: number) => boolean) => craftSea(ctx.isWater, ctx.world) ?? (() => false);
    const roomy = (w: (x: number, z: number) => boolean, x: number, z: number, r = 1): boolean => {
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (!w(Math.floor(x) + dx, Math.floor(z) + dz)) return false;
      return true;
    };
    const wait = (): void => {
      const [a, b] = ROUTE_RAID.every;
      bag.next = ctx.s.played + a + (b - a) * rand(seed, 'route-raid', bag.n);
    };
    const over = (end: RaidEnd, guard: number | null = null): void => {
      last = { end, ship: bag.raider?.ship ?? 0, guard };
      ended++;
      ctx.emit('changed', null);
    };
    /** Open water all the way between two points, with room for its beam. */
    const clearTo = (w: (x: number, z: number) => boolean, a: { x: number; z: number }, b: { x: number; z: number }): boolean => {
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.7)), px = (b.z - a.z) / n, pz = -(b.x - a.x) / n;
      for (let k = 1; k <= n; k++) for (const o of [0, 0.9, -0.9]) if (!w(Math.floor(a.x + ((b.x - a.x) * k) / n + px * o), Math.floor(a.z + ((b.z - a.z) * k) / n + pz * o))) return false;
      return true;
    };
    /** (Sea 52) Never where it would be seen coming into being: on the nearest ring round her with such a place. */
    function come(t: Trader, from: number = ROUTE_RAID.from, bearing?: number): boolean {
      if (bearing !== undefined || !watched(ctx)) return comeAt(t, from, bearing);
      return [1, 1.6, 2.3, 3.2, 4.2].some((k) => comeAt(t, from * k));
    }
    function comeAt(t: Trader, from: number, bearing?: number): boolean {
      if (bag.raider) return false;
      const w = sea(), start = bearing ?? rand(seed, 'route-raid-from', bag.n) * Math.PI * 2;
      for (let i = 0; i < 24; i++) {
        // From all round, the way she is not heading last; clear water between them.
        const a = start + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ((Math.PI * 2) / 24);
        const x = t.x + Math.sin(a) * from, z = t.z + Math.cos(a) * from;
        if (!ctx.realm.open(x, z) || !roomy(w, x, z, 2) || (bearing === undefined && inSight(ctx, x, z))) continue;
        let clear = true;
        for (let k = 1; k < Math.max(10, from / 2) && clear; k++) clear = roomy(w, x + ((t.x - x) * k) / Math.max(10, from / 2), z + ((t.z - z) * k) / Math.max(10, from / 2), 0);
        if (!clear) continue;
        const side = Math.sin(a - t.yaw) >= 0 ? 1 : -1;
        bag.raider = { ship: t.ship, x, z, yaw: a + Math.PI, phase: 'hunts', t: 0, taken: 0, side, laden: false, reload: 0.8 };
        bag.n++;
        prey = { x: t.x, z: t.z };
        track = [prey];
        ctx.emit('changed', null);
        return true;
      }
      return false;
    }
    const headingOfYaw = (yaw: number): number => ((((yaw * 180) / Math.PI + 180) % 360) + 360) % 360;
    const boxAt = (x: number, z: number, yaw: number): HullBox => ({ x, z, heading: headingOfYaw(yaw), long: LONG, beam: BEAM });
    const WHAT = `foe:${RAIDER_ID}`;
    /** Turns toward (x, z) and sails, round any land and any hull ahead (Sea 37: the way every raider sails). */
    function sail(r: Raider, x: number, z: number, pace: number, dt: number): void {
      const w = sea();
      const fits = (px: number, pz: number, h: number): boolean => {
        const [dx, dz] = directionOf(h);
        return [0, 0.5, -0.5].every((k) => w(Math.floor(px + dx * k * LONG), Math.floor(pz + dz * k * LONG)));
      };
      const at = sailClear(ctx, { what: WHAT, me: boxAt(r.x, r.z, r.yaw), want: headingOf(x - r.x, z - r.z), pace, turn: 75, dt, fits });
      [r.x, r.z, r.yaw] = [at.x, at.z, angle((at.heading * Math.PI) / 180 + Math.PI)];
    }
    /** Laid along her side, hulls touching, and held there as she goes: never into her, nor into any hull by her. */
    function holdTo(r: Raider, t: Trader, dt: number): void {
      const her = hullsOf(ctx).find((o) => o.what === `ship:${t.ship}`);
      const off = ((her?.beam ?? 1.6) + BEAM) / 2 + TOUCH;
      const x = t.x + Math.cos(t.yaw) * r.side * off, z = t.z - Math.sin(t.yaw) * r.side * off;
      const near = hullsRound(ctx, WHAT, boxAt(r.x, r.z, r.yaw), 3);
      const turn = angle(t.yaw - r.yaw), yaw = r.yaw + Math.sign(turn) * Math.min(Math.abs(turn), 1.3 * dt);
      if (mayLie(boxAt(r.x, r.z, r.yaw), boxAt(r.x, r.z, yaw), near, TOUCH * 0.9)) r.yaw = yaw;
      const d = Math.hypot(x - r.x, z - r.z), go = Math.min(d, ROUTE_RAID.speed * 0.6 * dt), k = d > 1e-6 ? go / d : 0;
      const nx = r.x + (x - r.x) * k, nz = r.z + (z - r.z) * k;
      if (mayLie(boxAt(r.x, r.z, r.yaw), boxAt(nx, nz, r.yaw), near, TOUCH * 0.9)) [r.x, r.z] = [nx, nz];
    }

    ctx.claimFoes(
      'route-raid',
      () => (bag.raider ? [{ id: RAIDER_ID, x: bag.raider.x, z: bag.raider.z, heading: headingOfYaw(bag.raider.yaw), r: 1.2, long: LONG, beam: BEAM, hits: ROUTE_RAID.hits, taken: bag.raider.taken, afloat: true }] : []),
      () => {
        const r = bag.raider;
        if (!r) return;
        r.taken++;
        if (r.taken >= ROUTE_RAID.hits) {
          leaveWreck(ctx, r.x, r.z, PAY.routeRaider);
          over('sunk');
          bag.raider = null;
        }
        ctx.emit('changed', null);
      },
    );

    const api: RouteRaid = {
      get raider() {
        return bag.raider;
      },
      get prey() {
        return bag.raider ? prey : null;
      },
      get last() {
        return last;
      },
      get ended() {
        return ended;
      },
      get traded() {
        return bag.next !== null || bag.n > 0;
      },
      come,
      step(dt, traders) {
        const r = bag.raider, now = ctx.s.played;
        if (!r) {
          if (!traders.length) return {};
          if (bag.next === null) {
            bag.next = now + ROUTE_RAID.first;
            return {};
          }
          // (Home 33) None sets out while nobody is at the game.
          if (now < bag.next || ctx.resting()) return {};
          const ends = ctx.realm.harbours(), out = ctx.realm.routes();
          const can = traders.filter((t) => t.sailing && (out.find((o) => o.ship === t.ship)?.robbed ?? 1) === 0 && ends.every((h) => Math.hypot(h.x - t.x, h.z - t.z) > HARBOUR));
          if (!can.length) return {};
          const t = can[Math.floor(rand(seed, 'route-raid-at', bag.n) * can.length)]!;
          if (come(t)) {
            wait();
            return { came: true };
          }
          // (No open water round her here: looked for again a little further on.)
          bag.next = now + 6;
          return {};
        }
        const out: RaidStep = {};
        r.t += dt;
        const t = traders.find((o) => o.ship === r.ship);
        if (t) {
          prey = { x: t.x, z: t.z };
          const was = track[track.length - 1];
          if (!was || Math.hypot(was.x - t.x, was.z - t.z) > 0.8) track.push(prey);
          if (track.length > 160) track.shift();
        }
        const flee = (end: RaidEnd, guard: number | null = null): void => {
          [r.phase, r.t] = ['flees', 0];
          out.end = end;
          over(end, guard);
        };
        if (r.phase !== 'flees') {
          if (!t || !t.sailing || !ctx.realm.open(r.x, r.z) || (r.phase === 'hunts' && r.t > HUNTS)) flee('away');
          else {
            // Her escort's guns.
            const g = t.guard;
            if (g && Math.hypot(g.x - r.x, g.z - r.z) <= ROUTE_RAID.guard.reach) {
              r.reload -= dt;
              if (r.reload <= 0) {
                r.reload = ROUTE_RAID.guard.each;
                r.taken = Math.min(ROUTE_RAID.hits - 1, r.taken + 1);
                out.shot = { x: g.x, z: g.z, last: r.taken >= ROUTE_RAID.guard.off };
                if (out.shot.last) flee('driven', g.id);
              }
            }
          }
        }
        if (r.phase === 'hunts' && t) {
          // Kept off by the escort's guns: it circles out of her side, never alongside.
          const abeam = t.guard && Math.hypot(t.guard.x - t.x, t.guard.z - t.z) < ROUTE_RAID.guard.reach ? KEPT_OFF : ABEAM;
          const w = sea(), beside = (side: 1 | -1): { x: number; z: number } => ({ x: t.x + Math.cos(t.yaw) * side * abeam, z: t.z - Math.sin(t.yaw) * side * abeam });
          let at = beside(r.side);
          if (!clearTo(w, t, at)) {
            // Shore on that side of her: the other; both: it closes from astern till there is room.
            const other = beside(r.side === 1 ? -1 : 1);
            if (clearTo(w, t, other)) [r.side, at] = [r.side === 1 ? -1 : 1, other];
            else at = { x: t.x - Math.sin(t.yaw) * 4, z: t.z - Math.cos(t.yaw) * 4 };
          }
          const d = Math.hypot(at.x - r.x, at.z - r.z);
          // It leads her: to where she will be when it gets there.
          const lead = Math.min(4, d / ROUTE_RAID.speed) * 1.8, ahead = { x: at.x + Math.sin(t.yaw) * lead, z: at.z + Math.cos(t.yaw) * lead };
          let go = clearTo(w, r, ahead) ? ahead : clearTo(w, r, at) ? at : null;
          // Land between them: along her own track, from the last place on it that it can sail straight to.
          for (let i = track.length - 1; i >= 0 && !go; i--) if (Math.hypot(track[i]!.x - r.x, track[i]!.z - r.z) > 0.6 && clearTo(w, r, track[i]!)) go = track[i]!;
          go ??= at;
          sail(r, go.x, go.z, Math.min(ROUTE_RAID.speed, 1.2 + d * 0.6), dt);
          if (abeam === ABEAM && d < 1.3) {
            [r.phase, r.t] = ['alongside', 0];
            ctx.emit('changed', null);
          }
        } else if (r.phase === 'alongside' && t) {
          holdTo(r, t, dt);
          if (r.t >= ROUTE_RAID.alongside) {
            r.laden = true;
            ctx.realm.rob(r.ship);
            flee('robbed');
          }
        } else if (r.phase === 'flees') {
          // Off the way it came: away from her, out of sight.
          const ax = t ? r.x - t.x : Math.sin(r.yaw), az = t ? r.z - t.z : Math.cos(r.yaw), n = Math.hypot(ax, az) || 1;
          sail(r, r.x + (ax / n) * 20, r.z + (az / n) * 20, ROUTE_RAID.speed * 1.15, dt);
          if (r.t > 16 && mayGo(ctx, r.x, r.z)) bag.raider = null;
        }
        return out;
      },
    };
    return { tick: () => false, api };
  },
});
