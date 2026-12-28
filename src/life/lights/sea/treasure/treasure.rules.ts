// The treasure maps' rules (Sea 42). Owner: Sea. Pure. ./maps.ts is the table.
//
//   the next one   while she has none in hand and is under way, the next drifts in her way (`drift`): on open water ahead of her,
//                  never near home or an enemy. Left behind, it drifts in her way again a while later. A captain's map is in
//                  the sea chest of any captain she beats, too, while it is the next one; wrecks and hermits give the next
//   in hand        a map found is taken up at once. (World 25) Its X is laid then (`lay`, ./lay.ts): a little past the edge of what
//                  she has explored, on the side she sails to, a voyage of one to three minutes, clear of every enemy she
//                  has not beaten; and never moves again. It waits as long as she likes
//   the X          at it, the thing is hers for good (`dug`). The four quarters found, the great map is in her hand by itself
//   (Sea 45) its thing is an item of a ship's one slot from then on (src/empire/lights/sea/items/treasures.ts, ./items.rules.ts), and
//                  gold lies with it, half a trip of the ships she sails with: `spill` pays it as the chest bursts open
//
// Its bag (`state.content.treasure`): `found` and `dug` (maps, in order), `up` the one in hand, `spots` where each found map's X
// lies, `lead` where the next drifts, `wait` the time of play from which another may, `purse` gold not paid out yet. A save from
// before World 25 has points of a route in its spots (`by`): an X in hand with them is laid anew, once, by the new rule.

import { placeSloop } from '../../fighting/foes/sloop/sloop.rules';
import { slotBox, SLOTS } from '@/world/big/chart';
import { LOOKOUT } from '@/world/big/towers';
import { placesOf } from '@/empire/lights/places/places.rules';
import type { Ctx } from '@/empire/lights/shared/context';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { atHelmOf, craftKey, enemy, foesOf, hideShips } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { key } from '@/core/grid';
import { townMet, wreckedAt } from '../rescue/early';
import { at as rowAt, PAY, stageWith } from '@/empire/lights/sea/pay';
import { givePowerOf } from '../../fighting/powers/powers';
import { layLead, laySpot, type LayWorld, type Shun } from './lay';
import { GREAT, mapOf, MAPS, QUARTERS, type MapDef, type P } from './maps';

export const TREASURE = {
  /** Columns from her at which a map adrift is hers. */
  take: 3.2,
  /** Columns from the water by the X at which she can haul it up. */
  dig: 5,
  /** So many more with a ship from the yard: she cannot come in as close, and her ropes are longer. */
  long: 4,
  /** The next map drifts this long after a chest came up, and again this long after one she left behind (seconds of play), once it is so far off. */
  next: 90, again: 240, lost: 130,
} as const;

/** Columns kept off an enemy's reach, off a guarded place, off an unlit lighthouse, and off a wonder's walls. */
const KEEP = { foe: 13, place: 44, light: 26, wonder: 45, fort: 70 } as const;
/** How much faster than her top a ship goes on a long straight run (src/empire/voyage/sailing.ts MOMENTUM), as sailed. */
const RUN = 1.5;
/** (Sea 45) The sloops at an X: columns off where she would lie, how far they hunt, and how near she comes before they wake. */
const GUARD = { off: 9, water: 46, wakes: 24 } as const;

/** A map laid on the world: its X (`land`: on a shore), and the water she lies in there. */
export interface Spot {
  x: number;
  z: number;
  land: boolean;
  lie: P;
}

export interface TreasureBag {
  found: string[];
  dug: string[];
  up: string | null;
  spots: Record<string, Spot>;
  lead: { id: string; x: number; z: number } | null;
  wait: number;
  purse: { gold: number; x: number; z: number } | null;
}

/** What laying one asks of the voyage and the map: her ways, what she has explored, where she is and which way she has been going (a unit vector; null: nowhere yet). */
export interface Ask {
  way: LayWorld['way'];
  seen: LayWorld['seen'];
  home: P;
  her: P;
  to: P | null;
}

