// The Harpooners (Fighting 27): black pirates of the open sea, who hunt her. Pure. Owner: Fighting. Drawn by
// ./harpooners.show.ts; how strong they come is ./band.ts; her own harpoon, won from them, is ./her-harpoon.
//
// Derek, 2026-12-22: "Add roaming pirates that are actually scary, like they'll lance your ship and then drag it in,
// pretty strong. Make it a real threat."
//
// The hunt, one shape:
//
//   prowl      a black sail far off, crossing her sea. It sees her within HUNT.notice columns with no land between: kept
//              further off, or behind an island, it goes by
//   chase      its horn: it turns on her and comes, a little faster than she sails. A good start outruns it (HUNT.tires)
//   aim        in reach its bow gun swings on her, and the harpoon's line lies on the water, LANCE.sign seconds or more,
//              set where she will be if she sails on: she turns out of it, or puts an island or a ship in its way
//   fly        the harpoon runs down that line and stops in the first hull, or in the land
//   held       it bites: the rope is taut from its winch, and draws her in. Sailing hard away slows the winch, a hull or
//              the shore between them stops it (and parts the rope at last); a ball on the rope parts it; balls on the
//              winch break it for good
//   hook       alongside: hooks over her rail, a close broadside, and in HOOK.board seconds they are aboard, unless as
//              many balls as a full click of hers (with her fleet by, half as many again) strike the ship that holds her
//   the count  (Sea 56, Derek: "a short timer … to sink them, otherwise your boat becomes their boat") their men on her deck,
//              CLOSE.count seconds: her guns load at once and cannot miss; a hunter goes down to three broadsides, a big one is
//              holed and torn loose. The count out, the ship is theirs: black sails, and it turns on her (`Turned`); the helm
//              passes to her nearest other ship, and with none she is carried home. Beaten down it strikes, hers on the spot;
//              else it lies at their lair. The same for a ship of her fleet she is not steering.
//   sunk       it leaves its gold and all it took
//
// (Fighting 47) Between its harpoons it rams, and the big ones fire broadsides (./blows.ts): each told on the water in time.
//
// With its winch broken a pirate has no lance: it makes for her side to hook her by hand.
//
// Solid from the first day: every step any of them takes, or takes another ship, is refused when it would lay a hull
// deeper into land, a pier or any other hull on the water (`hullsOf`, src/empire/lights/fighting/hulls.ts) than it lies now.
//
// Fair: one lance at a time is laid on her; none on a ship held already, none that she could not still sail out of as
// she lies (../serpent/dodge.ts), none from a ship off her screen (`seen`). Never in home waters or a friendly harbour
// (they break off at its mouth), never in her first hour, never beside another fight (the deck deals one thing at a time).
//
// When: the deck (../../sea/met/deck) never deals it by chance. It keeps its own clock of open sea sailed (`bag.clock`,
// HUNT.every), which runs faster in deep and dark water, and asks the deck for its turn.
//
// Some hunts are not after her: a merchant is being run down (`merchant`). She may sail by; saved, the merchant pays.
//
// Its bag (`state.content.harpooners`): hunts met and won, the clock, gold they have of hers, the harpoon won, and the
// ships of hers they hold (kind, id, upgrades, gear, lair). A hunt itself is not saved: closing the game ends it.

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { atHelmOf, craftKey, goneOf, paceOf, type FoeClaim, type FoeCraft, type Prize } from '@/empire/lights/fighting/foes';
import { hullsOf } from '@/empire/lights/fighting/hulls';
import { SHIP_KINDS } from '@/empire/lights/tuning';
import { reloadOf } from '@/empire/lights/fighting/tuning';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { craftUpKey, levelsOf, paceWith, type Levels } from '@/empire/lights/sea/upgrades';
import { defineRules } from '@/empire/lights/shared/content';
import { aimAlong, layingWay, type Laying, type RoundWay } from '@/empire/voyage/keepoff';
import { directionOf, drawnHullOf, headingOf, hullGap, HULL_GAP, overlapOf, turnFrom, type HullBox } from '@/empire/voyage/sailing';
import { craftSea, hullMay, solidOfSea } from '@/empire/voyage/solid';
import { FALL_Y } from '../blast/arc';
import { inSolid } from '../blast/solid';
import { bowOut, boxOfShip, hullLeft, hurtShip, shipBack, takeShip } from '../duel/duel.rules';
import { fleetOf } from '../fleet/fleet.rules';
import { helmsman, type Steered } from '../foes/helmsman';
import { fleetStrength, shipsOwned } from '../kraken/fair';
import { gripShip, letGoAll } from '../kraken/held';
import { hullFrom, waysOut } from '../serpent/dodge';
import { gunsOn, shipsNow, slowness, Told, Way, type Ship } from '../wonder-fights/fights';
import { leaveWreck } from '../wreckage/wreckage.rules';
import { dealNow, joinDeck, type Her } from '../../sea/met/deck/deck.rules';
import { bagOf, clamp01, coin, fightNear, gunsAboard, harbour, num, TAU, toward, whole, wildWater } from '../../sea/met/kit/beast';
import { bandFor, hitsOf, hullOfKind, KINDS, sizeFor, worthOf, type PirateKind } from './band';
import { CALM, RAM, roundOn, rowAt, SALVO, TRIES, TURNS, type Ram, type Salvo, type Turn } from './blows';
import { CLOSE, claimClose, handStrikes } from './close';
import { FIRST, ITEMS_BAG, itemOf, type ItemId } from '@/empire/lights/sea/items';
import { spared } from '@/empire/lights/shared/spared';
import { inSight, mayGo, unseenSpot } from '@/empire/lights/shared/births';

/** (Platform 39) Bits of a way laid in one tick (keepoff.ts `layingWay`). */
const LAY_BITS = 4;

export const HUNT = {
  /** Seconds of open sea sailed between hunts (by the seed); how much faster they pass in dark water, by its depth. */
  every: [720, 900] as readonly [number, number],
  wild: 0.8,
  /** Already on the clock of a save that has met none. */
  begun: 420,
  /** Seconds of play before the first (her first hour). */
  hour: 3600,
  /** Seconds of play after a kraken or a serpent. */
  after: 150,
  /** Columns from home, and from her as it appears. */
  home: 95,
  from: [50, 74] as readonly [number, number],
  /** (Fighting 48) Degrees off her bow it is looked for first: past the edge of her picture. */
  bow: 80,
  /** It sees her this near with no land between; how long it prowls. */
  notice: 47,
  prowl: 40,
  /** Seconds from its beginning within which her guns are counted. */
  counts: 4,
  /** Its pace: as a share of her top speed at the chase, prowling, closing slowly to throw, running, towing. */
  chase: 1.2,
  /** On a straight run it gathers way, as she does (sailing.ts MOMENTUM: hers to 1.7): to this share, in so many seconds. */
  run: 1.6,
  gathers: 7,
  prowls: 0.75,
  near: 0.55,
  runs: 0.9,
  tows: 0.72,
  /** The least pace it chases at (columns a second). */
  least: 2.3,
  /** Seconds of chase with none of them in reach before they give her up; columns off at which they do at once. */
  tires: 62,
  lost: 66,
  /** Running or giving up, it is gone past this from her. */
  gone: 64,
  /** Water kept between hulls as they sail (edge to edge). */
  room: 0.35,
  kept: 8,
} as const;

export const LANCE = {
  /** Columns it throws from at most, and the water there must be between the hulls (a drag, not a grab); how far the harpoon runs; half the width of its line. */
  reach: 16.25,
  close: 4,
  runs: 20.6,
  half: 0.55,
  /** Seconds its line lies on the water: a hunter's, a big ship's, a flagship's (times ../wonder-fights/fights.ts `slowness`). */
  sign: { hunter: 2, big: 1.8, flagship: 1.8 } as Readonly<Record<PirateKind, number>>,
  /** Columns a second it flies. */
  flies: 25,
  /** Degrees off its bow its gun swings to. */
  swing: 80,
  /** Seconds to load again: after a miss, after its rope was cut. */
  load: 6.5,
  cut: 9,
  /** Seconds between two lines laid on her, whoever lays them. */
  between: 2.4,
  bite: 1,
} as const;

export const ROPE = {
  /**
   * Seconds from the bite to alongside, however long the rope: she lies to it, and she sails hard away (27b, Derek:
   * "about 12 to 15 s when she fights it well, not 8": time to be afraid, and to act).
   */
  idle: 9,
  fought: 15,
  /** Columns a second she is hauled at most; how hard the rope draws for each column she is out past it; how far out she may be. */
  pull: 7,
  stiff: 14,
  slack: 0.5,
  /** Seconds held fast by a hull or the shore before the rope parts. */
  stuck: 5,
  /** Degrees a second it turns her bow. */
  swing: 9,
  /** The rope as a ball strikes it (half its width). */
  half: 0.14,
  longest: 26,
} as const;

export const HOOK = {
  /** Edge to edge: the hooks go over; they draw the hulls to this. */
  at: 1.5,
  /** This near it swings its side to her. */
  beside: 4.5,
  tight: 0.34,
  /** Degrees a second each hull swings to lie along the other; how fast she is worked round to its beam (radians a second) and drawn in (columns a second). */
  swing: 15,
  round: 0.55,
  draw: 0.9,
  /** Seconds to the broadside (its ports open first), and to the boarding of a merchant (or of her, when they hold ships enough). */
  fires: 2.6,
  board: 8,
  /** (Sea 56) Seconds till their men stand on her deck: the count begins (./close.ts `CLOSE.count`). */
  lands: 3.3,
  /** Seconds more they lie alongside a merchant with its gold going over the rail, before they cast off. */
  back: 2.6,
  /** Seconds a pirate shaken off drifts. */
  stun: 3.4,
} as const;

export const TAKE = {
  /** The share of her hull a boarding leaves her when they hold ships enough already. */
  hull: 0.3,
  /** (Sea 56) The share of its hull a ship won back in the fight has left. */
  back: 0.25,
  /** Seconds a ship just taken lies still, their men swarming over it, before it comes round on her (past DUEL.taken). */
  swarm: 2.6,
  /** What it takes to beat it down: a hunter's hits times this (never less than its own hull); its guns; its pace against its kind's. */
  stands: 0.55,
  arms: { reach: 15, lay: 1.2, wait: 4, reload: 7, most: 3, round: true },
  pace: 0.85,
  /** How far off her it goes round her (water between, about), and its pace there against its full. */
  off: 4,
  rounds: 0.6,
  /** A merchant's purse: what they take of it (what it pays her for saving it: PAY.saved). */
  merchant: 40,
  /** Ships of hers they hold at once. */
  ships: 2,
  /** Shot as it tows a ship of hers off, for this share of what it takes, it casts her loose and turns on her again. */
  turns: 0.14,
  /** Columns from where she was taken to the lair, and how near it wakes. */
  lair: [70, 125] as readonly [number, number],
  wakes: 42,
} as const;

export type PiratePhase = 'prowl' | 'chase' | 'stand' | 'ram' | 'held' | 'hook' | 'stun' | 'run' | 'lair' | 'sunk';
export type LancePhase = 'ready' | 'aim' | 'fly' | 'held' | 'load';

export interface Line {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}
export interface Lance {
  phase: LancePhase;
  pt: number;
  /** Seconds its line stands, or it loads. */
  for: number;
  /** Whom it is laid on, or holds (a ship's key). */
  on: string | null;
  line: Line | null;
  /** The harpoon in the air. */
  bolt: { x: number; z: number; run: number } | null;
  /** The rope: its length now, hits it has taken, how hard it strains (0 to 1), seconds held fast. */
  rope: { len: number; taken: number; of: number; strain: number; stuck: number; /** Columns it has to wind in, from the bite to alongside; how much of them is wound (0 to 1, and a quarter over: the last of it against her whole pace). */ all: number; wound: number } | null;
}
export interface Pirate extends Steered<PirateKind> {
  id: string;
  i: number;
  phase: PiratePhase;
  pt: number;
  /** Its way now (columns a second), and how much of its run it has gathered (0 to 1). */
  way: number;
  gathered: number;
  taken: number;
  of: number;
  /** The gold it leaves, before PAY.harpooner (./band.ts `worthOf`). */
  worth: number;
  hitAt: number;
  winch: { taken: number; of: number; broken: boolean; hitAt: number };
  /** Its size (./band.ts `sizeFor`: always bigger than what it hunts). */
  size: number;
  /** How fast its winch turns now (columns a second). */
  winds: number;
  lances: Lance[];
  /** Whom it hunts now (a ship's key). */
  after: string | null;
  /** Hooked on: the ship's key, where she lies from it, hits taken since, its broadside fired. */
  hook: {
    on: string; dx: number; dz: number; cut: number; need: number; fired: boolean; robbed: boolean;
    /** (Sea 56) They mean to have the ship itself; and seconds left of the count (null: their men are not aboard yet). */
    takes: boolean; count: number | null;
  } | null;
  /** (Fighting 47) Whose turn of its blows it is (./blows.ts TURNS), and seconds near her it has waited for it. */
  turnAt: number;
  tried: number;
  ram: Ram | null;
  salvo: Salvo | null;
  /** Seconds it wallows this time. */
  stun: number;
  /** Gold of hers aboard. */
  loot: number;
  /** A ship of hers it tows, or guards at its lair (`bag.prizes` id). */
  tow: { ship: number; kind: CraftKind; x: number; z: number; heading: number } | null;
}
/** (Sea 56) A ship of hers they have taken, fighting under black sails (its `Captive` is written down already: left unbeaten, it lies at their lair). */
export interface Turned extends Steered<TurnedKind> {
  id: string;
  ship: number;
  craft: FoeCraft;
  way: number;
  taken: number;
  of: number;
  hitAt: number;
  /** Seconds since it was taken; its guns a broadside. */
  pt: number;
  guns: number;
}
export type TurnedKind = `taken-${number}`;
export interface Merchant extends Steered<'merchant'> {
  taken: number;
  state: 'flies' | 'robbed' | 'saved' | 'gone';
  pt: number;
  way: number;
}
export interface Hunt {
  n: number;
  t: number;
  /** Seconds since any of them had her in reach; whether they have seen her. */
  cold: number;
  roused: boolean;
  pirates: Pirate[];
  merchant: Merchant | null;
  /** It is about a ship of hers at its lair. */
  lair: boolean;
  /** (Fighting 48) Begun out of her sight: it makes for her. */
  stalks: boolean;
  /** (Sea 56) Ships of hers they have turned on her. */
  turned: Turned[];
  ending: 'won' | 'fled' | null;
  endAt: number;
}

