// Her realm past the first town (Home 18, part 2). Owner: Home. Rules only: no drawing, no chance.
//
//   settlements   her first big building (SETTLERS) on another island founds one there, once and for good: a town of its
//                 own, so the buildings on it pay in full again (./works.ts FURTHER)
//   a charter     each settlement takes one of three, free the first time, for gold after: Timber (its works make more
//                 Blocks), Trade (its buildings more gold), Harbour (cheaper, faster ships and better routes)
//   routes        a trading ship of hers between any two harbours: her landing's, a settlement's with a pier, a friendly
//                 town's. The farther apart, the more it pays, said before she is sent. A harbour takes two (three with the
//                 great market); routes from before that rule sail on. Another ship of hers with guns may sail as escort
//   great works   the dry dock, the great market, the sea fort: one at a time, four stages, each bought with gold and Blocks
//
// The raiders that come for a ship on her route are content's (src/life/lights/home/routes/route-raid.rules.ts); they tell
// `rob` here. All of it is one bag in the save, `state.content['@realm']`; a save without it reads empty and loses nothing.

import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import type { ProducerKind, ShipKind } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { stanceOf } from '../neighbours/towns';
import { SHIP_WAR } from '../fighting/tuning';
import { SHIPS } from '../sea/tuning';
import { WORKS_BAG } from './works';
import { readSite, siteColumns, type Site } from './great-sites';
import { CHARTER, FLAG_TOWN, GREAT, GREAT_STAGES, ISLAND_MOST, ROUTE, ROUTE_RAID, SETTLERS } from './tuning';

export type CharterKind = 'timber' | 'trade' | 'harbour';
export const CHARTERS: readonly CharterKind[] = ['timber', 'trade', 'harbour'];
export type GreatKind = keyof typeof GREAT;
export const GREATS: readonly GreatKind[] = ['dock', 'market', 'fort'];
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
export interface GreatState {
  kind: GreatKind;
  /** Stages built, 0 to GREAT_STAGES (then it stands and works). */
  stage: number;
  price: { gold: number; blocks: number };
  /** Another is being built: this one waits. */
  waits: boolean;
  /** Its time has come: the market post stands, a yard is grown, she has ships to guard. Begun, always. */
  offered: boolean;
  /** Where it stands, once begun (./great-sites.ts). */
  site: Site | null;
}

interface Bag {
  settled: Settlement[];
  /** The near end of each ship's route when it is not her landing's. */
  from: Record<string, string>;
  /** Until when (seconds of play) each robbed ship earns nothing. */
  robbed: Record<string, number>;
  great: Partial<Record<GreatKind, number>>;
  sites: Partial<Record<GreatKind, Site>>;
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
  const from: Bag['from'] = {}, robbed: Bag['robbed'] = {}, great: Bag['great'] = {}, sites: Bag['sites'] = {};
  for (const [k, v] of Object.entries(obj(o.from))) if (typeof v === 'string') from[k] = v;
  for (const [k, v] of Object.entries(obj(o.robbed))) if (fin(v)) robbed[k] = v;
  for (const k of GREATS) {
    const v = obj(o.great)[k];
    if (fin(v)) great[k] = Math.max(0, Math.min(GREAT_STAGES, Math.floor(v)));
    const at = readSite(obj(o.sites)[k]);
    if (at) sites[k] = at;
  }
  return { settled, from, robbed, great, sites };
}

