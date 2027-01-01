// Her fleet (Fighting, order 06a; order 11: it follows her; Sea 35: fleet command by mooring). Pure. Drawn by 06b and 11.
//
// Nothing is picked and no order is clicked. She sails her own ship at the helm (`atHelmOf`).
//
// (Sea 35, Derek 2026-12-20: "When you moor a boat, it's stuck. If it's an unmoored boat, then if it's within some
// distance of your boat, it will come to your boat's aid and join your fleet. That's how fleet command should work.")
//   moored     a ship lying at home (no record: drawn at her berth by Ships) or moored at a pier of hers (`moored`,
//              its `pier`: the sea's Moor, `tie`). She never moves by herself: not when the flagship sails off, not in a
//              fight, not on a reload. Taking her helm, or Cast off (`loose`), unmoors her where she lies.
//   with her   an unmoored ship within FLEET.join columns of the ship at the helm comes to her and sails in her line (a
//              loose line abreast and astern of her, `stations`, FLEET.apart columns of water between hulls, at the
//              slower of her pace and theirs; where a station lies over land she takes her wake), and fights with her;
//              she keeps with her however far she falls behind, and hurries to catch up (FLEET.hurry). Not saved: on a reload, the next helm gathers again.
//   in file    (Fighting 57) in narrow water (a canal, a hole in a wall) they come after her one behind another, where she has gone
//              (./file.ts), and fire at whatever bears; at any time one in her way gives way to her and never holds her.
//   fighting on (Fighting 32, Derek 2026-12-25: "if you moor, the fight just seems to end … the fight should continue
//              regardless") nobody at a helm and a fight on: her fleet has a lead of its own (`leadNow`: the ship she last
//              had, else the strongest unmoored one near), sailed by her mate (../mate/mate.ts); the others keep with it
//              and fight as they do with her. The foes take it for hers at the helm (foes.ts `leadOf`). Not saved.
//   lying      an unmoored ship out of that range, or any ship when nobody is at a helm and no foe is on her, lies still.
//              Nothing sails anyone home and no ship sails across the world to find her.
//   left       the ship she leaves the helm of lies where the helm let her go (her record is kept where she is at the
//              helm; the sea tells where she glides to a stop, `lies`). Before Sea 35 the fleet kept no record of the
//              ship in her hand: let go far out, the fleet put her back at her home mooring and Ships glided her there
//              across the world (held by every shore on the way: the jittery hops home), and every ship of hers at home
//              cast off and sailed out to wherever she was.
// A ship is `'first'` (the first boat) or a shipyard ship's id.
//
// Firing: every ship of hers fires by herself each reload, her ring at 02a's `own` (one ball in two hits): at the
// foe she last hit or fired at (`target`: her hits are seen as a foe's hits that were not the fleet's; what she fires
// at the shell tells with `mark`) if it bears in reach, else at the nearest foe that does. In a fight (her target,
// or an armed foe, within FLEET_FIGHT.engage of her) each gunned ship with her leaves the line for her own station round
// that foe, FLEET_FIGHT.inside columns inside her gun's reach, side on, and comes back to her line once it is beaten or
// left FLEET_FIGHT.leash behind. A ship with no gun keeps out of the nearest armed foe's reach. Foes fire back by the
// duel's rule (src/life/lights/fighting/duel/): every ship out is claimed for the foes to see (`claimShips`), and so is
// a ship moored where a foe's home holds her.
//
// Her target, picked (Fighting 17): T at the helm names an enemy ship (`focus`, not saved; the shell picks the one
// nearest her crosshair). Every gunned ship of hers with her within FOCUS.reach of her leaves her line for her station
// round it, side on, and fires at it first, until it is beaten, gone, or she picks another or none. Her hand's own
// target (the foe she last hit) waits under it. Whether the way to pick was taught is saved (`taught`).
//
// Beaten (Fighting 12): at her last hit a ship of hers goes down where she is and is lost for good (the duel's:
// ../duel/duel.rules.ts `sink`, which takes her out of her ships); a sinking ship is seen by no foe and fires no more.
//
// Where ships lie at home: the home pier (`moor(x, z)`, told by the shell: the first boat's berth) and the open water
// round it, FLEET.moor columns apart, the first boat first, then by id.
//
// Its bag (`state.content.fleet`): the home pier, each ship out (where, her bow, moored or not and at which pier), the
// shots fired, and whether the one line was said. An older save's orders are let go: a ship going home lies at home, one
// on her way to another pier of hers lies where she was, moored there; one with her or lying lies where she was,
// unmoored (the squads set ashore of such a save are read and dropped). Balls in the air, reloads and her target are
// not saved.

