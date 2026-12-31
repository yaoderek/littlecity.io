// Her realm past the first town (Home 18, part 2). Owner: Home. Rules only: no drawing, no chance.
//
//   settlements   her first big building (SETTLERS) on another island founds one there, once and for good: a town of its
//                 own, so the buildings on it pay in full again (./works.ts FURTHER)
//   routes        a ship of hers between any two harbours: her landing's, a settlement's with a pier, a town's she has met
//                 that is not wary; one end always hers (landing or settlement). The bigger the ship, the more it pays (Home 38). The
//                 farther apart, the more it pays, said before she is sent. A harbour takes two (one more with each
//                 great market); routes from before that rule sail on. Nothing on the sea troubles her on her way (Home 45: the raiders that robbed traders, and the escorts against them, are gone)
//   containers    (Home 46) a container ship is built in a dry dock (`layDown`) and has no route between harbours: she works from a
//                 container port (kind `greatmarket`), two to a port, by herself as soon as there is room, unless she was called
//                 home. A trip is paid whole as it is unloaded: how far along it she is, is the gold made of it (`made` in the
//                 save over GREAT.greatmarket.pays), so the drawing and the pay are one. Below 0 she waits her turn at the quay
//   her harbour   the market post, the great market, the dry dock, the sea fort: pieces on the build bar, as many as she likes
//                 (Home 30); what stands is read from the world, and each one more does as much again (`count`)
//
// All of it is one bag in the save, `state.content['@realm']`; a save without it reads empty and loses nothing. (Home 45) A save
// with settlement charters or an escort in it opens without them: OLD_CHARTER gold for each charter, the escort idle again.

import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import type { ShipKind } from '../../lights-api';
import { inDryDock } from '../sea/boats';
import { hasPlans } from '../sea/items';
import { isEarner, isPlanned, wholeCells, type EarnerKind, type HarbourKind } from '@/core/whole';
import { cellsOfKind } from '@/world/standing';
import { atHelmOf } from '../fighting/foes';
import type { Ctx } from '../shared/context';
import { isWorlds } from '../shared/own';
import { stanceOf } from '../neighbours/towns';
import { shipBlocks, SHIPS } from '../sea/tuning';
import { isUnlocked } from '../sea/unlocks';
import { EARNERS, FLAG_TOWN, GREAT, ISLAND_MOST, OLD_CHARTER, ROUTE, SETTLERS } from './tuning';

/** Her landing's harbour. */
export const HOME = 'home';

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
  /** Gold a second. */
  pays: number;
}
interface Bag {
  settled: Settlement[];
  /** The near end of each ship's route when it is not her landing's. */
  from: Record<string, string>;
  /** A ship of hers has traded, called home since or not. */
  traded: boolean;
  /** (Home 46) Routes more at every harbour, from the great markets that stood before they were container ports; null: not counted yet. */
  extra: number | null;
  /** (Home 46) Container ships she called home: they stay till she sends them. */
  stay: number[];
}

/** (Home 46) The key of a dry dock as a ship's yard, and of a container port as her route; where a container ship sails to. */
export const DOCK_KEY = 'drydock@';
export const PORT_KEY = 'port@';
export const FAR = 'far';
const cellIn = (k: string | null | undefined, of: string): CellKey | null => (k?.startsWith(of) && Number.isFinite(Number(k.slice(of.length))) ? (Number(k.slice(of.length)) as CellKey) : null);
/** The dry dock a ship was built in; the port a container ship works from. */
export const dockOf = (yard: string): CellKey | null => cellIn(yard, DOCK_KEY);
export const portOf = (route: string | null): CellKey | null => cellIn(route, PORT_KEY);
/** The part of a trip two ships of one port keep between them, so that one is out while the other lies at the quay. */
const APART = 0.4;

/** What a dry dock's card shows. */
export interface DockOffer {
  price: number;
  blocks: number;
  minutes: number;
  /** The container ship being built in it, or null. */
  building: number | null;
  /** A port has room for one more, those being built and idle counted. */
  port: boolean;
  can: boolean;
}

