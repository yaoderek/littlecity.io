// What a wonder gives her when it is won (Fighting 31, Derek 2026-12-23: "custom vessels or custom things you can add to fleet").
// Owner: Fighting. Pure.
//
// Each wonder won gives one thing nobody else has (./gifts.ts): three ships, and the Colossus's fist for a bow. It is given where
// it was won, before her eyes: a few seconds after (or, won in an older save, the next time she sails there) the giving begins
// near her on open water; at its end the ship is hers and lies there, unmoored, so she joins her line. Quit in the middle of it,
// it is given again next time. There is one of each: gone down, a ship is built again at the yard (src/empire/lights/sea/gifts),
// the fist cast again from a ship's card.
//
// The bag (`state.content['wonder-gifts']`): the wonders that have given, and the ship the fist is on or whether it went down.
import { atHelmOf, goneOf } from '@/empire/lights/fighting/foes';
import { GIFTS_BAG, isGift, type GiftKind } from '@/empire/lights/sea/gifts';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf, drawnHullOf } from '@/empire/voyage/sailing';
import { slotBox, slotOf } from '@/world/big/chart';
import { fleetOf } from '../fleet/fleet.rules';
import { fightOf } from '../wonder-fights/fights';
import { bells, type Toll } from './cathedral/toll';
import { FIST, FIST_KINDS, fist, type Punch } from './colossus/fist';
import { isles, type Bomb, type IsleAim, type IsleNow } from './floating-isles/isle';
import type { Given, Giving } from './gift';
import { WONDER_GIFTS } from './gifts';
import { mending } from './world-tree/mending';

/** Columns from a wonder's water she is there; and off her ship a gift comes to lie, nearest first. */
export const GIVING = { near: 16, off: [9, 11, 13, 16, 19] } as const;

export interface GiftsBag {
  given: string[];
  /** The fist: the id of the ship it is on (null: none), and whether it went down with one. */
  fist: { on: number | null; lost: boolean };
}
export type FistWhy = 'none' | 'lost' | 'ship' | 'gold';

export interface WonderGifts {
  /** Every gift there is, and whether it was given. */
  all(): readonly { wonder: string; gift: Given; given: boolean }[];
  /** The one being given now, and seconds of play now. */
  readonly giving: Readonly<Giving> | null;
  readonly now: number;
  /** The last one given, for what is said of it. */
  readonly last: Readonly<{ wonder: string; gift: Given; at: number; on: number | null }> | null;
  readonly tolls: readonly Toll[];
  readonly mends: readonly { ship: string; at: number }[];
  isle(ship: string): Readonly<IsleNow> | null;
  readonly bombs: readonly Bomb[];
  aim(p: { x: number; z: number }): IsleAim | null;
  send(p: { x: number; z: number }): boolean;
  /** The fist: hers or not, the ship it is on, went down; its heat (1 just struck, 0 ready). */
  fist(): Readonly<{ hers: boolean; on: number | null; lost: boolean; heat: number }>;
  readonly punches: readonly Punch[];
  /** Why it cannot go on (or be cast for) this ship, or null: it can. */
  fistWhy(ship: number): FistWhy | null;
  putFist(ship: number | null): boolean;
  castFist(ship: number): boolean;
  /** (A prepared scene) A wonder's gift is hers already. */
  give(wonder: string): void;
}

