// Her fleet (Fighting, order 06a; order 11: it follows her). Pure. Drawn by 06b and 11.
//
// Nothing is picked and no order is clicked. She sails her own ship at the helm (`atHelmOf`); when she casts off
// from home (FLEET.castOff columns off the home pier) every ship of hers afloat and whole sails with her: a
// loose line abreast and astern of her (`stations`), FLEET.apart columns of water between hulls, at the slower of her
// pace and theirs. Where a station lies over land a ship takes her wake instead. When she lets go of the helm they
// lie where they are round her, or near home go home to their moorings. A ship is `'first'` (the first boat) or a
// shipyard ship's id.
//
// Firing: every ship of hers fires by herself each reload, her ring at 02a's `own` (one ball in two hits): at the
// foe she last hit or fired at (`target`: her hits are seen as a foe's hits that were not the fleet's; what she fires
// at the shell tells with `mark`) if it bears in reach, else at the nearest foe that does. In a fight (her target,
// or an armed foe, within FLEET_FIGHT.engage of her) each gunned ship leaves the line for her own station round that foe,
// FLEET_FIGHT.inside columns inside her gun's reach, side on, and comes back to her line once it is beaten or left
// FLEET_FIGHT.leash behind. A ship with no gun keeps out of the nearest armed foe's reach. Foes fire back by the duel's
// rule (src/life/lights/fighting/duel/): every ship out is claimed for the foes to see (`claimShips`), and so is a
// ship moored where a foe's home holds her.
//
// Beaten (Fighting 12): at her last hit a ship of hers goes down where she is and is lost for good (the duel's:
// ../duel/duel.rules.ts `sink`, which takes her out of her ships); a sinking ship is seen by no foe and fires no more.
//
// Landing (the helm's E, ../../sea/acts/land.act.ts): `landAt(x, z)`, a point ashore within FLEET.shore columns of
// water: the ships with her that carry squads run in to the water off it and set each squad down, one every
// FLEET.setDown seconds (the squad is `ashore`, `landed` tells the squads' rules, who storm by themselves); empty,
// they come back to her line.
//
// Where ships lie at home: the home pier (`moor(x, z)`, told by the shell: the first boat's berth) and the open water
// round it, FLEET.moor columns apart, the first boat first, then by id.
//
// Its bag (`state.content.fleet`): the home pier, each ship out (where, her bow, what she is about: a landing or
// home; a picked list and the old clicked orders of a save from before order 11 are let go, and those ships join
// her or go home), the squads set ashore and where, the shots fired, and whether the one line was said. Balls in the
// air, reloads and her target are not saved.