export interface HarpoonersTold {
  what: 'sail' | 'horn' | 'aim' | 'throw' | 'bite' | 'miss' | 'stuck' | 'rope' | 'parted' | 'winch' | 'hook' | 'broadside' | 'ram' | 'runs' | 'rammed' | 'aground' | 'salvo' | 'gun' | 'ball' | 'splash' | 'cut' | 'count' | 'taken' | 'freed' | 'robbed' | 'saved' | 'hit' | 'sunk' | 'won' | 'harpoon' | 'fled' | 'gone' | 'back';
  at: number;
  x: number;
  z: number;
  id?: string;
  /** Gold taken, or won. */
  n?: number;
  /** It is about her ship at the helm. */
  her?: boolean;
  /** (Sea 56) `taken`, `back`: which ship; `taken` with none left to pass to: she is carried home. */
  ship?: number;
  home?: boolean;
  first?: boolean;
}

/** A ship of hers they hold: what she was, and where she lies. `free`: her captor is beaten; she is to be taken back. */
export interface Captive {
  ship: number;
  kind: CraftKind;
  levels: Levels | null;
  gear: string[];
  spears: number;
  /** (Sea 56) The weapons on its rail, how it looks, and the giant's item fitted to it. */
  fits?: string[];
  look?: Record<string, unknown>;
  item?: ItemId;
  x: number;
  z: number;
  heading: number;
  by: PirateKind;
  free: boolean;
}
interface Bag {
  met: number;
  won: number;
  clock: number;
  hold: number;
  harpoon: boolean;
  prizes: Captive[];
  /** What she has been told once. */
  known: string[];
  prep?: Prep;
}
export type Prep = 'near' | 'drag' | 'pack' | 'won' | 'merchant' | 'ram' | 'salvo' | 'boards' | 'taken' | 'back';
const PREPS: readonly string[] = ['near', 'drag', 'pack', 'won', 'merchant', 'ram', 'salvo', 'boards', 'taken', 'back'];

export interface Harpooners {
  readonly hunt: Readonly<Hunt> | null;
  readonly met: number;
  readonly won: number;
  /** Their harpoon is hers. */
  readonly harpoon: boolean;
  /** Gold of hers they still have. */
  readonly hold: number;
  readonly captives: readonly Readonly<Captive>[];
  /** (Sea 56) Their men are on a ship of hers: which (its key), and seconds of the count left. The soonest over. */
  readonly count: { on: string; left: number; her: boolean } | null;
  /** (Sea 56) The giant's item on a ship of hers they have (its id), or null. */
  itemOn(ship: number): ItemId | null;
  /** The drawing says whether the count waits (a film, a card open, her eye away from her ship). */
  waits(on: boolean): void;
  /** Her ship at the helm is on their rope, or their hooks are over her rail. */
  readonly holdsHer: boolean;
  /** The pirates lying by her ships at their lairs till she comes (one woken is the hunt's). */
  guards(): { x: number; z: number; heading: number; kind: PirateKind; size: number; ship: number }[];
  readonly told: readonly HarpoonersTold[];
  /** Said once ever: true the first time it is asked of `what`. */
  once(what: string): boolean;
  /** The drawing says whether a pirate is on her screen now (left unsaid: it is). */
  seen(id: string, on: boolean): void;
  /** A prepared scene's hunt: coming at her; she is just lanced; three on a fleet; one hit from won; a merchant run down. */
  /** (Scripts.) The next comes now, as it comes at sea. */
  soon(): void;
  prepare(what: Prep): void;
  /** A prepared scene: the harpoon is hers. */
  give(): void;
  /** Hits of hers the hunt takes in all, and its winches' (the bar). */
  readonly bar: { taken: number; of: number; winch: { taken: number; of: number; broken: boolean } | null; ships: number; afloat: number } | null;
}

export const HARPOONER_PREFIX = 'harpooners-';
export const isHarpooner = (id: string): boolean => id.startsWith(HARPOONER_PREFIX);
export const MERCHANT_KEY = 'merchant';
export const MERCHANT_ID = `${HARPOONER_PREFIX}merchant`;
/** The name its merchant sails under (a town's ship to every gun: `FoeClaim.town`). */
const TOWN = 'merchant';

type Kind = PirateKind | 'merchant' | TurnedKind;
/** Where a pirate's bow gun stands (columns). */
export const bowOf = (p: Readonly<Steered<PirateKind> & { size: number }>): { x: number; z: number } => {
  const [fx, fz] = directionOf(p.heading), { gun } = hullOfKind(p.kind, p.size);
  return { x: p.x + fx * gun, z: p.z + fz * gun };
};
/** A gun of her fleet's counts this many of one she fires by hand. */
const FLEET_GUNS = 1.4;
/** The least turn that lays a hull along another, whichever way the other points. */
const alongside = (from: number, to: number): number => {
  const t = turnFrom(from, to);
  return Math.abs(t) > 90 ? turnFrom(from, to + 180) : t;
};
const wrapDeg = (h: number): number => ((h % 360) + 360) % 360;

/** One ship they may take: hers at the helm, one of her fleet, a merchant. */
interface Mark extends Pick<Ship, 'x' | 'z' | 'heading' | 'key'> {
  craft: FoeCraft | null;
  helm: boolean;
  box: HullBox;
  /** Its own way (columns a second), without what the rope does. */
  vx: number;
  vz: number;
  top: number;
}

const inBox = (b: HullBox, x: number, z: number, pad: number): boolean => {
  const [fx, fz] = directionOf(b.heading);
  const dx = x - b.x, dz = z - b.z;
  return Math.abs(dx * fx + dz * fz) <= b.long / 2 + pad && Math.abs(dx * -fz + dz * fx) <= b.beam / 2 + pad;
};

