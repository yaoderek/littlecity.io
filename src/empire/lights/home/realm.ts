// Her realm past the first town (Home 18, part 2). Owner: Home. Rules only: no drawing, no chance.
//
//   settlements   her first big building (SETTLERS) on another island founds one there, once and for good: a town of its
//                 own, so the buildings on it pay in full again (./works.ts FURTHER)
//   a charter     each settlement takes one of three, free the first time, for gold after: Timber (its works make more
//                 Blocks), Trade (its buildings more gold), Harbour (cheaper, faster ships and better routes)
//   routes        a ship of hers between any two harbours: her landing's, a settlement's with a pier, a town's she has met
//                 that is not wary; one end always hers (landing or settlement). The bigger the ship, the more it pays (Home 38). The farther apart, the more it pays, said before she is sent. A harbour takes two (one more with each
//                 great market); routes from before that rule sail on. Another ship of hers with guns may sail as escort
//   her harbour   the market post, the great market, the dry dock, the sea fort: pieces on the build bar, as many as she likes
//                 (Home 30); what stands is read from the world, and each one more does as much again (`count`)
//
// The raiders that come for a ship on her route are content's (src/life/lights/home/routes/route-raid.rules.ts); they tell
// `rob` here. All of it is one bag in the save, `state.content['@realm']`; a save without it reads empty and loses nothing.

import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import type { ProducerKind, ShipKind } from '../../lights-api';
import { hasPlans } from '../sea/items';
import { isEarner, isPlanned, wholeCells, type EarnerKind, type HarbourKind } from '@/core/whole';
import { cellsOfKind } from '@/world/standing';
import type { Ctx } from '../shared/context';
import { isWorlds } from '../shared/own';
import { stanceOf } from '../neighbours/towns';
import { SHIP_WAR } from '../fighting/tuning';
import { SHIPS } from '../sea/tuning';
import { isUnlocked } from '../sea/unlocks';
import { CHARTER, EARNERS, FLAG_TOWN, GREAT, ISLAND_MOST, ROUTE, ROUTE_RAID, SETTLERS } from './tuning';

export type CharterKind = 'timber' | 'trade' | 'harbour';
export const CHARTERS: readonly CharterKind[] = ['timber', 'trade', 'harbour'];
/** Her landing's harbour. */
export const HOME = 'home';
/** A guard's `route` in the save: the ship she sails with. */
const GUARD = 'guard@';
export const guardedBy = (route: string | null): number | null => (route?.startsWith(GUARD) ? Number(route.slice(GUARD.length)) : null);

/** Her settlements' names, in the order they are founded (none is a world town's: src/world/big/towns.ts). */
const NAMES = ['Sandwick', 'Larkmouth', 'Thornby', 'Eastmere', 'Gullhaven', 'Windlow', 'Ferncove', 'Ashwater', 'Merriport', 'Coldbay'] as const;
export const settlementName = (list: readonly { id: string }[], id: string): string => {
  const i = Math.max(0, list.findIndex((t) => t.id === id)), n = Math.floor(i / NAMES.length);
  return NAMES[i % NAMES.length]! + (n ? ` ${n + 1}` : '');
};

export interface Settlement {
  id: string;
  x: number;
  z: number;
  charter: CharterKind | null;
}
export interface Harbour {
  id: string;
  kind: 'home' | 'settlement' | 'town';
  x: number;
  z: number;
  /** Routes with an end here now, and how many it takes. */
  routes: number;
  most: number;
}
export interface TradeRoute {
  ship: number;
  from: string;
  to: string;
  /** Gold a second while she is not robbed. */
  pays: number;
  escort: number | null;
  /** Seconds of play until she sails again after a robbery; 0: sailing. */
  robbed: number;
}
interface Bag {
  settled: Settlement[];
  /** The near end of each ship's route when it is not her landing's. */
  from: Record<string, string>;
  /** Until when (seconds of play) each robbed ship earns nothing. */
  robbed: Record<string, number>;
}