export default defineRules<GiftsBag, WonderGifts>({
  name: GIFTS_BAG,
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as { given?: unknown; fist?: { on?: unknown; lost?: unknown } | null };
    const known = new Set(WONDER_GIFTS.map((g) => g.wonder));
    return {
      given: Array.isArray(o.given) ? [...new Set(o.given.filter((w): w is string => typeof w === 'string' && known.has(w)))] : [],
      fist: { on: Number.isInteger(o.fist?.on) ? (o.fist!.on as number) : null, lost: o.fist?.lost === true },
    };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    const fleet = () => fleetOf(ctx);
    const bell = bells(ctx), leaf = mending(ctx), isle = isles(ctx, () => fleet()?.focused ?? null);
    const hand = fist(ctx, () => bag.fist.on);
    let giving: Giving | null = null, last: WonderGifts['last'] = null;
    /** When each wonder was first seen won, she near it (seconds of play). */
    const since = new Map<string, number>();
    const won = (slot: string): boolean => fightOf(ctx, slot)?.won() || ctx.lighthouseLit(`wonder-${slot}`) || ((s.content.conquest as { won?: string[] } | undefined)?.won?.includes(slot) ?? false);
    const nearTo = (slot: string, x: number, z: number): boolean => {
      const [x0, z0, x1, z1] = slotBox(slotOf(slot)!);
      return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) <= GIVING.near;
    };
    /** Open water for a hull near (x, z), toward `to` first but a little to one side of the way there; clear of hers. */
    const water = (kind: GiftKind, x: number, z: number, heading: number, to: { x: number; z: number }): { x: number; z: number } | null => {
      const [long, beam] = drawnHullOf(kind), [fx, fz] = directionOf(heading), a0 = Math.atan2(to.z - z, to.x - x) + 0.7;
      const free = (cx: number, cz: number): boolean => {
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
    const grant = (g: Giving): void => {
      if (bag.given.includes(g.wonder)) return;
      bag.given.push(g.wonder);
      let on: number | null = null;
      if (g.gift === 'fist') bag.fist = { on: (on = bowFor()), lost: false };
      else if (!s.ships.some((q) => q.kind === g.gift)) {
        const id = s.nextShip++;
        s.ships.push({ id, kind: g.gift, state: 'idle', startedAt: 0, yard: '', route: null });
        fleet()?.lay(id, g.x, g.z, g.heading);
        on = id;
      }
      last = { wonder: g.wonder, gift: g.gift, at: s.played, on };
      ctx.emit('changed', null);
    };
    const api: WonderGifts = {
      all: () => WONDER_GIFTS.map((g) => ({ wonder: g.wonder, gift: g.gift, given: bag.given.includes(g.wonder) })),
      get giving() {
        return giving;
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
      aim: isle.aim,
      send: isle.send,
      fist: () => ({ hers: bag.given.includes('colossus'), on: bag.fist.on, lost: bag.fist.lost, heat: hand.heat() }),
      punches: hand.punches,
      fistWhy: (ship) => (!bag.given.includes('colossus') ? 'none' : !bears(ship) ? 'ship' : bag.fist.lost ? (s.gold < FIST.price ? 'gold' : 'lost') : null),
      putFist(ship) {
        if (ship !== null && api.fistWhy(ship) !== null) return false;
        bag.fist.on = ship;
        ctx.emit('changed', null);
        return true;
      },
      castFist(ship) {
        if (api.fistWhy(ship) !== 'lost') return false;
        s.gold -= FIST.price;
        bag.fist = { on: ship, lost: false };
        ctx.emit('changed', null);
        return true;
      },
      give(wonder) {
        if (!bag.given.includes(wonder) && WONDER_GIFTS.some((g) => g.wonder === wonder)) bag.given.push(wonder);
        ctx.emit('changed', null);
      },
    };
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
        if (giving && t >= giving.at + giving.lasts) {
          grant(giving);
          giving = null;
          changed = true;
        } else if (!giving && bag.given.length < WONDER_GIFTS.length) {
          const her = atHelmOf(ctx);
          if (!her) since.clear();
          else
            for (const g of WONDER_GIFTS) {
              if (bag.given.includes(g.wonder) || !nearTo(g.wonder, her.x, her.z) || !won(g.wonder)) {
                since.delete(g.wonder);
                continue;
              }
              if (!since.has(g.wonder)) since.set(g.wonder, t);
              if (t - since.get(g.wonder)! < g.after) continue;
              const at = isGift(g.gift) ? water(g.gift, her.x, her.z, her.heading, g.from) : { x: her.x, z: her.z };
              if (!at) continue;
              giving = { wonder: g.wonder, gift: g.gift, at: t, lasts: g.lasts, fromX: g.from.x, fromZ: g.from.z, x: at.x, z: at.z, heading: her.heading };
              changed = true;
              break;
            }
        }
        for (const did of [bell.step(), leaf.step(dt), isle.step(dt), hand.step(dt)]) if (did) changed = true;
        return changed;
      },
    };
  },
});