function readCaptive(v: unknown): Captive | null {
  const o = bagOf(v);
  if (!Number.isFinite(o.ship) || !(o.kind === 'first' ? o.ship === FIRST : (SHIP_KINDS as readonly unknown[]).includes(o.kind)) || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return null;
  const l = bagOf(o.levels);
  const lv = { hull: whole(l.hull), guns: whole(l.guns), sails: whole(l.sails) };
  return {
    ship: o.ship as number, kind: o.kind as CraftKind, levels: lv.hull || lv.guns || lv.sails ? lv : null,
    gear: Array.isArray(o.gear) ? o.gear.filter((g): g is string => typeof g === 'string') : [], spears: whole(o.spears),
    ...(Array.isArray(o.fits) && o.fits.length ? { fits: o.fits.filter((g): g is string => typeof g === 'string') } : {}),
    ...(o.look && typeof o.look === 'object' ? { look: o.look as Record<string, unknown> } : {}),
    ...(typeof o.item === 'string' ? { item: o.item as ItemId } : {}),
    x: o.x as number, z: o.z as number, heading: num(o.heading, 0),
    by: o.by === 'flagship' || o.by === 'hunter' ? o.by : 'big', free: o.free === true,
  };
}

const hands = new WeakMap<object, Harpooners>();
/** The Harpooners on this context, for the rules beside them. */
export const harpoonersOf = (ctx: object): Harpooners | null => hands.get(ctx) ?? null;

export default defineRules<Bag, Harpooners>({
  name: 'harpooners',
  read(saved) {
    const o = bagOf(saved);
    const met = whole(o.met);
    const prizes = (Array.isArray(o.prizes) ? o.prizes : []).map(readCaptive).filter((p): p is Captive => !!p);
    return {
      met, won: whole(o.won), clock: Math.max(0, num(o.clock, met ? 0 : HUNT.begun)), hold: whole(o.hold), harpoon: o.harpoon === true, prizes,
      known: Array.isArray(o.known) ? o.known.filter((k): k is string => typeof k === 'string') : [],
      ...(PREPS.includes(o.prep as string) ? { prep: o.prep as Prep } : {}),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    const told = new Told<HarpoonersTold>();
    const tell = (what: HarpoonersTold['what'], at: { x: number; z: number }, more: Partial<HarpoonersTold> = {}): void => {
      told.add({ what, at: s.played, x: at.x, z: at.z, ...more });
      told.forget(s.played, HUNT.kept);
    };
    let now: Hunt | null = null;
    /** (Sea 56) The count waits (`waits`). */
    let waiting = false;
    let lairAt: Captive | null = null;
    let claims: FoeClaim[] = [];
    let marks: Mark[] = [];
    /** Every hull on the water but theirs, as it lay when the step began. */
    let around: HullBox[] = [];
    const headings = new Map<string, number>();
    /** Nothing more is laid on her at the helm before this (seconds of play): one blow at a time, whoever's. */
    let freeAt = -99;
    /** Ships thrown aside by a ram, for a moment more. */
    const thrown = new Map<string, { x: number; z: number; spin: number; left: number }>();
    const off = new Set<string>();
    const way = new Way();
    const ways = new Map<string, { x: number; z: number; vx: number; vz: number }>();
    /** (Platform 39) Ways being laid, LAY_BITS of them a tick for all together: near land one took 30 to 77 ms in one frame, every other second. */
    const laying = new Map<string, { at: number; to: { x: number; z: number }; by: Laying<RoundWay> }>();
    let bits = { t: NaN, left: 0 };
    const routes = new Map<string, { at: number; i: number; points: { x: number; z: number }[]; to: { x: number; z: number } }>();
    const effect = { set: { x: 0, z: 0 }, turn: 0 };

    const afloat = (): Pirate[] => (now ? now.pirates.filter((p) => p.phase !== 'sunk') : []);
    /** Theirs as they lie now, but `id`'s own: pirates, what they tow, the merchant, and hers they have cast loose. */
    const ours = (id: string): HullBox[] => {
      const out: HullBox[] = [];
      if (!now) return out;
      for (const p of now.pirates) {
        if (p.phase !== 'sunk' && p.id !== id) out.push(helm.boxOf(p));
        if (p.tow && `${p.id}-tow` !== id) out.push(towBox(p.tow));
      }
      for (const t of now.turned) if (t.id !== id && t.pt >= TAKE.swarm) out.push(helm.boxOf(t));
      const m = now.merchant;
      if (m && m.state !== 'gone' && id !== MERCHANT_ID) out.push(helm.boxOf(m));
      // (A ship of hers cast loose lies where it was left.)
      for (const c of bag.prizes) if (c.free) out.push(towBox(c));
      return out;
    };
    const towBox = (t: { kind: CraftKind; x: number; z: number; heading: number }): HullBox => {
      const [long, beam] = drawnHullOf(t.kind);
      return { x: t.x, z: t.z, heading: t.heading, long, beam };
    };
    const others = (id: string): HullBox[] => [...around, ...ours(id)];
    /** Each kind's size now, and its hull: laid as a hunt begins, by the longest ship of hers it is after. */
    const SIZE: Record<PirateKind, number> = { hunter: KINDS.hunter.scale, big: KINDS.big.scale, flagship: KINDS.flagship.scale };
    const DIMS: Record<string, { long: number; beam: number }> = { hunter: hullOfKind('hunter'), big: hullOfKind('big'), flagship: hullOfKind('flagship'), merchant: { long: drawnHullOf('cog')[0], beam: drawnHullOf('cog')[1] } };
    // (Sea 56) `her`: the ship at the helm, whether or not it is told of yet: as a game opens, or a prepared scene, none was, and
    // the three that came at her fleet were the smallest of their kinds.
    const measureUp = (her?: CraftKind): void => {
      const long = shipsNow(ctx).reduce((n, o) => Math.max(n, drawnHullOf(o.craft.kind as CraftKind)[0]), her ? drawnHullOf(her)[0] : 0);
      for (const k of ['hunter', 'big', 'flagship'] as const) {
        SIZE[k] = sizeFor(k, long);
        DIMS[k] = hullOfKind(k, SIZE[k]);
      }
    };
    const helm = helmsman<Kind>(ctx, DIMS, HUNT.room);
    const solid = () => {
      const w = craftSea(ctx.isWater, ctx.world);
      return w ? solidOfSea(w) : null;
    };
    /** A hull may be laid at `next` from `was`: no deeper in land or in any other hull. */
    const may = (id: string, next: HullBox, was: HullBox): boolean => {
      const land = solid();
      if (land && !hullMay(land, next, was)) return false;
      const wide = (b: HullBox): HullBox => ({ ...b, long: b.long + 2 * HULL_GAP, beam: b.beam + 2 * HULL_GAP });
      const near = others(id).filter((o) => { const r = 14 + next.long / 2; return Math.abs(o.x - next.x) < r && Math.abs(o.z - next.z) < r; });
      const a = wide(next), b = wide(was);
      return near.every((o) => overlapOf(a, o) <= overlapOf(b, o) + 1e-9);
    };
    /** Its helm put over for a heading, the way every raider sails: round land and every hull (../foes/helmsman). */
    const steer = (id: string, sh: Steered<Kind>, want: number, pace: number, turn: number, dt: number): number => {
      const { x, z, heading } = sh;
      helm.steer(id, sh, want, pace, turn, dt);
      // (The whole hull, not only its points: a mole a column wide is land too.)
      const land = solid(), was = helm.boxOf(sh, x, z, heading);
      let made = Math.max(0, helm.ways.get(id) ?? 0);
      if (land && !hullMay(land, helm.boxOf(sh), was)) {
        Object.assign(sh, hullMay(land, helm.boxOf(sh, x, z), was) ? { x, z } : { x, z, heading });
        made = 0;
      }
      // Fended off: lying hard by a hull (it was hooked to it, or hauled it in), it is worked clear, as a crew pushes off.
      if (made === 0 && pace > 0.4) {
        const box = helm.boxOf(sh);
        let near: HullBox | null = null, gap: number = HUNT.room + 0.4;
        for (const o of others(id)) {
          if (Math.hypot(o.x - sh.x, o.z - sh.z) > 14 + box.long / 2) continue;
          const g = hullGap(box, o);
          if (g < gap) [near, gap] = [o, g];
        }
        if (near) {
          const a = Math.atan2(sh.x - near.x, sh.z - near.z), v = Math.min(1.1, pace) * dt;
          for (const q of [0, 0.7, -0.7, 1.4, -1.4]) if (ease(id, sh, (px, pz, h) => helm.boxOf(sh, px, pz, h), Math.sin(a + q) * v, Math.cos(a + q) * v, 0)) return v / dt;
        }
      }
      return made;
    };
    /** Moves a ship some way, and turns it, only as far as its hull may. */
    const ease = (id: string, sh: { x: number; z: number; heading: number }, boxAt: (x: number, z: number, h: number) => HullBox, dx: number, dz: number, spin: number): boolean => {
      const was = boxAt(sh.x, sh.z, sh.heading);
      let moved = true;
      if (dx || dz) {
        if (may(id, boxAt(sh.x + dx, sh.z + dz, sh.heading), was)) [sh.x, sh.z] = [sh.x + dx, sh.z + dz];
        else moved = false;
      }
      if (spin) {
        const h = wrapDeg(sh.heading + spin);
        if (may(id, boxAt(sh.x, sh.z, h), boxAt(sh.x, sh.z, sh.heading))) sh.heading = h;
      }
      return moved;
    };
    /** Land (or a pier) between two points. */
    const landBetween = (a: { x: number; z: number }, b: { x: number; z: number }): boolean => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z));
      for (let i = 1; i < n; i++) if (!helm.wet(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return true;
      return false;
    };
    /** A clear throw from `a` to `b`: no land, no hull but the mark's. */
    const clearThrow = (p: Pirate, m: Mark, b: { x: number; z: number }): boolean => {
      const a = bowOf(p);
      if (landBetween(a, b)) return false;
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 2);
      const hulls = others(p.id).filter((o) => Math.hypot(o.x - m.x, o.z - m.z) > 0.8);
      for (let i = 0; i <= n; i++) for (const o of hulls) if (inBox(o, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0.2)) return false;
      return true;
    };

    const topOf = (c: FoeCraft): number => (CRAFT[c.kind as CraftKind]?.top ?? CRAFT.cog.top) * paceWith(levelsOf(s.sea?.up, craftUpKey(c)));
    let herTop: number = CRAFT.cog.top;
    const chasePace = (): number => Math.max(HUNT.least, herTop * HUNT.chase);

    /** Her ships and the merchant as they lie, with their ways. */
    const look = (dt: number, her: Readonly<Her>): void => {
      const ships = shipsNow(ctx);
      const h = ships.find((o) => o.helm);
      if (h) herTop = topOf(h.craft);
      way.step(h, Math.max(dt, 1e-3), effect.set);
      marks = [];
      for (const o of ships) {
        if (o.craft.kind === 'dinghy') continue;
        const w = ways.get(o.key);
        const vx = o.helm ? way.vx : w && dt > 0 ? (o.x - w.x) / dt : 0, vz = o.helm ? way.vz : w && dt > 0 ? (o.z - w.z) / dt : 0;
        const sound = Math.hypot(vx, vz) < 8;
        ways.set(o.key, { x: o.x, z: o.z, vx, vz });
        // (Hers at the helm as the deck is told of her this frame.)
        const at = o.helm ? { x: her.x, z: her.z, heading: her.heading } : { x: o.x, z: o.z, heading: o.heading };
        marks.push({ ...at, key: o.key, craft: o.craft, helm: o.helm, box: boxOfShip({ ...at, craft: o.craft }), vx: sound ? vx : 0, vz: sound ? vz : 0, top: topOf(o.craft) });
      }
      const m = now?.merchant;
      if (m && m.state === 'flies') {
        const [fx, fz] = directionOf(m.heading);
        marks.push({ x: m.x, z: m.z, heading: m.heading, key: MERCHANT_KEY, craft: null, helm: false, box: helm.boxOf(m), vx: fx * m.way, vz: fz * m.way, top: CRAFT.cog.top });
      }
      around = hullsOf(ctx).filter((o) => (!o.what.startsWith(`foe:${HARPOONER_PREFIX}`) || o.what.includes('-captive-')) && Math.hypot(o.x - her.x, o.z - her.z) < 110).map((o) => ({ ...o }));
      // (Her own ships as they lie now, by their hulls as drawn: the voyage's list may have them a frame old.)
      around = around.filter((b) => !marks.some((o) => o.craft && Math.hypot(b.x - o.x, b.z - o.z) < 0.6));
      for (const o of marks) if (o.craft) around.push(o.box);
    };
    const markOf = (key: string | null): Mark | undefined => (key === null ? undefined : marks.find((m) => m.key === key));
    const herMark = (): Mark | undefined => marks.find((m) => m.helm);
    /** The lance or the hook that holds a ship now. */
    const heldBy = (key: string): { p: Pirate; l: Lance | null } | null => {
      for (const p of afloat()) {
        if (p.hook?.on === key) return { p, l: null };
        for (const l of p.lances) if (l.phase === 'held' && l.on === key) return { p, l };
      }
      return null;
    };

    /** The guns that meet them, as balls to her long gun's reload: her fleet fires by itself, and sooner. */
    const ballsOf = (but?: string): number => {
      let n = 0;
      for (const o of marks) if (o.craft && o.key !== but) n += (gunsOn(ctx, o.craft) * (o.helm ? 1 : FLEET_GUNS)) / (reloadOf(o.craft.kind, 7) / 7);
      return Math.max(1, n);
    };
    const clickOf = (): number => {
      const h = herMark();
      return Math.max(1, h?.craft ? gunsOn(ctx, h.craft) : 1);
    };
    const lance = (): Lance => ({ phase: 'ready', pt: 0, for: 0, on: null, line: null, bolt: null, rope: null });
    const make = (n: number, i: number, kind: PirateKind, x: number, z: number, heading: number): Pirate => {
      const of = hitsOf(kind, ballsOf());
      return {
        id: `${HARPOONER_PREFIX}${n}-${i}`, i, kind, x, z, heading: wrapDeg(heading), phase: 'prowl', pt: 0, way: 0, gathered: 0, taken: 0, of, hitAt: -99,
        winch: { taken: 0, of: Math.max(2, Math.round(KINDS[kind].winch * clickOf())), broken: false, hitAt: -99 }, winds: 0,
        worth: worthOf(kind, ballsOf()), turnAt: 0, tried: 0, ram: null, salvo: null, stun: HOOK.stun,
        size: SIZE[kind], lances: Array.from({ length: KINDS[kind].lances }, lance), after: null, hook: null, loot: 0, tow: null,
      };
    };
    const set = (p: Pirate, phase: PiratePhase): void => {
      p.phase = phase;
      p.pt = 0;
    };
    const load = (l: Lance, seconds: number): void => {
      if (l.on && l.phase === 'held') gripShip(ctx, l.on, null);
      Object.assign(l, { phase: 'load', pt: 0, for: seconds, on: null, line: null, bolt: null, rope: null });
    };
    /** Lets go of every ship it holds. */
    const letGo = (p: Pirate, seconds: number): void => {
      for (const l of p.lances) if (l.phase !== 'ready' && l.phase !== 'load') load(l, seconds);
      if (p.hook) gripShip(ctx, p.hook.on, null);
      p.hook = null;
      p.ram = p.salvo = null;
      p.winds = 0;
    };

    /** A blow that never sinks a ship: her last hit is left her. */
    const blow = (m: Mark, n: number): void => {
      if (!m.craft) return;
      const h = hullLeft(ctx, m.craft);
      const most = h ? h.of - h.hits - 1 : 0;
      if (most > 0) hurtShip(ctx, m.craft, Math.min(n, most));
    };
    /** (Fighting 47) A ram's or a ball's blow: it may sink her ship at the helm, which her hand steers; never one of her fleet. */
    const hurt = (m: Mark, share: number): void => {
      if (!m.craft) return;
      const n = Math.max(1, Math.round((hullLeft(ctx, m.craft)?.of ?? 4) * share));
      if (m.helm) hurtShip(ctx, m.craft, n);
      else blow(m, n);
    };
    const heavy = (m: Mark): number => (m.craft && (hullLeft(ctx, m.craft)?.of ?? 4) >= 8 ? 2 : 1);

    let nearly = false;
    /** Ships won back in this hunt: neither sunk in it nor taken again (each was all but broken as it came back to her). */
    const wonBack = new Set<string>();
    bowOut(ctx, (c) => wonBack.has(craftKey(c)));
    /** They may have this ship of hers: they hold no more than TAKE.ships at once. */
    const mayTake = (m: Mark): boolean => {
      const c = m.craft;
      if (!c || bag.prizes.length >= TAKE.ships || wonBack.has(m.key)) return false;
      return c.ship === null ? c.kind === 'first' && !bag.prizes.some((q) => q.ship === FIRST) : s.ships.some((x) => x.id === c.ship);
    };
    /** Their hooks have done what they came for. (Sea 56: her gold they leave; the stake is the ship.) */
    const board = (p: Pirate, m: Mark): void => {
      const at = { x: (p.x + m.x) / 2, z: (p.z + m.z) / 2 };
      if (!m.craft) {
        letGo(p, LANCE.cut);
        const c = now!.merchant!;
        c.state = 'robbed';
        c.pt = 0;
        p.loot += TAKE.merchant;
        tell('robbed', at, { id: p.id });
        return;
      }
      // They hold ships enough: she is broken open and left to fight on.
      const left = hullLeft(ctx, m.craft);
      if (left) blow(m, Math.max(0, left.of - Math.max(1, Math.ceil(left.of * TAKE.hull)) - left.hits));
      tell('cut', at, { id: p.id });
      letGo(p, LANCE.cut);
      set(p, 'chase');
      ctx.emit('changed', null);
    };
    /** The count is out: the ship is theirs, and turns on her. */
    const take = (p: Pirate, m: Mark): void => {
      const c = m.craft!, first = c.ship === null, ship = c.ship ?? FIRST, key = craftKey(c), up = craftUpKey(c)!;
      const shop = bagOf(s.content.shop), on = bagOf(shop.on)[up], look = bagOf(shop.looks)[up], fits = bagOf(bagOf(s.content.gun).fits)[key], item = itemOf(s.content, c);
      const levels = levelsOf(s.sea?.up, up), lair = lairFrom(m.x, m.z, ship);
      const captive: Captive = {
        ship, kind: c.kind as CraftKind, levels: levels.hull || levels.guns || levels.sails ? { ...levels } : null,
        gear: Array.isArray(on) ? on.filter((g): g is string => typeof g === 'string') : [], spears: whole(bagOf(shop.spears)[up]),
        ...(Array.isArray(fits) && fits.length ? { fits: [...(fits as string[])] } : {}), ...(look && typeof look === 'object' ? { look: { ...look } } : {}), ...(item ? { item } : {}),
        x: lair.x, z: lair.z, heading: m.heading, by: p.kind, free: false,
      };
      const hull = hullLeft(ctx, c)?.of ?? 4, guns = Math.max(1, Math.min(TAKE.arms.most, gunsOn(ctx, c))), rest = Math.max(1, ballsOf(key));
      const went = takeShip(ctx, c);
      letGo(p, LANCE.cut);
      p.stun = HOOK.back;
      set(p, 'stun');
      if (!went) return;
      // (Written down at the lair from this moment: the game closed in the middle of the fight, or she gone home, it lies there.)
      bag.prizes.push(captive);
      const kind: TurnedKind = `taken-${ship}`, [long, beam] = drawnHullOf(c.kind as CraftKind);
      DIMS[kind] = { long, beam };
      now!.turned.push({ kind, id: `${HARPOONER_PREFIX}taken-${ship}`, ship, craft: { kind: c.kind, ship: first ? null : ship }, x: m.x, z: m.z, heading: m.heading, way: 0, taken: 0, of: Math.max(hull, Math.round(hitsOf('hunter', rest) * TAKE.stands)), hitAt: -99, pt: 0, guns });
      // (A prepared scene: one hit from hers again.)
      if (nearly) now!.turned[now!.turned.length - 1]!.taken = now!.turned[now!.turned.length - 1]!.of - 1;
      nearly = false;
      now!.cold = 0;
      tell('taken', m, { id: p.id, her: m.helm, ship, home: went === 'home' });
      ctx.emit('changed', null);
    };
    /** A ship of hers is hers again as she was: her upgrades, and all that was fitted to her. */
    const giveBack = (c: Captive): void => {
      const craft: FoeCraft = { kind: c.kind, ship: c.ship === FIRST ? null : c.ship }, up = craftUpKey(craft)!;
      if (craft.ship !== null && !s.ships.some((x) => x.id === c.ship)) s.ships.push({ id: c.ship, kind: c.kind as (typeof s.ships)[number]['kind'], state: 'idle', startedAt: 0, yard: ctx.yardList[0]?.key ?? '', route: null });
      if (c.levels && s.sea?.up) {
        // (Her first boat may have been made anew at home meanwhile: the better of the two.)
        const has = levelsOf(s.sea.up, up);
        s.sea.up[up] = { hull: Math.max(has.hull, c.levels.hull), guns: Math.max(has.guns, c.levels.guns), sails: Math.max(has.sails, c.levels.sails) };
      }
      const shop = s.content.shop as { on?: Record<string, string[]>; spears?: Record<string, number>; looks?: Record<string, unknown> } | undefined;
      if (shop && c.gear.length) (shop.on ??= {})[up] = [...c.gear];
      if (shop && c.spears) (shop.spears ??= {})[up] = c.spears;
      if (shop && c.look) (shop.looks ??= {})[up] = { ...c.look };
      const gun = s.content.gun as { fits?: Record<string, string[]> } | undefined;
      if (gun && c.fits?.length) (gun.fits ??= {})[craftKey(craft)] = [...c.fits];
      // (Its item was put by at home meanwhile, and may be on another ship by now.)
      const items = (s.content[ITEMS_BAG] as { on?: Partial<Record<ItemId, number | null>> } | undefined)?.on;
      if (items && c.item && items[c.item] === null) items[c.item] = c.ship;
    };
    /** Beaten down, it strikes its black sails: hers again where it lies, badly hurt. */
    const winBack = (t: Turned): void => {
      const h = now!, i = bag.prizes.findIndex((c) => c.ship === t.ship);
      h.turned.splice(h.turned.indexOf(t), 1);
      if (i >= 0) giveBack(bag.prizes.splice(i, 1)[0]!);
      shipBack(ctx, t.craft, TAKE.back);
      wonBack.add(craftKey(t.craft));
      fleetOf(ctx)?.lay(t.craft.ship ?? 'first', t.x, t.z, t.heading);
      tell('back', t, { ship: t.ship });
      ctx.restaff();
      ctx.emit('changed', null);
      if (!h.turned.length && h.pirates.length && !afloat().length && h.ending !== 'won') wins(t);
    };
    /** One step of a ship they have turned: it lies while they swarm over it; then the duel sails and fights it; the fight over, it makes off with them. */
    const stepTurned = (t: Turned, dt: number, her: Readonly<Her>): void => {
      t.pt += dt;
      if (t.pt < TAKE.swarm) return;
      const hm = herMark() ?? her, top = topOf(t.craft), turn = CRAFT[t.craft.kind as CraftKind]?.turn ?? 30;
      const away = headingOf(t.x - hm.x, t.z - hm.z);
      if (now!.ending) {
        t.way = steer(t.id, t, away, top * HUNT.runs, turn, dt);
        return;
      }
      // It comes at her, then round her with its side to her, nearer or farther to TAKE.off. (The duel's own helm lay beam on in
      // the press beside its captors, could not turn there, and never fired.)
      const to = (away + 180) % 360, d = Math.hypot(t.x - hm.x, t.z - hm.z), off = d - TAKE.off - drawnHullOf(t.craft.kind as CraftKind)[0] / 2;
      const s = Math.abs(turnFrom(t.heading, to + 90)) <= Math.abs(turnFrom(t.heading, to - 90)) ? 1 : -1;
      const want = off > 5 ? to : (to + s * (90 - Math.max(-60, Math.min(60, off * 14))) + 720) % 360;
      t.way = steer(t.id, t, want, top * TAKE.pace * (off > 5 ? 1 : TAKE.rounds), turn, dt);
    };
    /** Open wild water TAKE.lair columns from there, by the seed. */
    const lairFrom = (x: number, z: number, id: number): { x: number; z: number } => {
      const her = last;
      let best: { x: number; z: number } | null = null;
      for (let i = 0; i < 40; i++) {
        const a = rand(seed, 'harpooners', bag.met, id, i, 'lair') * TAU, r = TAKE.lair[0] + rand(seed, 'harpooners', bag.met, id, i, 'far') * (TAKE.lair[1] - TAKE.lair[0]);
        const p = { x: Math.floor(x + Math.sin(a) * r) + 0.5, z: Math.floor(z + Math.cos(a) * r) + 0.5 };
        if (!roomAt(p.x, p.z, 7) || (her && !wildWater(ctx, p.x, p.z, her, 70)) || inSight(ctx, p.x, p.z)) continue;
        if (bag.prizes.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 40)) continue;
        return p;
      }
      // (No such water about: where she was taken.)
      best ??= { x, z };
      return best;
    };
    const roomAt = (x: number, z: number, r: number): boolean => {
      for (let dz = -r; dz <= r; dz += 1) for (let dx = -r; dx <= r; dx += 1) if (dx * dx + dz * dz <= r * r && !helm.wet(x + dx, z + dz)) return false;
      return true;
    };
    let last: Readonly<Her> | null = null;

    // ── one of them ──

    /** Whom it goes for: the nearest to it that nobody holds or lays on already, hers at the helm before the rest. */
    const choose = (p: Pirate): Mark | undefined => {
      const taken = (m: Mark): boolean => {
        const h = heldBy(m.key);
        return !!h && h.p !== p;
      };
      let best: Mark | undefined, bd = Infinity;
      const merchant = markOf(MERCHANT_KEY);
      for (const m of marks) {
        if (m.craft && goneOf(ctx, m.craft)) continue;
        if (wonBack.has(m.key) && marks.some((o) => o.craft && !wonBack.has(o.key) && !goneOf(ctx, o.craft))) continue;
        // (A merchant's hunters go for it until she fires on them.)
        if (merchant && !now!.roused && m !== merchant) continue;
        const d = Math.hypot(m.x - p.x, m.z - p.z) * (m.helm ? 0.7 : 1) * (p.after === m.key ? 0.85 : 1) + (taken(m) ? 60 : 0) + (p.i > 0 && afloat().some((q) => q.i < p.i && q.after === m.key) ? 9 : 0);
        if (d < bd) [best, bd] = [m, d];
      }
      return best;
    };
    /** Sails for a point, round land by a way laid now and then. */
    const sailFor = (p: Steered<Kind> & { id?: string }, id: string, to: { x: number; z: number }, pace: number, turn: number, dt: number): number => {
      const dims = DIMS[p.kind];
      let aim = to;
      const r = routes.get(id);
      const land = solid();
      if (land && landBetween(p, to)) {
        let job = laying.get(id);
        // (Left lying while it did something else: begun again from where it is.)
        if (job && s.played - job.at > 1.6) job = undefined;
        if (!job && (!r || s.played - r.at > 1.6 || Math.hypot(r.to.x - to.x, r.to.z - to.z) > 6))
          laying.set(id, (job = { at: s.played, to: { ...to }, by: layingWay({ x: p.x, z: p.z, heading: p.heading }, { ...to }, land, dims.long + 0.6, dims.beam + 0.6, undefined, true) }));
        if (job) {
          if (bits.t !== s.played) bits = { t: s.played, left: LAY_BITS };
          for (; bits.left > 0; bits.left--) {
            const got = job.by.next();
            if (!got.done) continue;
            const points = got.value.points;
            routes.set(id, { at: job.at, i: Math.min(1, points.length - 1), points, to: job.to });
            laying.delete(id);
            break;
          }
        }
        // (The first not laid yet: straight on for these few ticks.)
        const q = routes.get(id);
        if (q) {
          q.i = aimAlong(q.points, q.i, p, land, dims.long, dims.beam, 1.6);
          aim = q.points[q.i] ?? to;
        }
      } else {
        routes.delete(id);
        laying.delete(id);
      }
      const want = headingOf(aim.x - p.x, aim.z - p.z);
      // (Its bow far off its way, it slackens to come round.)
      const slack = Math.abs(turnFrom(p.heading, want)) > 70 ? 0.55 : 1;
      return steer(id, p, want, pace * slack * paceOf(ctx, id), turn, dt);
    };
    const aimed = (key: string): boolean => afloat().some((p) => p.lances.some((l) => l.on === key && (l.phase === 'aim' || l.phase === 'fly')));
    /** Lays a lance on a ship if it is fair. */
    const lay = (p: Pirate, l: Lance, m: Mark): boolean => {
      const a = bowOf(p), D = Math.hypot(m.x - a.x, m.z - a.z);
      if (D > LANCE.reach || hullGap(helm.boxOf(p), m.box) < LANCE.close || off.has(p.id) || heldBy(m.key) || aimed(m.key)) return false;
      if (m.helm && s.played < freeAt) return false;
      const kind = (m.craft?.kind ?? 'cog') as CraftKind;
      let sign = LANCE.sign[p.kind] * slowness(kind);
      for (let k = 0; k < 3; k++, sign += 0.5) {
        const t = sign + D / LANCE.flies;
        const to = m.helm ? way.ahead({ ...m, craft: m.craft! }, t) : { x: m.x + m.vx * t, z: m.z + m.vz * t };
        const d = Math.hypot(to.x - a.x, to.z - a.z);
        if (d > LANCE.runs - 1 || d < 1.5) return false;
        const ux = (to.x - a.x) / d, uz = (to.z - a.z) / d;
        if (Math.abs(turnFrom(p.heading, headingOf(ux, uz))) > LANCE.swing || !clearThrow(p, m, to)) return false;
        if (m.helm) {
          const runs = LANCE.runs / LANCE.flies;
          const out = waysOut(way.sailing({ ...m, craft: m.craft! }), kind, sign + runs, (q, o) => {
            if (q < sign) return false;
            for (const k2 of [0, 0.05]) {
              const run = Math.min(LANCE.runs, (q - sign + k2) * LANCE.flies);
              if (hullFrom(kind, o.x, o.z, o.heading, a.x + ux * run, a.z + uz * run) < LANCE.half + drawnHullOf(kind)[1] / 2) return true;
            }
            return false;
          });
          if (out < 1) continue;
          freeAt = s.played + LANCE.between;
        }
        Object.assign(l, { phase: 'aim', pt: 0, for: sign, on: m.key, line: { x0: a.x, z0: a.z, x1: a.x + ux * LANCE.runs, z1: a.z + uz * LANCE.runs }, bolt: null, rope: null });
        tell('aim', a, { id: p.id, her: m.helm });
        return true;
      }
      return false;
    };
    // ── (Fighting 47) the ram and the broadside ──

    const turnOf = (p: Pirate): Turn => {
      const t = TURNS[p.kind][p.turnAt % TURNS[p.kind].length]!;
      // (A merchant they mean to rob, not to sink.)
      return !now!.roused ? 'lance' : t;
    };
    const nextTurn = (p: Pirate): void => {
      p.turnAt++;
      p.tried = 0;
    };
    /** Free to lay a blow on a ship: on her screen, held by nobody, nothing else on its way to her. */
    const mayLay = (p: Pirate, m: Mark): boolean => !off.has(p.id) && !heldBy(m.key) && !aimed(m.key) && !(m.helm && s.played < freeAt);
    /** Lays its lane on the water, from where it lies through where she will be. */
    const layRam = (p: Pirate, m: Mark): boolean => {
      if (!mayLay(p, m)) return false;
      const d = DIMS[p.kind], kind = (m.craft?.kind ?? 'cog') as CraftKind, half = d.beam / 2 + 0.25;
      let sign = RAM.sign * slowness(kind);
      for (let i = 0; i < 3; i++, sign += 0.4) {
        const D = Math.hypot(m.x - p.x, m.z - p.z), t = sign + RAM.gathers / 2 + Math.max(0, D - d.long / 2) / RAM.pace;
        const to = m.helm ? way.ahead({ ...m, craft: m.craft! }, t) : { x: m.x + m.vx * t, z: m.z + m.vz * t };
        const far = Math.hypot(to.x - p.x, to.z - p.z) || 1e-6, ux = (to.x - p.x) / far, uz = (to.z - p.z) / far;
        if (far > RAM.most + d.long / 2 + 3 || Math.abs(turnFrom(p.heading, headingOf(ux, uz))) > RAM.bow || landBetween(p, to)) return false;
        const of = far + RAM.past;
        if (m.helm) {
          const ran = (q: number): number => {
            const u = q - sign;
            return u <= 0 ? 0 : u < RAM.gathers ? (RAM.pace * u * u) / (2 * RAM.gathers) : RAM.pace * (u - RAM.gathers / 2);
          };
          const out = waysOut(way.sailing({ ...m, craft: m.craft! }), kind, sign + of / RAM.pace + RAM.gathers, (q, o) => {
            const run = ran(q);
            if (run <= 0 || run > of) return false;
            for (let a = -0.5; a <= 0.5; a += 0.25) if (hullFrom(kind, o.x, o.z, o.heading, p.x + ux * (run + d.long * a), p.z + uz * (run + d.long * a)) < half + m.box.beam / 2) return true;
            return false;
          });
          // (Two ways out, or it is told longer; one, at the longest.)
          if (out < (i < 2 ? 2 : 1)) continue;
          freeAt = s.played + sign + of / RAM.pace + CALM;
        }
        p.ram = { pt: 0, for: sign, run: 0, of, x: p.x, z: p.z, ux, uz, half, on: m.key };
        set(p, 'ram');
        tell('ram', p, { id: p.id, her: m.helm, ...(m.helm ? { first: once('ram') } : {}) });
        return true;
      }
      return false;
    };
    const wallows = (p: Pirate, seconds: number): void => {
      p.ram = null;
      p.stun = seconds;
      set(p, 'stun');
      nextTurn(p);
    };
    /** Its lane laid it gathers itself; then it runs. */
    const stepRam = (p: Pirate, dt: number): void => {
      const r = p.ram;
      if (!r) return set(p, 'chase');
      r.pt += dt;
      const box = (x: number, z: number, a: number): HullBox => helm.boxOf(p, x, z, a), to = turnFrom(p.heading, headingOf(r.ux, r.uz));
      ease(p.id, p, box, 0, 0, Math.sign(to) * Math.min(Math.abs(to), KINDS[p.kind].turn * dt));
      if (r.pt < r.for) {
        p.way = toward(p.way, 0.25, 4, dt);
        return;
      }
      if (r.run === 0) tell('runs', p, { id: p.id });
      p.way = RAM.pace * paceOf(ctx, p.id) * Math.min(1, 0.15 + (r.pt - r.for) / RAM.gathers);
      for (let go = p.way * dt; go > 1e-6; go -= 0.15) {
        const d = Math.min(0.15, go);
        const met = marks.filter((m) => !(m.craft && goneOf(ctx, m.craft))).map((m) => ({ m, gap: hullGap(helm.boxOf(p), m.box), ahead: (m.x - p.x) * r.ux + (m.z - p.z) * r.uz })).filter((q) => q.gap < 0.4 && q.ahead > 0).sort((a, b) => a.gap - b.gap)[0]?.m;
        if (met) {
          const side = Math.sign((met.x - p.x) * -r.uz + (met.z - p.z) * r.ux) || 1;
          hurt(met, RAM.share[p.kind]);
          thrown.set(met.key, { x: (r.ux * 0.75 - r.uz * side * 0.66) * RAM.throws, z: (r.uz * 0.75 + r.ux * side * 0.66) * RAM.throws, spin: RAM.spin * side, left: RAM.lasts });
          tell('rammed', { x: (met.x + p.x) / 2, z: (met.z + p.z) / 2 }, { id: p.id, her: met.helm });
          return wallows(p, RAM.struck);
        }
        if (!ease(p.id, p, box, r.ux * d, r.uz * d, 0)) {
          tell('aground', { x: p.x + r.ux * DIMS[p.kind].long * 0.5, z: p.z + r.uz * DIMS[p.kind].long * 0.5 }, { id: p.id });
          return wallows(p, RAM.aground);
        }
        r.run += d;
        if (r.run >= r.of) return wallows(p, RAM.missed);
      }
    };
    /** Its rounds laid on the water where she will be, its side to her. */
    const laySalvo = (p: Pirate, m: Mark): boolean => {
      const n = SALVO.balls[p.kind], D = Math.hypot(m.x - p.x, m.z - p.z);
      if (!n || p.salvo || D > SALVO.reach || !mayLay(p, m)) return false;
      if (Math.abs(90 - Math.abs(turnFrom(p.heading, headingOf(m.x - p.x, m.z - p.z)))) > SALVO.beam || landBetween(p, m)) return false;
      const kind = (m.craft?.kind ?? 'cog') as CraftKind;
      let sign = SALVO.sign * slowness(kind);
      for (let i = 0; i < 3; i++, sign += 0.4) {
        const t = sign + ((n - 1) / 2) * SALVO.ripple, to = m.helm ? way.ahead({ ...m, craft: m.craft! }, t) : { x: m.x + m.vx * t, z: m.z + m.vz * t };
        const falls = rowAt(to.x, to.z, p.heading, n, sign);
        if (m.helm) {
          const out = waysOut(way.sailing({ ...m, craft: m.craft! }), kind, sign + n * SALVO.ripple, (q, o) => falls.some((f) => Math.abs(q - f.at) <= 0.06 && hullFrom(kind, o.x, o.z, o.heading, f.x, f.z) < SALVO.r + m.box.beam / 2));
          // (Two ways out, or it is told longer; one, at the longest.)
          if (out < (i < 2 ? 2 : 1)) continue;
          freeAt = s.played + sign + n * SALVO.ripple + CALM;
        }
        p.salvo = { pt: 0, on: m.key, falls, struck: {} };
        nextTurn(p);
        tell('salvo', p, { id: p.id, her: m.helm, ...(m.helm ? { first: once('salvo') } : {}) });
        return true;
      }
      return false;
    };
    const stepSalvo = (p: Pirate, dt: number): void => {
      const v = p.salvo;
      if (!v) return;
      v.pt += dt;
      for (const f of v.falls) {
        if (!f.fired && v.pt >= f.at - SALVO.flies) {
          f.fired = true;
          tell('gun', f, { id: p.id, n: f.gun });
        }
        if (f.down || v.pt < f.at) continue;
        f.down = true;
        const m = marks.find((o) => !(o.craft && goneOf(ctx, o.craft)) && roundOn(o.box, f.x, f.z, SALVO.r * 0.85));
        if (m?.craft) {
          const of = hullLeft(ctx, m.craft)?.of ?? 4, n = Math.max(1, Math.round(of * SALVO.share)), had = v.struck[m.key] ?? 0;
          if (had === 0 || had + n <= of * SALVO.most) {
            v.struck[m.key] = had + n;
            hurt(m, SALVO.share);
          }
        }
        tell(m ? 'ball' : 'splash', f, { id: p.id, her: m?.helm === true });
      }
      if (v.falls.every((f) => f.down)) p.salvo = null;
    };
    const bite = (p: Pirate, l: Lance, m: Mark): void => {
      if (m.craft) blow(m, LANCE.bite);
      if (heldBy(m.key) || p.winch.broken) {
        tell('miss', l.bolt!, { id: p.id });
        load(l, LANCE.load);
        return;
      }
      const D = Math.hypot(m.x - p.x, m.z - p.z);
      Object.assign(l, { phase: 'held', pt: 0, on: m.key, line: null, rope: { len: D, taken: 0, of: Math.max(1, Math.round(KINDS[p.kind].rope * clickOf())), strain: 0, stuck: 0, all: Math.max(1.5, hullGap(helm.boxOf(p), m.box) - HOOK.at), wound: 0 } });
      l.bolt = null;
      tell('bite', m, { id: p.id, her: m.helm, ...(m.helm ? { first: once('bite') } : {}) });
      if (p.phase !== 'hook') set(p, 'held');
    };
    /** Its lances, whatever its hull is about: laid, thrown, loading. */
    const lances = (p: Pirate, dt: number): void => {
      for (const l of p.lances) {
        l.pt += dt;
        if (l.phase === 'load' && l.pt >= l.for) Object.assign(l, { phase: 'ready', pt: 0 });
        else if (l.phase === 'aim' && l.pt >= l.for) {
          const q = l.line!;
          Object.assign(l, { phase: 'fly', pt: 0, bolt: { x: q.x0, z: q.z0, run: 0 } });
          tell('throw', l.bolt!, { id: p.id, her: markOf(l.on)?.helm === true });
        } else if (l.phase === 'fly') {
          const q = l.line!, b = l.bolt!, d = Math.hypot(q.x1 - q.x0, q.z1 - q.z0), ux = (q.x1 - q.x0) / d, uz = (q.z1 - q.z0) / d;
          const hulls = others(p.id);
          for (let go = LANCE.flies * dt; go > 1e-6 && l.phase === 'fly'; go -= 0.25) {
            b.run += Math.min(0.25, go);
            [b.x, b.z] = [q.x0 + ux * b.run, q.z0 + uz * b.run];
            const m = marks.find((o) => inBox(o.box, b.x, b.z, LANCE.half * 0.5));
            if (m) bite(p, l, m);
            else if (!helm.wet(b.x, b.z) || inSolid(b.x, FALL_Y, b.z) || hulls.some((o) => inBox(o, b.x, b.z, 0.1))) {
              tell('stuck', b, { id: p.id });
              load(l, LANCE.load);
            } else if (b.run >= d) {
              tell('miss', b, { id: p.id });
              load(l, LANCE.load);
            }
          }
        }
      }
    };
    /** Turns a held ship and draws it: what its rope or its hooks ask of it this step (columns a second, degrees a second). */
    const pulls = new Map<string, { x: number; z: number; spin: number }>();
    const pull = (m: Mark, x: number, z: number, spin: number): void => void pulls.set(m.key, { x, z, spin });

    /** Whether its hooks can go over a ship's side. */
    const hooks = (p: Pirate, m: Mark): boolean => {
      if (hullGap(helm.boxOf(p), m.box) > HOOK.at || p.hook) return false;
      const h = heldBy(m.key);
      if (h && h.p !== p) return false;
      for (const l of p.lances) if (l.on !== null || l.phase === 'aim' || l.phase === 'fly') load(l, LANCE.load);
      p.hook = { on: m.key, dx: m.x - p.x, dz: m.z - p.z, cut: 0, need: Math.max(clickOf(), Math.min(Math.round(ballsOf() * 0.75), clickOf() + Math.ceil(clickOf() / 2))), fired: false, robbed: false, takes: mayTake(m), count: null };
      p.winds = 0;
      set(p, 'hook');
      tell('hook', m, { id: p.id, her: m.helm, ...(m.helm ? { first: once('hook') } : {}) });
      return true;
    };
    const once = (what: string): boolean => {
      if (bag.known.includes(what)) return false;
      bag.known.push(what);
      return true;
    };
    const part = (p: Pirate, l: Lance, what: 'rope' | 'parted' | 'winch' | 'cut'): void => {
      const m = markOf(l.on);
      const at = m ? { x: (p.x + m.x) / 2, z: (p.z + m.z) / 2 } : p;
      if (what !== 'winch') tell(what, at, { id: p.id, her: m?.helm === true });
      load(l, LANCE.cut);
    };

    const stepPirate = (p: Pirate, dt: number, her: Readonly<Her>): void => {
      const k = KINDS[p.kind], h = now!;
      p.pt += dt;
      if (p.phase === 'sunk') return;
      // (On a straight run it gathers way, as her ships do; turning, or lying to, it loses it.)
      const swung = Math.abs(turnFrom(headings.get(p.id) ?? p.heading, p.heading)) / Math.max(dt, 1e-3);
      headings.set(p.id, p.heading);
      p.gathered = clamp01(p.gathered + (p.phase === 'chase' && swung < 14 && p.way > 1 ? dt / HUNT.gathers : -dt / 1.5));
      const pace = chasePace() * (1 + (HUNT.run / HUNT.chase - 1) * p.gathered);
      if (p.phase !== 'run' && p.phase !== 'stun') lances(p, dt);
      stepSalvo(p, dt);
      if (p.phase === 'ram') {
        stepRam(p, dt);
        return;
      }
      if (p.phase === 'stun') {
        p.way = toward(p.way, 0, 2, dt);
        for (const l of p.lances) l.pt += dt;
        if (p.pt >= p.stun) {
          p.stun = HOOK.stun;
          set(p, 'chase');
        }
        return;
      }
      if (p.phase === 'lair') {
        p.way = 0;
        return;
      }
      if (p.phase === 'prowl') {
        // Its way across her sea, or after the merchant.
        const m = h.merchant && h.merchant.state === 'flies' ? markOf(MERCHANT_KEY) : undefined;
        if (m) set(p, 'chase');
        // (Fighting 48: come upon from out of her sight, it makes for her.)
        else if (h.stalks) p.way = steer(p.id, p, headingOf(her.x - p.x, her.z - p.z), pace, k.turn * 0.6, dt);
        else p.way = steer(p.id, p, p.heading, pace * HUNT.prowls, k.turn * 0.4, dt);
        return;
      }
      if (p.phase === 'run') {
        const hm = herMark() ?? her;
        const away = { x: p.x + (p.x - hm.x), z: p.z + (p.z - hm.z) };
        const d = Math.hypot(away.x - p.x, away.z - p.z) || 1;
        const goal = { x: p.x + ((away.x - p.x) / d) * 12, z: p.z + ((away.z - p.z) / d) * 12 };
        const was = { x: p.x, z: p.z, heading: p.heading };
        p.way = steer(p.id, p, headingOf(goal.x - p.x, goal.z - p.z), Math.max(HUNT.least, herTop) * (p.tow ? HUNT.tows : HUNT.runs) * paceOf(ctx, p.id), k.turn, dt);
        if (p.tow) tows(p, was, dt);
        // (Never a long chase of its stern while it has her ship: hurt enough, it lets her go and fights it out. One with her gold runs.)
        if (p.pt <= dt || !ranAt.has(p.id)) ranAt.set(p.id, p.taken);
        if (p.tow && h.ending !== 'won' && p.taken - ranAt.get(p.id)! >= p.of * TAKE.turns) {
          loose(p);
          h.ending = null;
          h.cold = 0;
          set(p, 'chase');
        }
        return;
      }
      if (p.phase === 'hook') {
        const m = markOf(p.hook!.on), q = p.hook!;
        p.way = toward(p.way, 0, 3, dt);
        if (!m) {
          letGo(p, LANCE.load);
          set(p, 'chase');
          return;
        }
        // The hulls drawn together, side to side: both swing till they lie along each other, and she is worked round to its beam.
        const gap = hullGap(helm.boxOf(p), m.box), par = alongside(p.heading, m.heading);
        ease(p.id, p, (x, z, a) => helm.boxOf(p, x, z, a), 0, 0, Math.sign(par) * Math.min(Math.abs(par), HOOK.swing * dt));
        const [fx, fz] = directionOf(p.heading), R = Math.hypot(q.dx, q.dz) || 1e-6;
        const beam = (q.dx * -fz + q.dz * fx >= 0 ? 1 : -1), off = Math.atan2(q.dx * -fz + q.dz * fx, q.dx * fx + q.dz * fz);
        const round = beam * (Math.PI / 2) - off, a1 = off + Math.sign(round) * Math.min(Math.abs(round), HOOK.round * dt);
        const R1 = Math.max(0.5, R + (gap > HOOK.tight ? -Math.min(HOOK.draw * dt, gap - HOOK.tight) : gap < HOOK.tight * 0.6 ? HOOK.draw * dt : 0));
        q.dx = (fx * Math.cos(a1) - fz * Math.sin(a1)) * R1;
        q.dz = (fz * Math.cos(a1) + fx * Math.sin(a1)) * R1;
        const ex = p.x + q.dx - m.x, ez = p.z + q.dz - m.z, e = Math.hypot(ex, ez), v = Math.min(ROPE.pull, e * 10);
        // (Held off by a hull or the shore, the hooks work from where she truly lies.)
        if (e > 0.7) [q.dx, q.dz] = [m.x - p.x + (ex / e) * 0.7, m.z - p.z + (ez / e) * 0.7];
        pull(m, e > 1e-4 ? (ex / e) * v : 0, e > 1e-4 ? (ez / e) * v : 0, -Math.sign(par) * Math.min(Math.abs(par) * 2, HOOK.swing));
        if (gap > HOOK.at + 1.4) {
          // (Something came between, or she was carried off: the hooks tear out.)
          letGo(p, LANCE.load);
          set(p, 'stun');
          tell('cut', m, { id: p.id, her: m.helm });
          return;
        }
        if (!q.fired && p.pt >= HOOK.fires) {
          q.fired = true;
          tell('broadside', p, { id: p.id, her: m.helm });
          blow(m, heavy(m));
        }
        if (!q.takes) {
          if (p.pt >= HOOK.board) board(p, m);
          return;
        }
        // (Sea 56) Their men are aboard: the count. It never runs while she cannot answer (a film, a card, her eye away).
        if (p.pt < HOOK.lands) return;
        if (q.count === null) {
          q.count = CLOSE.count;
          tell('count', m, { id: p.id, her: m.helm });
        } else if (!waiting && !spared(ctx)) q.count -= dt;
        if (q.count <= 0) take(p, m);
        return;
      }

      // Chasing, or hauling a ship in.
      const held = p.lances.filter((l) => l.phase === 'held');
      if (p.phase === 'held' && held.length === 0) set(p, 'chase');
      if (held.length) {
        let fastest = 0;
        for (const l of held) {
          const m = markOf(l.on), r = l.rope!;
          if (!m) {
            load(l, LANCE.load);
            continue;
          }
          const dx = m.x - p.x, dz = m.z - p.z, D = Math.hypot(dx, dz) || 1e-6;
          const away = m.helm ? clamp01((m.vx * dx + m.vz * dz) / D / Math.max(0.5, m.top)) : m.craft ? 0.45 : 0.55;
          // (Hard away is hard away though she cannot make her whole pace of it.)
          const hard = clamp01(away * 1.7), secs = (ROPE.idle + (ROPE.fought - ROPE.idle) * hard) / (k.haul * paceOf(ctx, p.id)), rate = r.all / secs;
          // (By the water left between the hulls: so much of it is wound in by now. Held off by something, the winch waits.)
          const over = (): number => gap - HOOK.at - r.all * (1 - r.wound);
          const gap = hullGap(helm.boxOf(p), m.box);
          if (over() < ROPE.slack) r.wound = Math.min(1.25, r.wound + dt / secs);
          r.len = D - Math.max(-0.2, Math.min(ROPE.slack, over()));
          r.strain = toward(r.strain, clamp01(0.3 + away * 0.55 + (D - r.len > ROPE.slack - 0.02 ? 0.3 : 0)), 4, dt);
          fastest = Math.max(fastest, rate);
          const was = lens.get(l) ?? D;
          // Held fast by a hull or the shore: the winch groans, and the rope parts at last.
          r.stuck = D - r.len > ROPE.slack - 0.03 && was - D < 0.12 * dt ? r.stuck + dt : Math.max(0, r.stuck - dt * 2);
          lens.set(l, D);
          if (r.stuck > ROPE.stuck || D > ROPE.longest) {
            part(p, l, 'parted');
            continue;
          }
          const v = D > r.len ? Math.min(ROPE.pull, (D - r.len) * ROPE.stiff) : 0;
          // Her bow is drawn round to the rope; close in she comes round beside it.
          const near = hullGap(helm.boxOf(p), m.box) < HOOK.beside;
          const t2 = near ? alongside(m.heading, p.heading) : turnFrom(m.heading, headingOf(-dx, -dz));
          const spin = Math.sign(t2) * Math.min(Math.abs(t2) * 1.5, ROPE.swing) + Math.sin(h.t * 1.7 + p.i) * 3;
          pull(m, (-dx / D) * v, (-dz / D) * v, spin);
          if (hooks(p, m)) return;
        }
        p.winds = toward(p.winds, fastest, 5, dt);
        // It lies to its rope: bow on the ship it hauls, and beside it as that comes near.
        const m = markOf(held.find((l) => l.rope)?.on ?? null);
        if (m) {
          const to = headingOf(m.x - p.x, m.z - p.z);
          const near = hullGap(helm.boxOf(p), m.box) < HOOK.beside;
          // (Near, it lies across its rope, its side to her: the hooks are along its side.)
          const t2 = near ? alongside(p.heading, to + 90) : turnFrom(p.heading, to);
          ease(p.id, p, (x, z, a) => helm.boxOf(p, x, z, a), 0, 0, Math.sign(t2) * Math.min(Math.abs(t2), k.turn * (near ? 0.7 : 0.4) * dt));
        }
        p.way = toward(p.way, 0, 2.5, dt);
        // (A flagship's second lance goes on while the first hauls.)
        if (k.both) for (const l of p.lances) if (l.phase === 'ready') for (const o of [...marks].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))) if (lay(p, l, o)) break;
        return;
      }
      p.winds = toward(p.winds, 0, 5, dt);
      const m = choose(p);
      if (!m) {
        if (p.phase === 'stand') set(p, 'chase');
        p.way = steer(p.id, p, p.heading, pace * 0.5, k.turn, dt);
        return;
      }
      p.after = m.key;
      const D = Math.hypot(m.x - p.x, m.z - p.z);
      const busy = p.lances.some((l) => l.phase === 'aim' || l.phase === 'fly');
      if (p.salvo) {
        // Side on, on its way, while its guns are laid and go.
        p.way = steer(p.id, p, p.heading, pace * 0.4, k.turn * 0.3, dt);
        return;
      }
      // Its turn, while she is near: tried for a while, then the next.
      const turn = busy ? 'lance' : turnOf(p), water = hullGap(helm.boxOf(p), m.box), taken = heldBy(m.key);
      if (D < 24 && !(taken && taken.p !== p)) p.tried += dt;
      if (p.tried > TRIES) nextTurn(p);
      if (turn === 'ram' && D < 26 && !(taken && taken.p !== p)) {
        // It wins the room for its run, and comes round bow on.
        if (p.phase !== 'stand') set(p, 'stand');
        const at = headingOf(m.x - p.x, m.z - p.z);
        if (water < RAM.from && p.pt < RAM.tries) {
          const sd = turnFrom(at + 180, p.heading) >= 0 ? 1 : -1, a = ((at + 180 + sd * 25) * Math.PI) / 180;
          p.way = sailFor(p, p.id, { x: p.x - Math.sin(a) * 10, z: p.z - Math.cos(a) * 10 }, pace, k.turn * 1.2, dt);
          return;
        }
        if (water > RAM.most) {
          p.way = sailFor(p, p.id, m, pace, k.turn, dt);
          return;
        }
        if (layRam(p, m)) return;
        if (p.pt > RAM.tries + 4) {
          nextTurn(p);
          set(p, 'chase');
          return;
        }
        p.way = steer(p.id, p, at, pace * 0.35, k.turn * 1.4, dt);
        return;
      }
      if (p.phase === 'stand') set(p, 'chase');
      if (turn === 'salvo' && laySalvo(p, m)) return;
      if (turn !== 'salvo' && p.winch.broken) {
        // No lance: it makes for her side.
        if (hooks(p, m)) return;
        const [fx, fz] = directionOf(m.heading), sd = Math.sign((p.x - m.x) * -fz + (p.z - m.z) * fx) || 1;
        const off2 = m.box.beam / 2 + DIMS[p.kind].beam / 2 + 0.7;
        const lead = Math.min(3, D / Math.max(1, pace));
        const at = { x: m.x + m.vx * lead - fz * sd * off2, z: m.z + m.vz * lead + fx * sd * off2 };
        if (D < 3 + DIMS[p.kind].long * 0.65) draws(p, m, at, dt);
        else p.way = sailFor(p, p.id, at, pace * 0.92, k.turn, dt);
        return;
      }
      if (busy) {
        // It steadies while its gun is laid.
        p.way = steer(p.id, p, headingOf(m.x - p.x, m.z - p.z), pace * 0.3, k.turn * 0.4, dt);
        return;
      }
      const ready = turn === 'lance' && p.lances.some((l) => l.phase === 'ready');
      const soon = ready || (turn === 'lance' && p.lances.some((l) => l.phase === 'load' && l.for - l.pt < 1.6));
      if (ready && D <= LANCE.reach + 3) {
        let laid = false;
        for (const l of p.lances) {
          if (l.phase !== 'ready') continue;
          const near: Mark[] = laid || k.both ? [...marks].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)) : [m];
          laid = near.some((o) => lay(p, l, o)) || laid;
          if (laid && !k.both) break;
        }
        if (laid) {
          nextTurn(p);
          return;
        }
      }
      const other = heldBy(m.key);
      if (soon && !(other && other.p !== p)) {
        const lead = Math.min(4, (D / Math.max(1, pace)) * 0.5);
        const to = { x: m.x + m.vx * lead, z: m.z + m.vz * lead };
        // Near enough to throw, it holds off rather than running her down.
        const slow = D < LANCE.reach - 2 ? (hullGap(helm.boxOf(p), m.box) < LANCE.close + 0.6 ? -1 : HUNT.near) : 1;
        if (slow < 0) backs(p, m, dt);
        else p.way = sailFor(p, p.id, to, pace * slow, k.turn, dt);
        return;
      }
      // Loading (or another has her): it circles her at a throw's length.
      const dx = p.x - m.x, dz = p.z - m.z, r = DIMS[p.kind].long / 2 + (p.i % 2 ? 7.3 : 6.3), sd = p.i % 2 ? 1 : -1;
      const ang = Math.atan2(dx, dz) + sd * 0.55;
      p.way = sailFor(p, p.id, { x: m.x + Math.sin(ang) * r + m.vx * 1.2, z: m.z + Math.cos(ang) * r + m.vz * 1.2 }, pace * 0.85, k.turn, dt);
    };
    const lens = new WeakMap<Lance, number>();
    /** The last few columns to her side, by hand: hull by hull, never into it. */
    const draws = (p: Pirate, m: Mark, at: { x: number; z: number }, dt: number): void => {
      const dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz) || 1e-6, v = Math.min(chasePace() * 0.9, d * 2) * paceOf(ctx, p.id);
      const t = turnFrom(p.heading, m.heading), t2 = Math.abs(t) > 90 ? turnFrom(p.heading, m.heading + 180) : t;
      const ok = ease(p.id, p, (x, z, a) => helm.boxOf(p, x, z, a), (dx / d) * v * dt, (dz / d) * v * dt, Math.sign(t2) * Math.min(Math.abs(t2), KINDS[p.kind].turn * dt));
      p.way = ok ? v : 0;
    };
    /** Too near to throw: it backs off, its bow and its gun kept on her. */
    const backs = (p: Pirate, m: Mark, dt: number): void => {
      const t = turnFrom(p.heading, headingOf(m.x - p.x, m.z - p.z)), [fx, fz] = directionOf(p.heading), v = chasePace() * 0.45;
      const box = (x: number, z: number, a: number): HullBox => helm.boxOf(p, x, z, a);
      ease(p.id, p, box, 0, 0, Math.sign(t) * Math.min(Math.abs(t), KINDS[p.kind].turn * dt));
      const d = Math.hypot(p.x - m.x, p.z - m.z) || 1e-6, back = Math.abs(t) < 80;
      p.way = ease(p.id, p, box, (back ? -fx : (p.x - m.x) / d) * v * dt, (back ? -fz : (p.z - m.z) / d) * v * dt, 0) ? v * 0.4 : 0;
    };
    /** Its prize follows on a line astern; where that cannot go, neither does it. */
    const tows = (p: Pirate, was: { x: number; z: number; heading: number }, dt: number): void => {
      const t = p.tow!, box = (x: number, z: number, h: number): HullBox => towBox({ ...t, x, z, heading: h });
      const len = DIMS[p.kind].long / 2 + drawnHullOf(t.kind)[0] / 2 + 2.2;
      const dx = p.x - t.x, dz = p.z - t.z, D = Math.hypot(dx, dz) || 1e-6;
      const turn = turnFrom(t.heading, headingOf(dx, dz));
      const spin = Math.sign(turn) * Math.min(Math.abs(turn), 30 * dt);
      const go = Math.max(0, Math.min(D - len, 4 * dt));
      const ok = ease(`${p.id}-tow`, t, box, (dx / D) * go, (dz / D) * go, spin);
      if (!ok && D > len + 1.5) Object.assign(p, was, { way: 0 });
    };

    /** The merchant's own way: off from what hunts it, then on about its trade. */
    const stepMerchant = (dt: number, her: Readonly<Her>): void => {
      const c = now?.merchant;
      if (!c || c.state === 'gone') return;
      c.pt += dt;
      const g = pulls.get(MERCHANT_KEY);
      if (g) {
        ease(MERCHANT_ID, c, (x, z, h) => helm.boxOf(c, x, z, h), g.x * dt, g.z * dt, g.spin * dt);
        c.way = toward(c.way, 0.3, 2, dt);
        return;
      }
      const p = c.state === 'flies' ? afloat().sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0] : undefined;
      const from = p ?? her, d = Math.hypot(c.x - from.x, c.z - from.z);
      const want = p ? headingOf(c.x - p.x, c.z - p.z) : c.pt < 6 && c.state === 'saved' ? c.heading : headingOf(c.x - from.x, c.z - from.z);
      c.way = steer(MERCHANT_ID, c, want, CRAFT.cog.top * (p ? 0.85 : 0.8), 26, dt);
      if (c.state !== 'flies' && d > 58 && mayGo(ctx, c.x, c.z)) c.state = 'gone';
    };

    /** What her own ship may be drawn by this step: never her hull as drawn deeper into another, or the land, than it lies. */
    const guarded = (m: Mark, g: { x: number; z: number; spin: number }, dt: number): [number, number, number] => {
      const rest = [...around.filter((b) => b !== m.box), ...ours('')].filter((b) => Math.hypot(b.x - m.x, b.z - m.z) < 14 + b.long / 2);
      const land = solid(), wide = (b: HullBox): HullBox => ({ ...b, long: b.long + 2 * HULL_GAP, beam: b.beam + 2 * HULL_GAP });
      const now = wide(m.box);
      // (Her own way goes on this frame too.)
      const next = { ...m.box, x: m.x + (g.x + m.vx) * dt, z: m.z + (g.z + m.vz) * dt };
      const ok = (b: HullBox): boolean => (!land || hullMay(land, b, m.box)) && rest.every((o) => overlapOf(wide(b), o) <= overlapOf(now, o) + 1e-9);
      const go = ok(next), turned = { ...(go ? next : m.box), heading: wrapDeg(m.heading + g.spin * dt) };
      return [go ? g.x : 0, go ? g.z : 0, ok(turned) ? g.spin : 0];
    };
    /** Applies what holds each ship: her own by the deck's set, her fleet's by the grip the kraken uses. */
    const applyPulls = (dt: number): void => {
      effect.set.x = effect.set.z = effect.turn = 0;
      for (const [key, g] of thrown) {
        if (!pulls.has(key)) pulls.set(key, g);
        if ((g.left -= dt) <= 0) thrown.delete(key);
      }
      for (const m of marks) {
        const g = pulls.get(m.key);
        if (!m.craft) continue;
        if (m.helm) {
          if (g) [effect.set.x, effect.set.z, effect.turn] = guarded(m, g, dt);
        } else {
          const [x, z, spin] = g ? guarded({ ...m, vx: 0, vz: 0 }, g, dt) : [0, 0, 0];
          gripShip(ctx, m.key, g ? { x: m.x + x / 3, z: m.z + z / 3, spin } : null);
        }
      }
    };

    // ── the hunt ──

    /** What each had taken as it began to run. */
    const ranAt = new Map<string, number>();
    /** The ship it tows lies free where the line parted. */
    const loose = (p: Pirate): void => {
      if (!p.tow) return;
      const c = bag.prizes.find((q) => q.ship === p.tow!.ship);
      if (c) Object.assign(c, { x: p.tow.x, z: p.tow.z, heading: p.tow.heading, free: true });
      tell('freed', p.tow, { id: p.id });
      p.tow = null;
    };
    const sunk = (p: Pirate): void => {
      const h = now!, over = h.pirates.every((q) => q === p || q.phase === 'sunk');
      letGo(p, LANCE.load);
      set(p, 'sunk');
      // It leaves its gold, and what it took; the last of them leaves all of hers they still had.
      const back = over ? bag.hold : Math.min(bag.hold, p.loot);
      const n = p.worth * PAY.harpooner + back + Math.max(0, p.loot - back);
      bag.hold -= back;
      p.loot = 0;
      const piles = p.kind === 'hunter' ? 2 : 3;
      for (let i = 0; i < piles; i++) {
        const a = rand(seed, 'harpooners', h.n, p.i, i, 'pile') * TAU;
        let x = p.x + Math.sin(a) * (0.6 + i * 0.9), z = p.z + Math.cos(a) * (0.6 + i * 0.9);
        if (!helm.wet(x, z)) [x, z] = [p.x, p.z];
        leaveWreck(ctx, x, z, { gold: Math.floor(n / piles) + (i === 0 ? n % piles : 0), blocks: p.kind === 'hunter' ? 3 : 5 });
      }
      tell('sunk', p, { id: p.id, n });
      loose(p);
      // (Sea 56: a ship of hers still under black sails is still the fight.)
      if (over && !h.turned.length) wins(p, n);
      ctx.emit('changed', null);
    };
    const wins = (p: { x: number; z: number }, n = 0): void => {
      const h = now!;
      bag.won++;
      h.ending = 'won';
      h.endAt = h.t;
      tell('won', p, { n });
      if (!bag.harpoon) {
        bag.harpoon = true;
        tell('harpoon', p, { first: true });
      }
      const c = h.merchant;
      if (c && c.state === 'flies') {
        Object.assign(c, { state: 'saved', pt: 0 });
        tell('saved', c, { n: coin(ctx, c.x, c.z, at(PAY.saved, stageOf(ctx.s, c.x, c.z))) });
      }
      ctx.emit('changed', null);
    };
    const struck = (id: string): void => {
      const h = now;
      if (!h) return;
      const t = h.turned.find((q) => q.id === id);
      if (t) {
        t.taken++;
        t.hitAt = s.played;
        if (t.taken >= t.of) winBack(t);
        else ctx.emit('changed', null);
        return;
      }
      const p = h.pirates.find((q) => id === q.id || id.startsWith(`${q.id}-`));
      if (!p || p.phase === 'sunk') return;
      rouse(p);
      if (p.phase === 'lair') h.pirates.forEach((q) => set(q, 'chase'));
      const what = id.slice(p.id.length + 1);
      if (what === 'winch') {
        if (p.winch.broken) return;
        p.winch.taken++;
        p.winch.hitAt = s.played;
        if (p.winch.taken >= p.winch.of) {
          p.winch.broken = true;
          for (const l of p.lances) if (l.phase === 'held') part(p, l, 'winch');
          tell('winch', p, { id: p.id });
          if (!p.hook) {
            // (Its run broken off with it.)
            p.ram = null;
            set(p, 'stun');
          }
        }
        ctx.emit('changed', null);
        return;
      }
      if (what.startsWith('rope')) {
        const l = p.lances[Number(what.slice(4))];
        if (!l?.rope) return;
        l.rope.taken++;
        if (l.rope.taken >= l.rope.of) part(p, l, 'rope');
        ctx.emit('changed', null);
        return;
      }
      // (Sea 56) Lying against a ship of hers, it is torn open: her own broadside counts the same whatever she sails, her fleet's balls as ever.
      const q = p.hook?.takes ? p.hook : null, near = q ? markOf(q.on)?.helm === true : true, hand = handStrikes(ctx);
      p.taken += q && hand ? Math.max(1, Math.ceil((p.of * CLOSE.holes[p.kind] * (near ? 1 : CLOSE.far)) / clickOf())) : 1;
      p.hitAt = s.played;
      tell('hit', p, { id: p.id });
      if (p.taken >= p.of) {
        sunk(p);
        return;
      }
      if (q) q.cut += hand ? 1 / clickOf() : 0.5 / ballsOf();
      else if (p.hook) p.hook.cut++;
      if (p.hook && p.hook.cut >= (q ? (near ? CLOSE.need : CLOSE.needFar) - 1e-6 : p.hook.need)) {
        tell('cut', markOf(p.hook.on) ?? p, { id: p.id, her: markOf(p.hook.on)?.helm === true });
        letGo(p, LANCE.load);
        set(p, 'stun');
      }
      ctx.emit('changed', null);
    };
    /** They have seen her: the horn, and every one of them turns on her. */
    const rouse = (p: Pirate): void => {
      const h = now!;
      if (h.roused) return;
      h.roused = true;
      h.cold = 0;
      for (const q of h.pirates) if (q.phase === 'prowl') set(q, 'chase');
      tell('horn', p, { id: p.id, first: once('horn') });
    };

    const reclaim = (): void => {
      claims = [];
      const h = now;
      if (!h) return;
      for (const p of h.pirates) {
        if (p.phase !== 'sunk') {
          const d = DIMS[p.kind];
          const quiet = !h.roused && !h.merchant && p.phase !== 'lair';
          claims.push({ id: p.id, x: p.x, z: p.z, r: d.beam / 2, hits: p.of, taken: p.taken, afloat: true, heading: p.heading, long: d.long, beam: d.beam, moves: 'drift', ...(quiet || p.phase === 'lair' ? {} : { armed: ARMS }) });
          if (!p.winch.broken) claims.push({ id: `${p.id}-winch`, x: p.x, z: p.z, r: 0.5 * p.size, hits: p.winch.of, taken: p.winch.taken, afloat: true, heading: p.heading, passes: true });
          p.lances.forEach((l, i) => {
            const m = l.phase === 'held' ? markOf(l.on) : undefined;
            if (!m || !l.rope) return;
            const a = bowOf(p), dx = m.x - a.x, dz = m.z - a.z, D = Math.hypot(dx, dz) || 1e-6, from = 0.9, to = Math.max(from + 0.2, D - m.box.beam / 2 - 0.4);
            const mid = (from + to) / 2;
            claims.push({ id: `${p.id}-rope${i}`, x: a.x + (dx / D) * mid, z: a.z + (dz / D) * mid, r: ROPE.half, hits: l.rope.of, taken: l.rope.taken, afloat: true, heading: headingOf(dx, dz), long: to - from, beam: ROPE.half * 2, passes: true });
          });
        }
        if (p.tow) {
          const b = towBox(p.tow);
          claims.push({ id: `${HARPOONER_PREFIX}tow-${p.tow.ship}`, x: b.x, z: b.z, r: b.beam / 2, hits: 99, taken: 0, afloat: true, heading: b.heading, long: b.long, beam: b.beam, town: TOWN });
        }
      }
      for (const t of h.turned) {
        // (Till their men have the way of it, it is drawn where hers was, and nothing is fired at it.)
        if (t.pt < TAKE.swarm) continue;
        const d = DIMS[t.kind]!, kind = t.craft.kind as CraftKind, { most: _, ...arms } = TAKE.arms;
        claims.push({ id: t.id, x: t.x, z: t.z, r: d.beam / 2, hits: t.of, taken: t.taken, afloat: true, heading: t.heading, long: d.long, beam: d.beam, moves: 'drift', armed: h.ending ? ARMS : { ...arms, reload: reloadOf(kind, arms.reload), volley: t.guns } });
      }
      const c = h.merchant;
      if (c && c.state !== 'gone') claims.push({ id: MERCHANT_ID, x: c.x, z: c.z, r: DIMS.merchant.beam / 2, hits: 99, taken: 0, afloat: true, heading: c.heading, ...DIMS.merchant, town: TOWN });
    };
    ctx.claimFoes('harpooners', () => claims, struck, {
      moved(id, x, z, heading) {
        const p = now?.pirates.find((q) => q.id === id);
        if (p && p.phase !== 'sunk') Object.assign(p, { x, z, heading });
        const t = now?.turned.find((q) => q.id === id);
        if (t) {
          t.way = Math.max(0, Math.min(6, t.way + (Math.hypot(x - t.x, z - t.z) * 12 - t.way) * 0.2));
          Object.assign(t, { x, z, heading });
        }
      },
      prizes: (): Prize[] => bag.prizes.filter((c) => c.free).map((c) => ({ id: `${HARPOONER_PREFIX}captive-${c.ship}`, x: c.x, z: c.z, heading: c.heading, long: drawnHullOf(c.kind)[0], beam: drawnHullOf(c.kind)[1], own: c.ship })),
      taken(id) {
        const i = bag.prizes.findIndex((c) => c.free && id === `${HARPOONER_PREFIX}captive-${c.ship}`);
        const c = bag.prizes[i];
        if (!c) return;
        bag.prizes.splice(i, 1);
        giveBack(c);
        shipBack(ctx, { kind: c.kind, ship: c.ship === FIRST ? null : c.ship }, 1);
        tell('back', c, { ship: c.ship });
        ctx.restaff();
      },
    });

    const end = (): void => {
      letGoAll(ctx);
      wonBack.clear();
      now = null;
      late = null;
      lairAt = null;
      claims = [];
      pulls.clear();
      thrown.clear();
      freeAt = -99;
      routes.clear();
      laying.clear();
      off.clear();
      effect.set.x = effect.set.z = effect.turn = 0;
      bag.clock = 0;
    };
    /** They give her up. */
    const giveUp = (): void => {
      const h = now!;
      if (h.ending) return;
      h.ending = 'fled';
      h.endAt = h.t;
      for (const p of afloat()) {
        letGo(p, LANCE.cut);
        if (p.phase !== 'run') set(p, 'run');
      }
      const p = afloat()[0];
      if (p) tell(h.roused ? 'fled' : 'gone', p);
    };

    /** How much each takes, by the guns that meet it: counted again while the hunt is young and it is unhurt (her fleet may not have been laid on the sea as it began). */
    const measure = (h: Hunt): void => {
      const balls = ballsOf(), click = clickOf();
      for (const p of h.pirates) {
        if (p.taken === 0) [p.of, p.worth] = [Math.max(p.of, hitsOf(p.kind, balls)), Math.max(p.worth, worthOf(p.kind, balls))];
        if (p.winch.taken === 0) p.winch.of = Math.max(p.winch.of, Math.round(KINDS[p.kind].winch * click));
      }
    };
    const step = (dt: number, her: Readonly<Her>): boolean => {
      const h = now;
      if (!h) return false;
      last = her;
      h.t += dt;
      look(dt, her);
      if (h.t < HUNT.counts) measure(h);
      upon();
      if (h.t < 0.5) {
        // (Her fleet told of only now: they come as big as it asks.)
        measureUp(her.kind);
        for (const p of h.pirates) p.size = SIZE[p.kind];
      }
      pulls.clear();
      const near = [...afloat(), ...h.turned].reduce((d, p) => Math.min(d, Math.hypot(p.x - her.x, p.z - her.z)), Infinity);
      // They see her: near enough, with no land between.
      if (!h.roused && !h.merchant) {
        const p = afloat().find((q) => Math.hypot(q.x - her.x, q.z - her.z) < HUNT.notice && !landBetween(q, her));
        if (p && !harbour(ctx, her.x, her.z, her) && (!h.lair || Math.hypot(p.x - her.x, p.z - her.z) < TAKE.wakes - 8)) {
          rouse(p);
          for (const q of h.pirates) if (q.phase === 'lair') set(q, 'chase');
        }
        if (!h.lair && h.t > HUNT.prowl) giveUp();
      } else if (!h.roused && h.merchant && h.merchant.state !== 'flies' && !h.ending) giveUp();
      // Out of a friendly harbour they stay; outrun, they give her up.
      if (h.roused && !h.ending) {
        const fast = !!herMark() && !!heldBy(herMark()!.key);
        h.cold = near <= LANCE.reach + 3 || fast ? 0 : h.cold + dt;
        if (harbour(ctx, her.x, her.z, her) || her.docked || near > HUNT.lost || h.cold > HUNT.tires) giveUp();
      }
      // (Claimed afresh as each has moved: the next keeps off where it lies now.)
      for (const p of h.pirates) {
        stepPirate(p, dt, her);
        reclaim();
      }
      for (const t of [...h.turned]) stepTurned(t, dt, her);
      stepMerchant(dt, her);
      reclaim();
      applyPulls(dt);
      if (!h.ending && h.pirates.length && afloat().length && afloat().every((p) => p.phase === 'run')) {
        h.ending = 'fled';
        h.endAt = h.t;
      }
      // Run off, each is gone past her sight.
      if (h.ending) {
        for (const p of afloat())
          if (Math.hypot(p.x - her.x, p.z - her.z) > HUNT.gone && mayGo(ctx, p.x, p.z, 5)) h.pirates.splice(h.pirates.indexOf(p), 1);
        // (A ship of hers they made off with: it lies at their lair from now on.)
        h.turned = h.turned.filter((t) => Math.hypot(t.x - her.x, t.z - her.z) <= HUNT.gone || !mayGo(ctx, t.x, t.z, 5));
        const waits = h.merchant && h.merchant.state !== 'gone' && h.t - h.endAt < 45;
        if (afloat().length === 0 && !h.turned.length && !waits && (h.ending === 'fled' || h.t - h.endAt > 5)) {
          end();
          return false;
        }
        // (Never for ever: held up by land, it slips away once well off.)
        if (h.ending === 'fled' && h.t - h.endAt > 75 && near > 34 && afloat().every((p) => mayGo(ctx, p.x, p.z, 5))) {
          end();
          return false;
        }
      }
      reclaim();
      return true;
    };

    /** A prepared hunt that opens with them upon her, till her ship is told of (a game just opened tells of none in its first step). */
    let late: Prep | null = null;
    const upon = (): void => {
      const prep = late, m = herMark();
      if (!prep || !m || !now) return;
      late = null;
      if (prep === 'boards' || prep === 'taken' || prep === 'back') {
        // (Alongside, its side to hers, its hooks going over.)
        const p = now.pirates[now.pirates.length - 1]!, d = DIMS[p.kind]!;
        rouse(p);
        const [ax, az] = directionOf(m.heading), r = m.box.beam / 2 + d.beam / 2 + 0.5;
        Object.assign(p, { x: m.x - az * r, z: m.z + ax * r, heading: wrapDeg(m.heading + 180) });
        if (!hooks(p, m)) return;
        p.pt = HOOK.lands - (prep === 'boards' ? 1 : 0);
        p.hook!.fired = true;
        if (prep !== 'boards') p.hook!.count = 0.05;
        nearly = prep === 'back';
      }
      if (prep === 'drag') {
        const p = now.pirates[0]!, l = p.lances[0]!;
        rouse(p);
        l.bolt = { x: m.x, z: m.z, run: 0 };
        bite(p, l, m);
      }
    };
    const begin = (at: { x: number; z: number }, her: Readonly<Her>): void => {
      const prep = bag.prep;
      delete bag.prep;
      const lair = lairAt;
      bag.met++;
      measureUp(her.kind);
      effect.set.x = effect.set.z = effect.turn = 0;
      now = { n: bag.met, t: 0, cold: 0, roused: false, pirates: [], merchant: null, lair: !!lair, stalks: !prep && !lair, turned: [], ending: null, endAt: 0 };
      last = her;
      look(0, her);
      const h = now;
      const strength = fleetStrength(shipsOwned(s));
      const [fx, fz] = directionOf(her.heading);
      // Prepared: ahead of her on one bow, near; else where the hunt is laid, their course past her.
      const from = prep === 'pack' ? 30 : prep === 'near' ? 34 : prep === 'ram' || prep === 'salvo' ? 17 : prep === 'merchant' ? 26 : prep === 'boards' || prep === 'taken' || prep === 'back' ? 24 : 9;
      const place = prep ? helm.openNear(her.x + fx * from * 0.8 - fz * from * 0.6, her.z + fz * from * 0.8 + fx * from * 0.6, 5) ?? at : at;
      // (Her ship just taken: with the one that took it alone, so that it is the taken ship that is looked at.)
      const kinds = lair ? [keeperOf(lair)] : prep === 'taken' || prep === 'back' ? (['hunter'] as const) : bandFor(strength);
      const to = headingOf(her.x - place.x, her.z - place.z);
      const by = (rand(seed, 'harpooners', bag.met, 'course') < 0.5 ? -1 : 1) * 28;
      const course = prep || lair ? to : to + by;
      const [cx, cz] = directionOf(course);
      kinds.forEach((kind, i) => {
        const side = i === 0 ? 0 : i === 1 ? -1 : 1;
        const wide = 3 + DIMS[kind].long * 0.9;
        const x = place.x - cz * side * wide - cx * (i ? 5 : 0), z = place.z + cx * side * wide - cz * (i ? 5 : 0);
        const q = helm.openNear(x, z, 2) ?? place;
        h.pirates.push(make(h.n, i, kind, q.x, q.z, course));
      });
      const p = h.pirates[0]!;
      if (lair) {
        const g = guardOf(lair);
        Object.assign(p, { x: g.x, z: g.z, heading: g.heading, tow: { ship: lair.ship, kind: lair.kind, x: lair.x, z: lair.z, heading: lair.heading } });
        set(p, 'lair');
      } else if (prep === 'merchant' || (!prep && bag.met > 1 && rand(seed, 'harpooners', bag.met, 'merchant') < 0.3)) {
        // (Met at sea she flies toward her, the hunter astern of her.)
        const [mx, mz] = directionOf(prep ? course + 90 : to), q = helm.openNear(p.x + mx * 11, p.z + mz * 11, 3);
        if (q) h.merchant = { kind: 'merchant', x: q.x, z: q.z, heading: wrapDeg(prep ? course + 90 : to), taken: 0, state: 'flies', pt: 0, way: 1.5 };
      }
      if (!prep) tell('sail', p, { id: p.id });
      else if (prep === 'won') Object.assign(p, { taken: p.of - 1 });
      else if (prep === 'ram' || prep === 'salvo') p.turnAt = Math.max(0, TURNS[p.kind].indexOf(prep));
      if (prep === 'boards' || prep === 'taken' || prep === 'back' || prep === 'drag') late = prep;
      upon();
      reclaim();
    };
    /** Who lies by her: whoever took her, but never a little hunter. */
    const keeperOf = (c: Captive): PirateKind => (c.by === 'hunter' ? 'big' : c.by);
    /** Where a captive's guard lies: beside her, a hull's room between. */
    const guardOf = (c: Captive): { x: number; z: number; heading: number } => {
      const [fx, fz] = directionOf(c.heading), r = drawnHullOf(c.kind)[1] / 2 + DIMS[keeperOf(c)].beam / 2 + 1.1;
      return { x: c.x - fz * r, z: c.z + fx * r, heading: c.heading };
    };
    const clearNow = (her: Readonly<Her>): boolean => {
      if (her.kind === 'dinghy' || gunsAboard(ctx, atHelmOf(ctx)?.craft ?? { kind: her.kind, ship: null }) <= 0) return false;
      for (const k of ['kraken', 'serpent', 'angler', 'sirens']) {
        const at = num(bagOf(s.content[k]).last, -Infinity);
        if (s.played - at < HUNT.after) return false;
      }
      return !fightNear(ctx, her) && !goneOf(ctx, atHelmOf(ctx)?.craft ?? { kind: her.kind, ship: null });
    };
    /** Open sea to appear on, HUNT.from columns off, by the seed. */
    const spot = (her: Readonly<Her>): { x: number; z: number } | null => {
      // (Never in her picture, those beside it too (`wide`): the one rule, src/empire/lights/shared/births.ts.)
      const big = bandFor(fleetStrength(shipsOwned(s)))[0] !== 'hunter';
      const [fx, fz] = directionOf(her.heading), side = rand(seed, 'harpooners', bag.met, 'from') < 0.5 ? -1 : 1;
      return unseenSpot(ctx, { x: her.x, z: her.z, near: HUNT.from[0], far: HUNT.from[1], way: Math.atan2(fz, fx) + (side * HUNT.bow * Math.PI) / 180, luck: rand(seed, 'harpooners', bag.met, 'far'), tall: big ? 11 : 6, wide: big ? 24 : 16, ok: (x, z) => roomAt(x, z, big ? 9 : 6) && wildWater(ctx, x, z, her, HUNT.home) });
    };
    let tryIn = 0;
    /** (Scripts.) The next comes now, as it comes at sea. */
    let hurry = false;

    joinDeck(ctx, {
      name: 'harpooners',
      fight: true,
      own: true,
      may: () => true,
      begin,
      step,
      cut() {
        // (Sea 56) Nobody left out there to fight them: broken off. A ship they took lies at their lair.
        end();
      },
      effect: () => ({ set: { ...effect.set }, turn: effect.turn }),
      always(dt, her) {
        if (now || !her.helm || !(dt > 0)) return;
        if (!wildWater(ctx, her.x, her.z, her, HUNT.home)) return;
        bag.clock += dt * (1 + HUNT.wild * clamp01(her.dark(her.x, her.z) / 30));
        tryIn -= dt;
        if (tryIn > 0) return;
        tryIn = 2;
        if (bag.prizes.length) measureUp();
        // A ship of hers at its lair: the guard is there when she comes.
        const c = bag.prizes.find((q) => !q.free && Math.hypot(q.x - her.x, q.z - her.z) < TAKE.wakes);
        if (c && clearNow(her)) {
          lairAt = c;
          if (dealNow(ctx, 'harpooners', c, her)) return;
          lairAt = null;
        }
        const due = HUNT.every[0] + rand(seed, 'harpooners', bag.met, 'due') * (HUNT.every[1] - HUNT.every[0]);
        if ((!hurry && (bag.clock < due || s.played < HUNT.hour)) || !clearNow(her)) return;
        const at = spot(her);
        if (at && dealNow(ctx, 'harpooners', at, her, hurry ? 0 : 12)) hurry = false;
      },
    });

    const api: Harpooners = {
      get hunt() {
        return now;
      },
      get met() {
        return bag.met;
      },
      get won() {
        return bag.won;
      },
      get harpoon() {
        return bag.harpoon;
      },
      get hold() {
        return bag.hold;
      },
      get captives() {
        return now?.turned.length ? bag.prizes.filter((c) => !now!.turned.some((t) => t.ship === c.ship)) : bag.prizes;
      },
      get count() {
        let best: Harpooners['count'] = null;
        for (const p of afloat()) if (p.hook && p.hook.count !== null && (!best || p.hook.count < best.left)) best = { on: p.hook.on, left: Math.max(0, p.hook.count), her: markOf(p.hook.on)?.helm === true };
        return best;
      },
      itemOn: (ship) => bag.prizes.find((c) => c.ship === ship)?.item ?? null,
      waits(on) {
        waiting = on;
      },
      get holdsHer() {
        const m = now ? herMark() : undefined;
        return !!m && !!heldBy(m.key);
      },
      guards: () => api.captives.filter((c) => !c.free && !now?.pirates.some((p) => p.tow?.ship === c.ship)).map((c) => ({ ...guardOf(c), kind: keeperOf(c), size: SIZE[keeperOf(c)], ship: c.ship })),
      get told() {
        return told.list;
      },
      once,
      seen(id, on) {
        if (on) off.delete(id);
        else off.add(id);
      },
      soon() {
        hurry = true;
      },
      prepare(what) {
        bag.prep = what;
      },
      give() {
        bag.harpoon = true;
      },
      get bar() {
        if (!now || !now.pirates.length || (!now.roused && !now.pirates.some((p) => p.taken))) return null;
        const up = afloat();
        const w = [...up].sort((a, b) => Number(!!heldAny(b)) - Number(!!heldAny(a)))[0] ?? null;
        return { taken: now.pirates.reduce((a, p) => a + Math.min(p.of, p.taken), 0), of: now.pirates.reduce((a, p) => a + p.of, 0), winch: w ? w.winch : null, ships: now.pirates.length, afloat: up.length };
      },
    };
    claimClose(ctx, () => {
      if (!now) return null;
      let far = false;
      for (const p of afloat()) {
        if (!p.hook || p.hook.count === null) continue;
        const m = markOf(p.hook.on);
        if (!m?.helm) {
          far = true;
          continue;
        }
        // (The point of its side nearest her.)
        const [fx, fz] = directionOf(p.heading), dx = m.x - p.x, dz = m.z - p.z, d = DIMS[p.kind]!;
        const a = Math.max(-d.long * 0.42, Math.min(d.long * 0.42, dx * fx + dz * fz)), c = Math.max(-d.beam * 0.4, Math.min(d.beam * 0.4, dx * -fz + dz * fx));
        return { at: { x: p.x + fx * a - fz * c, z: p.z + fz * a + fx * c } };
      }
      return far ? { at: null } : null;
    });
    const heldAny = (p: Pirate): boolean => p.lances.some((l) => l.phase === 'held');
    hands.set(ctx, api);
    return { api };
  },
});

/** Armed, so her fleet engages it and the fight is a fight; the duel never fires for it (its reach is nothing: its harpoon is its gun). */
const ARMS = { reach: 0.01, lay: 99, wait: 1e9, reload: 99 } as const;