export interface Treasure {
  readonly found: readonly string[];
  readonly dug: readonly string[];
  /** The map in hand. */
  readonly up: MapDef | null;
  /** The next map to be found while none is in hand, or null: one is in hand, or every one was found. */
  readonly next: MapDef | null;
  readonly lead: { readonly id: string; readonly x: number; readonly z: number } | null;
  /** Quarters of the great chart in her hands. */
  readonly quarters: number;
  spot(id: string): Spot | null;
  /** The land's height at a column, 0 at sea: what a map's piece of the world is drawn from. */
  ground(x: number, z: number): number;
  /** Lays the X of the map in hand, once. True: it did. */
  lay(a: Ask): boolean;
  /** She is under way with no map in hand: the next drifts in her way, when it is time. True: it was laid. */
  drift(a: Ask): boolean;
  /** Laid there by hand (a prepared scene, a test). */
  layLead(at: P): void;
  laySpot(id: string, s: Spot): void;
  /** (A prepared scene) The sloops that wait by a laid X. */
  guard(id: string): void;
  /** She is at (x, z): the map lying in reach is taken up (which), or null. */
  sail(x: number, z: number): string | null;
  /** (Sea 50) The next map lay in an explorer's wreck: hers now (which), or null: one is in hand, or none is left. */
  give(): string | null;
  /** A captain is beaten: his chest holds the next map if it is a captain's (which), or null. */
  captain(): string | null;
  /** May she haul it up from (x, z)? */
  canDig(x: number, z: number): boolean;
  /** Hauled up: the thing is hers. Which map, or null: none in reach. */
  dig(x: number, z: number): MapDef | null;
  has(k: MapDef['thing']): boolean;
  /** The gold a chest holds, by the ships she has now. */
  readonly holds: number;
  /** The gold in the last chest not paid out yet, and its paying out: how much, or 0. */
  readonly purse: number;
  spill(): number;
  /** A chest is being hauled up, or no more: no foe sees her while it is. */
  haul(on: boolean): void;
}

const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const point = (v: unknown): P | null => {
  const o = rec(v);
  return num(o.x) && num(o.z) ? { x: o.x, z: o.z } : null;
};
const ids = (v: unknown): string[] => [...new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && mapOf(x) !== null) : [])];

function readSpot(v: unknown): Spot | null {
  const at = point(v), lie = point(rec(v).lie);
  if (!at || !lie) return null;
  return { ...at, land: rec(v).land === true, lie };
}

export function readTreasure(saved: unknown): TreasureBag {
  const o = rec(saved);
  const dug = ids(o.dug);
  // (A thing dug up was found: a broken record never asks for it again.)
  const found = [...new Set([...ids(o.found), ...dug])];
  const spots: Record<string, Spot> = {};
  for (const [id, v] of Object.entries(rec(o.spots))) {
    // (World 25) A spot of before, with a route's points: kept once dug up (the pool lies there), else laid anew.
    const s = mapOf(id) && (dug.includes(id) || rec(v).by === undefined) ? readSpot(v) : null;
    if (s) spots[id] = s;
  }
  const up = typeof o.up === 'string' && found.includes(o.up) && !dug.includes(o.up) ? o.up : (found.find((id) => !dug.includes(id)) ?? null);
  const l = point(o.lead), lid = rec(o.lead).id;
  const lead = l && typeof lid === 'string' && mapOf(lid) && !found.includes(lid) ? { id: lid, ...l } : null;
  const pu = rec(o.purse), pa = point(o.purse);
  const purse = pa && num(pu.gold) && pu.gold > 0 ? { gold: Math.floor(pu.gold), ...pa } : null;
  return { found, dug, up, spots, lead, wait: num(o.wait) ? o.wait : 0, purse };
}

/** (Sea 50) Each empire's maps, by its context: a wreck may hold the next. */
const byCtx = new WeakMap<object, Treasure>();
export const treasureOf = (ctx: object): Treasure | null => byCtx.get(ctx) ?? null;

const listIn = (ctx: Ctx, bag: string, of: string): readonly unknown[] => {
  const l = rec(ctx.s.content[bag])[of];
  return Array.isArray(l) ? l : [];
};