import { SEA_Y } from '@/core/grid';
import { hyp } from '@/core/hyp';
import { rand } from '@/core/rand';
import { atHelmOf, letHerGo, burnFoe, claimShips, craftKey, enemy, goneOf, FOE_HULL, foeById, foesOf, keepLead, leadCarried, slowFoe, strikeFoe, type Foe, type FoeClaim, type FoeHer, type FoeCraft, type ShipClaim } from '@/empire/lights/fighting/foes';
import { wrecksOf } from '@/empire/lights/fighting/hulls';
import { gunsStill } from '@/empire/lights/fighting/shaken';
import { powerOf } from '@/empire/lights/lighthouses/powers';
import { drumShare, fleetHitShare, GEAR_FX, hitShare, reachMore, reloadShare, shotFxOf } from '@/empire/lights/sea/gear';
import { broadside as twoSided, furtherOf, reloadOf, SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { CRAFT, SHIP_KINDS } from '@/empire/lights/sea/tuning';
import { hasTubes } from '@/empire/lights/sea/boats';
import { craftUpKey, gunsWith, levelsOf } from '@/empire/lights/sea/upgrades';
import { itemGuns } from '@/empire/lights/sea/items';
import { Keeper, laneOf, layingWay, PointWay, withHulls, type Lane, type Laying, type RoundWay } from '@/empire/voyage/keepoff';
import { directionOf, headingOf, drawnHullOf as craftHull, HULL_GAP, hullGap, hullOf as seaHull, overlapOf, turnFrom, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { craftSea, depthIn, hullMay, SOLID_TOL, solidOfSea } from '@/empire/voyage/solid';
import { upHigh } from '../blast/aim-gun';
import { meetsDome, onDome, strikeDome } from '../blast/shield';
import { raise, stopBall, type Stopped } from '../blast/arc';
import { boxOfFoe, hullLeft } from '../duel/duel.rules';
import { rackOf } from '../../sea/firecracker/rack.rules';
import { fireworkOf, type FireworkDid } from '../../sea/firework/firework.rules';
import { heldOf } from '../kraken/held';
import { battleOf, dangersOf } from '../mate/danger';
import { Mate, MATE } from '../mate/mate';
import { asideOf, FILE, narrow, Trail } from './file';
import { keptOut } from '../siege/siege.rules';

/** (Platform 38) Bits of a way laid in one tick (keepoff.ts `layingWay`), and how far she may sail on from where one being laid begins (columns: her way is shifted by as much). */
const BITS = 30, ADRIFT = 0.9;
/** Columns round a place looked over for clear water to lay a ship on; how deep in a wall (columns) a ship loaded from a save is freed. */
const CLEAR_BY = 18, WEDGED = 0.6;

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
  /** Way-finding: columns of sea round the ships and their point it looks over, at least. */
  box: 24,
  /** (Sea 19d) Seconds she makes no way before her way is laid again from where she lies. */
  relay: 1.5,
  /** (Sea 55) Her way round a foe's rocks: the arc to its next point (radians). */
  rounds: 0.6,
  /** (Fighting 32) Columns nearer her foe a ship goes that has no room to turn her side to it where she lies. */
  closer: 4,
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
  /**
   * (Sea 35) Columns from the ship at the helm within which an unmoored ship of hers comes to her and joins her line:
   * a quarter past the helm chart's rim (src/life/lights/sea/chart/chart.ts CHART.reach, 44), as every gun's reach grew
   * (Fighting 32; 44 and 60 before). Once with her she keeps with her until she is `leave` columns behind.
   */
  join: 55,
  /** (2026-12-31, a beta player: "u can just lose ships if ur lead ship is too fast") Only as the lead is another ship, or is set down elsewhere: under way none is left. */
  leave: 75,
  /** Columns from the lead at which a ship of her line begins to hurry, over how many more she hurries most, and by how much. */
  hurry: { from: 16, over: 30, most: 0.7 },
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
 * (Fighting 32) Every gun reaches a quarter further, and these with it: 18, 2.5 and 26 before.
 */
export const FLEET_FIGHT = { engage: 23, inside: 3, leash: 33 };

/**
 * Her gun as 02a sets it (src/life/lights/sea/acts/gun.rules.ts `GUN` and `own`; the rules may not import a life
 * file, and fleet.test.ts holds the two the same): reach from bow, middle or stern; the arc off bow and stern where
 * it does not bear; seconds in the air; reload; the ring nobody's hand is on (one ball in two hits a FOE_HULL).
 */
/** (Fighting 17) Her picked target is fought by her ships while it lies within `reach` columns of her. */
export const FOCUS = { reach: 50 } as const;

export const FLEET_GUN = { reach: 19, arc: 35, flight: 1, reload: 3.6, own: FOE_HULL * Math.SQRT2 } as const;

/**
 * (Fighting 44) The Firecracker sends rockets from her own rack: one every so often while it lasts, a high slow arc led onto
 * where the foe will be, wide by as much as `off`; it bursts this high over the water.
 */
export const FLEET_ROCKET = { every: 2.4, flight: 1.7, by: 0.035, off: 3.4, up: 1.3 } as const;

/** (Lighthouses 08c) Her pace at the helm (columns a second) under which she lies to: her ships lay their ways round her. */
const LYING = 0.5;

/** Half a hull (columns): reach is measured from her bow, middle or stern. */
const HALF = 1.5;

/** One of her ships: the first boat, or a shipyard ship by id. */
export type FleetShip = number | 'first';

/**
 * What a ship out is about. With none she keeps her station in her line (or lies where she is, her not at the helm).
 * `fire` is a fight she is in, chosen each tick (never saved); `sail` is a ship sent home (./homeward.rules.ts, which
 * keeps who) and the sea's solid check's (never saved).
 */
export type FleetOrder =
  | { kind: 'sail'; x: number; z: number }
  | { kind: 'fire'; foe: string }
  | { kind: 'home'; at?: { x: number; z: number } };

interface Out {
  x: number;
  z: number;
  heading: number;
  order: FleetOrder | null;
  /** (Lighthouses 08b; Sea 35) Moored at a pier of hers: she never moves by herself till her helm is taken or she is cast off. */
  moored?: boolean;
  /** (Sea 35) The pier she is moored at (home's, or another of hers), when it is known. */
  pier?: { x: number; z: number };
}


/** A ship's key as saved: the first boat, or any kind of hers (Sea 43: the ironclad and the Boatyard's boats too) and her id. */
const OUT_KEY = new RegExp(`^(first|(${SHIP_KINDS.join('|')})-\\d+)$`);

export interface FleetBag {
  home: { x: number; z: number } | null;
  /** (Lighthouses 08b) Her other piers (a fort's jetty she has won): her ships moor there too, and cast off from there with her. */
  piers: { x: number; z: number }[];
  /** Each ship out of harbour by her key (`first`, `cog-3`). */
  out: Record<string, Out>;
  shots: number;
  /** (Order 11) The one line, that her ships follow her and fire by themselves, was said. */
  said: boolean;
  /** (Fighting 17) The way to pick her fleet's target (T) was taught. */
  taught: boolean;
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
  /** (Fighting 35) Laid on a gun up there: how high, and how much higher it is lobbed (../blast/arc.ts `raise`). */
  y?: number;
  lob?: number;
  /** (Lighthouses 11) What stood in its way: it bursts there. */
  stop?: Stopped;
  /** (Fighting 44) A firework rocket, not a ball: which of hers it is, by its colours. */
  rocket?: number;
}

export interface FleetFall {
  ship: string;
  foe: string;
  x: number;
  z: number;
  at: number;
  hit: boolean;
  stop?: Stopped;
  /** (Fighting 44) A rocket's burst: its colours, and what it did. */
  rocket?: { n: number; did: FireworkDid };
}

/** What happened, for the drawing: a ship going home, an order done. */
export interface FleetTold {
  what: 'home' | 'done';
  at: number;
  ship: FleetShip;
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
  /**
   * (Sea 35) Where she lies: in her hand (`helm`), at home (`home`: no record, at her berth, or moored at the home
   * pier), moored at another pier of hers (`moored`), with her (`with`), or lying at sea unmoored (`sea`).
   */
  lies: 'helm' | 'home' | 'moored' | 'with' | 'sea';
  helm: boolean;
  guns: number;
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
  /** (Home 30) An enemy afloat lies within this many columns of the ship she steers (none steered: no). */
  enemyWithin(columns: number): boolean;
  ships(): FleetShipView[];
  readonly balls: readonly FleetBall[];
  readonly falls: readonly FleetFall[];
  readonly told: readonly FleetTold[];
  /** The one line was said (and is said no more). */
  readonly said: boolean;
  say(): void;
  /** (Fighting 17) Her fleet's target, picked with T (null: none): true if it was taken (an enemy afloat, not beaten). */
  focus(foe: string | null): boolean;
  /** (Fighting 17) Her fleet's picked target now (null: none). Not saved. */
  readonly focused: string | null;
  /** (Fighting 17) The way to pick it was taught (said once in a game). */
  readonly taught: boolean;
  teach(): void;
  /** (Fighting 32) Nobody at a helm and a fight on: the ship that leads her fleet on by itself (null: none). */
  readonly lead: FleetShip | null;
  /** (Fighting 32) Nobody at a helm: this ship is sailed on in the fight by her own crew now, not lying where the helm left her. */
  sailsOn(ship: FleetShip): boolean;
  /** (Fighting 57) That hull (`ship:3`, `first`) is a ship with her, out of her way by itself: it never holds her. */
  yields(what: string): boolean;
  /** The home pier (the shell tells it: the first boat's berth). */
  moor(x: number, z: number): void;
  /** (Lighthouses 08b) A pier of hers besides home (a won fort's jetty): let go of the helm near it, her ships moor round it. */
  pier(x: number, z: number): void;
  readonly piers: readonly { x: number; z: number }[];
  /** Lays a ship out at (x, z) now, unmoored (a prepared scene, or the shell). */
  lay(ship: FleetShip, x: number, z: number, heading: number): boolean;
  /** Lays her out on the open water nearest (x, z) that a ship could sail to from `from`, clear of walls, land and every hull. */
  layClear(ship: FleetShip, x: number, z: number, heading: number, from: { x: number; z: number }): boolean;
  /**
   * (Sea 35) Moors a ship where she lies at (x, z, heading), at `pier` (home's or another of hers; left out: the
   * nearest of hers, else none named). She never moves by herself till her helm is taken or she is cast off.
   */
  tie(ship: FleetShip, x: number, z: number, heading: number, pier?: { x: number; z: number }): boolean;
  /**
   * (Home 34) Sends a ship by herself: `home`, to her mooring at the home pier, where she is tied up again; or a ship of
   * hers, to open water close by it. She casts off if she lies moored. False: she is at the helm, or there is no way.
   */
  sendTo(ship: FleetShip, to: 'home' | FleetShip): boolean;
  /** (Sea 35) Casts a moored ship off (at home: from where she is drawn); (Sea 39) moored or lying anywhere, she comes to the ship at the helm. False: she is with her already. */
  loose(ship: FleetShip): boolean;
  /**
   * (Sea 35) The ship the sea last had in hand lies at (x, z, heading) now (gliding to a stop after the helm is left,
   * or coming into her berth): nobody is at her helm any more, and her record follows. Nothing if she has no record (at
   * home).
   */
  lies(ship: FleetShip, x: number, z: number, heading: number): void;
  /** (Sea 35) Where a ship lies now (her record; at home, where she is drawn, else her mooring), or null. */
  where(ship: FleetShip): { x: number; z: number; heading: number } | null;
  /** (Fighting 33) She lies at a dock of hers: at home, moored, or anywhere within FLEET.mooring of a pier of hers. */
  docked(ship: FleetShip): boolean;
  /** (Home 32) She sails to (x, z) by herself, whoever is at the helm (./homeward.rules.ts); null: she stops where she is. */
  send(ship: FleetShip, x: number | null, z?: number): boolean;
  /** (Home 32) She is home: her record goes, and Ships brings her in to her berth from where she is. */
  settle(ship: FleetShip): void;
  /** The home pier, once the shell has told it. */
  readonly home: { x: number; z: number } | null;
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
  if (o.kind === 'home') {
    const a = rec(o.at);
    return fin(a.x, a.z) ? { kind: 'home', at: { x: a.x as number, z: a.z as number } } : { kind: 'home' };
  }
  return null;
}

const shipOf = (key: string): FleetShip => (key === 'first' ? 'first' : Number(key.slice(key.lastIndexOf('-') + 1)));

/** A way over water to one point: steps to it from each water cell in a box round it (-1: none). */
export interface Field {
  x0: number;
  z0: number;
  w: number;
  h: number;
  d: Int32Array;
}

const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** The way over water from (cx, cz), steps of 8 ways within `r` (a field of steps, -1 where not come to). A hull fits
 *  water with water all round it, but within 2 of the start (a shore, a pier), and never cuts a corner of land.
 *  (Platform 16) With `goals`, it stops once the nearest goal's ring is all laid: every goal as few steps away as the
 *  nearest has its steps, as the whole field would give them; farther ones may read -1. */
/** (Fighting 52) Water with water all round it, each column of a sea looked at once: seven ships among ruins lay a way each second. */
const rooms = new WeakMap<object, Uint8Array>();
function roomy(water: (x: number, z: number) => boolean, x: number, z: number): boolean {
  const all = (): boolean => water(x, z) && N8.every(([a, b]) => water(x + a, z + b));
  if (x < 0 || z < 0 || x >= ACROSS || z >= ACROSS) return all();
  let known = rooms.get(water);
  if (!known) rooms.set(water, (known = new Uint8Array(ACROSS * ACROSS)));
  const i = x + z * ACROSS;
  return (known[i] ||= all() ? 1 : 2) === 1;
}
const ACROSS = 1024;
export function layWay(cx: number, cz: number, r: number, water: (x: number, z: number) => boolean, goals?: readonly { x: number; z: number }[]): Field {
  const x0 = cx - r, z0 = cz - r, w = 2 * r + 1, h = 2 * r + 1;
  const goal = new Set<number>();
  for (const g of goals ?? []) {
    const gx = Math.floor(g.x) - x0, gz = Math.floor(g.z) - z0;
    if (gx >= 0 && gz >= 0 && gx < w && gz < h) goal.add(gx + gz * w);
  }
  let stop = Infinity;
  const d = new Int32Array(w * h).fill(-1);
  const wet = new Int8Array(w * h);
  const isWet = (x: number, z: number): boolean => {
    if (x < x0 || z < z0 || x >= x0 + w || z >= z0 + h) return false;
    const i = x - x0 + (z - z0) * w;
    // (Sea 19b) A way a hull fits down: water with water all round it, but at the point itself (a shore, a pier).
    if (!wet[i]) wet[i] = (Math.max(Math.abs(x - cx), Math.abs(z - cz)) <= 2 ? water(x, z) : roomy(water, x, z)) ? 1 : 2;
    return wet[i] === 1;
  };
  if (isWet(cx, cz)) {
    const q: number[] = [cx - x0 + (cz - z0) * w];
    d[q[0]!] = 0;
    if (goal.has(q[0]!)) stop = 0;
    for (let k = 0; k < q.length; k++) {
      const i = q[k]!, x = (i % w) + x0, z = Math.floor(i / w) + z0;
      if (d[i]! >= stop) break; // the nearest goal's ring is all laid
      for (const [dx, dz] of N8) {
        const nx = x + dx, nz = z + dz;
        if (!isWet(nx, nz)) continue;
        if (dx && dz && (!isWet(x + dx, z) || !isWet(x, z + dz))) continue; // no cutting a corner of land
        const j = nx - x0 + (nz - z0) * w;
        if (d[j] !== -1) continue;
        d[j] = d[i]! + 1;
        if (goal.has(j) && d[j]! < stop) stop = d[j]!;
        q.push(j);
      }
    }
  }
  return { x0, z0, w, h, d };
}

/** (Fighting 31) Her fleet on a context, for another rules to lay a ship in it (a wonder's gift). */
const fleets = new WeakMap<Ctx, Fleet>();
export const fleetOf = (ctx: Ctx): Fleet | null => fleets.get(ctx) ?? null;

export default defineRules<FleetBag, Fleet>({
  name: 'fleet',
  read(saved) {
    const o = rec(saved);
    const h = rec(o.home);
    const out: Record<string, Out> = {};
    for (const [k, raw] of Object.entries(rec(o.out))) {
      const v = rec(raw);
      if (!OUT_KEY.test(k) || !fin(v.x, v.z)) continue;
      const order = readOrder(v.order);
      // (Fighting 12) A ship going home in the save (a crippled one, before order 12) lies at her mooring, whole.
      if (order?.kind === 'home' && !order.at) continue;
      // (Lighthouses 08b) One on her way to moor at another pier of hers lies where she was, moored.
      const moored = v.moored === true || order?.kind === 'home';
      const p = rec(v.pier), at = order?.kind === 'home' ? order.at : undefined;
      const pier = fin(p.x, p.z) ? { x: p.x as number, z: p.z as number } : at;
      out[k] = { x: v.x as number, z: v.z as number, heading: num(v.heading, 0), order: order?.kind === 'home' ? null : order, ...(moored ? { moored: true } : {}), ...(moored && pier ? { pier } : {}) };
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
      shots: Math.max(0, Math.floor(num(o.shots, 0))),
      said: o.said === true,
      taught: o.taught === true,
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
      const f = moving ? foesNow().find((x) => x.id === foe) : foeById(ctx, foe);
      return !!f && hyp(f.x - o.x, f.z - o.z) <= FLEET_GUN.reach + furtherOf(craftOfKey(key).kind) + FLEET.room;
    };
    const roomIf = (a: string, b: string, h: HullBox): HullBox => (engaged(a) || engaged(b) ? roomy(h) : h);
    /**
     * (Fighting 57) While her ships are being moved, one tick's worth, no foe moves and no ship of hers comes or goes: both are listed once
     * for it (every step a ship thinks of asked for them again, some hundreds a tick). Outside it they are asked for as ever.
     */
    let moving = false, foesThen: Foe[] | null = null, oursThen: string[] | null = null;
    const foesNow = (): Foe[] => (moving ? (foesThen ??= foesOf(ctx)) : foesOf(ctx));
    /** (Fighting 06c) Every foe afloat near (x, z), its hull with FLEET.room round it. */
    const foeHulls = (x: number, z: number, within: number): HullBox[] =>
      foesNow()
        .filter((f) => f.afloat && hyp(f.x - x, f.z - z) <= within)
        .map((f) => roomy({ x: f.x, z: f.z, heading: f.heading ?? 0, long: f.long ?? f.r * 2, beam: f.beam ?? (f.long ?? f.r * 2) / 3 }))
        .concat(wrecksOf(ctx).filter((w) => hyp(w.x - x, w.z - z) <= within).map((w) => roomy({ ...w })));
    /** (Fighting 06c) Her hull at (x, z, h) no deeper in any other ship's or foe's room than it lies now. */
    const roomOk = (key: string, o: { x: number; z: number; heading: number }, x: number, z: number, h: number): boolean => {
      const now = boxOf(key, o.x, o.z, o.heading), next = boxOf(key, x, z, h);
      const near = hyp(now.long, now.beam) + 10;
      const rooms = foeHulls(o.x, o.z, near);
      for (const k2 of afloat()) {
        const p2 = k2 === key ? null : whereOf(k2);
        if (p2 && hyp(p2.x - o.x, p2.z - o.z) <= near) rooms.push(roomIf(key, k2, boxOf(k2, p2.x, p2.z, p2.heading)));
      }
      // (Fighting 27) Nor her hull itself deeper into a foe's or a consort's: how deep two rooms lie says less than it seems of the hulls in them.
      return rooms.every((m) => overlapOf(next, m) <= overlapOf(now, m) + 1e-9) && clearOfFoes(key, o, { x, z, heading: h }) && clearOfOurs(key, o, { x, z, heading: h });
    };
    /** (Fighting 27) Her hull at `to` no deeper in any foe's hull than at `o` (no room kept). */
    const clearOfFoes = (key: string, o: { x: number; z: number; heading: number }, to: { x: number; z: number; heading: number }, ships = false): boolean => {
      // (`ships`: not what stands on a wall, whose foot she is kept off as it is.)
      const near = foesNow().filter((f) => f.afloat && !f.passes && !(ships && !water(f.x, f.z)) && hyp(f.x - to.x, f.z - to.z) < 14).map((f): HullBox => boxOfFoe(f)).concat(wrecksOf(ctx).filter((w) => hyp(w.x - to.x, w.z - to.z) < 20));
      if (!near.length) return true;
      const now = drawn(key, o), next = drawn(key, to);
      return near.every((m) => overlapOf(next, m) <= overlapOf(now, m) + 1e-9);
    };
    /** (Fighting 27) The same for her other ships' hulls. */
    const clearOfOurs = (key: string, o: { x: number; z: number; heading: number }, to: { x: number; z: number; heading: number }): boolean => {
      const now = drawn(key, o), next = drawn(key, to);
      return [...afloat()].every((k2) => {
        const p = k2 === key ? null : whereOf(k2);
        if (!p || hyp(p.x - to.x, p.z - to.z) >= 14) return true;
        const m = drawn(k2, p);
        return overlapOf(next, m) <= overlapOf(now, m) + 1e-9;
      });
    };
    /** (Fighting 27) As she is dragged: her hull no deeper in any hull, or in anything built or ashore, than it lies now (no room kept). */
    const draggedOk = (key: string, o: { x: number; z: number; heading: number }, x: number, z: number, h: number): boolean => {
      const wide = (b: HullBox): HullBox => ({ ...b, long: b.long + 2 * HULL_GAP, beam: b.beam + 2 * HULL_GAP });
      const now = wide(drawn(key, o)), next = wide(drawn(key, { x, z, heading: h }));
      const hulls: HullBox[] = [];
      // (A kraken's arm holds her where it lies.)
      for (const f of foesNow()) if (f.afloat && !f.passes && f.owner !== 'kraken' && hyp(f.x - x, f.z - z) < 14) hulls.push(boxOfFoe(f));
      for (const k2 of afloat()) {
        const p = k2 === key ? null : whereOf(k2);
        if (p && hyp(p.x - x, p.z - z) < 14) hulls.push(drawn(k2, p));
      }
      return hullOk(key, o, x, z, h) && (!solid || hullMay(solid, drawn(key, { x, z, heading: h }), drawn(key, o))) && hulls.every((m) => overlapOf(next, m) <= overlapOf(now, m) + 1e-9);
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
    const afloat = (): readonly string[] => (moving ? (oursThen ??= afloatNow()) : afloatNow());
    const afloatNow = (): string[] => {
      const out: string[] = [];
      if (s.boatRepaired && !gone('first') && !s.sea.sunk.some((h) => h.ship === null && h.kind === 'first')) out.push('first');
      for (const sh of [...s.ships].sort((a, b) => a.id - b.id)) if (sh.state === 'idle') out.push(craftKey({ kind: sh.kind, ship: sh.id }));
      const hk = helmKey();
      if (hk && !out.includes(hk)) out.push(hk);
      return out;
    };
    /** (Fighting 44) She fights with rockets from her deck, not guns. */
    const tubed = (key: string): boolean => hasTubes(craftOfKey(key).kind);
    const armed = (key: string): boolean => gunsOf(key) > 0 || (tubed(key) && !gone(key));
    const gunsOf = (key: string): number => {
      if (gone(key) || tubed(key)) return 0;
      // (Slice 05) Her guns' upgrades: one more a side a level (the dock card's).
      const more = levelsOf(s.sea?.up, craftUpKey(craftOfKey(key)));
      if (key === 'first') return gunsWith(rec(s.content.gun).fitted === true ? 1 : 0, more);
      const kind = key.slice(0, key.lastIndexOf('-')) as keyof typeof SHIP_WAR.guns;
      const g = SHIP_WAR.guns[kind] ?? 0;
      return itemGuns(s.content, Number(key.slice(key.lastIndexOf('-') + 1)), gunsWith(twoSided(kind) ? g / 2 : g, more));
    };
    const speedOf = (key: string): number => {
      const kind = (key === 'first' ? 'first' : key.slice(0, key.lastIndexOf('-'))) as keyof typeof CRAFT;
      return (CRAFT[kind]?.top ?? CRAFT.cog.top) * (ctx.craftPace?.(craftOfKey(key)) ?? 1) * (hurries.get(key) ?? 1);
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
          if (N8.every(([a, b]) => water(x + a, z + b)) && water(x, z) && depthIn(solid!, boxOf('cog-0', x + 0.5, z + 0.5, 0)) <= SOLID_TOL) cells.push({ x: x + 0.5, z: z + 0.5, d: hyp(x + 0.5 - home.x, z + 0.5 - home.z) });
        }
      cells.sort((a, b) => a.d - b.d || a.z - b.z || a.x - b.x);
      const spots: { x: number; z: number }[] = [];
      for (const c of cells) {
        if (spots.length >= n) break;
        if (spots.every((p) => hyp(p.x - c.x, p.z - c.z) >= apart - 1e-9)) spots.push({ x: c.x, z: c.z });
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
        const d = hyp(p.x - x, p.z - z);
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
    /** (Platform 16) With `goals` the way is laid only as far as the nearest of them (`layWay`); not kept for others. */
    function fieldTo(tx: number, tz: number, from: readonly { x: number; z: number }[], goals?: readonly { x: number; z: number }[]): Field {
      const far = Math.max(0, ...from.map((p) => hyp(p.x - tx, p.z - tz)));
      const r = Math.ceil((far + FLEET.box) / 16) * 16;
      const cx = Math.floor(tx), cz = Math.floor(tz);
      const key = `${cx},${cz},${r}`;
      seaNow();
      const had = fields.get(key);
      if (had) return had;
      const f = layWay(cx, cz, r, seaNow() ?? water, goals);
      if (goals) return f;
      if (fields.size > 48) fields.clear();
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
    const ways = new Map<string, { tx: number; tz: number; solid: Solid; way: PointWay; lane: Lane; keeper: Keeper; walled: boolean; astern: number; held: number; clear: { moves: { heading: number; by: number }[]; wait: number } | null; quit: boolean; shift: { x: number; z: number }; laid: number }>();
    /**
     * (Platform 38) A way being laid, BITS of it a tick for all her ships together: round a coast and a fight it took 42 ms in one frame.
     * Most are laid within the tick they are wanted in. Till then she sails on by the way she has, ADRIFT at most from where the new one
     * begins, or lies still. Not saved: begun again.
     */
    const laying = new Map<string, { tx: number; tz: number; solid: Solid; from: { x: number; z: number; heading: number }; held: number; by: Laying<RoundWay> }>();
    let bits = { t: NaN, left: 0 };
    const layOn = (by: Laying<RoundWay>): RoundWay | null => {
      if (bits.t !== s.played) bits = { t: s.played, left: BITS };
      while (bits.left > 0) {
        bits.left--;
        const r = by.next();
        if (r.done) return r.value;
      }
      return null;
    };

    // ── her ships, for the foes to see ──
    // (Platform 33) The waters armed foes hold, listed once a tick and only for a ship lying moored: every foe was, for
    // everybody who asks which of her ships are seen, a score of times a frame.
    let held: { t: number; homes: { x: number; z: number; r: number }[] } = { t: NaN, homes: [] };
    const homesHeld = (): { x: number; z: number; r: number }[] => {
      if (held.t !== s.played) held = { t: s.played, homes: foesOf(ctx).flatMap((f) => (f.armed && f.home ? [f.home] : [])) };
      return held.homes;
    };
    function seenByFoes(): ShipClaim[] {
      const out: ShipClaim[] = [], all = afloat();
      // (Platform 33: where each lies moored, `mooringOf` of them all at once.)
      let spots: { x: number; z: number }[] | null = null;
      for (let i = 0; i < all.length; i++) {
        const key = all[i]!;
        if (gone(key)) continue;
        const o = bag.out[key];
        let at: { x: number; z: number; heading: number } | null = o ?? null;
        if (!at && homesHeld().length) {
          const m = (spots ??= moorings(all.length))[i];
          if (m && homesHeld().some((h) => hyp(m.x - h.x, m.z - h.z) <= h.r)) at = { ...m, heading: 0 };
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
    /** (Fighting 17) Her picked target (not saved). */
    let focus: string | null = null;
    const takenWas = new Map<string, number>();
    /** Where she was at the helm last (not saved: after a load her ships lie where they are), and her pace. */
    let herWas: { x: number; z: number; t: number } | null = null;
    /** (Fighting 19) Her ship at the helm last tick (its key) and where she was. */
    let hkWas: string | null = null;
    let herLast: { x: number; z: number; heading: number } | null = null;
    let herPace = 0;
    /** Her wake: where she has been at the helm, a column apart, the newest first (a station over land takes it). */
    let wake: { x: number; z: number }[] = [];
    let drawnAt: ((ship: FleetShip) => { x: number; z: number; heading: number } | null) | null = null;
    /** (Sea 35) The unmoored ships with her (keys): joined within FLEET.join of her, kept till FLEET.leave behind. Not saved. */
    const joined = new Set<string>();
    /** (Sea 39) Ships told to join from afar: with her however far they are, till they have come within FLEET.join. Not saved. */
    const called = new Set<string>();
    /** How much faster than her own pace each ship lagging behind the lead sails now (1: her own). Not saved. */
    const hurries = new Map<string, number>();
    let freed = false;
    let leadWas: { key: string | null; x: number; z: number } | null = null;
    /** She is at a helm: the unmoored ships near her are hers to lead (Sea 35: wherever she is, home too). */
    const leading = (): boolean => !!atHelmOf(ctx);

    // ── (Fighting 32) nobody at a helm and a fight on ──
    /** The ship she last had the helm of, and where the fight is about. */
    let flag: string | null = null;
    let about: { x: number; z: number } | null = null;
    let lead: { key: string; mate: Mate } | null = null;
    /** What her mate fought last, where it was: with nothing to shoot at (it is under, its chains are out of reach) he keeps about there. */
    let markAt: { x: number; z: number } | null = null;
    let looking = false;
    const unmoored = (k: string): boolean => !!bag.out[k] && !bag.out[k]!.moored && !gone(k);
    /** Armed enemies in a fight with her unmoored ships: in their own reach of one, or fought already and not yet left behind. */
    const threats = (keys: readonly string[]): Foe[] => {
      const at = keys.map((k) => bag.out[k]!);
      const by = new Set([target, focus, ...at.map((o) => (o.order?.kind === 'fire' ? o.order.foe : null))]);
      // (Platform 43: asked several times a tick while nobody is at a helm, and nearly every foe of the world is far off: those are not made.)
      const may = (f: FoeClaim): boolean => !!f.armed && f.afloat !== false && at.some((o) => !(hyp(f.x - o.x, f.z - o.z) > Math.max(FLEET_FIGHT.leash, f.armed!.reach + 2)));
      return foesOf(ctx, may).filter((f) => {
        if (!f.armed || !f.afloat || !enemy(f) || f.taken >= f.hits) return false;
        const within = by.has(f.id) ? FLEET_FIGHT.leash : f.armed.reach + 2;
        return at.some((o) => hyp(f.x - o.x, f.z - o.z) <= within);
      });
    };
    const strength = (k: string): number => {
      const h = hullLeft(ctx, craftOfKey(k));
      return (tubed(k) ? 4 : gunsOf(k)) * 10 + (h ? h.of - h.hits : 0);
    };
    /** Who leads now: kept while a fight is on near it, else chosen anew. Null: a hand on a helm, or no fight. */
    function leadNow(): string | null {
      if (atHelmOf(ctx)) return (lead = null);
      if (looking) return lead?.key ?? null;
      looking = true;
      try {
        // (Sea 48) One on her way home is in no fight: she runs on.
        const out = afloat().filter((k) => bag.out[k] && !gone(k) && bag.out[k]!.order?.kind !== 'sail'), free = out.filter(unmoored);
        const battle = battleOf(ctx), foes = free.length ? threats(free) : [];
        if (!battle && !foes.length) {
          markAt = null;
          return (lead = null);
        }
        const near = (k: string): boolean => {
          const o = bag.out[k]!;
          return (battle && !!about && hyp(o.x - about.x, o.z - about.z) <= FLEET.join) || foes.some((f) => hyp(o.x - f.x, o.z - f.z) <= FLEET_FIGHT.leash);
        };
        // (A ship on her ropes leads only where none is free: a beast goes on at her there.)
        const can = free.some(near) ? free.filter(near) : out.filter(near);
        if (lead && can.includes(lead.key)) return lead.key;
        const best = flag && can.includes(flag) ? flag : (can.sort((a, b) => strength(b) - strength(a) || (a < b ? -1 : 1))[0] ?? null);
        lead = best ? { key: best, mate: new Mate(best === flag ? herPace : 0) } : null;
        return best;
      } finally {
        looking = false;
      }
    }
    const leadKey = (): string | null => helmKey() ?? leadNow();
    /** The ship her fleet keeps with: hers at the helm, or the one that leads it on. */
    const leadShip = (): FoeHer | null => {
      const her = atHelmOf(ctx);
      if (her) return her;
      const k = leadNow(), o = k ? bag.out[k] : null;
      return k && o ? { x: o.x, z: o.z, heading: o.heading, at: s.played, craft: craftOfKey(k) } : null;
    };
    keepLead(ctx, leadShip);
    /** What her mate fights: her target while it stands, else the nearest, an armed one first; it is her fleet's target too. */
    const markOfMate = (o: Out, foes: readonly Foe[]): Foe | null => {
      const near = (f: Foe): number => hyp(f.x - o.x, f.z - o.z);
      const kept = foes.find((f) => f.id === (focus ?? target) && f.taken < f.hits && near(f) <= FLEET_FIGHT.leash);
      if (kept) return kept;
      let best: Foe | null = null, bd = Infinity;
      for (const f of foes) {
        const d = near(f) + (f.armed ? 0 : 6);
        if (f.taken < f.hits && near(f) <= FOCUS.reach && d < bd) [best, bd] = [f, d];
      }
      if (best) target = best.id;
      return best;
    };
    /** One step of the ship that leads, by her mate. */
    function sailLead(key: string, o: Out, foes: readonly Foe[], dt: number): void {
      const mate = lead!.mate, f = markOfMate(o, foes);
      o.order = f ? { kind: 'fire', foe: f.id } : null;
      if (f) markAt = { x: f.x, z: f.z };
      const battle = battleOf(ctx), place = f ? null : (battle?.at ?? null), round = f ?? place ?? markAt;
      if (o.moored) return;
      const dangers = dangersOf(ctx), carry = leadCarried(ctx);
      const kind = craftOfKey(key).kind as keyof typeof CRAFT;
      const stand = FLEET_GUN.reach + furtherOf(kind) - FLEET_FIGHT.inside;
      // (Far off it, or land between: her way over water, as any ship's to her station; with a sign to answer, by hand.)
      if (f && !dangers.length && carry.x === 0 && carry.z === 0 && (hyp(f.x - o.x, f.z - o.z) > stand + 3 || (!water(f.x, f.z) && hyp(f.x - o.x, f.z - o.z) > stand))) {
        const st = stationOn(key, f, stand), was = { x: o.x, z: o.z };
        if (st && hyp(st.x - o.x, st.z - o.z) > 1) {
          sail(key, o, st.x, st.z, dt);
          mate.v = hyp(o.x - was.x, o.z - was.z) / Math.max(dt, 1e-3);
          return;
        }
      }
      ways.delete(key);
      seaNow();
      const from = { x: o.x, z: o.z, heading: o.heading }, now = drawn(key, from);
      const hulls: HullBox[] = [];
      for (const g of foesNow()) if (g.afloat && !g.passes && hyp(g.x - o.x, g.z - o.z) < 30) hulls.push(boxOfFoe(g));
      for (const k2 of afloat()) {
        const p = k2 === key ? null : whereOf(k2);
        if (p && hyp(p.x - o.x, p.z - o.z) < 30) hulls.push(drawn(k2, p));
      }
      const deep = hulls.map((m) => overlapOf(now, m) + 1e-9);
      mate.step(o, {
        kind,
        pace: ctx.craftPace?.(craftOfKey(key)) ?? 1,
        carry,
        fits: (q) => water(q.x, q.z) && hullOk(key, from, q.x, q.z, q.heading) && hulls.every((m, i) => Math.abs(m.x - q.x) > 14 || Math.abs(m.z - q.z) > 14 || overlapOf(drawn(key, q), m) <= deep[i]!),
        foe: round,
        stand: place?.r ?? stand,
        water: battle?.water,
        shuns: battle?.shuns,
        dangers,
      }, s.played, dt);
    }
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
    /** The ships with her (out, unmoored and joined, not going down), her own aside, in her list's order. */
    const withHer = (): string[] => {
      const hk = leadKey();
      return afloat().filter((k) => k !== hk && bag.out[k] && !bag.out[k]!.moored && joined.has(k) && !gone(k));
    };
    /**
     * Her line: a station for each ship with her, abreast of her first (starboard, then port), then astern, rows of
     * three; FLEET.apart columns of water between hulls. Over land (or nearer it than a hull lies), her wake.
     */
    function stations(keys: string[], her: { x: number; z: number; heading: number }): Map<string, { x: number; z: number; heading: number }> {
      const out = new Map<string, { x: number; z: number; heading: number }>();
      if (!keys.length) return out;
      seaNow();
      const sizes = [leadKey() ?? 'first', ...keys].map((k) => drawn(k, { x: 0, z: 0, heading: 0 }));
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
          const d = hyp(p.x - at.x, p.z - at.z);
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
      if (!armed(key)) return null;
      const near = (f: Foe, r: number): boolean => f.taken < f.hits && hyp(f.x - her.x, f.z - her.z) <= r;
      const was = bag.out[key]?.order;
      // (Fighting 17) Her picked target first, while it lies within FOCUS.reach of her.
      const fo = focus ? foes.find((f) => f.id === focus) : undefined;
      if (fo && near(fo, FOCUS.reach)) return fo;
      const t = target ? foes.find((f) => f.id === target) : undefined;
      if (t && near(t, was?.kind === 'fire' && was.foe === t.id ? FLEET_FIGHT.leash : FLEET_FIGHT.engage)) return t;
      if (was?.kind === 'fire') {
        const f = foes.find((x) => x.id === was.foe);
        if (f && f.armed && near(f, FLEET_FIGHT.leash)) return f;
      }
      const o = whereOf(key)!;
      let best: Foe | null = null, bd = Infinity;
      for (const f of foes) {
        const d = hyp(f.x - o.x, f.z - o.z);
        if (f.armed && near(f, FLEET_FIGHT.engage) && d < bd) [best, bd] = [f, d];
      }
      return best;
    }
    /** The place nearest (x, z) where she lies clear of all that is built, of land and of every hull of hers; `from`: and could be sailed to from there. */
    function clearBy(key: string, x: number, z: number, heading: number, from: { x: number; z: number } | null): { x: number; z: number; heading: number } | null {
      if (!seaNow() || !solid) return null;
      const f = from ? fieldTo(from.x, from.z, [{ x, z }]) : null, hk = helmKey();
      const hulls = afloat().flatMap((k) => (k === key ? [] : k === hk && from ? [drawn(k, { ...from, heading })] : whereOf(k) ? [drawn(k, whereOf(k)!)] : []));
      const spots: { x: number; z: number; d: number }[] = [{ x, z, d: 0 }];
      for (let dz = -CLEAR_BY; dz <= CLEAR_BY; dz++)
        for (let dx = -CLEAR_BY; dx <= CLEAR_BY; dx++) {
          const sx = Math.floor(x) + dx + 0.5, sz = Math.floor(z) + dz + 0.5;
          spots.push({ x: sx, z: sz, d: hyp(sx - x, sz - z) });
        }
      spots.sort((a, b) => a.d - b.d);
      for (const p of spots) {
        if (!water(p.x, p.z) || (f && stepsAt(f, p.x, p.z) < 0)) continue;
        for (const turn of [0, 45, 90, 135]) {
          const box = drawn(key, { x: p.x, z: p.z, heading: (heading + turn) % 360 });
          // (Half a column round her, so that she can turn and get under way.)
          if (depthIn(solid, { ...box, long: box.long + 1, beam: box.beam + 1 }) <= SOLID_TOL && hulls.every((m) => overlapOf(box, m) <= 0)) return { x: p.x, z: p.z, heading: box.heading };
        }
      }
      return null;
    }
    // ── (Fighting 57) in narrow water, in file ──
    const trail = new Trail();
    /** Till when (seconds of play) the water where each ship is counts as narrow, and when it is looked at again. */
    const tight = new Map<string, { till: number; look: number }>();
    const inNarrow = (key: string, p: { x: number; z: number }): boolean => {
      let w = tight.get(key);
      if (!w) tight.set(key, (w = { till: -Infinity, look: -Infinity }));
      if (s.played >= w.look || w.look > s.played + 1) {
        w.look = s.played + 0.5;
        if (narrow(water, p.x, p.z)) w.till = s.played + FILE.held;
        else if (w.till > s.played + FILE.held) w.till = -Infinity;
      }
      return w.till > s.played;
    };
    /** Who goes in file now, each where she is along the trail and how far behind her she keeps. */
    const filed = new Map<string, { i: number; back: number }>();
    const fileHeld = new Map<string, number>();
    function fileUp(keys: readonly string[], her: { x: number; z: number }, first: string): void {
      filed.clear();
      const all = inNarrow(first, her);
      const on = keys.filter((k) => bag.out[k]!.order?.kind !== 'sail' && (inNarrow(k, bag.out[k]!) || all)).map((k) => ({ k, i: trail.from(bag.out[k]!, water) }));
      for (const k of fileHeld.keys()) if (!on.some((q) => q.k === k)) fileHeld.delete(k);
      on.sort((a, b) => b.i - a.i || (a.k < b.k ? -1 : 1));
      const long = (k: string): number => drawn(k, { x: 0, z: 0, heading: 0 }).long;
      let back = long(first) / 2;
      for (const { k, i } of on) {
        const l = long(k);
        filed.set(k, { i, back: back + FILE.gap + l / 2 });
        back += FILE.gap + l;
      }
    }
    /** Along her trail to her place in the file. */
    function follow(key: string, o: Out, at: { i: number; back: number }, dt: number): void {
      if (at.i < 0) {
        const p = trail.nearest(o);
        if (p) sail(key, o, p.x, p.z, dt);
        return;
      }
      ways.delete(key);
      laying.delete(key);
      under.delete(key);
      const left = trail.length - 1 - at.i - at.back;
      if (left <= 0) return;
      const to = trail.aim(o, at.i, water), want = headingOf(to.x - o.x, to.z - o.z), turn = turnFrom(o.heading, want);
      const h = (o.heading + Math.sign(turn) * Math.min(Math.abs(turn), turnOf(key) * dt) + 360) % 360;
      const go = Math.min(left, speedOf(key) * Math.max(0.15, Math.cos((Math.min(90, Math.abs(turnFrom(h, want))) * Math.PI) / 180)) * dt), held = fileHeld.get(key) ?? 0;
      // (Her ends over a corner only once it has held her: where the ship she follows has been there is water for her middle.)
      const fits = (x: number, z: number, a: number): boolean => water(x, z) && (held > FILE.past || (held > FILE.squeeze ? squeezed(key, o, x, z, a) : hullOk(key, o, x, z, a))) && (held > FILE.past || clearOfFoes(key, o, { x, z, heading: a }, held > FILE.squeeze)) && (held > FILE.through || clearOfOurs(key, o, { x, z, heading: a }));
      for (const a of [h, o.heading]) for (const off of [0, 25, -25, 50, -50, 75, -75]) {
        const [dx, dz] = directionOf(want + off), x = o.x + dx * go, z = o.z + dz * go;
        if (!fits(x, z, a)) continue;
        [o.x, o.z, o.heading] = [x, z, a];
        fileHeld.set(key, off === 0 ? Math.max(0, held - dt) : held);
        return;
      }
      if (fits(o.x, o.z, h)) o.heading = h;
      fileHeld.set(key, held + dt);
    }
    const squeezed = (key: string, o: { x: number; z: number; heading: number }, x: number, z: number, h: number): boolean => {
      const short = (b: HullBox): HullBox => ({ ...b, long: Math.min(b.long, 2.5), beam: Math.min(b.beam, 1.5) });
      return !solid || hullMay(solid, short(boxOf(key, x, z, h)), short(boxOf(key, o.x, o.z, o.heading)));
    };
    /** Out of the way of the ship at the helm, before she is there: across her course, else on ahead of her. */
    function letBy(key: string, o: Out, her: { x: number; z: number; heading: number }, first: string, dt: number): boolean {
      const ways = herPace < 0.3 ? null : asideOf(drawn(first, her), herPace, drawn(key, o));
      if (!ways) return false;
      const step = FILE.aside * dt, deep = overlapOf(drawn(key, o), drawn(first, her));
      for (const [ux, uz] of ways) {
        const to = { x: o.x + ux * step, z: o.z + uz * step, heading: o.heading };
        if (!water(to.x, to.z) || !hullOk(key, o, to.x, to.z, o.heading) || !clearOfFoes(key, o, to) || overlapOf(drawn(key, to), drawn(first, her)) > deep + 1e-9) continue;
        if (!afloat().every((k) => k === key || k === first || !whereOf(k) || overlapOf(drawn(key, to), drawn(k, whereOf(k)!)) <= overlapOf(drawn(key, o), drawn(k, whereOf(k)!)) + 1e-9)) continue;
        [o.x, o.z] = [to.x, to.z];
        return true;
      }
      return false;
    }
    /** Keeps her station: straight to it when near and clear, else by her way over water. */
    function keep(key: string, o: Out, st: { x: number; z: number; heading: number }, dt: number): void {
      const d = hyp(st.x - o.x, st.z - o.z);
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
            if (busy.some((p) => hyp(p.x - x, p.z - z) < FLEET.apart)) continue;
            spots.push({ x, z, d: hyp(x - tx, z - tz) });
          }
      spots.sort((a, b) => a.d - b.d);
      const ships = keys.map((k, i) => ({ k, d: hyp(from[i]!.x - tx, from[i]!.z - tz) })).sort((a, b) => a.d - b.d || (a.k < b.k ? -1 : 1));
      const out = new Map<string, { x: number; z: number }>();
      ships.forEach((sh, i) => {
        const p = spots[i];
        if (p) out.set(sh.k, { x: p.x, z: p.z });
      });
      return out;
    }

    // ── moving one ship a step ──
    /** Sails a ship toward (tx, tz) for dt; true: she is there (or as near as her hull lies clear of it). */
    function sail(key: string, o: Out, tx: number, tz: number, dt: number): boolean {
      if (hyp(tx - o.x, tz - o.z) <= FLEET.arrive) return true;
      seaNow();
      if (!solid) return false;
      const box = boxOf(key, 0, 0, 0);
      let w = ways.get(key);
      // (Lighthouses 08c) No nearer her point in FLEET.relay * 2 seconds (eased off another of hers each tick, her way
      // laid afresh each tick from there, so never seen held): she is held, and her way is laid round them.
      {
        const d = hyp(tx - o.x, tz - o.z), p = gaining.get(key);
        if (!p || hyp(p.tx - tx, p.tz - tz) > 1 || d < p.best - 0.5 || s.played < p.since) gaining.set(key, { tx, tz, best: d, since: s.played });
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
      const moved = w ? hyp(w.tx - tx, w.tz - tz) : Infinity;
      // (Fighting 27) Eased off a hull by a hair (every tick, two of hers close by), her way is shifted with her, not laid
      // anew: a whole laying a tick for each cost the game its frames. Laid again within a second, or a column off.
      if (w && s.played - w.laid < 1 && w.way.length - w.keeper.s > 2) {
        const nx = w.shift.x + o.x - w.keeper.x, nz = w.shift.z + o.z - w.keeper.z;
        if (hyp(nx, nz) < 1) [w.shift.x, w.shift.z, w.keeper.x, w.keeper.z, w.keeper.heading] = [nx, nz, o.x, o.z, o.heading];
      }
      if (!w || w.solid !== solid || moved > Math.max(1, 0.1 * hyp(tx - o.x, tz - o.z)) || w.astern < 0 || hyp(w.keeper.x - o.x, w.keeper.z - o.z) > 1e-6) {
        const d = hyp(tx - o.x, tz - o.z);
        let job = laying.get(key);
        // (Shoved off where it begins, built upon, or for another place altogether: begun again from here.)
        if (job && (job.solid !== solid || hyp(job.from.x - o.x, job.from.z - o.z) > ADRIFT || hyp(job.tx - tx, job.tz - tz) > Math.max(4, 0.3 * d))) job = undefined;
        if (!job) {
          const held = w && w.solid === solid && moved <= 1 ? w.held : 0;
          // Held, her ships lying still near her are laid round too (never herself, never one under way: they move).
          // (Order 11) And every foe afloat near, its room round it: a hulk or a longship lying across her way.
          const lying: HullBox[] = held > 0 ? foeHulls(o.x, o.z, 40) : [];
          // (Lighthouses 08c) Hers at the helm lying to (as at a landing): her hull as drawn, its room round it, laid
          // round from the first (else a way past her bow is laid again each tick as she is eased off her, for ever).
          const hk = leadKey(), her = leadShip();
          if (hk && hk !== key && her && herPace < LYING && hyp(her.x - o.x, her.z - o.z) <= 40) lying.push(roomy(drawn(hk, her)));
          if (held % 2 === 1)
            for (const k2 of afloat()) {
              if (k2 === key || under.has(k2)) continue;
              const p = whereOf(k2);
              if (p && hyp(p.x - o.x, p.z - o.z) <= 40) lying.push(boxOf(k2, p.x, p.z, p.heading));
            }
          const from = { x: o.x, z: o.z, heading: o.heading };
          laying.set(key, (job = { tx, tz, solid, from, held, by: layingWay(from, { x: tx, z: tz }, withHulls(solid, lying), box.long, box.beam, undefined, false, held > 0) }));
        }
        const r = layOn(job.by);
        if (!r) {
          // Not laid yet: on by the way she has, while that is good and she is hardly off where the new one begins.
          const on = w && w.solid === solid && w.astern >= 0 && !w.clear && hyp(w.keeper.x - o.x, w.keeper.z - o.z) <= 1e-6;
          if (!on || hyp(job.from.x - o.x, job.from.z - o.z) > ADRIFT - speedOf(key) * dt) return false;
        } else {
          laying.delete(key);
          const way = new PointWay(r.points), straight = laneOf(way), shift = { x: o.x - job.from.x, z: o.z - job.from.z };
          const lane: Lane = (at) => {
            const q = straight(at);
            return { ...q, x: q.x + shift.x, z: q.z + shift.z };
          };
          const keeper = new Keeper(box.long, box.beam, lane, 0, o.heading);
          [keeper.x, keeper.z] = [o.x, o.z];
          // (She lies hard against something: she comes clear first, unless a ship of hers kept her from it just now.)
          const clear = r.clear && !w?.quit ? { moves: r.clear.map((m) => ({ ...m })), wait: 0 } : null;
          w = { tx: job.tx, tz: job.tz, solid, way, lane, keeper, walled: r.walled, astern: 0, held: job.held, clear, quit: false, shift, laid: s.played };
          ways.set(key, w);
          if (clear) return false;
        }
      }
      if (!w) return false;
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
      // (Fighting 27) Whatever room she has lost already (a foe hard alongside), her hull itself goes no deeper into any: the
      // room's measure is the deepest of them all, and one hull close by let her sail into another.
      if (!clearOfFoes(key, o, at) || !clearOfOurs(key, o, at)) {
        Object.assign(k, was, { waited: was.waited + dt });
        at = { ...at, x: o.x, z: o.z, heading: o.heading, s: was.s };
      }
      o.x = at.x;
      o.z = at.z;
      o.heading = at.heading;
      // There: at the way's end (her point, or as near as her hull lies clear of it); or held within two of her
      // lengths of her point by ships of hers lying there.
      const there = at.s >= length - 1e-6 || (k.waited >= FLEET.relay && hyp(tx - at.x, tz - at.z) <= 2 * box.long);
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
      if (f.round) return stationRound(key, f.round, f, stand, mates, open);
      // (Slice 02) A foe on land (a wonder's gun tower): the open water round it that she can reach from where she
      // lies (the way over water, `fieldTo`, laid from her), fewest steps first. Never the tower itself, and never
      // water she cannot come to (a harbour behind it), else her way is sought round land each tick and never found.
      if (!water(f.x, f.z)) {
        const kept = landStations.get(key);
        if (kept && kept.foe === f.id && s.played - kept.at < 1) return kept.p;
        const o = whereOf(key);
        const e = stand + 2;
        const ring: { x: number; z: number }[] = [];
        for (const r of [stand, stand - 1.5, stand - 3])
          for (let k = 0; k < 24; k++) {
            const a = (k / 24) * 2 * Math.PI, x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r;
            if (open(x, z)) ring.push({ x, z });
          }
        // (Platform 16) Laid only as far as the nearest open point: the nearest is all that is asked of it.
        const fld = o ? fieldTo(o.x, o.z, [{ x: f.x + e, z: f.z }, { x: f.x - e, z: f.z }, { x: f.x, z: f.z + e }, { x: f.x, z: f.z - e }], ring) : null;
        let best: { x: number; z: number } | null = null, bd = Infinity;
        for (const { x, z } of ring) {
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
    /**
     * (Sea 55) Her station on a foe among rocks (`round`: the Sirens): on the round outside them, within reach of it, her own side of it
     * first; from behind it, the next point of her way along the round. Two of them never want the same.
     */
    function stationRound(key: string, c: NonNullable<Foe['round']>, f: Foe, stand: number, mates: readonly { k: string; long: number }[], open: (x: number, z: number) => boolean): { x: number; z: number } | null {
      const p = hyp(f.x - c.x, f.z - c.z), goal = Math.atan2(f.z - c.z, f.x - c.x), s1 = stand + 1.5;
      const wide = p < 0.5 ? Math.PI : Math.acos(Math.max(-1, Math.min(1, (c.r * c.r + p * p - s1 * s1) / (2 * c.r * p))));
      const offOf = (k: string): number => {
        const o = whereOf(k)!, a = Math.atan2(o.z - c.z, o.x - c.x) - goal;
        return Math.atan2(Math.sin(a), Math.cos(a));
      };
      const all = mates.map((m) => ({ ...m, off: offOf(m.k) })).sort((a, b) => a.off - b.off || (a.k < b.k ? -1 : 1));
      const want = all.map((m) => Math.max(-wide, Math.min(wide, m.off)));
      for (let i = 1; i < all.length; i++) want[i] = Math.max(want[i]!, want[i - 1]! + ((all[i - 1]!.long + all[i]!.long) / 2 + FLEET.room) / c.r);
      const over = Math.max(0, want[want.length - 1]! - wide), i = all.findIndex((m) => m.k === key), mine = all[i]!.off;
      const next = goal + mine + Math.max(-FLEET.rounds, Math.min(FLEET.rounds, want[i]! - over - mine));
      for (const more of [0, 1.5, 3]) {
        const x = c.x + Math.cos(next) * (c.r + more), z = c.z + Math.sin(next) * (c.r + more);
        if (open(x, z)) return { x, z };
      }
      return null;
    }
    /**
     * (Fighting 32) No room to turn her side where she lies (hers at the helm lying to on the very ring round the foe, a
     * consort close by): how long she has been kept from it, and against which foe. After FLEET.relay seconds her
     * station on it is FLEET.closer columns nearer it, past whoever is in her way; as long again, and as much again.
     */
    const cramped = new Map<string, { foe: string; for: number }>();
    const crampedBy = (key: string, foe: string): number => {
      const c = cramped.get(key);
      return c && c.foe === foe ? Math.min(2, Math.floor(c.for / FLEET.relay)) * FLEET.closer : 0;
    };
    /** Turns a ship's side to a point (the nearer of its bearing ± 90); false: there is no room to turn it. */
    function broadside(key: string, o: Out, px: number, pz: number, dt: number): boolean {
      const b = headingOf(px - o.x, pz - o.z);
      const a = (b + 90) % 360, c = (b + 270) % 360;
      const want = Math.abs(turnFrom(o.heading, a)) <= Math.abs(turnFrom(o.heading, c)) ? a : c;
      const turn = turnFrom(o.heading, want);
      const h = (o.heading + Math.sign(turn) * Math.min(Math.abs(turn), turnOf(key) * dt) + 360) % 360;
      if (!hullOk(key, o, o.x, o.z, h) || !roomOk(key, o, o.x, o.z, h)) return Math.abs(turn) < 90 - FLEET_GUN.arc;
      o.heading = h;
      return true;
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
      return Math.min(...[-HALF, 0, HALF].map((k) => hyp(f.x - at.x - dx * k, f.z - at.z - dz * k)));
    };
    /** (Sea 29) A ship's key among her upgrades and equipment (`'first'` or her id) from her fleet key (`cog-3`). */
    const gearKey = (key: string): string => (key === 'first' ? 'first' : key.slice(key.lastIndexOf('-') + 1));
    /** (Sea 29) Each foe's part of a hit not yet struck by her fleet's heavy shot. */
    const parts = new Map<string, number>();
    /** (Fighting 44) The next of her rockets at what she fights, or the nearest foe in reach: whichever way she lies. */
    function sendRocket(key: string, at: { x: number; z: number; heading: number }, foes: Foe[], order: FleetOrder | null, t: number): void {
      const slot = `${key}:tubes`, rack = rackOf(ctx), works = fireworkOf(ctx);
      if (!rack || !works || (loaded.get(slot) ?? 0) > t + 1e-6) return;
      const reach = FLEET_GUN.reach + furtherOf(craftOfKey(key).kind) + (powerOf(s, 'range') ?? 0);
      const far = (f: Foe): number => hyp(f.x - at.x, f.z - at.z);
      let foe = order?.kind === 'fire' ? foes.find((f) => f.id === order.foe && far(f) <= reach) : undefined;
      if (!foe) for (const f of foes) if (f.taken < f.hits && far(f) <= (foe ? far(foe) : reach)) foe = f;
      if (!foe || !rack.take(shipOf(key) as number)) return;
      loaded.set(slot, t + FLEET_ROCKET.every);
      const w = foeWas.get(foe.id), flight = FLEET_ROCKET.flight + far(foe) * FLEET_ROCKET.by;
      const a = rand(seed, 'fleet', bag.shots, 'a') * Math.PI * 2, d = Math.sqrt(rand(seed, 'fleet', bag.shots, 'r')) * FLEET_ROCKET.off;
      balls.push({ ship: key, foe: foe.id, fromX: at.x, fromZ: at.z, x: foe.x + (w?.vx ?? 0) * flight + Math.cos(a) * d, z: foe.z + (w?.vz ?? 0) * flight + Math.sin(a) * d, fired: t, lands: t + flight, rocket: works.tube() });
      // (Fighting 52) The last ring's shield stands before it: it bursts there.
      const ball = balls[balls.length - 1]!, met = meetsDome((u) => [at.x + (ball.x - at.x) * u, SEA_Y + FLEET_ROCKET.up, at.z + (ball.z - at.z) * u]);
      if (met) Object.assign(ball, { x: met.x, z: met.z });
      bag.shots++;
    }
    function shoot(key: string, at: { x: number; z: number; heading: number }, foes: Foe[], order: FleetOrder | null, t: number): void {
      if (tubed(key)) return sendRocket(key, at, foes, order, t);
      const guns = gunsOf(key);
      if (guns <= 0 || gunsStill(ctx, key) > 0) return;
      // (Sea 29) Her long guns reach further.
      const reach = FLEET_GUN.reach + reachMore(s.content.shop, gearKey(key)) + (powerOf(s, 'range') ?? 0) + furtherOf(craftOfKey(key).kind);
      const ok = (f: Foe): 'port' | 'starboard' | null => (reachOf(at, f) <= reach ? sideOn(at, f.x, f.z) : null);
      let foe: Foe | null = null;
      if (order?.kind === 'fire') {
        const f = foes.find((x) => x.id === order.foe);
        if (f && ok(f)) foe = f;
      }
      if (!foe) {
        let best = Infinity;
        for (const f of foes) {
          const d = hyp(f.x - at.x, f.z - at.z);
          if (d < best && ok(f)) [foe, best] = [f, d];
        }
      }
      if (!foe) return;
      const side = ok(foe)!;
      const kind = key.slice(0, key.lastIndexOf('-'));
      const slot = `${key}:${twoSided(kind) ? side : 'all'}`;
      if ((loaded.get(slot) ?? 0) > t + 1e-6) return;
      loaded.set(slot, t + reloadOf(kind, FLEET_GUN.reload) * reloadShare(s.content.shop, gearKey(key)) * drumShare(s.content.shop) * (lead?.key === key ? MATE.reload : 1));
      const w = foeWas.get(foe.id);
      const cx = foe.x + (w?.vx ?? 0) * FLEET_GUN.flight, cz = foe.z + (w?.vz ?? 0) * FLEET_GUN.flight;
      // (Lighthouses 11) Her fleet's balls stop on what stands in their way; at a gun up on a wall they are lobbed over it, as hers.
      const y = upHigh(foe) ? foe.muzzle! : undefined;
      const up = y === undefined ? null : raise(ctx.world, at.x, at.z, { x: cx, y, z: cz }, ctx.ground);
      const high = y === undefined ? {} : { y, ...(up!.lob ? { lob: up!.lob } : {}) };
      for (let i = 0; i < guns; i++) {
        const a = rand(seed, 'fleet', bag.shots, i, 'a') * Math.PI * 2;
        const d = Math.sqrt(rand(seed, 'fleet', bag.shots, i, 'r')) * FLEET_GUN.own;
        balls.push(stopBall(ctx.world, ctx.ground, { ship: key, foe: foe.id, fromX: at.x, fromZ: at.z, x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, fired: t, lands: t + FLEET_GUN.flight, ...high }, { ...(y === undefined ? {} : { at: y }), lob: up?.lob ?? 0, through: up?.lands === false }));
      }
      bag.shots++;
    }

    const tell = (what: FleetTold['what'], key: string): void => {
      told.push({ what, at: s.played, ship: shipOf(key) });
    };

    const api: Fleet = {
      leading,
      get target() {
        return target;
      },
      mark(foe) {
        if (typeof foe === 'string' && foesOf(ctx).some((f) => f.id === foe && f.afloat && enemy(f))) target = foe;
      },
      enemyWithin(columns) {
        const hk = helmKey(), at = hk ? whereOf(hk) : null;
        return !!at && foesOf(ctx).some((f) => f.afloat && f.taken < f.hits && enemy(f) && !keptOut(ctx, f) && Math.hypot(f.x - at.x, f.z - at.z) <= columns);
      },
      inReach() {
        const mine = afloat()
          .filter((k) => !gone(k) && armed(k) && (k === helmKey() || bag.out[k]))
          .map((k) => ({ at: whereOf(k), more: furtherOf(craftOfKey(k).kind) }))
          .filter((p): p is { at: NonNullable<ReturnType<typeof whereOf>>; more: number } => !!p.at);
        return foesOf(ctx)
          .filter((f) => f.afloat && f.taken < f.hits && ((enemy(f) && !keptOut(ctx, f)) || f.id === focus) && mine.some((p) => reachOf(p.at, f) <= FLEET_GUN.reach + p.more))
          .map((f) => ({ foe: f.id, x: f.x, z: f.z, r: f.r, hers: f.id === target }));
      },
      ships() {
        const hk = helmKey();
        const lead = leading();
        return afloat().map((key) => {
          const at = whereOf(key) ?? { x: NaN, z: NaN, heading: 0 };
          const o = bag.out[key];
          const following = lead && key !== hk && !!o && !o.moored && joined.has(key) && !gone(key) && o.order?.kind !== 'sail';
          return {
            ship: shipOf(key),
            key,
            kind: craftOfKey(key).kind,
            x: at.x,
            z: at.z,
            heading: at.heading,
            out: !!o,
            order: o?.order ?? null,
            following,
            lies: key === hk ? 'helm' : !o ? 'home' : o.moored ? (o.pier && bag.home && hyp(o.pier.x - bag.home.x, o.pier.z - bag.home.z) < FLEET.moor ? 'home' : 'moored') : following ? 'with' : 'sea',
            helm: key === hk,
            guns: tubed(key) && !gone(key) ? (rackOf(ctx)?.most(shipOf(key) as number) ?? 0) : gunsOf(key),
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
      get said() {
        return bag.said;
      },
      say() {
        bag.said = true;
      },
      focus(foe) {
        if (foe === null) {
          focus = null;
          return true;
        }
        const f = foesOf(ctx).find((x) => x.id === foe && x.afloat && x.taken < x.hits);
        if (!f) return false;
        focus = target = f.id;
        return true;
      },
      get focused() {
        return focus;
      },
      get lead() {
        const k = leadNow();
        return k ? shipOf(k) : null;
      },
      sailsOn(ship) {
        const key = keyOf(ship), k = leadNow();
        return !!key && !!k && unmoored(key) && (key === k || joined.has(key));
      },
      get taught() {
        return bag.taught;
      },
      teach() {
        bag.taught = true;
      },
      yields(what) {
        for (const k of joined) if ((k === 'first' ? k : `ship:${shipOf(k)}`) === what) return !!bag.out[k] && !bag.out[k]!.moored && !gone(k);
        return false;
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
      docked(ship) {
        const key = keyOf(ship), at = key ? whereOf(key) : null;
        return !!key && ((!bag.out[key] && key !== helmKey()) || bag.out[key]?.moored === true || (!!at && pierNear(at.x, at.z, FLEET.mooring) !== null));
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
      layClear(ship, x, z, heading, from) {
        const key = keyOf(ship);
        if (!key || !fin(x, z, heading)) return false;
        const at = clearBy(key, x, z, heading, from) ?? { x: from.x, z: from.z, heading };
        bag.out[key] = { ...at, order: null };
        ways.delete(key);
        return true;
      },
      tie(ship, x, z, heading, pier) {
        const key = keyOf(ship);
        if (!key || !fin(x, z, heading)) return false;
        // (Sea 37) Her helm is let go as she is tied: not unmoored again by a word of her that is a moment old.
        if (key === helmKey()) letHerGo(ctx);
        const p = pier && fin(pier.x, pier.z) ? { x: pier.x, z: pier.z } : pierNear(x, z, FLEET.mooring);
        bag.out[key] = { x, z, heading, order: null, moored: true, ...(p ? { pier: { x: p.x, z: p.z } } : {}) };
        joined.delete(key);
        called.delete(key);
        ways.delete(key);
        ctx.emit('changed', null);
        return true;
      },
      loose(ship) {
        const key = keyOf(ship);
        if (!key || gone(key) || !afloat().includes(key)) return false;
        const o = bag.out[key];
        if (key === helmKey() || (o && !o.moored && joined.has(key) && o.order?.kind !== 'sail')) return false;
        if (o) o.order = null;
        called.add(key);
        if (o) {
          delete o.moored;
          delete o.pier;
        } else castOff(key);
        ctx.emit('changed', null);
        return !!bag.out[key];
      },
      sendTo(ship, to) {
        const key = keyOf(ship);
        if (!key || key === helmKey() || gone(key) || !afloat().includes(key)) return false;
        const by = to === 'home' ? null : keyOf(to), at = to === 'home' ? mooringOf(key) : by ? (api.where(to) ?? whereOf(by)) : null;
        if (!at) return false;
        if (!bag.out[key]) castOff(key);
        const o = bag.out[key];
        if (!o) return false;
        let goal: { x: number; z: number } | null = to === 'home' ? { x: at.x, z: at.z } : null;
        if (!goal) {
          // Open water a few columns off it, clear of every ship of hers, the nearest to where she lies.
          const others = afloat().filter((k) => k !== key).flatMap((k) => whereOf(k) ?? []), long = drawn(key, o).long;
          const f = fieldTo(o.x, o.z, [at]);
          let best = Infinity;
          for (let dz = -14; dz <= 14; dz++)
            for (let dx = -14; dx <= 14; dx++) {
              const x = Math.floor(at.x) + dx + 0.5, z = Math.floor(at.z) + dz + 0.5, d = hyp(x - at.x, z - at.z), steps = stepsAt(f, x, z);
              if (d < long + FLEET.apart || steps < 0 || !water(x, z) || !N8.every(([a, b]) => water(x + 2 * a, z + 2 * b))) continue;
              if (others.some((p) => hyp(p.x - x, p.z - z) < long + 1)) continue;
              const score = d * 2 + steps * 0.25;
              if (score < best) [goal, best] = [{ x, z }, score];
            }
        }
        if (!goal) return false;
        delete o.moored;
        delete o.pier;
        o.order = { kind: 'sail', x: goal.x, z: goal.z };
        ctx.emit('changed', null);
        return true;
      },
      lies(ship, x, z, heading) {
        const key = keyOf(ship);
        if (!key || !fin(x, z, heading)) return;
        // (Sea 37) The voyage has let her go: her record is hers at once, not when the last word of her at the helm is
        // stale (she was drawn standing still till then, and then jumped to where she had got to).
        if (key === helmKey()) letHerGo(ctx);
        const o = bag.out[key];
        // (Fighting 32) A fight on: her own crew has her from where she lies, not the last of the helm's way.
        if (!o || o.order?.kind === 'sail' || api.sailsOn(ship)) return;
        [o.x, o.z, o.heading] = [x, z, heading];
      },
      where(ship) {
        const key = keyOf(ship);
        if (!key || !afloat().includes(key)) return null;
        if (!bag.out[key] && key !== helmKey()) {
          let at: { x: number; z: number; heading: number } | null;
          try {
            at = drawnAt?.(ship) ?? null;
          } catch {
            at = null;
          }
          if (at && fin(at.x, at.z, at.heading)) return { x: at.x, z: at.z, heading: at.heading };
        }
        const w = whereOf(key);
        return w ? { x: w.x, z: w.z, heading: w.heading } : null;
      },
      send(ship, x, z) {
        const key = keyOf(ship), at = key ? whereOf(key) : null;
        if (!key || !at || key === helmKey() || gone(key) || !afloat().includes(key)) return false;
        const to = x !== null && z !== undefined && fin(x, z) ? { x, z } : null;
        bag.out[key] = { x: at.x, z: at.z, heading: at.heading, order: to && { kind: 'sail', ...to } };
        joined.delete(key);
        called.delete(key);
        ways.delete(key);
        return true;
      },
      settle(ship) {
        const key = keyOf(ship);
        if (!key || key === helmKey()) return;
        delete bag.out[key];
        joined.delete(key);
        ways.delete(key);
        ctx.emit('changed', null);
      },
      get home() {
        return bag.home;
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
        return give([...afloat()], (keys) => {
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

    fleets.set(ctx, api);
    return {
      tick(dt) {
        const t = s.played;
        let changed = false;
        [moving, foesThen, oursThen] = [true, null, null];
        const ships = afloat();
        const hk = helmKey();
        // (Fighting 19) A town's ship is no foe of her fleet's unless she picks it (T): they fire on enemies by themselves.
        // (Fighting 46) Nor what keeps out of a siege.
        const all = foesNow().filter((f) => f.afloat && ((enemy(f) && !keptOut(ctx, f)) || f.id === focus));
        for (const f of all) {
          const w = foeWas.get(f.id);
          if (w && t > w.t) foeWas.set(f.id, { x: f.x, z: f.z, t, vx: (f.x - w.x) / (t - w.t), vz: (f.z - w.z) / (t - w.t) });
          else if (!w) foeWas.set(f.id, { x: f.x, z: f.z, t, vx: 0, vz: 0 });
          // A hit the fleet did not give is hers: that foe is her target.
          const was = takenWas.get(f.id);
          if (was !== undefined && f.taken > was && atHelmOf(ctx)) target = f.id;
          takenWas.set(f.id, f.taken);
        }
        // (Wonders 01) What waits for her hand (the cathedral's bell) is no target of theirs till she has struck it, or picked it.
        const foes = all.some((f) => f.waits) ? all.filter((f) => !f.waits || f.id === target || f.id === focus) : all;
        if (target && !foes.some((f) => f.id === target && f.taken < f.hits)) target = null;
        if (focus && !foes.some((f) => f.id === focus && f.taken < f.hits)) {
          focus = null;
          changed = true;
        }
        // (Fighting 19) Command passed (her ship at the helm went down and she took another's helm at once): the one she
        // left lies out where she was, going down there, not at her mooring.
        if (hk) flag = hk;
        const herNow = atHelmOf(ctx);
        if (hkWas && hk && hkWas !== hk && herLast && !bag.out[hkWas]) bag.out[hkWas] = { x: herLast.x, z: herLast.z, heading: herLast.heading, order: null };
        hkWas = hk;
        herLast = herNow ? { x: herNow.x, z: herNow.z, heading: herNow.heading } : null;
        // Her pace and her wake.
        const her = leadShip(), first = leadKey();
        about = her ? { x: her.x, z: her.z } : null;
        if (her) {
          if (herWas && t > herWas.t) herPace = 0.7 * herPace + 0.3 * Math.min(4, hyp(her.x - herWas.x, her.z - herWas.z) / (t - herWas.t));
          herWas = { x: her.x, z: her.z, t };
          trail.add(her);
          if (!wake.length || hyp(wake[0]!.x - her.x, wake[0]!.z - her.z) >= 1) wake = [{ x: her.x, z: her.z }, ...wake.slice(0, 80)];
        } else herPace = 0;
        // (2026-12-31) A ship of an older save set down inside a wall (raised beside one) is freed, once a load: she could not move.
        if (!freed && seaNow() && solid) {
          freed = true;
          for (const k of ships) {
            const o = bag.out[k];
            if (!o || o.moored || k === hk || gone(k) || depthIn(solid, boxOf(k, o.x, o.z, o.heading)) <= WEDGED) continue;
            const at = clearBy(k, o.x, o.z, o.heading, null);
            if (at) {
              Object.assign(o, at);
              ways.delete(k);
              changed = true;
            }
          }
        }
        // Ships gone (sold, sunk, sent on a route) are out no more.
        for (const k of Object.keys(bag.out)) if (!ships.includes(k)) delete bag.out[k];
        // (Sea 35) The ship in her hand: unmoored, a record where she is (taken at home: from where she is drawn), so
        // that let go she lies where the helm left her, never back at her mooring.
        if (hk && her && !gone(hk)) {
          const o = bag.out[hk];
          if (!o) {
            bag.out[hk] = { x: her.x, z: her.z, heading: her.heading, order: null };
            changed = true;
          } else if (o.moored) {
            delete o.moored;
            delete o.pier;
            changed = true;
          }
          if (o?.order) o.order = null;
        }
        // (Sea 35) Who is with her: an unmoored ship within FLEET.join of her joins; one with her keeps with her till
        // the lead is another, or is set down elsewhere, FLEET.leave from her. Moored ships, ships at home, and every ship while
        // nobody is at a helm: nobody.
        const elsewhere = !her || !leadWas || leadWas.key !== first || hyp(her.x - leadWas.x, her.z - leadWas.z) > 12;
        leadWas = her ? { key: first, x: her.x, z: her.z } : null;
        hurries.clear();
        for (const key of ships) {
          const o = bag.out[key];
          if (!her || key === first || !o || o.moored || o.order?.kind === 'sail' || gone(key)) {
            joined.delete(key);
            continue;
          }
          const d = hyp(o.x - her.x, o.z - her.z);
          if (d <= FLEET.join) called.delete(key);
          if (d <= FLEET.join || called.has(key)) joined.add(key);
          else if (d > FLEET.leave && elsewhere) joined.delete(key);
          const { from, over, most } = FLEET.hurry;
          if (joined.has(key) && d > from && o.order?.kind !== 'fire') hurries.set(key, 1 + most * Math.min(1, (d - from) / over));
        }
        if (her && first) fileUp(withHer(), her, first);
        else filed.clear();
        const line = her ? stations(withHer().filter((k) => bag.out[k]!.order?.kind !== 'sail' && !filed.has(k)), her) : new Map<string, { x: number; z: number; heading: number }>();
        for (const key of ships) {
          const o = bag.out[key];
          // In her hand: where she is, and nothing else.
          if (key === hk) {
            if (o) Object.assign(o, { x: her!.x, z: her!.z, heading: her!.heading });
            continue;
          }
          // (Fighting 17) Going down: she lies where she was hit, and settles.
          if (gone(key)) continue;
          // (Fighting 18) Held in a kraken's arm: helpless, she goes nowhere of her own and fires no gun, dragged where
          // it pulls her and turned about, till another ship of hers or her own hand shoots it loose.
          const grip = o ? heldOf(ctx, key) : null;
          if (o && grip) {
            const f = Math.min(1, dt * 3);
            const x = o.x + (grip.x - o.x) * f, z = o.z + (grip.z - o.z) * f;
            // (Fighting 27) Dragged by a pirate's rope she is stopped by hulls and land in her way, as she is sailing.
            const h = (((o.heading + grip.spin * dt) % 360) + 360) % 360;
            if (water(x, z) && draggedOk(key, o, x, z, o.heading)) [o.x, o.z] = [x, z];
            if (draggedOk(key, o, o.x, o.z, h)) o.heading = h;
            changed = true;
            continue;
          }
          // (Fighting 32) The one that leads her fleet on, by her mate.
          if (o && !hk && key === first && lead) {
            sailLead(key, o, foes, dt);
            changed = true;
          } else
          // (Sea 35) Moored, or not with her (she is far, or nobody is at a helm): she lies where she is. Only the sea's
          // solid check's `sail` still sails her.
          if (o && (o.moored || !joined.has(key)) && o.order?.kind !== 'sail') {
            if (o.order) {
              o.order = null;
              changed = true;
            }
            ways.delete(key);
            under.delete(key);
          } else if (o) {
            // In a fight near her: to her station round the foe; out of it, back to her line.
            if (her && !gone(key) && (o.order === null || o.order.kind === 'fire')) {
              const f = filed.has(key) ? null : fightFor(key, her, foes);
              const now: FleetOrder | null = f ? { kind: 'fire', foe: f.id } : null;
              if ((o.order?.kind === 'fire' ? o.order.foe : null) !== (f?.id ?? null)) {
                o.order = now;
                if (!f) tell('done', key);
                changed = true;
              }
            } else if (!her && o.order?.kind === 'fire') o.order = null;
            const order = o.order;
            if (order?.kind === 'sail') {
              if (sail(key, o, order.x, order.z, dt)) {
                o.order = null;
                tell('done', key);
                changed = true;
              }
            } else if (order?.kind === 'fire') {
              const f = foes.find((x) => x.id === order.foe)!;
              const stand = FLEET_GUN.reach + furtherOf(craftOfKey(key).kind) - FLEET_FIGHT.inside - crampedBy(key, f.id);
              const d = hyp(f.x - o.x, f.z - o.z);
              // (Fighting 06c) Out of range, to her own station round it (never all to one point); in range, or
              // there, her side to it. (Never off it again as it closes: it is fought, not run from.)
              const st = stationOn(key, f, stand);
              if (d > stand + 0.25 && (!st || hyp(st.x - o.x, st.z - o.z) > 1)) sail(key, o, st ? st.x : f.x, st ? st.z : f.z, dt);
              else if (!broadside(key, o, f.x, f.z, dt)) {
                const c = cramped.get(key);
                if (c?.foe === f.id) c.for += dt;
                else cramped.set(key, { foe: f.id, for: dt });
              }
            } else {
              // No gun, an armed foe near: out of its reach. Else her station in the line (her not leading: she lies).
              let near: Foe | null = null, nd = Infinity;
              if (!armed(key))
                for (const f of foes) {
                  const d = hyp(f.x - o.x, f.z - o.z);
                  if (f.armed && d < f.armed.reach + FLEET.keepOut && d < nd) [near, nd] = [f, d];
                }
              const st = line.get(key);
              if (filed.has(key)) follow(key, o, filed.get(key)!, dt);
              else if (near) {
                const [dx, dz] = directionOf(headingOf(o.x - near.x, o.z - near.z));
                sail(key, o, o.x + dx * 4, o.z + dz * 4, dt);
              } else if (st) keep(key, o, st, dt);
            }
          }
          const at = whereOf(key);
          if (at && !gone(key)) shoot(key, at, foes, bag.out[key]?.order ?? (filed.has(key) && focus ? { kind: 'fire', foe: focus } : null), t);
        }
        if (her && first) for (const k of withHer()) if (letBy(k, bag.out[k]!, her, first, dt)) changed = true;
        // (Fighting 12) Never drawn into each other: two of her hulls nearer than FLEET.clear as drawn, the one lower in
        // her list (never hers at the helm) eased off along the line between them, onto water no deeper ashore.
        // (Sea 47) Never one that lies moored: it stays where it was tied, close by its neighbour too, and the other gives way.
        {
          const list = afloat().filter((k) => !gone(k) && (k === hk || bag.out[k]));
          const ranked = [...(first && list.includes(first) ? [first] : []), ...list.filter((k) => k !== first)];
          for (let j = 1; j < ranked.length; j++) {
            const k = ranked[j]!, o = bag.out[k];
            if (!o) continue;
            for (let i = 0; i < j; i++) {
              const m = ranked[i]!, p = m === hk ? her! : bag.out[m];
              if (!p || (o.moored && (m === hk || bag.out[m]!.moored))) continue;
              const gap = hullGap(drawn(k, o), drawn(m, p));
              if (gap >= FLEET.clear) continue;
              const d = hyp(o.x - p.x, o.z - p.z) || 1e-6, ux = (o.x - p.x) / d || 1, uz = (o.z - p.z) / d;
              const step = Math.min(FLEET.clear - gap + 0.01, FLEET.ease * dt);
              let eased = false;
              if (!o.moored) for (const [vx, vz] of [[ux, uz], [-uz, ux], [uz, -ux]] as const) {
                const x = o.x + vx * step, z = o.z + vz * step;
                if (water(x, z) && hullOk(k, o, x, z, o.heading) && clearOfFoes(k, o, { x, z, heading: o.heading }) && clearOfOurs(k, o, { x, z, heading: o.heading }) && hullGap(drawn(k, { x, z, heading: o.heading }), drawn(m, p)) > gap) {
                  [o.x, o.z] = [x, z];
                  changed = true;
                  eased = true;
                  break;
                }
              }
              // (Lighthouses 08c) She can be eased no way (hard by the shore), or both under way into each other: the
              // other is too, if not hers at the helm.
              const q = m === hk ? null : bag.out[m];
              if (q && !q.moored && (!eased || hullGap(drawn(k, o), drawn(m, q)) < FLEET.clear / 2))
                for (const [vx, vz] of [[-ux, -uz], [uz, -ux], [-uz, ux]] as const) {
                  const x = q.x + vx * step, z = q.z + vz * step;
                  if (water(x, z) && hullOk(m, q, x, z, q.heading) && clearOfFoes(m, q, { x, z, heading: q.heading }) && clearOfOurs(m, q, { x, z, heading: q.heading }) && hullGap(drawn(m, { x, z, heading: q.heading }), drawn(k, o)) > gap) {
                    [q.x, q.z] = [x, z];
                    changed = true;
                    break;
                  }
                }
            }
          }
        }
        // The balls come down.
        moving = false;
        const flying: FleetBall[] = [];
        for (const b of balls) {
          if (b.lands > t + 1e-9) {
            flying.push(b);
            continue;
          }
          changed = true;
          if (b.rocket !== undefined && onDome(b.x, SEA_Y + FLEET_ROCKET.up, b.z, 2)) strikeDome({ x: b.x, y: SEA_Y + FLEET_ROCKET.up, z: b.z }, 0.25);
          const did = b.rocket === undefined ? null : fireworkOf(ctx)?.burst({ x: b.x, y: SEA_Y + FLEET_ROCKET.up, z: b.z, struck: 'hull' }, 'alone');
          if (did) {
            falls.push({ ship: b.ship, foe: b.foe, x: b.x, z: b.z, at: b.lands, hit: did.foe !== null, rocket: { n: b.rocket!, did } });
            // (Not her own hand's: her fleet's target stays what it was.)
            for (const id of did.near) takenWas.set(id, foeById(ctx, id)?.taken ?? 0);
            continue;
          }
          const f = foeById(ctx, b.foe);
          const hit = !!f && hyp(b.x - f.x, b.z - f.z) <= f.r;
          falls.push({ ship: b.ship, foe: b.foe, x: b.x, z: b.z, at: b.lands, hit, ...(b.stop ? { stop: b.stop } : {}) });
          if (hit) {
            // (Sea 29) Her equipment: heavy shot counts more (parts add up), chain shot tears sails, fire shot burns.
            const gk = gearKey(b.ship), fx = shotFxOf(s.content.shop, gk);
            let now = (parts.get(b.foe) ?? 0) + hitShare(s.content.shop, gk) * fleetHitShare(s.content.shop) * (powerOf(s, 'shot') ?? 1);
            while (now >= 1 - 1e-9 && strikeFoe(ctx, b.foe)) now -= 1;
            if (now > 1e-9) parts.set(b.foe, Math.min(1, now));
            else parts.delete(b.foe);
            if (fx.chain) slowFoe(ctx, b.foe, GEAR_FX.chain.pace, t + GEAR_FX.chain.seconds);
            if (fx.fire) burnFoe(ctx, b.foe, GEAR_FX.fire.every, t + GEAR_FX.fire.seconds);
            const g = foeById(ctx, b.foe);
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