import { rand } from '@/core/rand';
import { atHelmOf, claimShips, craftKey, goneOf, FOE_HULL, foesOf, strikeFoe, type Foe, type FoeCraft, type ShipClaim } from '@/empire/lights/fighting/foes';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { gunFiredAt } from '@/empire/lights/neighbours/guns';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { CRAFT } from '@/empire/lights/sea/tuning';
import { Keeper, laneOf, PointWay, wayRound, withHulls, type Lane } from '@/empire/voyage/keepoff';
import { directionOf, headingOf, drawnHullOf as craftHull, hullGap, hullOf as seaHull, overlapOf, turnFrom, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { craftSea, depthIn, hullMay, SOLID_TOL, solidOfSea } from '@/empire/voyage/solid';

export const FLEET = {
  /**
   * (Order 11) Columns of water between the hulls of her line (edge to edge, abreast and astern). Before 11, the
   * columns apart the ships of one clicked order stopped, middle to middle (the sea's solid check still sails so).
   */
  apart: 2,
  /** (Before Sea 19d: never nearer another ship of hers, middle to middle. Now only her hulls never overlap.) */
  hull: 1.5,
  /**
   * (Fighting 06c) Water her ships keep between their hulls as drawn (edge to edge) off every foe, and in a fight
   * (sailing to station, holding it and firing) off each other: as much as the duel's DUEL.room.
   */
  room: 1.5,
  /** Columns apart the ships lie moored at the home pier, and how far round it moorings are looked for. */
  moor: 3,
  mooring: 16,
  /** Within this many columns of her point she is there. */
  arrive: 0.5,
  /** A ship with no gun keeps this many columns outside a foe's reach. */
  keepOut: 2,
  /** A landing point is ashore within this many columns of water; seconds to set down a squad. */
  shore: 3,
  /** How far from a garrison its beach is looked for (columns). */
  beach: 30,
  setDown: 4,
  /**
   * (Lighthouses 08c) E lands the squads on every ship of hers carrying any within `landFrom` columns of the point
   * ashore, not only the ones in her line; each lies off the beach with FLEET.room of water round her hull as drawn,
   * and one held on her run in within `wade` columns of the point ashore sets her squads down where she lies.
   */
  landFrom: 40,
  wade: 6,
  /** Way-finding: columns of sea round the ships and their point it looks over, at least. */
  box: 24,
  /** (Sea 19d) Seconds she makes no way before her way is laid again from where she lies. */
  relay: 1.5,
  /** Seconds the things to draw (falls, what happened) stay readable. */
  kept: 8,
  /** (Order 11) Columns off the home pier she must sail at the helm before her ships cast off with her. */
  castOff: 6,
  /** (Order 11) Within this many columns of her station a ship keeps it straight (further: she finds her way to it). */
  near: 5,
  /** (Order 11) Columns a second over her pace a ship gains on her station, for each column she lies off it. */
  gain: 0.8,
  /**
   * (Fighting 12) Water her hulls keep between them as drawn (edge to edge, hers at the helm among them), whatever
   * else they are about: nearer, the one lower in her list is eased off along the line between them at up to `ease`
   * columns a second (on the dev site, seed 7 at 16 s, her galleon and a cog astern were drawn into each other).
   */
  clear: 0.6,
  ease: 4,
} as const;

/**
 * (Order 11) The fight's numbers, a plain object the playtest panel's Fleet row sets live (src/ui/lights/debug.ts;
 * a reload puts them back): a fight is her target, or an armed foe, within `engage` columns of her; a ship in it
 * closes to `inside` columns inside her gun's reach, and comes back to her line once her foe is `leash` from her.
 * Tuned in `fleet-fort` played at the helm (steering at them, firing at the nearest): at `inside` 2 she won 3 of 7
 * (the longships go for her boat, and its four hits went first); at 2.5 she won 3 of 3 with two or three hits on
 * her; at 3, 6 of 6; at 4, 5 of 5, rarely touched. Then her ships stopped holding each other fast on the way in
 * (their room kept only near the foe, held ways laid round foes too) and the fights got shorter: at 2.5 she won 5 of
 * 5 in 20 to 28 s with two or three hits of four on her, none of hers lost; at 2, 2 of 2 in 19 s; engaging within 12
 * instead of 18, 2 of 2 in 30 to 37 s. Kept at 2.5: what can still go wrong is her own boat.
 */
export const FLEET_FIGHT = { engage: 18, inside: 2.5, leash: 26 };

/**
 * Her gun as 02a sets it (src/life/lights/sea/acts/gun.rules.ts `GUN` and `own`; the rules may not import a life
 * file, and fleet.test.ts holds the two the same): reach from bow, middle or stern; the arc off bow and stern where
 * it does not bear; seconds in the air; reload; the ring nobody's hand is on (one ball in two hits a FOE_HULL).
 */
export const FLEET_GUN = { reach: 12, arc: 35, flight: 0.9, reload: 3.6, own: FOE_HULL * Math.SQRT2 } as const;

/** (Lighthouses 08c) Her pace at the helm (columns a second) under which she lies to: her ships lay their ways round her. */
const LYING = 0.5;

/** Half a hull (columns): reach is measured from her bow, middle or stern. */
const HALF = 1.5;

/** One of her ships: the first boat, or a shipyard ship by id. */
export type FleetShip = number | 'first';

/**
 * What a ship out is about. With none she keeps her station in her line (or lies where she is, her not at the helm).
 * `fire` is a fight she is in, chosen each tick (never saved); `sail` is the sea's solid check's (never saved).
 */
export type FleetOrder =
  | { kind: 'sail'; x: number; z: number }
  | { kind: 'fire'; foe: string }
  | { kind: 'land'; x: number; z: number; wx: number; wz: number; since: number | null }
  | { kind: 'home'; at?: { x: number; z: number } };

interface Out {
  x: number;
  z: number;
  heading: number;
  order: FleetOrder | null;
  /** (Lighthouses 08b) Lying moored at a pier of hers that is not home (`home` with `at` done): she leaves her there till she casts off. */
  moored?: boolean;
}

export interface Ashore {
  x: number;
  z: number;
  at: number;
}

export interface FleetBag {
  home: { x: number; z: number } | null;
  /** (Lighthouses 08b) Her other piers (a fort's jetty she has won): her ships moor there too, and cast off from there with her. */
  piers: { x: number; z: number }[];
  /** Each ship out of harbour by her key (`first`, `cog-3`). */
  out: Record<string, Out>;
  /** Squads set down by a landing, by id: where and when. */
  ashore: Record<string, Ashore>;
  shots: number;
  /** (Order 11) The one line, that her ships follow her and fire by themselves, was said. */
  said: boolean;
}

/** A ball in the air from one of her ships. */
export interface FleetBall {
  ship: string;
  foe: string;
  fromX: number;
  fromZ: number;
  x: number;
  z: number;
  fired: number;
  lands: number;
}

export interface FleetFall {
  ship: string;
  foe: string;
  x: number;
  z: number;
  at: number;
  hit: boolean;
}

/** What happened, for the drawing: a squad set down, a ship going home, an order done. */
export interface FleetTold {
  what: 'landed' | 'home' | 'done';
  at: number;
  ship: FleetShip;
  squad?: number;
}

/** A squad set down (for the squads' rules, 09a). */
export interface Landed {
  squad: number;
  ship: FleetShip;
  x: number;
  z: number;
  at: number;
}

/** One of her ships as the drawing sees it. */
export interface FleetShipView {
  ship: FleetShip;
  key: string;
  kind: string;
  x: number;
  z: number;
  heading: number;
  /** Out of harbour (false: moored at the home pier). */
  out: boolean;
  order: FleetOrder | null;
  /** (Order 11) Out with her, in her line or in a fight. */
  following: boolean;
  helm: boolean;
  guns: number;
  squads: number;
}

/** (Order 11) A foe within reach of a ship of hers: the drawing's red ring. */
export interface InReach {
  foe: string;
  x: number;
  z: number;
  r: number;
  /** Her target: the one she last hit or fired at. */
  hers: boolean;
}

export interface Fleet {
  /** She is at the helm and cast off from home: her ships are with her. */
  leading(): boolean;
  /** The foe she last hit or fired at (null: none afloat). Not saved. */
  readonly target: string | null;
  /** The shell tells what she fired at (her aimed ball's foe). */
  mark(foe: string): void;
  /** Every foe afloat within reach of a ship of hers. */
  inReach(): InReach[];
  /** A point ashore within FLEET.shore columns of water her ships can reach. */
  canLand(x: number, z: number): boolean;
  /** The beach nearest (x, z): a point ashore within FLEET.shore columns of water, within FLEET.beach columns of it (null: none). Kept. */
  beach(x: number, z: number): { x: number; z: number } | null;
  /** The ships with her that carry squads run in there and set them down: how many were sent. */
  landAt(x: number, z: number): number;
  /** Squads aboard the ships with her (not going down, not landing already). */
  carrying(): number;
  ships(): FleetShipView[];
  readonly balls: readonly FleetBall[];
  readonly falls: readonly FleetFall[];
  readonly told: readonly FleetTold[];
  readonly ashore: Readonly<Record<string, Ashore>>;
  /** The one line was said (and is said no more). */
  readonly said: boolean;
  say(): void;
  /** The home pier (the shell tells it: the first boat's berth). */
  moor(x: number, z: number): void;
  /** (Lighthouses 08b) A pier of hers besides home (a won fort's jetty): let go of the helm near it, her ships moor round it. */
  pier(x: number, z: number): void;
  readonly piers: readonly { x: number; z: number }[];
  /** Lays a ship out at (x, z) now (a prepared scene, or the shell). */
  lay(ship: FleetShip, x: number, z: number, heading: number): boolean;
  /** The shell tells where each ship lies drawn (her berth): a ship casting off with her starts from there. */
  drawn(fn: ((ship: FleetShip) => { x: number; z: number; heading: number } | null) | null): void;
  /** (Before order 11 these picked ships; nothing is picked now. Kept for the Red Fort's scenes, which call them: they do nothing.) */
  add(ship: FleetShip): boolean;
  drop(): void;
  /** (The sea's solid check only, never the game) how many ships `sailTo` sends. */
  all(): number;
  /** (The sea's solid check only, never the game) every ship afloat but hers sails there, FLEET.apart apart: how many. */
  sailTo(x: number, z: number): number;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const fin = (...v: unknown[]): boolean => v.every((x) => typeof x === 'number' && Number.isFinite(x));

function readOrder(x: unknown): FleetOrder | null {
  const o = rec(x);
  // (Order 11) A clicked `sail` or `fire` of an older save is let go: the ship joins her line, or goes home.
  if (o.kind === 'land' && fin(o.x, o.z, o.wx, o.wz)) return { kind: 'land', x: o.x as number, z: o.z as number, wx: o.wx as number, wz: o.wz as number, since: fin(o.since) ? (o.since as number) : null };
  if (o.kind === 'home') {
    const a = rec(o.at);
    return fin(a.x, a.z) ? { kind: 'home', at: { x: a.x as number, z: a.z as number } } : { kind: 'home' };
  }
  return null;
}

/** Each empire's fleet, by its context (so other rules ask through `landed`). */
const listeners = new WeakMap<Ctx, ((l: Landed) => void)[]>();

/** The squads' rules (09a) are told each squad a landing sets down. */
export function landed(ctx: Ctx, fn: (l: Landed) => void): void {
  const l = listeners.get(ctx) ?? [];
  l.push(fn);
  listeners.set(ctx, l);
}

const shipOf = (key: string): FleetShip => (key === 'first' ? 'first' : Number(key.slice(key.lastIndexOf('-') + 1)));

/** A way over water to one point: steps to it from each water cell in a box round it (-1: none). */
interface Field {
  x0: number;
  z0: number;
  w: number;
  h: number;
  d: Int32Array;
}

const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

export default defineRules<FleetBag, Fleet>({
  name: 'fleet',
  read(saved) {
    const o = rec(saved);
    const h = rec(o.home);
    const out: Record<string, Out> = {};
    for (const [k, raw] of Object.entries(rec(o.out))) {
      const v = rec(raw);
      if (!/^(first|(cog|galleon|skiff)-\d+)$/.test(k) || !fin(v.x, v.z)) continue;
      const order = readOrder(v.order);
      // (Fighting 12) A ship going home in the save (a crippled one, before order 12) lies at her mooring, whole.
      if (order?.kind === 'home' && !order.at) continue;
      // (Lighthouses 08b) One on her way to moor at another pier of hers lies where she was, moored.
      const moored = v.moored === true || order?.kind === 'home';
      out[k] = { x: v.x as number, z: v.z as number, heading: num(v.heading, 0), order: order?.kind === 'home' ? null : order, ...(moored ? { moored: true } : {}) };
    }
    const ashore: Record<string, Ashore> = {};
    for (const [k, raw] of Object.entries(rec(o.ashore))) {
      const v = rec(raw);
      if (/^\d+$/.test(k) && fin(v.x, v.z)) ashore[k] = { x: v.x as number, z: v.z as number, at: num(v.at, 0) };
    }
    const piers: { x: number; z: number }[] = [];
    if (Array.isArray(o.piers))
      for (const raw of o.piers.slice(0, 8)) {
        const v = rec(raw);
        if (fin(v.x, v.z)) piers.push({ x: v.x as number, z: v.z as number });
      }
    return {
      home: fin(h.x, h.z) ? { x: h.x as number, z: h.z as number } : null,
      piers,
      out,
      ashore,
      shots: Math.max(0, Math.floor(num(o.shots, 0))),
      said: o.said === true,
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let balls: FleetBall[] = [];
    let falls: FleetFall[] = [];
    let told: FleetTold[] = [];
    /** Each ship's guns loaded again at (seconds of play), by side (`port`, `starboard`; one gun: `all`). Not saved. */
    const loaded = new Map<string, number>();
    /** Where each foe was last tick (its way, to lead it). */
    const foeWas = new Map<string, { x: number; z: number; t: number; vx: number; vz: number }>();

    // (Sea 19b) The water as a craft sees it: no column anything is built in (a pier, a quay, a span). When it
    // changes (something built), the ways by water and the moorings are laid again.
    let seaWas: ((x: number, z: number) => boolean) | null = null;
    let solid: ((x: number, z: number) => boolean) | null = null;
    const seaNow = (): ((x: number, z: number) => boolean) | null => {
      const sea = craftSea(ctx.isWater, ctx.world);
      if (sea !== seaWas) {
        seaWas = sea;
        solid = sea ? solidOfSea(sea) : null;
        fields.clear();
        beaches.clear();
        moorCache = null;
      }
      return sea;
    };
    const water = (x: number, z: number): boolean => {
      const sea = seaNow();
      return !!sea && sea(Math.floor(x), Math.floor(z));
    };
    /**
     * Her hull by her key: in a fight (under a fire order) as drawn, the size she is hit at (06c); else Sea's rig
     * hull, which her harbour's lanes and berths are laid for (the drawing's rudder and beak, under half a column
     * past it, are what her FLEET.room in a fight covers).
     */
    const boxOf = (key: string, x: number, z: number, heading: number): HullBox => {
      const kind = key === 'first' ? 'first' : key.slice(0, key.lastIndexOf('-'));
      const hull = fighting(key) ? craftHull : seaHull;
      const [long, beam] = Object.hasOwn(CRAFT, kind) ? hull(kind as keyof typeof CRAFT) : hull('cog');
      return { x, z, heading, long, beam };
    };
    /** (Fighting 12) Her hull by her key as drawn, wherever she is (what FLEET.clear and her line's stations keep apart). */
    const drawn = (k: string, p: { x: number; z: number; heading: number }): HullBox => {
      const kind = k === 'first' ? 'first' : k.slice(0, k.lastIndexOf('-'));
      const [long, beam] = craftHull((Object.hasOwn(CRAFT, kind) ? kind : 'cog') as keyof typeof CRAFT);
      return { x: p.x, z: p.z, heading: p.heading, long, beam };
    };
    /** (Fighting 06c) A hull with FLEET.room of water all round it: what a foe, or another of hers in a fight, keeps off. */
    const roomy = (b: HullBox): HullBox => ({ ...b, long: b.long + 2 * FLEET.room, beam: b.beam + 2 * FLEET.room });
    /** (Fighting 06c) In a fight: her hull as drawn (boxOf). */
    const fighting = (key: string): boolean => bag.out[key]?.order?.kind === 'fire';
    /**
     * (Order 11) In a fight and near her foe (within her reach and FLEET.room): there two of hers keep their room. On
     * the way to it they sail hull off hull, as in her line (else, laid close in her line, they hold each other fast).
     */
    const engaged = (key: string): boolean => {
      const o = bag.out[key], foe = o?.order?.kind === 'fire' ? o.order.foe : null;
      if (!o || !foe) return false;
      const f = foesOf(ctx).find((x) => x.id === foe);
      return !!f && Math.hypot(f.x - o.x, f.z - o.z) <= FLEET_GUN.reach + FLEET.room;
    };
    const roomIf = (a: string, b: string, h: HullBox): HullBox => (engaged(a) || engaged(b) ? roomy(h) : h);
    /** (Fighting 06c) Every foe afloat near (x, z), its hull with FLEET.room round it. */
    const foeHulls = (x: number, z: number, within: number): HullBox[] =>
      foesOf(ctx)
        .filter((f) => f.afloat && Math.hypot(f.x - x, f.z - z) <= within)
        .map((f) => roomy({ x: f.x, z: f.z, heading: f.heading ?? 0, long: f.long ?? f.r * 2, beam: f.beam ?? (f.long ?? f.r * 2) / 3 }));
    /** (Fighting 06c) Her hull at (x, z, h) no deeper in any other ship's or foe's room than it lies now. */
    const roomOk = (key: string, o: { x: number; z: number; heading: number }, x: number, z: number, h: number): boolean => {
      const now = boxOf(key, o.x, o.z, o.heading), next = boxOf(key, x, z, h);
      const near = Math.hypot(now.long, now.beam) + 10;
      const rooms = foeHulls(o.x, o.z, near);
      for (const k2 of afloat()) {
        const p2 = k2 === key ? null : whereOf(k2);
        if (p2 && Math.hypot(p2.x - o.x, p2.z - o.z) <= near) rooms.push(roomIf(key, k2, boxOf(k2, p2.x, p2.z, p2.heading)));
      }
      return rooms.every((m) => overlapOf(next, m) <= overlapOf(now, m) + 1e-9);
    };
    /** Her whole hull no deeper in anything built or ashore than it lies now (Sea 19b). */
    const hullOk = (key: string, o: { x: number; z: number; heading: number }, x: number, z: number, h: number): boolean =>
      (seaNow(), !solid || hullMay(solid, boxOf(key, x, z, h), boxOf(key, o.x, o.z, o.heading)));
    const craftOfKey = (key: string): FoeCraft => (key === 'first' ? { kind: 'first', ship: null } : { kind: key.slice(0, key.lastIndexOf('-')), ship: shipOf(key) as number });
    const keyOf = (ship: FleetShip): string | null => {
      if (ship === 'first') return 'first';
      const sh = s.ships.find((x) => x.id === ship);
      return sh ? craftKey({ kind: sh.kind, ship: sh.id }) : null;
    };
    const gone = (key: string): boolean => goneOf(ctx, craftOfKey(key));
    const helmKey = (): string | null => {
      const h = atHelmOf(ctx);
      return h ? craftKey(h.craft ?? { kind: 'first', ship: null }) : null;
    };
    /** Her ships afloat (the first boat mended and not sunk, every shipyard ship lying idle), by key, first boat first. */
    const afloat = (): string[] => {
      const out: string[] = [];
      if (s.boatRepaired && !gone('first') && !s.sea.sunk.some((h) => h.ship === null && h.kind === 'first')) out.push('first');
      for (const sh of [...s.ships].sort((a, b) => a.id - b.id)) if (sh.state === 'idle') out.push(craftKey({ kind: sh.kind, ship: sh.id }));
      const hk = helmKey();
      if (hk && !out.includes(hk)) out.push(hk);
      return out;
    };
    const gunsOf = (key: string): number => {
      if (gone(key)) return 0;
      if (key === 'first') return rec(s.content.gun).fitted === true ? 1 : 0;
      const kind = key.slice(0, key.lastIndexOf('-')) as keyof typeof SHIP_WAR.guns;
      const g = SHIP_WAR.guns[kind] ?? 0;
      return kind === 'galleon' ? g / 2 : g;
    };
    const squadsOn = (key: string): typeof s.squads => {
      const ship = shipOf(key);
      return typeof ship === 'number' ? s.squads.filter((q) => q.ship === ship && q.state === 'aboard') : [];
    };
    const speedOf = (key: string): number => {
      const kind = (key === 'first' ? 'first' : key.slice(0, key.lastIndexOf('-'))) as keyof typeof CRAFT;
      return (CRAFT[kind]?.top ?? CRAFT.cog.top) * (ctx.craftPace?.(craftOfKey(key)) ?? 1);
    };
    const turnOf = (key: string): number => {
      const kind = (key === 'first' ? 'first' : key.slice(0, key.lastIndexOf('-'))) as keyof typeof CRAFT;
      return CRAFT[kind]?.turn ?? CRAFT.cog.turn;
    };

    // ── the home pier's moorings ──
    let moorCache: { key: string; spots: { x: number; z: number }[] } | null = null;
    /** Open water round the home pier (or another of hers), FLEET.moor apart, nearest first (as many as she has ships). */
    function moorings(n: number, home: { x: number; z: number } | null = bag.home): { x: number; z: number }[] {
      if (!home || !seaNow()) return [];
      // (Lighthouses 08b) At another pier of hers they lie as they came in, any way round: a hull's length and
      // FLEET.apart between middles, so no two touch whichever way they lie.
      const apart = home === bag.home ? FLEET.moor : Math.max(FLEET.moor, Math.max(...afloat().map((k) => drawn(k, { x: 0, z: 0, heading: 0 }).long)) + FLEET.apart);
      const key = `${home.x},${home.z},${n},${apart}`;
      if (moorCache?.key === key) return moorCache.spots;
      const cx = Math.floor(home.x), cz = Math.floor(home.z);
      const cells: { x: number; z: number; d: number }[] = [];
      for (let dz = -FLEET.mooring; dz <= FLEET.mooring; dz++)
        for (let dx = -FLEET.mooring; dx <= FLEET.mooring; dx++) {
          const x = cx + dx, z = cz + dz;
          if (N8.every(([a, b]) => water(x + a, z + b)) && water(x, z) && depthIn(solid!, boxOf('cog-0', x + 0.5, z + 0.5, 0)) <= SOLID_TOL) cells.push({ x: x + 0.5, z: z + 0.5, d: Math.hypot(x + 0.5 - home.x, z + 0.5 - home.z) });
        }
      cells.sort((a, b) => a.d - b.d || a.z - b.z || a.x - b.x);
      const spots: { x: number; z: number }[] = [];
      for (const c of cells) {
        if (spots.length >= n) break;
        if (spots.every((p) => Math.hypot(p.x - c.x, p.z - c.z) >= apart - 1e-9)) spots.push({ x: c.x, z: c.z });
      }
      moorCache = { key, spots };
      return spots;
    }
    /** Where a ship lies moored (null: the home pier is not known), at home or at another pier of hers. */
    function mooringOf(key: string, pier?: { x: number; z: number }): { x: number; z: number } | null {
      const all = afloat();
      const i = all.indexOf(key);
      if (i < 0) return null;
      return moorings(all.length, pier ?? bag.home)[i] ?? null;
    }
    /** (Lighthouses 08b) The pier of hers nearest (x, z) within `r` columns: home, or another (null: none). */
    function pierNear(x: number, z: number, r: number): { x: number; z: number; home: boolean } | null {
      let best: { x: number; z: number; home: boolean } | null = null, bd = r;
      const all = [...(bag.home ? [{ ...bag.home, home: true }] : []), ...bag.piers.map((p) => ({ ...p, home: false }))];
      for (const p of all) {
        const d = Math.hypot(p.x - x, p.z - z);
        if (d <= bd) {
          best = p;
          bd = d;
        }
      }
      return best;
    }
    /** Where a ship is now: in her hand, out, or moored. */
    function whereOf(key: string): { x: number; z: number; heading: number } | null {
      const h = atHelmOf(ctx);
      if (h && helmKey() === key) return { x: h.x, z: h.z, heading: h.heading };
      const o = bag.out[key];
      if (o) return o;
      const m = mooringOf(key);
      return m ? { ...m, heading: 0 } : null;
    }

    // ── the way over water ──
    const fields = new Map<string, Field>();
    /** Each garrison's beach as found (by the column asked from), until the sea changes. */
    const beaches = new Map<string, { x: number; z: number } | null>();
    function fieldTo(tx: number, tz: number, from: readonly { x: number; z: number }[]): Field {
      const far = Math.max(0, ...from.map((p) => Math.hypot(p.x - tx, p.z - tz)));
      const r = Math.ceil((far + FLEET.box) / 16) * 16;
      const cx = Math.floor(tx), cz = Math.floor(tz);
      const key = `${cx},${cz},${r}`;
      seaNow();
      const had = fields.get(key);
      if (had) return had;
      const x0 = cx - r, z0 = cz - r, w = 2 * r + 1, h = 2 * r + 1;
      const d = new Int32Array(w * h).fill(-1);
      const wet = new Int8Array(w * h);
      const isWet = (x: number, z: number): boolean => {
        if (x < x0 || z < z0 || x >= x0 + w || z >= z0 + h) return false;
        const i = x - x0 + (z - z0) * w;
        // (Sea 19b) A way a hull fits down: water with water all round it, but at the point itself (a shore, a pier).
        if (!wet[i]) wet[i] = water(x, z) && (Math.max(Math.abs(x - cx), Math.abs(z - cz)) <= 2 || N8.every(([a, b]) => water(x + a, z + b))) ? 1 : 2;
        return wet[i] === 1;
      };
      if (isWet(cx, cz)) {
        const q: number[] = [cx - x0 + (cz - z0) * w];
        d[q[0]!] = 0;
        for (let k = 0; k < q.length; k++) {
          const i = q[k]!, x = (i % w) + x0, z = Math.floor(i / w) + z0;
          for (const [dx, dz] of N8) {
            const nx = x + dx, nz = z + dz;
            if (!isWet(nx, nz)) continue;
            if (dx && dz && (!isWet(x + dx, z) || !isWet(x, z + dz))) continue; // no cutting a corner of land
            const j = nx - x0 + (nz - z0) * w;
            if (d[j] !== -1) continue;
            d[j] = d[i]! + 1;
            q.push(j);
          }
        }
      }
      if (fields.size > 48) fields.clear();
      const f = { x0, z0, w, h, d };
      fields.set(key, f);
      return f;
    }
    const stepsAt = (f: Field, x: number, z: number): number => {
      const cx = Math.floor(x) - f.x0, cz = Math.floor(z) - f.z0;
      return cx < 0 || cz < 0 || cx >= f.w || cz >= f.h ? -1 : f.d[cx + cz * f.w]!;
    };
    // (Sea 19d) Each ship's way to her point, laid round what is solid by 19c's way (keepoff.ts `wayRound`), and her
    // Keeper on it (the Keeper's step: other ships of hers kept off, the bow brought round before she stays put). Laid
    // again when her point moves (a foe she closes on), when anything is built, or when she has been held
    // FLEET.relay seconds. Not saved: laid again from where she lies.
    // (Lighthouses 08c) When each was last under way (seconds of play): one that sails no more (her landing done,
    // no station for her) lies still, and is laid round, from half a second on.
    const underAt = new Map<string, number>();
    const under = {
      has: (k: string): boolean => s.played - (underAt.get(k) ?? -Infinity) <= 0.5,
      add: (k: string): void => void underAt.set(k, s.played),
      delete: (k: string): boolean => underAt.delete(k),
    };
    /** (Lighthouses 08c) Each ship's nearest yet to the point she sails for, and since when (seconds of play). */
    const gaining = new Map<string, { tx: number; tz: number; best: number; since: number }>();
    const ways = new Map<string, { tx: number; tz: number; solid: Solid; way: PointWay; lane: Lane; keeper: Keeper; walled: boolean; astern: number; held: number; clear: { moves: { heading: number; by: number }[]; wait: number } | null; quit: boolean }>();

    // ── her ships, for the foes to see ──
    function seenByFoes(): ShipClaim[] {
      const out: ShipClaim[] = [];
      const foes = foesOf(ctx).filter((f) => f.armed && f.home);
      for (const key of afloat()) {
        if (gone(key)) continue;
        const o = bag.out[key];
        let at: { x: number; z: number; heading: number } | null = o ?? null;
        if (!at && foes.length) {
          const m = mooringOf(key);
          if (m && foes.some((f) => Math.hypot(m.x - f.home!.x, m.z - f.home!.z) <= f.home!.r)) at = { ...m, heading: 0 };
        }
        if (at) out.push({ craft: craftOfKey(key), x: at.x, z: at.z, heading: at.heading });
      }
      // A ship going down (the duel's `goneOf`) and ships out whose record is gone are not seen.
      return out;
    }
    claimShips(ctx, 'fleet', seenByFoes);

    // ── her, and who is with her ──
    /** Her target (not saved), and each foe's hits as last seen (a hit not the fleet's is hers). */
    let target: string | null = null;
    const takenWas = new Map<string, number>();
    /** Where she was at the helm last (not saved: after a load her ships lie where they are), and her pace. */
    let herWas: { x: number; z: number; t: number } | null = null;
    let herPace = 0;
    /** Her wake: where she has been at the helm, a column apart, the newest first (a station over land takes it). */
    let wake: { x: number; z: number }[] = [];
    let drawnAt: ((ship: FleetShip) => { x: number; z: number; heading: number } | null) | null = null;
    /** She is at the helm and cast off: off the home pier, or with ships of hers already out with her. */
    const leading = (): boolean => {
      const her = atHelmOf(ctx);
      if (!her) return false;
      const hk = helmKey();
      if (!pierNear(her.x, her.z, FLEET.castOff)) return true;
      return Object.entries(bag.out).some(([k, o]) => k !== hk && !o.moored && o.order?.kind !== 'home' && o.order?.kind !== 'sail');
    };
    /** Gives each of these ships her order from where she lies: how many. */
    function give(keys: string[], make: (keys: string[]) => Map<string, FleetOrder>): number {
      const hk = helmKey();
      keys = keys.filter((k) => k !== hk && afloat().includes(k) && !gone(k) && whereOf(k));
      if (!keys.length) return 0;
      const orders = make(keys);
      for (const [k, order] of orders) {
        const at = whereOf(k)!;
        bag.out[k] = { x: at.x, z: at.z, heading: at.heading, order };
      }
      if (orders.size) ctx.emit('changed', null);
      return orders.size;
    }
    /** The ships with her (out, not going down, not going home), her own aside, in her list's order. */
    const withHer = (): string[] => {
      const hk = helmKey();
      return afloat().filter((k) => k !== hk && bag.out[k] && !gone(k) && bag.out[k]!.order?.kind !== 'home');
    };
    /**
     * Her line: a station for each ship with her, abreast of her first (starboard, then port), then astern, rows of
     * three; FLEET.apart columns of water between hulls. Over land (or nearer it than a hull lies), her wake.
     */
    function stations(keys: string[], her: { x: number; z: number; heading: number }): Map<string, { x: number; z: number; heading: number }> {
      const out = new Map<string, { x: number; z: number; heading: number }>();
      if (!keys.length) return out;
      seaNow();
      const sizes = [helmKey() ?? 'first', ...keys].map((k) => drawn(k, { x: 0, z: 0, heading: 0 }));
      const long = Math.max(...sizes.map((b) => b.long)), beam = Math.max(...sizes.map((b) => b.beam));
      const side = beam + FLEET.apart, back = long + FLEET.apart;
      const [fx, fz] = directionOf(her.heading);
      // (Her right hand: the bow's way turned a quarter clockwise, seen from above.)
      const rx = -fz, rz = fx;
      const slots: [number, number][] = [[0, 1], [0, -1], [1, 0], [1, 1], [1, -1], [0, 2], [0, -2], [2, 0], [2, 1], [2, -1], [1, 2], [1, -2]];
      keys.forEach((k, i) => {
        const [row, col] = slots[i] ?? [3 + Math.floor((i - slots.length) / 3), ((i - slots.length) % 3) - 1];
        const x = her.x - fx * row * back + rx * col * side, z = her.z - fz * row * back + rz * col * side;
        const fits = water(x, z) && (!solid || depthIn(solid, boxOf(k, x, z, her.heading)) <= SOLID_TOL);
        if (fits) {
          out.set(k, { x, z, heading: her.heading });
          return;
        }
        // Her wake, (i + 1) of her lengths astern along it.
        let want = (i + 1) * back, at = { x: her.x, z: her.z };
        let found = false;
        for (const p of wake) {
          const d = Math.hypot(p.x - at.x, p.z - at.z);
          if (d >= want) {
            at = { x: at.x + ((p.x - at.x) * want) / d, z: at.z + ((p.z - at.z) * want) / d };
            found = true;
            break;
          }
          want -= d;
          at = p;
        }
        // (Lighthouses 08c) Her wake shorter than that (she has lain to there): no station, she lies where she is
        // (before, the wake's end, under her own hull, drew the ship onto her).
        if (found) out.set(k, { x: at.x, z: at.z, heading: her.heading });
      });
      return out;
    }
    /** The foe this ship fights now (her target first), or null: no fight near her. */
    function fightFor(key: string, her: { x: number; z: number }, foes: Foe[]): Foe | null {
      if (gunsOf(key) <= 0) return null;
      const near = (f: Foe, r: number): boolean => f.taken < f.hits && Math.hypot(f.x - her.x, f.z - her.z) <= r;
      const was = bag.out[key]?.order;
      const t = target ? foes.find((f) => f.id === target) : undefined;
      if (t && near(t, was?.kind === 'fire' && was.foe === t.id ? FLEET_FIGHT.leash : FLEET_FIGHT.engage)) return t;
      if (was?.kind === 'fire') {
        const f = foes.find((x) => x.id === was.foe);
        if (f && f.armed && near(f, FLEET_FIGHT.leash)) return f;
      }
      const o = whereOf(key)!;
      let best: Foe | null = null, bd = Infinity;
      for (const f of foes) {
        const d = Math.hypot(f.x - o.x, f.z - o.z);
        if (f.armed && near(f, FLEET_FIGHT.engage) && d < bd) [best, bd] = [f, d];
      }
      return best;
    }
    /** Keeps her station: straight to it when near and clear, else by her way over water. */
    function keep(key: string, o: Out, st: { x: number; z: number; heading: number }, dt: number): void {
      const d = Math.hypot(st.x - o.x, st.z - o.z);
      if (d > FLEET.near) {
        sail(key, o, st.x, st.z, dt);
        return;
      }
      ways.delete(key);
      under.delete(key);
      const want = d > 0.75 ? headingOf(st.x - o.x, st.z - o.z) : st.heading;
      const turn = turnFrom(o.heading, want);
      const h = (o.heading + Math.sign(turn) * Math.min(Math.abs(turn), turnOf(key) * dt) + 360) % 360;
      // At the slower of her pace and hers: her own top, or her pace and a little to close the distance.
      const pace = Math.min(speedOf(key), herPace + d * FLEET.gain);
      // (Bow first: way is eased while she is far off the way to her station.)
      const ease = d > 0.75 ? Math.max(0.15, Math.cos((Math.min(90, Math.abs(turnFrom(h, want))) * Math.PI) / 180)) : 1;
      const go = Math.min(d, pace * ease * dt);
      const x = o.x + (d > 1e-9 ? ((st.x - o.x) / d) * go : 0), z = o.z + (d > 1e-9 ? ((st.z - o.z) / d) * go : 0);
      if (hullOk(key, o, x, z, h) && roomOk(key, o, x, z, h)) [o.x, o.z, o.heading] = [x, z, h];
      else if (hullOk(key, o, o.x, o.z, h) && roomOk(key, o, o.x, o.z, h)) o.heading = h;
    }
    /** Points FLEET.apart apart round (tx, tz) on water reachable from there, nearest first; the ships, nearest first, take them in turn. */
    function spread(keys: string[], tx: number, tz: number): Map<string, { x: number; z: number }> | null {
      const from = keys.map((k) => whereOf(k)!);
      const f = fieldTo(tx, tz, from);
      if (stepsAt(f, tx, tz) !== 0) return null;
      const cx = Math.floor(tx), cz = Math.floor(tz);
      const spots: { x: number; z: number; d: number }[] = [];
      const busy = afloat()
        .filter((k) => !keys.includes(k))
        .map((k) => whereOf(k))
        .filter((p): p is NonNullable<typeof p> => !!p);
      for (let ring = 0; spots.length < keys.length && ring <= 8; ring++)
        for (let dz = -ring; dz <= ring; dz++)
          for (let dx = -ring; dx <= ring; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
            const x = (dx === 0 && dz === 0 ? tx : cx + 0.5 + dx * FLEET.apart), z = (dx === 0 && dz === 0 ? tz : cz + 0.5 + dz * FLEET.apart);
            if (stepsAt(f, x, z) < 0 || !water(x, z)) continue;
            if (busy.some((p) => Math.hypot(p.x - x, p.z - z) < FLEET.apart)) continue;
            spots.push({ x, z, d: Math.hypot(x - tx, z - tz) });
          }
      spots.sort((a, b) => a.d - b.d);
      const ships = keys.map((k, i) => ({ k, d: Math.hypot(from[i]!.x - tx, from[i]!.z - tz) })).sort((a, b) => a.d - b.d || (a.k < b.k ? -1 : 1));
      const out = new Map<string, { x: number; z: number }>();
      ships.forEach((sh, i) => {
        const p = spots[i];
        if (p) out.set(sh.k, { x: p.x, z: p.z });
      });
      return out;
    }
    /**
     * (Lighthouses 08c) Where each ship landing at (ax, az) lies off its beach: water reachable from (tx, tz), her hull
     * as drawn (her bow on the point ashore) on open water and FLEET.room clear of every other ship of hers (where the
     * others lie now, hers at the helm among them, and the spots already given), nearest the point ashore first; the
     * ships, nearest first, take them in turn. Null: not one fits (the old spread is used).
     */
    function landSpots(keys: string[], tx: number, tz: number, ax: number, az: number): Map<string, { x: number; z: number }> | null {
      seaNow();
      const from = keys.map((k) => whereOf(k)!);
      const f = fieldTo(tx, tz, from);
      if (stepsAt(f, tx, tz) !== 0) return null;
      const hk = helmKey(), her = atHelmOf(ctx);
      const taken: HullBox[] = afloat()
        .filter((k) => !keys.includes(k) && !gone(k))
        .map((k) => {
          const p = k === hk && her ? her : whereOf(k);
          return p && fin(p.x, p.z) ? drawn(k, p) : null;
        })
        .filter((b): b is HullBox => !!b);
      const cx = Math.floor(tx), cz = Math.floor(tz), R = 10;
      const cands: { x: number; z: number; d: number }[] = [];
      for (let dz = -R; dz <= R; dz++)
        for (let dx = -R; dx <= R; dx++) {
          const x = cx + dx + 0.5, z = cz + dz + 0.5;
          if (stepsAt(f, x, z) < 0 || !water(x, z)) continue;
          cands.push({ x, z, d: Math.hypot(x - ax, z - az) });
        }
      cands.sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z);
      const ships = keys.map((k, i) => ({ k, d: Math.hypot(from[i]!.x - ax, from[i]!.z - az) })).sort((a, b) => a.d - b.d || (a.k < b.k ? -1 : 1));
      const out = new Map<string, { x: number; z: number }>();
      for (const sh of ships) {
        for (const c of cands) {
          const h = headingOf(ax - c.x, az - c.z);
          const b = drawn(sh.k, { x: c.x, z: c.z, heading: h });
          if (solid && depthIn(solid, boxOf(sh.k, c.x, c.z, h)) > SOLID_TOL) continue;
          if (taken.some((o) => hullGap(b, o) < FLEET.room)) continue;
          out.set(sh.k, { x: c.x, z: c.z });
          taken.push(b);
          break;
        }
      }
      return out.size === keys.length ? out : null;
    }
    /** The water nearest a point ashore, its column within FLEET.shore columns of a water column, that her picked
     *  ships (none picked: any of hers afloat) can reach by water: never a pond or a stream cut off from the sea
     *  (null: none, or the point is not ashore). */
    function shoreWater(x: number, z: number): { x: number; z: number } | null {
      if (!fin(x, z) || !ctx.isWater || water(x, z)) return null;
      const near: { x: number; z: number; d: number }[] = [];
      const cx = Math.floor(x), cz = Math.floor(z);
      for (let dz = -FLEET.shore; dz <= FLEET.shore; dz++)
        for (let dx = -FLEET.shore; dx <= FLEET.shore; dx++) {
          const px = cx + dx + 0.5, pz = cz + dz + 0.5;
          if (water(px, pz)) near.push({ x: px, z: pz, d: Math.hypot(px - x, pz - z) });
        }
      near.sort((a, b) => a.d - b.d);
      const keys = withHer().filter((k) => squadsOn(k).length > 0);
      const from = (keys.length ? keys : afloat()).map((k) => whereOf(k)).filter((p): p is { x: number; z: number; heading: number } => !!p && fin(p.x, p.z));
      if (!from.length) return near[0] ? { x: near[0].x, z: near[0].z } : null;
      // Reached: a way over water from it to within two columns of one of hers (she may lie hard by a pier).
      const reached = (f: Field): boolean =>
        from.some((p) => {
          for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (stepsAt(f, p.x + dx, p.z + dz) >= 0) return true;
          return false;
        });
      for (const c of near.slice(0, 12)) if (reached(fieldTo(c.x, c.z, from))) return { x: c.x, z: c.z };
      return null;
    }

    // ── moving one ship a step ──
    /** Sails a ship toward (tx, tz) for dt; true: she is there (or as near as her hull lies clear of it). */
    function sail(key: string, o: Out, tx: number, tz: number, dt: number): boolean {
      if (Math.hypot(tx - o.x, tz - o.z) <= FLEET.arrive) return true;
      seaNow();
      if (!solid) return false;
      const box = boxOf(key, 0, 0, 0);
      let w = ways.get(key);
      // (Lighthouses 08c) No nearer her point in FLEET.relay * 2 seconds (eased off another of hers each tick, her way
      // laid afresh each tick from there, so never seen held): she is held, and her way is laid round them.
      {
        const d = Math.hypot(tx - o.x, tz - o.z), p = gaining.get(key);
        if (!p || Math.hypot(p.tx - tx, p.tz - tz) > 1 || d < p.best - 0.5 || s.played < p.since) gaining.set(key, { tx, tz, best: d, since: s.played });
        else if (w && s.played - p.since >= FLEET.relay * 2) {
          w.keeper.waited = Math.max(w.keeper.waited, FLEET.relay);
          if (w.astern < 0) w.astern = 0;
          gaining.set(key, { tx, tz, best: d, since: s.played });
        }
      }
      // (Second builder) Held FLEET.relay seconds (a ship of hers lying across her way, her bow hard by a pier): her way
      // is laid again from where she lies, round her ships lying still as round a pier; held so again, she backs astern
      // her own length, slowly, else edges across either side, as far as her hull lies clear, and lays it again there.
      if (w && w.keeper.waited >= FLEET.relay && w.astern === 0) {
        w.keeper.waited = 0;
        w.held++;
        if (w.held % 2 === 0) w.astern = box.long;
        else w.astern = -1;
      }
      // (Never into a ship of hers as she backs or comes clear: one lying astern of her in a narrow water goes first.
      // 06c: nor into the room round one, or round a foe.)
      const clearOfMine = (x: number, z: number, h: number): boolean => roomOk(key, o, x, z, h);
      // (Second builder) Hard against something as her way was laid: she comes clear first, the Keeper's way (her bow
      // brought round in place at her kind's rate, then ahead or astern slowly), and lays her way again there. Kept
      // from it by a ship of hers FLEET.relay seconds, she lays it again as she lies.
      if (w && w.clear) {
        const c = w.clear, m = c.moves[0]!;
        const swing = turnFrom(o.heading, m.heading);
        let ok = false;
        if (Math.abs(swing) > 1e-6) {
          const h = o.heading + Math.sign(swing) * Math.min(Math.abs(swing), turnOf(key) * dt);
          if ((ok = hullOk(key, o, o.x, o.z, h) && clearOfMine(o.x, o.z, h))) o.heading = ((h % 360) + 360) % 360;
        } else if (Math.abs(m.by) > 1e-6) {
          const [dx, dz] = directionOf(o.heading), go = Math.sign(m.by) * Math.min(Math.abs(m.by), speedOf(key) * (m.by < 0 ? 0.4 : 0.6) * dt);
          if ((ok = hullOk(key, o, o.x + dx * go, o.z + dz * go, o.heading) && clearOfMine(o.x + dx * go, o.z + dz * go, o.heading))) {
            [o.x, o.z] = [o.x + dx * go, o.z + dz * go];
            m.by -= go;
          }
        }
        if (Math.abs(turnFrom(o.heading, m.heading)) <= 1e-6 && Math.abs(m.by) <= 1e-6) [c.moves, ok] = [c.moves.slice(1), true];
        c.wait = ok ? 0 : c.wait + dt;
        if (c.moves.length && c.wait < FLEET.relay) return false;
        [w.clear, w.quit, w.astern] = [null, c.moves.length > 0, -1];
      }
      if (w && w.astern > 0) {
        const [dx, dz] = directionOf(o.heading), step = Math.min(w.astern, speedOf(key) * 0.4 * dt);
        const go = ([[-dx, -dz], [-dz, dx], [dz, -dx]] as const).map(([ux, uz]) => ({ x: o.x + ux * step, z: o.z + uz * step })).find((p) => hullOk(key, o, p.x, p.z, o.heading) && clearOfMine(p.x, p.z, o.heading));
        if (go) {
          [o.x, o.z] = [go.x, go.z];
          w.astern = Math.max(0, w.astern - step);
          if (w.astern > 0) return false;
        }
        w.astern = -1;
      }
      const moved = w ? Math.hypot(w.tx - tx, w.tz - tz) : Infinity;
      if (!w || w.solid !== solid || moved > Math.max(1, 0.1 * Math.hypot(tx - o.x, tz - o.z)) || w.astern < 0 || Math.hypot(w.keeper.x - o.x, w.keeper.z - o.z) > 1e-6) {
        const held = w && w.solid === solid && moved <= 1 ? w.held : 0;
        // Held, her ships lying still near her are laid round too (never herself, never one under way: they move).
        // (Order 11) And every foe afloat near, its room round it: a hulk or a longship lying across her way.
        const lying: HullBox[] = held > 0 ? foeHulls(o.x, o.z, 40) : [];
        // (Lighthouses 08c) Hers at the helm lying to (as at a landing): her hull as drawn, its room round it, laid
        // round from the first (else a way past her bow is laid again each tick as she is eased off her, for ever).
        const hk = helmKey(), her = atHelmOf(ctx);
        if (hk && hk !== key && her && herPace < LYING && Math.hypot(her.x - o.x, her.z - o.z) <= 40) lying.push(roomy(drawn(hk, her)));
        if (held % 2 === 1)
          for (const k2 of afloat()) {
            if (k2 === key || under.has(k2)) continue;
            const p = whereOf(k2);
            if (p && Math.hypot(p.x - o.x, p.z - o.z) <= 40) lying.push(boxOf(k2, p.x, p.z, p.heading));
          }
        const r = wayRound(o, { x: tx, z: tz }, withHulls(solid, lying), box.long, box.beam, undefined, false, held > 0);
        const way = new PointWay(r.points), lane = laneOf(way);
        const keeper = new Keeper(box.long, box.beam, lane, 0, o.heading);
        [keeper.x, keeper.z] = [o.x, o.z];
        // (She lies hard against something: she comes clear first, unless a ship of hers kept her from it just now.)
        const clear = r.clear && !w?.quit ? { moves: r.clear.map((m) => ({ ...m })), wait: 0 } : null;
        w = { tx, tz, solid, way, lane, keeper, walled: r.walled, astern: 0, held, clear, quit: false };
        ways.set(key, w);
        if (clear) return false;
      }
      const k = w.keeper, length = w.way.length;
      // Her bow brought round at her kind's rate (degrees a second), her way eased while it is far off the way's.
      const swing = Math.abs(turnFrom(k.heading, w.lane(k.s).heading));
      const pace = swing > 90 ? 0.15 : swing > 45 ? 0.5 : 1;
      const want = Math.min(length, k.s + speedOf(key) * pace * dt);
      // Her other ships kept off (the Keeper's room round their hulls); two of hers under way give way by rank (the
      // later in her list to the earlier), so two making for each other's water do not hold each other for ever.
      // (Fighting 06c) Every foe afloat near her kept off with FLEET.room of water round its hull, and in a fight hers too.
      const near: HullBox[] = foeHulls(o.x, o.z, 30), all: HullBox[] = [...near];
      const list = afloat(), me = list.indexOf(key);
      list.forEach((k2, i) => {
        if (k2 === key) return;
        const p = whereOf(k2);
        if (!p) return;
        const b = roomIf(key, k2, boxOf(k2, p.x, p.z, p.heading));
        all.push(b);
        if (!(i > me && under.has(k2))) near.push(b);
      });
      const was = { s: k.s, off: k.off, x: k.x, z: k.z, heading: k.heading, waited: k.waited };
      let at = k.step(w.lane, length, want, dt, near, solid, turnOf(key) / Math.max(1e-3, swing));
      // (Sea 19d) Even where the other gives way, her hull is never laid deeper into another of hers: that step is
      // taken again keeping off every ship of hers (the Keeper's way round, or held).
      const mine = (x: number, z: number, heading: number) => all.reduce((n, b) => Math.max(n, overlapOf({ ...box, x, z, heading }, b)), 0);
      if (near.length < all.length && mine(at.x, at.z, at.heading) > mine(o.x, o.z, o.heading) + 1e-9) {
        Object.assign(k, was);
        at = k.step(w.lane, length, want, dt, all, solid, turnOf(key) / Math.max(1e-3, swing));
      }
      o.x = at.x;
      o.z = at.z;
      o.heading = at.heading;
      // There: at the way's end (her point, or as near as her hull lies clear of it); or held within two of her
      // lengths of her point by ships of hers lying there.
      const there = at.s >= length - 1e-6 || (k.waited >= FLEET.relay && Math.hypot(tx - at.x, tz - at.z) <= 2 * box.long);
      if (there) under.delete(key);
      else under.add(key);
      return there;
    }
    /**
     * (Fighting 06c) Her station on a foe: on the circle `stand` round it, the ships under fire at it spread along
     * the circle in the order they lie round it, each pair their half lengths and FLEET.room apart (they lie side on,
     * along it), centred on where they come from. On open water; else a little nearer or further. Null: none.
     */
    /** (Slice 02) Each ship's station on a foe on land, kept a second (its way over water is not laid each tick). */
    const landStations = new Map<string, { foe: string; at: number; p: { x: number; z: number } | null }>();
    function stationOn(key: string, f: Foe, stand: number): { x: number; z: number } | null {
      const hk = helmKey();
      const mates = Object.entries(bag.out)
        .filter(([k, v]) => k !== hk && v.order?.kind === 'fire' && v.order.foe === f.id && !gone(k))
        .map(([k, v]) => ({ k, a: Math.atan2(v.z - f.z, v.x - f.x), long: boxOf(k, 0, 0, 0).long }));
      if (!mates.some((m) => m.k === key)) return null;
      const base = Math.atan2(mates.reduce((t, m) => t + Math.sin(m.a), 0), mates.reduce((t, m) => t + Math.cos(m.a), 0));
      const off = (a: number): number => Math.atan2(Math.sin(a - base), Math.cos(a - base));
      mates.sort((p, q) => off(p.a) - off(q.a) || (p.k < q.k ? -1 : 1));
      const along = [0];
      for (let i = 1; i < mates.length; i++) along.push(along[i - 1]! + (mates[i - 1]!.long + mates[i]!.long) / 2 + FLEET.room);
      const i = mates.findIndex((m) => m.k === key);
      const open = (x: number, z: number): boolean => water(x, z) && N8.every(([a, b]) => water(x + a * 1.5, z + b * 1.5));
      // (Slice 02) A foe on land (a wonder's gun tower): the open water round it that she can reach from where she
      // lies (the way over water, `fieldTo`, laid from her), fewest steps first. Never the tower itself, and never
      // water she cannot come to (a harbour behind it), else her way is sought round land each tick and never found.
      if (!water(f.x, f.z)) {
        const kept = landStations.get(key);
        if (kept && kept.foe === f.id && s.played - kept.at < 1) return kept.p;
        const o = whereOf(key);
        const e = stand + 2;
        const fld = o ? fieldTo(o.x, o.z, [{ x: f.x + e, z: f.z }, { x: f.x - e, z: f.z }, { x: f.x, z: f.z + e }, { x: f.x, z: f.z - e }]) : null;
        let best: { x: number; z: number } | null = null, bd = Infinity;
        for (const r of [stand, stand - 1.5, stand - 3])
          for (let k = 0; k < 24; k++) {
            const a = (k / 24) * 2 * Math.PI, x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r;
            if (!open(x, z)) continue;
            const d = fld ? stepsAt(fld, x, z) : 0;
            if (d >= 0 && d < bd) [best, bd] = [{ x, z }, d];
          }
        landStations.set(key, { foe: f.id, at: s.played, p: best });
        return best;
      }
      for (const r of [stand, stand - 1.5, stand + 1.5, stand - 3]) {
        const a = base + (along[i]! - along[along.length - 1]! / 2) / r;
        const x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r;
        if (open(x, z)) return { x, z };
      }
      return null;
    }
    /** Turns a ship's side to a point (the nearer of its bearing ± 90). */
    function broadside(key: string, o: Out, px: number, pz: number, dt: number): void {
      const b = headingOf(px - o.x, pz - o.z);
      const a = (b + 90) % 360, c = (b + 270) % 360;
      const want = Math.abs(turnFrom(o.heading, a)) <= Math.abs(turnFrom(o.heading, c)) ? a : c;
      const turn = turnFrom(o.heading, want);
      const h = (o.heading + Math.sign(turn) * Math.min(Math.abs(turn), turnOf(key) * dt) + 360) % 360;
      if (hullOk(key, o, o.x, o.z, h) && roomOk(key, o, o.x, o.z, h)) o.heading = h;
    }

    // ── her guns ──
    /** Her side bearing on (fx, fz), or null: within FLEET_GUN.arc of her bow or stern. */
    const sideOn = (at: { x: number; z: number; heading: number }, fx: number, fz: number): 'port' | 'starboard' | null => {
      const t = turnFrom(at.heading, headingOf(fx - at.x, fz - at.z));
      const off = Math.abs(t);
      if (off <= FLEET_GUN.arc || off >= 180 - FLEET_GUN.arc) return null;
      return t > 0 ? 'port' : 'starboard';
    };
    const reachOf = (at: { x: number; z: number; heading: number }, f: Foe): number => {
      const [dx, dz] = directionOf(at.heading);
      return Math.min(...[-HALF, 0, HALF].map((k) => Math.hypot(f.x - at.x - dx * k, f.z - at.z - dz * k)));
    };
    function shoot(key: string, at: { x: number; z: number; heading: number }, foes: Foe[], order: FleetOrder | null, t: number): void {
      const guns = gunsOf(key);
      if (guns <= 0) return;
      const ok = (f: Foe): 'port' | 'starboard' | null => (reachOf(at, f) <= FLEET_GUN.reach ? sideOn(at, f.x, f.z) : null);
      let foe: Foe | null = null;
      if (order?.kind === 'fire') {
        const f = foes.find((x) => x.id === order.foe);
        if (f && ok(f)) foe = f;
      }
      if (!foe) {
        let best = Infinity;
        for (const f of foes) {
          const d = Math.hypot(f.x - at.x, f.z - at.z);
          if (d < best && ok(f)) [foe, best] = [f, d];
        }
      }
      if (!foe) return;
      const side = ok(foe)!;
      const slot = `${key}:${key.startsWith('galleon') ? side : 'all'}`;
      if ((loaded.get(slot) ?? 0) > t + 1e-6) return;
      loaded.set(slot, t + FLEET_GUN.reload);
      const w = foeWas.get(foe.id);
      const cx = foe.x + (w?.vx ?? 0) * FLEET_GUN.flight, cz = foe.z + (w?.vz ?? 0) * FLEET_GUN.flight;
      for (let i = 0; i < guns; i++) {
        const a = rand(seed, 'fleet', bag.shots, i, 'a') * Math.PI * 2;
        const d = Math.sqrt(rand(seed, 'fleet', bag.shots, i, 'r')) * FLEET_GUN.own;
        balls.push({ ship: key, foe: foe.id, fromX: at.x, fromZ: at.z, x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, fired: t, lands: t + FLEET_GUN.flight });
      }
      bag.shots++;
      gunFiredAt(ctx, at.x, at.z); // (a town in reach of her gun cools: Neighbours 02b)
    }

    const tell = (what: FleetTold['what'], key: string, squad?: number): void => {
      told.push({ what, at: s.played, ship: shipOf(key), ...(squad === undefined ? {} : { squad }) });
    };

    const api: Fleet = {
      leading,
      get target() {
        return target;
      },
      mark(foe) {
        if (typeof foe === 'string' && foesOf(ctx).some((f) => f.id === foe && f.afloat)) target = foe;
      },
      inReach() {
        const mine = afloat()
          .filter((k) => !gone(k) && gunsOf(k) > 0 && (k === helmKey() || bag.out[k]))
          .map((k) => whereOf(k))
          .filter((p): p is NonNullable<typeof p> => !!p);
        return foesOf(ctx)
          .filter((f) => f.afloat && f.taken < f.hits && mine.some((p) => reachOf(p, f) <= FLEET_GUN.reach))
          .map((f) => ({ foe: f.id, x: f.x, z: f.z, r: f.r, hers: f.id === target }));
      },
      canLand: (x, z) => shoreWater(x, z) !== null,
      beach(x, z) {
        if (!fin(x, z) || !ctx.isWater) return null;
        const k = `${Math.floor(x)},${Math.floor(z)}`;
        if (beaches.has(k)) return beaches.get(k)!;
        const cx = Math.floor(x), cz = Math.floor(z);
        const wet = (px: number, pz: number): boolean => {
          for (let dz = -FLEET.shore; dz <= FLEET.shore; dz++) for (let dx = -FLEET.shore; dx <= FLEET.shore; dx++) if (water(px + dx, pz + dz)) return true;
          return false;
        };
        let best: { x: number; z: number } | null = null;
        // Ring by ring outward: the first ring with a dry column by the water holds the nearest.
        for (let r = 0; r <= FLEET.beach && !best; r++) {
          let d = Infinity;
          for (let dz = -r; dz <= r; dz++)
            for (let dx = -r; dx <= r; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
              const px = cx + dx + 0.5, pz = cz + dz + 0.5;
              if (water(px, pz) || !wet(px, pz)) continue;
              const e = Math.hypot(px - x, pz - z);
              if (e < d) [d, best] = [e, { x: px, z: pz }];
            }
        }
        beaches.set(k, best);
        return best;
      },
      landAt(x, z) {
        const w = shoreWater(x, z);
        if (!w) return 0;
        // (Lighthouses 08c) Every ship of hers carrying squads within FLEET.landFrom of it, in her line or lying off.
        const hk = helmKey();
        const keys = afloat().filter((k) => {
          if (k === hk || gone(k) || !squadsOn(k).length || bag.out[k]?.order?.kind === 'land') return false;
          const p = whereOf(k);
          return !!p && Math.hypot(p.x - x, p.z - z) <= FLEET.landFrom;
        });
        return give(keys, (ks) => {
          const spots = landSpots(ks, w.x, w.z, x, z) ?? spread(ks, w.x, w.z);
          const out = new Map<string, FleetOrder>();
          for (const [k, p] of spots ?? []) out.set(k, { kind: 'land', x, z, wx: p.x, wz: p.z, since: null });
          return out;
        });
      },
      carrying: () => withHer().reduce((n, k) => n + (bag.out[k]!.order?.kind === 'land' ? 0 : squadsOn(k).length), 0),
      ships() {
        const hk = helmKey();
        const lead = leading();
        return afloat().map((key) => {
          const at = whereOf(key) ?? { x: NaN, z: NaN, heading: 0 };
          const o = bag.out[key];
          return {
            ship: shipOf(key),
            key,
            kind: craftOfKey(key).kind,
            x: at.x,
            z: at.z,
            heading: at.heading,
            out: !!o,
            order: o?.order ?? null,
            following: lead && key !== hk && !!o && !gone(key) && o.order?.kind !== 'home' && o.order?.kind !== 'sail',
            helm: key === hk,
            guns: gunsOf(key),
            squads: squadsOn(key).length,
          };
        });
      },
      get balls() {
        return balls;
      },
      get falls() {
        return falls;
      },
      get told() {
        return told;
      },
      get ashore() {
        return bag.ashore;
      },
      get said() {
        return bag.said;
      },
      say() {
        bag.said = true;
      },
      moor(x, z) {
        if (!fin(x, z)) return;
        bag.home = { x, z };
        moorCache = null;
      },
      pier(x, z) {
        if (!fin(x, z) || pierNear(x, z, FLEET.moor)) return;
        bag.piers.push({ x, z });
        ctx.emit('changed', null);
      },
      get piers() {
        return bag.piers;
      },
      lay(ship, x, z, heading) {
        const key = keyOf(ship);
        if (!key || !fin(x, z, heading)) return false;
        bag.out[key] = { x, z, heading, order: null };
        return true;
      },
      drawn(fn) {
        drawnAt = typeof fn === 'function' ? fn : null;
      },
      add: (ship) => {
        const key = keyOf(ship);
        return !!key && afloat().includes(key);
      },
      drop() {},
      all: () => afloat().filter((k) => k !== helmKey() && !gone(k)).length,
      sailTo(x, z) {
        if (!fin(x, z) || !water(x, z)) return 0;
        return give(afloat(), (keys) => {
          const spots = spread(keys, x, z);
          const out = new Map<string, FleetOrder>();
          for (const [k, p] of spots ?? []) out.set(k, { kind: 'sail', x: p.x, z: p.z });
          return out;
        });
      },
    };

    /** A ship casts off with her: from where she lies drawn (her berth), else her mooring. */
    function castOff(key: string): void {
      let at: { x: number; z: number; heading: number } | null;
      try {
        at = drawnAt?.(shipOf(key)) ?? null;
      } catch {
        at = null;
      }
      if (!at || !fin(at.x, at.z, at.heading)) at = whereOf(key);
      if (at) bag.out[key] = { x: at.x, z: at.z, heading: at.heading, order: null };
    }

    return {
      tick(dt) {
        const t = s.played;
        let changed = false;
        const ships = afloat();
        const hk = helmKey();
        const foes = foesOf(ctx).filter((f) => f.afloat);
        for (const f of foes) {
          const w = foeWas.get(f.id);
          if (w && t > w.t) foeWas.set(f.id, { x: f.x, z: f.z, t, vx: (f.x - w.x) / (t - w.t), vz: (f.z - w.z) / (t - w.t) });
          else if (!w) foeWas.set(f.id, { x: f.x, z: f.z, t, vx: 0, vz: 0 });
          // A hit the fleet did not give is hers: that foe is her target.
          const was = takenWas.get(f.id);
          if (was !== undefined && f.taken > was && atHelmOf(ctx)) target = f.id;
          takenWas.set(f.id, f.taken);
        }
        if (target && !foes.some((f) => f.id === target && f.taken < f.hits)) target = null;
        // Her pace and her wake.
        const her = atHelmOf(ctx);
        if (her) {
          if (herWas && t > herWas.t) herPace = 0.7 * herPace + 0.3 * Math.min(4, Math.hypot(her.x - herWas.x, her.z - herWas.z) / (t - herWas.t));
          herWas = { x: her.x, z: her.z, t };
          if (!wake.length || Math.hypot(wake[0]!.x - her.x, wake[0]!.z - her.z) >= 1) wake = [{ x: her.x, z: her.z }, ...wake.slice(0, 80)];
        } else herPace = 0;
        // Ships gone (sold, sunk, sent on a route) are out no more.
        for (const k of Object.keys(bag.out)) if (!ships.includes(k)) delete bag.out[k];
        const lead = leading();
        // Cast off with her: every ship of hers afloat and whole; coming home, back to her.
        if (lead)
          for (const key of ships) {
            if (key === hk || gone(key)) continue;
            const o = bag.out[key];
            if (!o) {
              castOff(key);
              changed = true;
            } else if (o.order?.kind === 'home' || o.moored) {
              o.order = o.order?.kind === 'home' ? null : o.order;
              delete o.moored;
              changed = true;
            }
          }
        const line = lead && her ? stations(withHer().filter((k) => bag.out[k]!.order?.kind !== 'land' && bag.out[k]!.order?.kind !== 'sail'), her) : new Map<string, { x: number; z: number; heading: number }>();
        // Let go of the helm near home, her ships go home; near another pier of hers, they moor round it; further
        // off they lie where they are.
        const nearPier = herWas ? pierNear(herWas.x, herWas.z, FLEET.mooring) : null;
        for (const key of ships) {
          const o = bag.out[key];
          // In her hand: where she is, and nothing else.
          if (key === hk) {
            if (o) Object.assign(o, { x: her!.x, z: her!.z, heading: her!.heading });
            continue;
          }
          if (o && !lead && !gone(key) && nearPier && !o.moored && (o.order === null || o.order.kind === 'fire')) {
            o.order = nearPier.home ? { kind: 'home' } : { kind: 'home', at: { x: nearPier.x, z: nearPier.z } };
            changed = true;
          }
          if (o) {
            // In a fight near her: to her station round the foe; out of it, back to her line.
            if (lead && her && !gone(key) && (o.order === null || o.order.kind === 'fire')) {
              const f = fightFor(key, her, foes);
              const now: FleetOrder | null = f ? { kind: 'fire', foe: f.id } : null;
              if ((o.order?.kind === 'fire' ? o.order.foe : null) !== (f?.id ?? null)) {
                o.order = now;
                if (!f) tell('done', key);
                changed = true;
              }
            } else if (!lead && o.order?.kind === 'fire') o.order = null;
            const order = o.order;
            if (order?.kind === 'home') {
              const m = mooringOf(key, order.at);
              if (m && sail(key, o, m.x, m.z, dt)) {
                if (order.at) {
                  o.order = null;
                  o.moored = true;
                } else delete bag.out[key];
                changed = true;
                continue;
              }
            } else if (order?.kind === 'sail') {
              if (sail(key, o, order.x, order.z, dt)) {
                o.order = null;
                tell('done', key);
                changed = true;
              }
            } else if (order?.kind === 'fire') {
              const f = foes.find((x) => x.id === order.foe)!;
              const stand = FLEET_GUN.reach - FLEET_FIGHT.inside;
              const d = Math.hypot(f.x - o.x, f.z - o.z);
              // (Fighting 06c) Out of range, to her own station round it (never all to one point); in range, or
              // there, her side to it. (Never off it again as it closes: it is fought, not run from.)
              const st = stationOn(key, f, stand);
              if (d > stand + 0.25 && (!st || Math.hypot(st.x - o.x, st.z - o.z) > 1)) sail(key, o, st ? st.x : f.x, st ? st.z : f.z, dt);
              else broadside(key, o, f.x, f.z, dt);
            } else if (order?.kind === 'land') {
              if (order.since === null) {
                // (Lighthouses 08c) There, or held on her run in within FLEET.wade of the point ashore (held again
                // and again, her water taken by the others lying there: within twice that): she lies to, they wade.
                const there = sail(key, o, order.wx, order.wz, dt);
                const held = ways.get(key)?.held ?? 0, off = Math.hypot(o.x - order.x, o.z - order.z);
                if (there || (held > 0 && off <= FLEET.wade) || (held > 2 && off <= FLEET.wade * 2)) {
                  order.since = t;
                  changed = true;
                }
              } else if (t - order.since >= FLEET.setDown - 1e-6) {
                const q = squadsOn(key)[0];
                if (q) {
                  q.state = 'ashore';
                  q.ship = null;
                  bag.ashore[String(q.id)] = { x: order.x, z: order.z, at: t };
                  tell('landed', key, q.id);
                  const l: Landed = { squad: q.id, ship: shipOf(key), x: order.x, z: order.z, at: t };
                  for (const fn of listeners.get(ctx) ?? []) {
                    try {
                      fn(l);
                    } catch {
                      // a listener's fault is its own
                    }
                  }
                  order.since = t;
                  changed = true;
                }
                // Empty: back to her line (or, her not at the helm, she lies off the beach).
                if (!squadsOn(key).length) {
                  o.order = null;
                  changed = true;
                }
              }
            } else {
              // No gun, an armed foe near: out of its reach. Else her station in the line (her not leading: she lies).
              let near: Foe | null = null, nd = Infinity;
              if (gunsOf(key) === 0)
                for (const f of foes) {
                  const d = Math.hypot(f.x - o.x, f.z - o.z);
                  if (f.armed && d < f.armed.reach + FLEET.keepOut && d < nd) [near, nd] = [f, d];
                }
              const st = line.get(key);
              if (near) {
                const [dx, dz] = directionOf(headingOf(o.x - near.x, o.z - near.z));
                sail(key, o, o.x + dx * 4, o.z + dz * 4, dt);
              } else if (st) keep(key, o, st, dt);
            }
          }
          const at = whereOf(key);
          if (at && !gone(key)) shoot(key, at, foes, bag.out[key]?.order ?? null, t);
        }
        // (Fighting 12) Never drawn into each other: two of her hulls nearer than FLEET.clear as drawn, the one lower in
        // her list (never hers at the helm) eased off along the line between them, onto water no deeper ashore.
        {
          const list = afloat().filter((k) => !gone(k) && (k === hk || bag.out[k]));
          const ranked = [...(hk && list.includes(hk) ? [hk] : []), ...list.filter((k) => k !== hk)];
          for (let j = 1; j < ranked.length; j++) {
            const k = ranked[j]!, o = bag.out[k];
            if (!o) continue;
            for (let i = 0; i < j; i++) {
              const m = ranked[i]!, p = m === hk ? her : bag.out[m];
              if (!p) continue;
              const gap = hullGap(drawn(k, o), drawn(m, p));
              if (gap >= FLEET.clear) continue;
              const d = Math.hypot(o.x - p.x, o.z - p.z) || 1e-6, ux = (o.x - p.x) / d || 1, uz = (o.z - p.z) / d;
              const step = Math.min(FLEET.clear - gap + 0.01, FLEET.ease * dt);
              let eased = false;
              for (const [vx, vz] of [[ux, uz], [-uz, ux], [uz, -ux]] as const) {
                const x = o.x + vx * step, z = o.z + vz * step;
                if (water(x, z) && hullOk(k, o, x, z, o.heading) && hullGap(drawn(k, { x, z, heading: o.heading }), drawn(m, p)) > gap) {
                  [o.x, o.z] = [x, z];
                  changed = true;
                  eased = true;
                  break;
                }
              }
              // (Lighthouses 08c) She can be eased no way (hard by the shore), or both under way into each other: the
              // other is too, if not hers at the helm.
              const q = m === hk ? null : bag.out[m];
              if (q && (!eased || hullGap(drawn(k, o), drawn(m, q)) < FLEET.clear / 2))
                for (const [vx, vz] of [[-ux, -uz], [uz, -ux], [-uz, ux]] as const) {
                  const x = q.x + vx * step, z = q.z + vz * step;
                  if (water(x, z) && hullOk(m, q, x, z, q.heading) && hullGap(drawn(m, { x, z, heading: q.heading }), drawn(k, o)) > gap) {
                    [q.x, q.z] = [x, z];
                    changed = true;
                    break;
                  }
                }
            }
          }
        }
        // The balls come down.
        const flying: FleetBall[] = [];
        for (const b of balls) {
          if (b.lands > t + 1e-9) {
            flying.push(b);
            continue;
          }
          const f = foesOf(ctx).find((x) => x.id === b.foe);
          const hit = !!f && Math.hypot(b.x - f.x, b.z - f.z) <= f.r;
          falls.push({ ship: b.ship, foe: b.foe, x: b.x, z: b.z, at: b.lands, hit });
          if (hit) {
            strikeFoe(ctx, b.foe);
            const g = foesOf(ctx).find((x) => x.id === b.foe);
            if (g) takenWas.set(g.id, g.taken);
          }
          changed = true;
        }
        balls = flying;
        if (falls.length && falls[0]!.at < t - FLEET.kept) falls = falls.filter((f) => f.at >= t - FLEET.kept);
        if (told.length && told[0]!.at < t - FLEET.kept) told = told.filter((x) => x.at >= t - FLEET.kept);
        return changed;
      },
      api,
    };
  },
});