/** (World 25) Every enemy place she has not won, and every foe afloat, each with the columns an X and the way there keep off it. */
export function shunned(ctx: Ctx): Shun[] {
  const out: Shun[] = [];
  for (const f of foesOf(ctx)) if (enemy(f) && f.armed) out.push({ x: f.x, z: f.z, keep: f.armed.reach + KEEP.foe });
  const won = listIn(ctx, 'conquest', 'won'), towers = listIn(ctx, 'towers', 'taken'), places = placesOf(ctx);
  for (const p of places?.all() ?? [])
    if ((p.kind === 'outpost' || p.kind === 'raider-camp' || p.kind === LOOKOUT || (p.kind === 'watchtower' && p.variant === 1)) && !places!.done(p.id) && !places!.taken(p.id) && !towers.includes(p.id)) out.push({ x: p.x, z: p.z, keep: KEEP.place });
  for (const w of SLOTS) if (w.guarded && !won.includes(w.id)) out.push({ x: w.x, z: w.z, keep: (slotBox(w)[2] - slotBox(w)[0]) / 2 + KEEP.wonder });
  for (const l of ctx.lighthouseList()) if (!ctx.lighthouseLit(l.id)) out.push({ x: l.x, z: l.z, keep: KEEP.light });
  for (const f of ctx.s.forts) if (!ctx.s.nations[f.id]?.beaten) out.push({ x: f.x, z: f.z, keep: KEEP.fort });
  return out;
}

/** Columns a second her best ship makes on a voyage. */
export function paceOf(ctx: Ctx): number {
  let kind: CraftKind = 'first', best = 0;
  for (const q of ctx.s.ships) {
    const n = q.state === 'building' || !(q.kind in CRAFT) ? 0 : stageWith([q]);
    if (n > best) [kind, best] = [q.kind as CraftKind, n];
  }
  return CRAFT[kind].top * RUN;
}