export const REALM_BAG = '@realm';
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});
const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** The bag from a save; anything broken is left out. */
export function readRealm(saved: unknown): Bag {
  const o = obj(saved);
  const settled: Settlement[] = [];
  for (const v of Array.isArray(o.settled) ? o.settled : []) {
    const t = obj(v);
    if (typeof t.id === 'string' && fin(t.x) && fin(t.z) && !settled.some((q) => q.id === t.id)) settled.push({ id: t.id, x: t.x, z: t.z, charter: CHARTERS.includes(t.charter as CharterKind) ? (t.charter as CharterKind) : null });
  }
  const from: Bag['from'] = {}, robbed: Bag['robbed'] = {};
  for (const [k, v] of Object.entries(obj(o.from))) if (typeof v === 'string') from[k] = v;
  for (const [k, v] of Object.entries(obj(o.robbed))) if (fin(v)) robbed[k] = v;
  return { settled, from, robbed };
}

const cents = (x: number): number => Math.round(x * 100) / 100;
/** What a route between two places pays a second, by how far apart they lie and the ship that sails it. */
export const routePay = (a: { x: number; z: number }, b: { x: number; z: number }, harbourEnd = false, ship: ShipKind = 'cog'): number =>
  cents(Math.max(ROUTE.least, Math.min(ROUTE.most, ROUTE.base + Math.hypot(a.x - b.x, a.z - b.z) * ROUTE.per)) * (harbourEnd ? CHARTER.harbour.route : 1) * (ROUTE.by[ship] ?? 1));

/** Whether two columns stand on one island: the land from `a` looked over (4 ways) until `b`, or `most` columns. */
export function sameIsland(land: (x: number, z: number) => boolean, a: { x: number; z: number }, b: { x: number; z: number }, most = ISLAND_MOST): boolean {
  const seen = new Set<string>([`${a.x},${a.z}`]), q: [number, number][] = [[a.x, a.z]];
  for (let i = 0; i < q.length; i++) {
    const [x, z] = q[i]!;
    if (Math.abs(x - b.x) + Math.abs(z - b.z) <= 1) return true;
    if (q.length > most) return true; // too big to tell: taken as her own, so nothing is founded by mistake
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const k = `${x + dx},${z + dz}`;
      if (seen.has(k) || !land(x + dx, z + dz)) continue;
      seen.add(k);
      q.push([x + dx, z + dz]);
    }
  }
  return false;
}

export interface Realm {
  settlements(): readonly Settlement[];
  /** Founds what her new buildings found, before the towns are reckoned (shared/look.ts). */
  found(landing: { x: number; z: number }): void;
  charterAt(town: string): CharterKind | null;
  /** What a building there pays or makes, times this. */
  share(kind: ProducerKind, town: string): number;
  harbours(): Harbour[];
  routes(): TradeRoute[];
  /** Why a ship may not take this route now, or null. */
  whyNot(ship: number, from: string, to: string): null | 'ship' | 'harbour' | 'full' | 'same';
  /** What this route would pay this ship (0: no such harbours). */
  pays(from: string, to: string, ship: number): number;
  /** Every pair of harbours she may be sent between now, the best paid first, the nearer of two that pay the same. */
  ways(ship: number): { from: string; to: string; pays: number }[];
  send(ship: number, from: string, to: string): boolean;
  /** `guard` sails with `ship` (null: nobody). */
  escort(ship: number, guard: number | null): boolean;
  /** Raiders took her cargo. */
  rob(ship: number): void;
  /** Whether a raider may come at (x, z): not near a sea fort of hers. */
  open(x: number, z: number): boolean;
  /** (Home 30) How many of a kind of hers stand sound, and the middle of each. */
  count(kind: HarbourKind): number;
  standing(kind: HarbourKind): readonly { x: number; z: number }[];
  /** There is a use for it: a pier or a yard for the market post and the fish market, the next class of ship for each that earns more (EARNERS), the post for the great market, a grown yard, ships to guard. */
  due(kind: HarbourKind | EarnerKind): boolean;
  setCharter(town: string, kind: CharterKind): null | 'gold' | 'same' | 'none';
  shipPrice(kind: ShipKind, yard: CellKey): number;
  shipMinutes(kind: ShipKind, yard: CellKey | null): number;
  /** Each tick: true when a robbed ship sails again. */
  tick(): boolean;
}

