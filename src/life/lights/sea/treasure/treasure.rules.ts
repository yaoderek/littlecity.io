// The treasure maps' rules (Sea 42). Owner: Sea. Pure. ./maps.ts is the table.
//
//   the next one   one map lies somewhere to be found while she has none in hand (`next`): it lies off the place its table
//                  says (`lead`, laid on water she can reach by the town: ./lay.ts), and sailing to it takes it. A
//                  captain's map is in the sea chest of any captain she beats, too, while it is the next one
//   in hand        a map found is taken up at once; its X and the points its route goes by are laid once and kept, so it
//                  never moves. `leg` counts the points she has passed
//   the X          at it, the thing is hers for good (`dug`). The four quarters found, the great map is in her hand by itself
//   (Sea 45) its thing is an item of a ship's one slot from then on (src/empire/lights/sea/items/treasures.ts, ./items.rules.ts), and
//                  gold lies with it, half a trip of the ships she sails with: `spill` pays it as the chest bursts open
//
// Its bag (`state.content.treasure`): `found` and `dug` (maps, in order), `up` the one in hand, `leg`, `spots` where each
// found map's X and points lie, `lead` where the next lies, `purse` gold not paid out yet. A save from before it has an empty
// one, and begins with the first map, off the first town she met.

import { placeSloop } from '../../fighting/foes/sloop/sloop.rules';
import { atHelmOf, craftKey, enemy, foesOf, hideShips } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { key } from '@/core/grid';
import { townMet, wreckedAt } from '../rescue/early';
import { at as rowAt, PAY, stageWith } from '@/empire/lights/sea/pay';
import { givePowerOf } from '../../fighting/powers/powers';
import { LAY, layLead, laySpot, type LayWorld } from './lay';
import { GREAT, mapOf, MAPS, QUARTERS, type MapDef, type P } from './maps';

export const TREASURE = {
  /** Columns from her at which a map adrift is hers. */
  take: 3.2,
  /** Columns from the water by the X at which she can haul it up. */
  dig: 5,
  /** So many more with a ship from the yard: she cannot come in as close, and her ropes are longer. */
  long: 4,
  /** Columns from a point the route goes by at which it is behind her. */
  pass: 12,
} as const;

/** Their rock: the first map keeps off it, their sloop laid yet or not. */
const WRECKERS = 'beacon-4';
/** Columns past a foe's reach that the first trail keeps off it. */
const ROOM = 13;
/** (Sea 45) The sloops at an X: columns off where she would lie, how far they hunt, and how near she comes before they wake. */
const GUARD = { off: 9, water: 46, wakes: 24 } as const;

/** A map laid on the world: its X (`land`: on a shore), the water she lies in there, and the points its route goes by. */
export interface Spot {
  x: number;
  z: number;
  land: boolean;
  lie: P;
  by: P[];
}

export interface TreasureBag {
  found: string[];
  dug: string[];
  up: string | null;
  leg: number;
  spots: Record<string, Spot>;
  lead: { id: string; x: number; z: number } | null;
  purse: { gold: number; x: number; z: number } | null;
}

export interface Treasure {
  readonly found: readonly string[];
  readonly dug: readonly string[];
  /** The map in hand, and how many of its points are behind her. */
  readonly up: MapDef | null;
  readonly leg: number;
  /** The next map to be found while none is in hand, or null: one is in hand, or every one was found. */
  readonly next: MapDef | null;
  readonly lead: { readonly id: string; readonly x: number; readonly z: number } | null;
  /** Quarters of the great chart in her hands. */
  readonly quarters: number;
  spot(id: string): Spot | null;
  /** The land's height at a column, 0 at sea: what a map's piece of the world is drawn from. */
  ground(x: number, z: number): number;
  /** Lays one thing that is not laid yet, by the ways her smallest ship can sail from `home` (./lay.ts): the next map, or the X of the one in hand, its trail from where she is (`her`). True: it did. */
  lay(way: LayWorld['way'], home: P, her?: P): boolean;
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
  /** The points of the route behind her, never fewer than before. */
  pass(leg: number): void;
  /** May she haul it up from (x, z)? */
  canDig(x: number, z: number): boolean;
  /** Hauled up: the thing is hers. Which map, or null: none in reach. */
  dig(x: number, z: number): MapDef | null;
  has(k: MapDef['thing']): boolean;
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
  const by = rec(v).by;
  return { ...at, land: rec(v).land === true, lie, by: (Array.isArray(by) ? by : []).map(point).filter((p): p is P => p !== null) };
}