const cents = (x: number): number => Math.round(x * 100) / 100;
/** What a route between two places pays a second, by how far apart they lie. */
export const routePay = (a: { x: number; z: number }, b: { x: number; z: number }, harbourEnd = false): number =>
  cents(Math.max(ROUTE.least, Math.min(ROUTE.most, ROUTE.base + Math.hypot(a.x - b.x, a.z - b.z) * ROUTE.per)) * (harbourEnd ? CHARTER.harbour.route : 1));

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
  /** What this route would pay (0: no such harbours). */
  pays(from: string, to: string): number;
  send(ship: number, from: string, to: string): boolean;
  /** `guard` sails with `ship` (null: nobody). */
  escort(ship: number, guard: number | null): boolean;
  /** Raiders took her cargo. */
  rob(ship: number): void;
  /** Whether a raider may come at (x, z): not where the sea fort guards. */
  open(x: number, z: number): boolean;
  greats(): GreatState[];
  /** Buys its next stage; the first is laid at `site` (the drawing's own finding), kept from then on. */
  buildGreat(kind: GreatKind, site?: Site | null): null | 'gold' | 'blocks' | 'busy' | 'done';
  /** A great work whose place was lost (an old save's, a world laid anew) is put there. */
  siteGreat(kind: GreatKind, site: Site): void;
  /** Whether a great work stands on this column of the water. */
  stands(x: number, z: number): boolean;
  /** Every column the great works stand on (x + z × size). */
  stood(size: number): number[];
  /** Goes up by one with every site laid (what is solid at sea is asked again). */
  readonly laid: number;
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

  /** The columns the great works stand on, and how many times they were laid out. */
  const under = new Set<number>();
  let laid = 0;
  const laidOut = (): void => {
    under.clear();
    for (const k of GREATS) if ((bag.great[k] ?? 0) > 0 && bag.sites[k]) for (const [x, z] of siteColumns(k, bag.sites[k]!)) under.add(x * 65536 + z);
    laid++;
  };
  laidOut();

  const nearest = (x: number, z: number): Ctx['homeTownsAt'][number] | null => {
    let best: Ctx['homeTownsAt'][number] | null = null, bd = Infinity;
    for (const t of ctx.homeTownsAt) {
      const d = (t.x - x) ** 2 + (t.z - z) ** 2;
      if (d < bd) [bd, best] = [d, t];
    }
    return best;
  };
  const charterAt = (town: string): CharterKind | null => bag.settled.find((t) => t.id === town)?.charter ?? null;
  const has = (k: GreatKind): boolean => (bag.great[k] ?? 0) >= GREAT_STAGES;
  const landing = (): { x: number; z: number } => {
    const t = ctx.homeTownsAt[0];
    return { x: s.fire.x ?? t?.x ?? 0, z: s.fire.z ?? t?.z ?? 0 };
  };
  const due = (k: GreatKind): boolean => {
    if (k === 'market') return (s.content[WORKS_BAG] as { post?: unknown } | undefined)?.post === true;
    return k === 'dock' ? ctx.yardList.some((y) => y.slip >= (y.pieces ? GREAT.dock.yard : 1)) : s.ships.length >= GREAT.fort.ships;
  };
  const onRoute = () => s.ships.filter((sh) => sh.state === 'route' && sh.route !== null && guardedBy(sh.route) === null);
  const fromOf = (ship: number): string => bag.from[ship] ?? HOME;

  function harbours(): Harbour[] {
    const most = ROUTE.slots + (has('market') ? GREAT.market.slots : 0);
    const out: Harbour[] = [{ id: HOME, kind: 'home', ...landing(), routes: 0, most }];
    for (const t of bag.settled) {
      const pier = ctx.found.find((p) => (p.kind === 'pier' || p.kind === 'quay' || p.kind === 'port') && nearest(keyX(p.anchor), keyZ(p.anchor))?.id === t.id);
      if (pier) out.push({ id: t.id, kind: 'settlement', x: keyX(pier.anchor), z: keyZ(pier.anchor), routes: 0, most });
    }
    for (const t of ctx.townList) if (stanceOf(ctx.townOf(t.id).standing) === 'friendly' || ctx.townOf(t.id).joined) out.push({ id: t.id, kind: 'town', x: t.x, z: t.z, routes: 0, most });
    for (const sh of onRoute()) for (const h of out) if (h.id === sh.route || h.id === fromOf(sh.id)) h.routes++;
    return out;
  }
  const paysOf = (list: readonly Harbour[], from: string, to: string): number => {
    const a = list.find((h) => h.id === from), b = list.find((h) => h.id === to);
    return a && b && a !== b ? routePay(a, b, charterAt(from) === 'harbour' || charterAt(to) === 'harbour') : 0;
  };
  const guardOf = (ship: number): number | null => s.ships.find((g) => g.state === 'route' && guardedBy(g.route) === ship)?.id ?? null;

  function whyNot(ship: number, from: string, to: string): ReturnType<Realm['whyNot']> {
    const sh = s.ships.find((x) => x.id === ship);
    if (!sh || sh.state !== 'idle' || !SHIPS[sh.kind].trades) return 'ship';
    if (from === to) return 'same';
    const list = harbours(), a = list.find((h) => h.id === from), b = list.find((h) => h.id === to);
    if (!a || !b) return 'harbour';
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
        pays: paysOf(list, fromOf(sh.id), sh.route!) || ROUTE.least,
        escort: guardOf(sh.id),
        robbed: Math.max(0, (bag.robbed[sh.id] ?? 0) - s.played),
      }));
    },
    whyNot,
    pays: (from, to) => paysOf(harbours(), from, to),
    send(ship, from, to) {
      if (whyNot(ship, from, to)) return false;
      // (Her landing's end is kept as every save before had it: the ship's `route` the other end.)
      if (to === HOME) [from, to] = [to, from];
      const sh = s.ships.find((x) => x.id === ship)!;
      sh.state = 'route';
      sh.route = to;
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
    open(x, z) {
      const h = landing();
      return !has('fort') || Math.hypot(x - h.x, z - h.z) > GREAT.fort.guards;
    },
    greats() {
      const on = GREATS.find((k) => (bag.great[k] ?? 0) > 0 && !has(k));
      return GREATS.map((kind) => ({ kind, stage: bag.great[kind] ?? 0, price: GREAT[kind].stage, waits: on !== undefined && on !== kind && !has(kind), offered: (bag.great[kind] ?? 0) > 0 || due(kind), site: (bag.great[kind] ?? 0) > 0 ? (bag.sites[kind] ?? null) : null }));
    },
    siteGreat(kind, site) {
      bag.sites[kind] = site;
      laidOut();
      keep();
    },
    stands: (x, z) => under.has(x * 65536 + z),
    stood: (size) => [...under].map((c) => Math.floor(c / 65536) + (c % 65536) * size),
    get laid() {
      return laid;
    },
    buildGreat(kind, site) {
      const g = realm.greats().find((x) => x.kind === kind)!;
      if (g.stage >= GREAT_STAGES) return 'done';
      if (g.waits) return 'busy';
      if (s.gold < g.price.gold) return 'gold';
      if (ctx.blocksLeft() < g.price.blocks) return 'blocks';
      s.gold -= g.price.gold;
      s.lost.blocks += g.price.blocks;
      bag.great[kind] = g.stage + 1;
      if (site && !bag.sites[kind]) bag.sites[kind] = site;
      laidOut();
      keep();
      ctx.restaff();
      ctx.emit('changed', null);
      return null;
    },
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
    shipPrice: (kind, yard) => Math.round(SHIPS[kind].price * (charterAt(nearest(keyX(yard), keyZ(yard))?.id ?? '') === 'harbour' ? CHARTER.harbour.price : 1)),
    shipMinutes: (kind, yard) =>
      SHIPS[kind].minutes * (has('dock') ? GREAT.dock.minutes : 1) * (yard !== null && charterAt(nearest(keyX(yard), keyZ(yard))?.id ?? '') === 'harbour' ? CHARTER.harbour.minutes : 1),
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