export default defineRules<TreasureBag, Treasure>({
  name: 'treasure',
  read: readTreasure,
  install({ ctx, bag, seed }) {
    const quarters = (): number => bag.dug.filter((id) => mapOf(id)?.quarter).length;
    const guard = (m: MapDef, s: Spot): void => {
      const wet = (x: number, z: number): boolean => {
        for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (!ctx.isWater?.(Math.floor(x) + a, Math.floor(z) + b)) return false;
        return true;
      };
      // (World 25) Only what she can beat: none for one with no more than boats, two for one with a frigate. They wait till she
      // is well in sight of them.
      let left = Math.min(m.guards ?? 0, stageWith(ctx.s.ships) - 1);
      // (On open water round where she would lie, the second well round from the first.)
      for (let k = 0; k < 48 && left > 0; k++) {
        const a = k * 2.399963, r = GUARD.off + (k >> 3), x = s.lie.x + Math.cos(a) * r, z = s.lie.z + Math.sin(a) * r;
        if (wet(x, z)) placeSloop(ctx, `treasure-${m.id}-${--left}`, { x, z }, GUARD.water, GUARD.wakes);
      }
    };
    const take = (id: string): string => {
      bag.found.push(id);
      bag.up = id;
      bag.lead = null;
      ctx.emit('changed', null);
      return id;
    };
    // (Sea 46: in a new world the first map drifts only once she has met a town.)
    const next = (): MapDef | null => (bag.up || (wreckedAt(ctx) && !townMet(ctx)) ? null : (MAPS.find((m) => m.how && !bag.found.includes(m.id)) ?? null));
    const has = (k: MapDef['thing']): boolean => bag.dug.some((id) => mapOf(id)?.thing === k);
    // (Every quarter in hand and the great map not: a save whose table grew. It is hers.)
    if (!bag.up && quarters() >= QUARTERS && !bag.found.includes(GREAT.id)) bag.up = bag.found[bag.found.push(GREAT.id) - 1]!;
    let hauling = false;
    // (The film of it holds her still: nothing fires on her meanwhile.)
    hideShips(ctx, 'treasure', (k) => hauling && k === craftKeyAt());
    const craftKeyAt = (): string | null => {
      const c = atHelmOf(ctx)?.craft;
      return c ? craftKey(c) : null;
    };
    const worldOf = (a: Ask): LayWorld => {
      const water = ctx.isWater!, ground = ctx.ground!;
      // (A reef's rocks are no blocks: an X among them could not be seen.)
      const reefs = (placesOf(ctx)?.all() ?? []).filter((p) => p.kind === 'reef').map((p) => p.box);
      const bare = (x: number, z: number): boolean => !ctx.world?.blocks.has(key(x, ground(x, z), z)) && !reefs.some(([x0, z0, x1, z1]) => x >= x0 && x < x1 && z >= z0 && z < z1);
      return { seed, water, ground, bare, way: a.way, seen: a.seen, home: a.home, her: a.her, to: a.to, pace: paceOf(ctx), shuns: shunned(ctx) };
    };
    const api: Treasure = {
      get found() {
        return bag.found;
      },
      get dug() {
        return bag.dug;
      },
      get up() {
        return mapOf(bag.up);
      },
      get next() {
        return next();
      },
      get lead() {
        return bag.lead && bag.lead.id === next()?.id ? bag.lead : null;
      },
      get quarters() {
        return quarters();
      },
      spot: (id) => bag.spots[id] ?? null,
      ground: (x, z) => (!ctx.isWater || ctx.isWater(x, z) ? 0 : (ctx.ground?.(x, z) ?? 0)),
      lay(a) {
        const up = mapOf(bag.up);
        if (!up || bag.spots[up.id] || !ctx.isWater || !ctx.ground) return false;
        const s = laySpot(worldOf(a), up);
        if (!s) return false;
        bag.spots[up.id] = s;
        guard(up, s);
        ctx.emit('changed', null);
        return true;
      },
      drift(a) {
        const n = next(), l = api.lead;
        if (!n || !ctx.isWater || !ctx.ground || (l ? ctx.s.played < bag.wait || Math.hypot(l.x - a.her.x, l.z - a.her.z) < TREASURE.lost : ctx.s.played < bag.wait)) return false;
        const at = layLead(worldOf(a));
        if (!at) return false;
        bag.lead = { id: n.id, ...at };
        bag.wait = ctx.s.played + TREASURE.again;
        return true;
      },
      guard(id) {
        const m = mapOf(id), s = bag.spots[id];
        if (m && s) guard(m, s);
      },
      layLead(at) {
        const n = next();
        if (n) bag.lead = { id: n.id, x: at.x, z: at.z };
      },
      laySpot(id, s) {
        if (mapOf(id)) bag.spots[id] = { x: s.x, z: s.z, land: s.land, lie: { ...s.lie } };
      },
      sail(x, z) {
        const l = api.lead;
        return l && Math.hypot(l.x - x, l.z - z) <= TREASURE.take ? take(l.id) : null;
      },
      give() {
        const n = next();
        return n ? take(n.id) : null;
      },
      captain() {
        const n = next();
        return n?.how === 'captain' ? take(n.id) : null;
      },
      canDig(x, z) {
        const s = bag.up ? bag.spots[bag.up] : undefined;
        return !!s && Math.min(Math.hypot(s.lie.x - x, s.lie.z - z), Math.hypot(s.x - x, s.z - z)) <= TREASURE.dig + ((atHelmOf(ctx)?.craft?.kind ?? 'first') === 'first' ? 0 : TREASURE.long);
      },
      dig(x, z) {
        const m = mapOf(bag.up);
        if (!m || !api.canDig(x, z)) return null;
        bag.dug.push(m.id);
        givePowerOf(ctx, 'bomb'); // (Fighting 37) and a bomb lay with it
        bag.up = null;
        bag.wait = ctx.s.played + TREASURE.next;
        if (m !== GREAT) bag.purse = { gold: api.holds + (bag.purse?.gold ?? 0), x, z };
        if (m.id !== GREAT.id && quarters() >= QUARTERS && !bag.found.includes(GREAT.id)) {
          bag.found.push(GREAT.id);
          bag.up = GREAT.id;
        }
        ctx.emit('changed', null);
        return m;
      },
      has,
      haul(on) {
        hauling = on;
      },
      get holds() {
        return rowAt(PAY.places.treasure.gold, stageWith(ctx.s.ships));
      },
      get purse() {
        return bag.purse?.gold ?? 0;
      },
      spill() {
        const p = bag.purse;
        if (!p) return 0;
        bag.purse = null;
        ctx.payGold(p.gold, key(Math.max(0, Math.floor(p.x)), 0, Math.max(0, Math.floor(p.z))), 'salvage');
        return p.gold;
      },
    };
    byCtx.set(ctx, api);
    return { api };
  },
});