export function readTreasure(saved: unknown): TreasureBag {
  const o = rec(saved);
  const dug = ids(o.dug);
  // (A thing dug up was found: a broken record never asks for it again.)
  const found = [...new Set([...ids(o.found), ...dug])];
  const spots: Record<string, Spot> = {};
  for (const [id, v] of Object.entries(rec(o.spots))) {
    const s = mapOf(id) ? readSpot(v) : null;
    if (s) spots[id] = s;
  }
  const up = typeof o.up === 'string' && found.includes(o.up) && !dug.includes(o.up) ? o.up : (found.find((id) => !dug.includes(id)) ?? null);
  const l = point(o.lead), lid = rec(o.lead).id;
  const lead = l && typeof lid === 'string' && mapOf(lid) && !found.includes(lid) ? { id: lid, ...l } : null;
  const pu = rec(o.purse), pa = point(o.purse);
  const purse = pa && num(pu.gold) && pu.gold > 0 ? { gold: Math.floor(pu.gold), ...pa } : null;
  return { found, dug, up, leg: num(o.leg) ? Math.max(0, Math.floor(o.leg)) : 0, spots, lead, purse };
}

/** (Sea 50) Each empire's maps, by its context: a wreck may hold the next. */
const byCtx = new WeakMap<object, Treasure>();
export const treasureOf = (ctx: object): Treasure | null => byCtx.get(ctx) ?? null;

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
      let left = m.guards ?? 0;
      // (On open water round where she would lie, the second well round from the first.)
      for (let k = 0; k < 48 && left > 0; k++) {
        const a = k * 2.399963, r = GUARD.off + (k >> 3), x = s.lie.x + Math.cos(a) * r, z = s.lie.z + Math.sin(a) * r;
        if (wet(x, z)) placeSloop(ctx, `treasure-${m.id}-${--left}`, { x, z }, GUARD.water, GUARD.wakes);
      }
    };
    const take = (id: string): string => {
      bag.found.push(id);
      bag.up = id;
      bag.leg = 0;
      bag.lead = null;
      ctx.emit('changed', null);
      return id;
    };
    // (Sea 46: in a new world the first map drifts only once she has met a town.)
    const next = (): MapDef | null => (bag.up || (wreckedAt(ctx) && !townMet(ctx)) ? null : (MAPS.find((m) => m.lies && !bag.found.includes(m.id)) ?? null));
    const has = (k: MapDef['thing']): boolean => bag.dug.some((id) => mapOf(id)?.thing === k);
    // (Every quarter in hand and the great map not: a save whose table grew. It is hers.)
    if (!bag.up && quarters() >= QUARTERS && !bag.found.includes(GREAT.id)) [bag.up, bag.leg] = [bag.found[bag.found.push(GREAT.id) - 1]!, 0];
    let relaid = false, hauling = false;
    // (The film of it holds her still: nothing fires on her meanwhile.)
    hideShips(ctx, 'treasure', (k) => hauling && k === craftKeyAt());
    const craftKeyAt = (): string | null => {
      const c = atHelmOf(ctx)?.craft;
      return c ? craftKey(c) : null;
    };
    /** (Sea 46) An older save's first map, adrift in her home waters: laid afresh off a town, once. */
    const nearHome = (home: P): boolean => !relaid && bag.lead?.id === MAPS[0]!.id && Math.hypot(bag.lead.x - home.x, bag.lead.z - home.z) < LAY.clear;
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
      get leg() {
        return bag.leg;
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
      lay(way, home, her = home) {
        const n = next(), up = mapOf(bag.up);
        if (!ctx.isWater || !ctx.ground || (n ? bag.lead?.id === n.id && !nearHome(home) : !up || !!bag.spots[up.id])) return false;
        const { isWater: water, ground } = ctx;
        const w: LayWorld = { seed, water, ground, bare: (x, z) => !ctx.world?.blocks.has(key(x, ground(x, z), z)), way, home, town: ctx.townList.find((q) => ctx.s.towns[q.id]?.met) ?? null, foes: (n ?? up)?.lies?.at === 'town' ? [...foesOf(ctx).filter((f) => enemy(f) && f.armed).map((f) => ({ x: f.x, z: f.z, keep: f.armed!.reach + ROOM })), ...ctx.lighthouseList().filter((l) => l.id === WRECKERS && !ctx.lighthouseLit(l.id)).map((l) => ({ x: l.x, z: l.z, keep: ROOM * 2 }))] : [] };
        if (n) {
          relaid = true;
          const at = layLead(w, n);
          if (at) bag.lead = { id: n.id, x: at.x, z: at.z };
          return !!at;
        }
        const s = laySpot(w, up!, her);
        if (s) {
          bag.spots[up!.id] = s;
          guard(up!, s);
        }
        return !!s;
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
        if (mapOf(id)) bag.spots[id] = { x: s.x, z: s.z, land: s.land, lie: { ...s.lie }, by: s.by.map((p) => ({ x: p.x, z: p.z })) };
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
        return n?.lies?.how === 'captain' ? take(n.id) : null;
      },
      pass(leg) {
        const most = bag.up ? (bag.spots[bag.up]?.by.length ?? 0) : 0;
        if (leg > bag.leg) bag.leg = Math.min(most, Math.floor(leg));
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
        bag.leg = 0;
        if (m !== GREAT) bag.purse = { gold: rowAt(PAY.places.treasure.gold, stageWith(ctx.s.ships)) + (bag.purse?.gold ?? 0), x, z };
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
