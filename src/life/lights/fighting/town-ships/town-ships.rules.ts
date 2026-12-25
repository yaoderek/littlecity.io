// A town's ships under her guns (Fighting 19, Derek 2026-12-16: "make it so you can shoot all ships, including other
// cogs, even friendly ones. You should be able to shoot anything"). Pure.
//
// Its drawing (./town-ships.show.ts) tells it each frame where each town's ship afloat is (`tell`: today the trader's
// cog, the first town's), and it claims each as a foe marked `town` (src/empire/lights/fighting/foes.ts): her hand's
// ball and her fleet's picked target (T) hit it like any hull; nothing fires on it by itself (her fleet keeps its own
// fire for enemies), no ring, pin or red dot is drawn for it. A ship not told for TOWN_SHIP.stale seconds of play is
// not listed.
//
// A hit: her hull counts it (TOWN_SHIP.hits sink her), and her town turns wary of the player at once (its standing
// falls TOWN_SHIP.standing, and at least to just under wary's line, STANDING.neutral: it drifts back by itself, a
// point a town day, as any standing does). Sunk: wreckage floats where she went down (the wreckage rules see a foe
// gone with its last hit fresh), her town's standing falls TOWN_SHIP.sunkStanding more, and the trader's call is off:
// she is gone from the player's pier and does not call again for TOWN_SHIP.back seconds of play. After that her
// town has built another and she sails again.
//
// Its bag (`state.content.town-ships`): each ship's hits and when each sank. What was said is kept a few seconds for
// the drawing, not saved.

import { STANDING } from '@/empire/lights/neighbours/tuning';
import { wrongTown } from '@/empire/lights/neighbours/memory';
import type { FoeClaim } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { hullOf } from '@/empire/voyage/sailing';
import { TRADER_SHIP } from './down';

export const TOWN_SHIP = {
  /** Hits a town's cog takes before she sinks. */
  hits: 3,
  /** Her town's standing at each hit (and at least to just under wary's line), and once more when she sinks. */
  standing: -12,
  sunkStanding: -20,
  /** Seconds of play after she sinks before her town has another sailing (and her trader calls again). */
  back: 600,
  /** Seconds of play a ship is listed after her drawing last told where she is. */
  stale: 1,
  /** Seconds a thing said is kept for the drawing. */
  kept: 8,
} as const;

/** A town's ship as her drawing tells it. */
export interface TownShip {
  id: string;
  town: string;
  x: number;
  z: number;
  heading: number;
}

/** What happened, for the drawing: a hit on her (`wary`: her town turned wary at it), or her sunk. */
export interface TownShipTold {
  what: 'hit' | 'sunk';
  id: string;
  town: string;
  x: number;
  z: number;
  at: number;
  wary?: boolean;
}

export interface TownShipsBag {
  hits: Record<string, number>;
  /** Seconds of play when each sank. */
  sunk: Record<string, number>;
}

export interface TownShips {
  /** The drawing: where each town's ship afloat is now. */
  tell(ships: readonly TownShip[]): void;
  /** Seconds of play since she sank, or null: afloat (or never sunk, or built again). */
  sunkFor(id: string): number | null;
  /** Hits she has taken. */
  hitsOn(id: string): number;
  readonly told: readonly TownShipTold[];
}

const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

export default defineRules<TownShipsBag, TownShips>({
  name: 'town-ships',
  read(saved) {
    const o = rec(saved);
    const hits: Record<string, number> = {}, sunk: Record<string, number> = {};
    for (const [k, v] of Object.entries(rec(o.hits))) if (num(v) !== null && (v as number) > 0) hits[k] = Math.min(TOWN_SHIP.hits, Math.floor(v as number));
    for (const [k, v] of Object.entries(rec(o.sunk))) if (num(v) !== null) sunk[k] = v as number;
    return { hits, sunk };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    const [long, beam] = hullOf('cog');
    const ships: (TownShip & { at: number })[] = [];
    let told: TownShipTold[] = [];
    const claims: FoeClaim[] = [];
    const listed = (): FoeClaim[] => {
      claims.length = 0;
      for (const sh of ships) {
        if (bag.sunk[sh.id] !== undefined || s.played - sh.at > TOWN_SHIP.stale) continue;
        claims.push({ id: sh.id, x: sh.x, z: sh.z, heading: sh.heading, hits: TOWN_SHIP.hits, taken: bag.hits[sh.id] ?? 0, afloat: true, long, beam, r: beam / 2, town: sh.town });
      }
      return claims;
    };
    const standingOf = (town: string): number | null => {
      try {
        return ctx.townOf(town)?.standing ?? null;
      } catch {
        return null;
      }
    };
    ctx.claimFoes('town-ships', listed, (id) => {
      const sh = ships.find((x) => x.id === id);
      if (!sh || bag.sunk[id] !== undefined) return;
      const n = (bag.hits[id] = Math.min(TOWN_SHIP.hits, (bag.hits[id] ?? 0) + 1));
      // Her town turns wary of her at once: just under the line, or the hit's fall if that is more.
      const was = standingOf(sh.town);
      const wary = was !== null && was >= STANDING.neutral;
      if (was !== null) ctx.addStanding(sh.town, Math.min(TOWN_SHIP.standing, STANDING.neutral - 1 - was));
      wrongTown(ctx, sh.town, { x: sh.x, z: sh.z, ship: true });
      told.push({ what: 'hit', id, town: sh.town, x: sh.x, z: sh.z, at: s.played, ...(wary ? { wary } : {}) });
      if (n >= TOWN_SHIP.hits) {
        bag.sunk[id] = s.played;
        delete bag.hits[id];
        if (was !== null) ctx.addStanding(sh.town, TOWN_SHIP.sunkStanding);
        // (The trader: gone from the player's pier, and no call until her town has another.)
        if (id === TRADER_SHIP) {
          const tr = s.trader;
          if (tr.here) tr.here = null;
          tr.fish = null;
          tr.nextAt = Math.max(tr.nextAt ?? 0, s.played + TOWN_SHIP.back);
        }
        told.push({ what: 'sunk', id, town: sh.town, x: sh.x, z: sh.z, at: s.played });
      }
      ctx.emit('changed', null);
    });
    return {
      tick() {
        let changed = false;
        for (const [id, at] of Object.entries(bag.sunk))
          if (s.played - at >= TOWN_SHIP.back) {
            delete bag.sunk[id];
            changed = true;
          }
        if (told.length && told[0]!.at < s.played - TOWN_SHIP.kept) told = told.filter((x) => x.at >= s.played - TOWN_SHIP.kept);
        return changed;
      },
      api: {
        tell(list) {
          // (Told each frame: the same objects kept and filled in, nothing new made once she is listed.)
          let n = 0;
          for (const x of list) {
            if (!Number.isFinite(x.x) || !Number.isFinite(x.z) || !Number.isFinite(x.heading) || typeof x.id !== 'string' || typeof x.town !== 'string') continue;
            const o = (ships[n] ??= { id: '', town: '', x: 0, z: 0, heading: 0, at: 0 });
            o.id = x.id;
            o.town = x.town;
            o.x = x.x;
            o.z = x.z;
            o.heading = x.heading;
            o.at = s.played;
            n++;
          }
          ships.length = n;
        },
        sunkFor: (id) => (bag.sunk[id] === undefined ? null : Math.max(0, s.played - bag.sunk[id]!)),
        hitsOn: (id) => bag.hits[id] ?? 0,
        get told() {
          return told;
        },
      },
    };
  },
});