export const REALM_BAG = '@realm';
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});
const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** The gold for the charters in a save from before Home 45 (nothing in it says which were changed for gold, so each counts). */
export const oldCharters = (saved: unknown): number =>
  OLD_CHARTER * (Array.isArray(obj(saved).settled) ? (obj(saved).settled as unknown[]).filter((t) => typeof obj(t).charter === 'string').length : 0);

/** The bag from a save; anything broken is left out. */
export function readRealm(saved: unknown): Bag {
  const o = obj(saved);
  const settled: Settlement[] = [];
  for (const v of Array.isArray(o.settled) ? o.settled : []) {
    const t = obj(v);
    if (typeof t.id === 'string' && fin(t.x) && fin(t.z) && !settled.some((q) => q.id === t.id)) settled.push({ id: t.id, x: t.x, z: t.z });
  }
  const from: Bag['from'] = {};
  for (const [k, v] of Object.entries(obj(o.from))) if (typeof v === 'string') from[k] = v;
  const stay = Array.isArray(o.stay) ? o.stay.filter(fin) : [];
  return { settled, from, traded: o.traded === true, extra: fin(o.extra) && o.extra >= 0 ? o.extra : null, stay };
}

const cents = (x: number): number => Math.round(x * 100) / 100;
/** What a route between two places pays a second, by how far apart they lie and the ship that sails it. */
export const routePay = (a: { x: number; z: number }, b: { x: number; z: number }, ship: ShipKind = 'cog'): number =>
  cents(Math.max(ROUTE.least, Math.min(ROUTE.most, ROUTE.base + Math.hypot(a.x - b.x, a.z - b.z) * ROUTE.per)) * (ROUTE.by[ship] ?? 1));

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
  harbours(): Harbour[];
  routes(): TradeRoute[];
  /** Why a ship may not take this route now, or null. */
  whyNot(ship: number, from: string, to: string): null | 'ship' | 'harbour' | 'full' | 'same';
  /** (Home 46) What the dry dock with its first square here offers; null: none stands there. */
  dock(first: CellKey): DockOffer | null;
  /** Lays a container ship down in it. */
  layDown(first: CellKey): boolean;
  /** The square a port's gold comes ashore at: the middle of its quay. */
  quayOf(first: CellKey): CellKey;
  /** Each container port that stands (its first square), and the container ships that work from it. */
  ports(): { first: CellKey; ships: number[] }[];
  /** How far along her trip a container ship is, 0 to 1 (0 and 1: her load is ashore); below 0: she waits her turn. Null: she works from no port. */
  trip(ship: number): number | null;
  /** A ship of hers has traded, called home since or not. */
  readonly traded: boolean;
  /** What this route would pay this ship (0: no such harbours). */
  pays(from: string, to: string, ship: number): number;
  /** Every pair of harbours she may be sent between now, the best paid first, the nearer of two that pay the same. */
  ways(ship: number): { from: string; to: string; pays: number }[];
  send(ship: number, from: string, to: string): boolean;
  /** (Home 30) How many of a kind of hers stand sound, and the middle of each. */
  count(kind: HarbourKind): number;
  standing(kind: HarbourKind): readonly { x: number; z: number; first: CellKey }[];
  /** There is a use for it: a pier or a yard for the market post and the fish market, the next class of ship for each that earns more (EARNERS), the post for the great market, a grown yard, ships to guard. */
  due(kind: HarbourKind | EarnerKind): boolean;
  shipPrice(kind: ShipKind): number;
  shipMinutes(kind: ShipKind): number;
  /** A ship is called home from her route: a container ship is paid for the part of the trip she has made, and stays. */
  calledHome(ship: number): void;
  /** Each tick: what was kept of ships gone is let go; container ships with nothing to do go to work. */
  tick(): void;
}