export function installRealm(ctx: Ctx): Realm {
  const s = ctx.s;
  const bag = readRealm(s.content[REALM_BAG]);
  const keep = (): void => void (s.content[REALM_BAG] = bag);
  /** Buildings looked at already and found to stand on her own island (by their anchor), while the land is the same. */
  let looked = new Set<CellKey>(), ofGround: unknown = null;

  /** What stands, by kind, while the world's blocks of that kind are the same. */
  const stood = new Map<HarbourKind, { of: unknown; list: { x: number; z: number }[] }>();
  const standing = (kind: HarbourKind): readonly { x: number; z: number }[] => {
    if (!ctx.world) return [];
    const cells = cellsOfKind(ctx.world, kind), was = stood.get(kind);
    if (was?.of === cells) return was.list;
    const list: { x: number; z: number }[] = [];
    for (const c of cells) {
      const b = ctx.world.blocks.get(c)!;
      if (b.color !== 0 || isWorlds(b.seq, s)) continue;
      const all = wholeCells(kind, c, b.rot);
      if (!all?.every((k) => ctx.world!.blocks.get(k)?.kind === kind && !ctx.world!.blocks.get(k)!.ruin)) continue;
      const end = all[all.length - 1]!;
      list.push({ x: (keyX(c) + keyX(end) + 1) / 2, z: (keyZ(c) + keyZ(end) + 1) / 2 });
    }
    stood.set(kind, { of: cells, list });
    return list;
  };
  const count = (kind: HarbourKind): number => standing(kind).length;

  const nearest = (x: number, z: number): Ctx['homeTownsAt'][number] | null => {
    let best: Ctx['homeTownsAt'][number] | null = null, bd = Infinity;
    for (const t of ctx.homeTownsAt) {
      const d = (t.x - x) ** 2 + (t.z - z) ** 2;
      if (d < bd) [bd, best] = [d, t];
    }
    return best;
  };
  const charterAt = (town: string): CharterKind | null => bag.settled.find((t) => t.id === town)?.charter ?? null;
  const landing = (): { x: number; z: number } => {
    const t = ctx.homeTownsAt[0];
    return { x: s.fire.x ?? t?.x ?? 0, z: s.fire.z ?? t?.z ?? 0 };
  };
  const due = (k: HarbourKind | EarnerKind): boolean => {
    // (What she has, or once bought, stays on the bar.)
    if ((isEarner(k) ? ctx.found.some((p) => p.kind === k) : count(k) > 0) || (s.bought.specials[k] ?? 0) > 0 || (s.owned[k] ?? 0) > 0) return true;
    if (k === 'marketpost') return s.chapter >= 2 && (ctx.yardList.length > 0 || ctx.found.some((p) => p.kind === 'pier' || p.kind === 'quay'));
    // (Home 38) Each that earns comes with the next class of ship, and stays: a kind once unlocked is hers for good.
    if (k === 'fishmarket') return ctx.yardList.length > 0 || ctx.found.some((p) => p.kind === 'pier' || p.kind === 'quay');
    if (k === 'countinghouse') return s.launchedEver;
    if (isEarner(k) && isPlanned(k)) return hasPlans(s.content, k);
    if (isEarner(k)) return isUnlocked(s, EARNERS[k]);
    if (k === 'greatmarket') return count('marketpost') > 0;
    return k === 'drydock' ? ctx.yardList.length + ctx.boatyards.length > 0 && s.ships.length >= GREAT.drydock.ships : s.ships.length >= GREAT.seafort.ships;
  };
  const onRoute = () => s.ships.filter((sh) => sh.state === 'route' && sh.route !== null && guardedBy(sh.route) === null);
  const fromOf = (ship: number): string => bag.from[ship] ?? HOME;

  /** (Home 38) Any town she has met trades with her, but a wary one; a friend or one of hers always. */
  const tradesWith = (id: string): boolean => {
    const t = ctx.townOf(id), at = stanceOf(t.standing);
    return t.joined || at === 'friendly' || (t.met && at !== 'wary');
  };
  function harbours(): Harbour[] {
    const most = ROUTE.slots + count('greatmarket') * GREAT.greatmarket.slots;
    const out: Harbour[] = [{ id: HOME, kind: 'home', ...landing(), routes: 0, most }];
    for (const t of bag.settled) {
      const pier = ctx.found.find((p) => (p.kind === 'pier' || p.kind === 'quay' || p.kind === 'port') && nearest(keyX(p.anchor), keyZ(p.anchor))?.id === t.id);
      if (pier) out.push({ id: t.id, kind: 'settlement', x: keyX(pier.anchor), z: keyZ(pier.anchor), routes: 0, most });
    }
    for (const t of ctx.townList) if (tradesWith(t.id)) out.push({ id: t.id, kind: 'town', x: t.x, z: t.z, routes: 0, most });
    for (const sh of onRoute()) for (const h of out) if (h.id === sh.route || h.id === fromOf(sh.id)) h.routes++;
    return out;
  }
  const paysOf = (list: readonly Harbour[], from: string, to: string, kind: ShipKind): number => {
    const a = list.find((h) => h.id === from), b = list.find((h) => h.id === to);
    return a && b && a !== b ? routePay(a, b, charterAt(from) === 'harbour' || charterAt(to) === 'harbour', kind) : 0;
  };
  const guardOf = (ship: number): number | null => s.ships.find((g) => g.state === 'route' && guardedBy(g.route) === ship)?.id ?? null;

  function whyNot(ship: number, from: string, to: string, list = harbours()): ReturnType<Realm['whyNot']> {
    const sh = s.ships.find((x) => x.id === ship);
    if (!sh || sh.state !== 'idle' || !SHIPS[sh.kind].trades) return 'ship';
    if (from === to) return 'same';
    const a = list.find((h) => h.id === from), b = list.find((h) => h.id === to);
    if (!a || !b || (a.kind === 'town' && b.kind === 'town')) return 'harbour';
    // (One ship between the same two harbours: another would only follow in her wake.)
    if (a.routes >= a.most || b.routes >= b.most || onRoute().some((x) => (x.route === to && fromOf(x.id) === from) || (x.route === from && fromOf(x.id) === to))) return 'full';
    return null;
  }

  const realm: Realm = {
    settlements: () => bag.settled,
    found(at) {
      if (!ctx.ground && !ctx.isWater) return;
      if (ofGround !== ctx.ground) [looked, ofGround] = [new Set(), ctx.ground];
      const land = (x: number, z: number): boolean => (ctx.ground ? ctx.ground(x, z) > 0 : !ctx.isWater!(x, z));
      const towns = [at, ...bag.settled, ...ctx.townList.filter((t) => ctx.townOf(t.id).joined)];
      for (const p of ctx.found) {
        if (!(SETTLERS as readonly string[]).includes(p.kind) || looked.has(p.anchor)) continue;
        const x = keyX(p.anchor), z = keyZ(p.anchor);
        if (towns.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 <= FLAG_TOWN.apart ** 2)) continue;
        if (sameIsland(land, { x, z }, at)) {
          looked.add(p.anchor);
          continue;
        }
        const t: Settlement = { id: `isle@${key(x, 0, z)}`, x, z, charter: null };
        bag.settled.push(t);
        towns.push(t);
        keep();
      }
    },
    charterAt,
    share(kind, town) {
      const c = charterAt(town);
      const makesBlocks = kind === 'sawpit' || kind === 'quarry' || kind === 'brickworks' || kind === 'factory';
      return makesBlocks ? (c === 'timber' ? CHARTER.timber : 1) : c === 'trade' ? CHARTER.trade : 1;
    },
    harbours,
    routes() {
      const list = harbours();
      return onRoute().map((sh) => ({
        ship: sh.id,
        from: fromOf(sh.id),
        to: sh.route!,
        // (An end she can no longer reach, a pier taken up: what every route paid before, never nothing.)
        pays: paysOf(list, fromOf(sh.id), sh.route!, sh.kind) || ROUTE.least * (ROUTE.by[sh.kind] ?? 1),
        escort: guardOf(sh.id),
        robbed: Math.max(0, (bag.robbed[sh.id] ?? 0) - s.played),
      }));
    },
    whyNot: (ship, from, to) => whyNot(ship, from, to),
    ways(ship) {
      const list = harbours(), kind = s.ships.find((x) => x.id === ship)?.kind ?? 'cog', out: { from: string; to: string; pays: number; far: number }[] = [];
      list.forEach((a, i) => {
        for (const b of list.slice(i + 1)) if (whyNot(ship, a.id, b.id, list) === null) out.push({ from: a.id, to: b.id, pays: paysOf(list, a.id, b.id, kind), far: Math.hypot(a.x - b.x, a.z - b.z) });
      });
      return out.sort((a, b) => b.pays - a.pays || a.far - b.far).map(({ from, to, pays }) => ({ from, to, pays }));
    },
    pays: (from, to, ship) => paysOf(harbours(), from, to, s.ships.find((x) => x.id === ship)?.kind ?? 'cog'),
    send(ship, from, to) {
      if (whyNot(ship, from, to)) return false;
      // (Her landing's end is kept as every save before had it: the ship's `route` the other end.)
      if (to === HOME) [from, to] = [to, from];
      const sh = s.ships.find((x) => x.id === ship)!;
      sh.state = 'route';
      sh.route = to;
      sh.inFleet = false; // (she trades: her fleet sails without her)
      if (from === HOME) delete bag.from[ship];
      else bag.from[ship] = from;
      delete bag.robbed[ship];
      keep();
      ctx.restaff();
      ctx.emit('changed', null);
      return true;
    },
    escort(ship, guard) {
      const old = guardOf(ship);
      const g = guard === null ? null : s.ships.find((x) => x.id === guard);
      if (guard !== null && (!g || g.id === ship || g.state !== 'idle' || SHIP_WAR.guns[g.kind] === 0 || !onRoute().some((x) => x.id === ship))) return false;
      for (const x of s.ships) if (x.id === old) [x.state, x.route] = ['idle', null];
      if (g) [g.state, g.route, g.inFleet] = ['route', `${GUARD}${ship}`, false];
      ctx.restaff();
      ctx.emit('changed', null);
      return true;
    },
    rob(ship) {
      if (!onRoute().some((x) => x.id === ship)) return;
      bag.robbed[ship] = s.played + ROUTE_RAID.robbed;
      keep();
      ctx.restaff();
      ctx.emit('changed', null);
    },
    open: (x, z) => !standing('seafort').some((f) => Math.hypot(x - f.x, z - f.z) <= GREAT.seafort.guards),
    count,
    standing,
    due,
    setCharter(town, kind) {
      const t = bag.settled.find((x) => x.id === town);
      if (!t || !CHARTERS.includes(kind)) return 'none';
      if (t.charter === kind) return 'same';
      const price = t.charter === null ? 0 : CHARTER.change;
      if (s.gold < price) return 'gold';
      s.gold -= price;
      t.charter = kind;
      keep();
      ctx.restaff();
      ctx.emit('changed', null);
      return null;
    },
    shipPrice: (kind, yard) => Math.round(SHIPS[kind].build * (charterAt(nearest(keyX(yard), keyZ(yard))?.id ?? '') === 'harbour' ? CHARTER.harbour.price : 1)),
    shipMinutes: (kind, yard) =>
      (SHIPS[kind].minutes / (1 + count('drydock'))) * (yard !== null && charterAt(nearest(keyX(yard), keyZ(yard))?.id ?? '') === 'harbour' ? CHARTER.harbour.minutes : 1),
    tick() {
      let changed = false;
      // A guard whose ship no longer sails (sunk, called home, taken to the helm) is idle again; so is what was kept of ships gone.
      const sailing = new Set(onRoute().map((x) => x.id));
      for (const g of s.ships) {
        const of = guardedBy(g.route);
        if (g.state !== 'route' || of === null || sailing.has(of)) continue;
        [g.state, g.route] = ['idle', null];
        changed = true;
      }
      for (const k of Object.keys(bag.from)) if (!sailing.has(Number(k))) delete bag.from[k];
      for (const [k, until] of Object.entries(bag.robbed))
        if (until <= s.played || !sailing.has(Number(k))) {
          delete bag.robbed[k];
          changed = true;
        }
      if (changed) ctx.restaff();
      return changed;
    },
  };
  return realm;
}