export function installRealm(ctx: Ctx): Realm {
  const s = ctx.s;
  const bag = readRealm(s.content[REALM_BAG]);
  s.gold += oldCharters(s.content[REALM_BAG]);
  const keep = (): void => void (s.content[REALM_BAG] = bag);
  if (s.content[REALM_BAG] !== undefined) keep();
  /** Buildings looked at already and found to stand on her own island (by their anchor), while the land is the same. */
  let looked = new Set<CellKey>(), ofGround: unknown = null;

  /** What stands, by kind, while the world's blocks of that kind are the same. */
  /** `out`: the middle square of its side out to sea. */
  type Stands = { x: number; z: number; first: CellKey; out: CellKey };
  const stood = new Map<HarbourKind, { of: unknown; list: Stands[] }>();
  const standing = (kind: HarbourKind): readonly Stands[] => {
    if (!ctx.world) return [];
    const cells = cellsOfKind(ctx.world, kind), was = stood.get(kind);
    if (was?.of === cells) return was.list;
    const list: Stands[] = [];
    for (const c of cells) {
      const b = ctx.world.blocks.get(c)!;
      if (b.color !== 0 || isWorlds(b.seq, s)) continue;
      const all = wholeCells(kind, c, b.rot);
      if (!all?.every((k) => ctx.world!.blocks.get(k)?.kind === kind && !ctx.world!.blocks.get(k)!.ruin)) continue;
      const end = all[all.length - 1]!;
      list.push({ first: c, out: all[all.length - 4] ?? c, x: (keyX(c) + keyX(end) + 1) / 2, z: (keyZ(c) + keyZ(end) + 1) / 2 });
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
    if (k === 'greatmarket') return count('marketpost') > 0 || count('drydock') > 0 || s.ships.some((sh) => inDryDock(sh.kind));
    return k === 'drydock' ? ctx.yardList.length + ctx.boatyards.length > 0 && s.ships.length >= GREAT.drydock.ships : s.ships.length >= GREAT.seafort.ships;
  };
  const onRoute = () => s.ships.filter((sh) => sh.state === 'route' && sh.route !== null && portOf(sh.route) === null);
  const fromOf = (ship: number): string => bag.from[ship] ?? HOME;

  /** (Home 38) Any town she has met trades with her, but a wary one; a friend or one of hers always. */
  const tradesWith = (id: string): boolean => {
    const t = ctx.townOf(id), at = stanceOf(t.standing);
    return t.joined || at === 'friendly' || (t.met && at !== 'wary');
  };
  function harbours(): Harbour[] {
    const most = ROUTE.slots + (bag.extra ?? 0) * GREAT.greatmarket.slots;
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
    return a && b && a !== b ? routePay(a, b, kind) : 0;
  };

  function whyNot(ship: number, from: string, to: string, list = harbours()): ReturnType<Realm['whyNot']> {
    const sh = s.ships.find((x) => x.id === ship);
    if (!sh || sh.state !== 'idle' || !SHIPS[sh.kind].trades) return 'ship';
    if (from === to) return 'same';
    if (inDryDock(sh.kind)) return portOf(from) === null || to !== FAR ? 'harbour' : roomAt(portOf(from)!) ? null : 'full';
    const a = list.find((h) => h.id === from), b = list.find((h) => h.id === to);
    if (!a || !b || (a.kind === 'town' && b.kind === 'town')) return 'harbour';
    // (One ship between the same two harbours: another would only follow in her wake.)
    if (a.routes >= a.most || b.routes >= b.most || onRoute().some((x) => (x.route === to && fromOf(x.id) === from) || (x.route === from && fromOf(x.id) === to))) return 'full';
    return null;
  }

  // ── (Home 46) container ships ──
  const { ships: EACH, trip: TRIP, pays: LOAD } = GREAT.greatmarket;
  const perSecond = LOAD / TRIP;
  const atPort = (first: CellKey): number[] => s.ships.filter((sh) => sh.state === 'route' && portOf(sh.route) === first).map((sh) => sh.id);
  const roomAt = (first: CellKey): boolean => standing('greatmarket').some((p) => p.first === first) && atPort(first).length < EACH;
  /** She is at this ship's helm, or left it lying out at sea (the fleet's own record of it): it is not sent off by itself. */
  const inHand = (ship: number): boolean => {
    if (atHelmOf(ctx)?.craft?.ship === ship) return true;
    const o = (s.content.fleet as { out?: Record<string, { moored?: boolean }> } | undefined)?.out?.[`freighter-${ship}`];
    return !!o && o.moored !== true;
  };
  /** The port with room she would go to: the emptiest, of two alike the older. */
  const freePort = (): CellKey | null => {
    let best: CellKey | null = null, least: number = EACH;
    for (const p of standing('greatmarket')) {
      const n = atPort(p.first).length;
      if (n < least) [best, least] = [p.first, n];
    }
    return best;
  };
  const quayOf = (first: CellKey): CellKey => standing('greatmarket').find((p) => p.first === first)?.out ?? first;
  const madeKey = (ship: number): string => `ship@${ship}`;
  /** Puts her to work from a port, her trip begun so that she and its other ship are never at the quay together. */
  function work(ship: number, first: CellKey): void {
    const sh = s.ships.find((x) => x.id === ship)!, [other] = atPort(first);
    let wait = 0;
    if (other !== undefined) {
      const at = ((((s.made[madeKey(other)] ?? 0) / LOAD) % 1) + 1) % 1;
      // (`gap`: how far behind the other she would be, 0 to 1.)
      const fine = (w: number): boolean => { const gap = (at + w) % 1; return gap >= APART && gap <= 1 - APART; };
      while (!fine(wait) && wait < 1) wait += 0.01;
    }
    s.made[madeKey(ship)] = wait > 0 ? -wait * LOAD : 0;
    [sh.state, sh.route, sh.inFleet] = ['route', PORT_KEY + first, false];
    bag.stay = bag.stay.filter((x) => x !== ship);
    keep();
    ctx.restaff();
    ctx.emit('changed', null);
  }
  /** Her port is gone or broken: idle till one has room (nothing she made is lost: calledHome pays it). */
  function lay(sh: (typeof s.ships)[number]): void {
    paidOff(sh.id, portOf(sh.route)!);
    [sh.state, sh.route] = ['idle', null];
    ctx.restaff();
    ctx.emit('changed', null);
  }
  function paidOff(ship: number, at: CellKey): void {
    const gold = Math.floor(s.made[madeKey(ship)] ?? 0);
    delete s.made[madeKey(ship)];
    if (gold > 0) ctx.pay(gold, quayOf(at), 'deal');
  }
  const dock = (first: CellKey): DockOffer | null => {
    if (!standing('drydock').some((d) => d.first === first)) return null;
    const { build: price, minutes } = SHIPS.freighter, blocks = shipBlocks('freighter');
    const on = s.ships.find((sh) => sh.state === 'building' && sh.yard === DOCK_KEY + first), all = s.ships.filter((sh) => inDryDock(sh.kind)).length;
    return { price, blocks, minutes, building: on?.id ?? null, port: all < count('greatmarket') * EACH, can: !on && s.gold >= price && ctx.blocksLeft() >= blocks };
  };

  const realm: Realm = {
    dock,
    layDown(first) {
      const o = dock(first);
      if (!o?.can) return false;
      s.gold -= o.price;
      s.lost.blocks += o.blocks; // spent outside the world, as every ship's are
      s.ships.push({ id: s.nextShip++, kind: 'freighter', state: 'building', startedAt: s.now, yard: DOCK_KEY + first, route: null });
      ctx.emit('changed', null);
      return true;
    },
    quayOf,
    ports: () => standing('greatmarket').map((p) => ({ first: p.first, ships: atPort(p.first) })),
    trip(ship) {
      const sh = s.ships.find((x) => x.id === ship);
      return sh?.state === 'route' && portOf(sh.route) !== null ? (s.made[madeKey(ship)] ?? 0) / LOAD : null;
    },
    calledHome(ship) {
      const at = portOf(s.ships.find((x) => x.id === ship)?.route ?? null);
      if (at === null) return;
      paidOff(ship, at);
      bag.stay.push(ship);
      keep();
    },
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
        const t: Settlement = { id: `isle@${key(x, 0, z)}`, x, z };
        bag.settled.push(t);
        towns.push(t);
        keep();
      }
    },
    harbours,
    routes() {
      const list = harbours();
      const ports = s.ships.filter((sh) => sh.state === 'route' && portOf(sh.route) !== null).map((sh) => ({ ship: sh.id, from: sh.route!, to: FAR, pays: perSecond }));
      return [...ports, ...onRoute().map((sh) => ({
        ship: sh.id,
        from: fromOf(sh.id),
        to: sh.route!,
        // (An end she can no longer reach, a pier taken up: what every route paid before, never nothing.)
        pays: paysOf(list, fromOf(sh.id), sh.route!, sh.kind) || ROUTE.least * (ROUTE.by[sh.kind] ?? 1),
      }))];
    },
    get traded() {
      return bag.traded || onRoute().length > 0;
    },
    whyNot: (ship, from, to) => whyNot(ship, from, to),
    ways(ship) {
      const kind = s.ships.find((x) => x.id === ship)?.kind ?? 'cog';
      if (inDryDock(kind)) {
        const p = s.ships.find((x) => x.id === ship)!.state === 'idle' ? freePort() : null;
        return p === null ? [] : [{ from: PORT_KEY + p, to: FAR, pays: perSecond }];
      }
      const list = harbours(), out: { from: string; to: string; pays: number; far: number }[] = [];
      list.forEach((a, i) => {
        for (const b of list.slice(i + 1)) if (whyNot(ship, a.id, b.id, list) === null) out.push({ from: a.id, to: b.id, pays: paysOf(list, a.id, b.id, kind), far: Math.hypot(a.x - b.x, a.z - b.z) });
      });
      return out.sort((a, b) => b.pays - a.pays || a.far - b.far).map(({ from, to, pays }) => ({ from, to, pays }));
    },
    pays: (from, to, ship) => paysOf(harbours(), from, to, s.ships.find((x) => x.id === ship)?.kind ?? 'cog'),
    send(ship, from, to) {
      if (whyNot(ship, from, to)) return false;
      const port = portOf(from);
      if (port !== null) return work(ship, port), true;
      // (Her landing's end is kept as every save before had it: the ship's `route` the other end.)
      if (to === HOME) [from, to] = [to, from];
      const sh = s.ships.find((x) => x.id === ship)!;
      sh.state = 'route';
      sh.route = to;
      sh.inFleet = false; // (she trades: her fleet sails without her)
      if (from === HOME) delete bag.from[ship];
      else bag.from[ship] = from;
      bag.traded = true;
      keep();
      ctx.restaff();
      ctx.emit('changed', null);
      return true;
    },
    count,
    standing,
    due,
    shipPrice: (kind) => SHIPS[kind].build,
    // (A container ship's minutes are her dry dock's own: it is where she is built.)
    shipMinutes: (kind) => SHIPS[kind].minutes / (inDryDock(kind) ? 1 : 1 + count('drydock')),
    tick() {
      if (ctx.world && bag.extra === null) {
        // (A save from before Home 46, once: every great market of hers gave one route more, sound or not today.)
        bag.extra = cellsOfKind(ctx.world, 'greatmarket').filter((c) => ctx.world!.blocks.get(c)!.color === 0 && !isWorlds(ctx.world!.blocks.get(c)!.seq, s)).length;
        keep();
      }
      if (ctx.world) {
        const boxes = s.ships.filter((sh) => inDryDock(sh.kind));
        for (const sh of boxes) {
          const at = portOf(sh.route);
          if (sh.state === 'route' && (at === null || !standing('greatmarket').some((p) => p.first === at))) lay(sh);
        }
        for (const sh of boxes) {
          // (Never one she sails: a helm is taken from an idle ship, and `inHand` says so.)
          if (sh.state !== 'idle' || bag.stay.includes(sh.id) || inHand(sh.id)) continue;
          const p = freePort();
          if (p === null) break;
          work(sh.id, p);
        }
      }
      if (bag.stay.some((id) => !s.ships.some((x) => x.id === id))) bag.stay = bag.stay.filter((id) => s.ships.some((x) => x.id === id));
      const sailing = new Set(onRoute().map((x) => x.id));
      for (const k of Object.keys(bag.from)) if (!sailing.has(Number(k))) delete bag.from[k];
    },
  };
  return realm;
}
