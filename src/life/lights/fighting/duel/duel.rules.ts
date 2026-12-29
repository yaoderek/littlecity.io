// One ship against one ship (Fighting, order 05a): the armed foe fights back, fairly. Pure. Drawn by 05b.
//
// Every foe that says `armed` (src/empire/lights/fighting/foes.ts) is fought here, against the nearest of her
// ships it sees (`shipsSeen`, order 06a): her ship at the helm, told each tick by the gun's act, and every ship the
// fleet claims out of harbour (src/life/lights/fighting/fleet/). With none seen, no foe fires or moves. Its ring
// lies round that ship, where it will be when the ball lands: DUEL.wide when its side first bears on it within its
// reach (its middle to the ship's), drawn tight to DUEL.tight over its `lay` seconds; every second of the ship's hard
// turn (over DUEL.hard degrees in a second) takes a second of it back; a new ship aimed at opens it again. It fires
// when the ring is tight, or `wait` seconds after it last fired (or first bore) whatever the ring, and reloads in
// `reload`. The ball falls anywhere inside the ring (`rand(seed, 'duel', …)`), DUEL.flight seconds in the air,
// and hits if it lands within DUEL.hit of where she then is.
//
// Her hull: DUEL.hulls hits by her kind, kept for each of her craft. (Fighting 12) At the last she sinks: her ship at the
// helm heels, settles and goes down in DUEL.down seconds (`sinking`; she stops, every foe stops firing and turns
// away), then she is carried home (`came`: the shell fades the view out and in at her home pier and stands her on
// foot there, `layHome`). The ship is gone for good: a shipyard ship leaves her ships (`loseShips`), the first boat is
// lost (`firstLost`: fitted gun and all); gold in her purse is never lost but what boarders take. A ship of her fleet
// at its last hit goes down where it is (told `fleet-sunk`) and is lost the same way: (Fighting 17) seen by no foe from
// that moment, it settles by the stern over DUEL.down seconds (`going`, saved; the fleet's drawing lowers her by
// `goingShare`) and then leaves her ships for good.
// What she sails next (`next`): the first boat, else an idle ship of hers, else none (the shell points her to the yard).
// Never stuck: with no ship at all and no yard, or not the gold for the cheapest ship a yard of hers may build, the
// first boat is laid at her berth again, free and with no gun (told `first-back`, with which case).
//
// A foe that boards, within DUEL.board of her at the helm and square on (DUEL.square), throws grapnels: for DUEL.grapnels seconds she may open the distance
// past DUEL.board, or hit it (it falls off for DUEL.off seconds); else she is boarded: she sinks, and the raid's
// share of her gold goes with them (`stolenFrom`, the same spend as a raid's theft). A boarder closes on her to lay
// alongside after each shot it fires, and stands off again once its grapnels are parted, cut or done.
//
// `moves`: `hold` keeps its place and turns its side to her; `hunt` closes to DUEL.stand columns inside its reach
// (a boarder after a shot: DUEL.alongside), never over land, never out of its home circle, never nearer her than
// DUEL.clear, then turns its side; `drift` is left to its owner. Breaking off: DUEL.apart columns apart, or her
// outside its home water: the fight is over, and DUEL.whole seconds of play later the foe's hits are forgotten.
//
// A beaten foe that strikes rather than sinks is a prize (its owner's `hands.prizes`): laid alongside (DUEL.board)
// and taken ("Take her", src/life/lights/sea/acts/take.act.ts) it joins her ships as a cog, free, the way Sea adds a
// raised hull (an idle ship of her first yard; Sea's berths lie her at the pier or at anchor off it).
//
// Its bag (`state.content.duel`): the hits on each of her craft, when each foe's fight was broken off, grapnels
// thrown, and shots fired (the same seed and moves give the same falls after a load); her ship going down, the first
// boat lost, and her coming home. Rings and balls in the air are not saved: after a load the rings open wide again.
// A save from before order 12 with a craft crippled (all its hits taken) loads it whole: the first boat at her berth.
//
// (Fighting 15) A foe's broadside (`armed.volley`): its guns fire one after another down its side, DUEL.ripple seconds
// apart, each ball from its gun's place along its keel and falling as far along it from where the ring sends it
// (DUEL.spread between guns): a broadside on her beam strikes down her length, one end on throws most of it wide. A
// broadside's ball hits where it falls on her hull as drawn (or within DUEL.hit of her middle). A foe that names
// a ship of hers (`prefer`, the Grey Court's: her weakest) lays its guns on her when she is in its reach.
// Her ships mend by themselves, in harbour and at sea: ../mends/mends.rules.ts (Sea 48).

import { hyp } from '@/core/hyp';
import { rand } from '@/core/rand';
import { atHelmOf, craftKey, dazedOf, foeById, foesOf, keepHull, moveFoe, paceOf, prizesOf, shipsSeen, takePrize, wholeFoe, type Foe, type FoeCraft, type FoeHer, type Prize, type SeenShip } from '@/empire/lights/fighting/foes';
import { sailsLoose } from '@/empire/lights/fighting/shaken';
import { bumpsOf, clearHeading, hullsRound, hullsOf, hullWhat, mayLie, ram, ROOM, shoved, tellHulls, type Bump } from '@/empire/lights/fighting/hulls';
import { stolenFrom } from '@/empire/lights/fighting/raids';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { isUnlocked } from '@/empire/lights/sea/unlocks';
import { spared } from '@/empire/lights/shared/spared';
import { SHIP_KINDS, SHIPS } from '@/empire/lights/tuning';
import { boatOf, ofBoats } from '@/empire/lights/sea/boats';
import { itemHull, itemOf, itemPace } from '@/empire/lights/sea/items';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { craftUpKey, dropUpgrades, hullWith, levelsOf, paceWith } from '@/empire/lights/sea/upgrades';
import { powerOf } from '@/empire/lights/lighthouses/powers';
import { dropGear, hullShare, paceShare } from '@/empire/lights/sea/gear';
import { directionOf, HULL, headingOf, hullGap, drawnHullOf as craftHull, turnFrom, type Afloat, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { aimAlong, bowTurns, wayRound } from '@/empire/voyage/keepoff';
import { craftSea, hullMay, solidOfSea } from '@/empire/voyage/solid';
import { upHigh } from '../blast/aim-gun';
import { stopBall, type Stopped } from '../blast/arc';
import { arrivalsOf, tightAt, WARN } from './arrivals';

export const DUEL = {
  /** The foe's ring round her ship (radius, columns): when its side first bears, and once laid. */
  wide: 3.0,
  /** (Fighting 31) The ring of a foe the bell ship's toll dazed. */
  dazed: 5.5,
  tight: 0.5,
  /** Its side bears when she lies more than this many degrees off its bow and off its stern. */
  arc: 35,
  /** Her hard turn: more than this many degrees in a second. */
  hard: 20,
  /** Seconds a ball is in the air, and how near her it must land to hit (columns). */
  flight: 1,
  hit: 0.9,
  /** Hits her hull takes, by her kind (a skiff and the dinghy are not in the order: kept small). */
  hulls: { first: 4, cog: 4, galleon: 10, skiff: 3, dinghy: 1, pathfinder: 4, frigate: 10, ironclad: 30, ...ofBoats((b) => b.hits) } as Record<string, number>,
  /** (Fighting 19; Home 34: as far as her fleet keeps with her, FLEET.leave, 40 before) A ship of hers within this many columns of her ship at the helm as it goes down takes command. */
  pass: 75,
  /** (Fighting 19) Seconds a pass waits for the shell to take it; not taken by then, she is carried home as before. */
  passWait: 2,
  /** (Fighting 12) Seconds her ship takes to go down at her last hit, and the view's fade out (and in again at home). */
  down: 3,
  dark: 0.9,
  /** (Sea 56) Seconds a ship taken from her is still drawn as hers: past the beat in which the helm passes. */
  taken: 2.2,
  /** A prize is taken within this many columns (her bow, middle or stern to its middle). */
  board: 2.6,
  /**
   * Grapnels are thrown beam to beam with no more than `grapple` columns of water between the two hulls, and part
   * when she opens it past `part`; seconds to get clear; seconds a cut boarder falls off.
   */
  grapple: 1.2,
  part: 2.0,
  grapnels: 6.0,
  off: 10,
  /** And only square on: its hull within this many degrees of parallel to hers (05e; a look, not a fight number). */
  square: 15,
  /** The fight is over this many columns apart; a broken-off foe is whole this many seconds of play later. */
  apart: 25,
  whole: 300,
  /** (Fighting 12) Columns within which two of her ships lie as near a foe: hers at the helm is aimed at first. */
  tie: 0.5,
  /** A hunter closes to this many columns inside its reach; a boarder lays alongside with this much water between the hulls, never less than `gap`. */
  stand: 2.5,
  alongside: 0.6,
  gap: 0.35,
  /**
   * (Fighting 06c) Water every craft keeps between its hull and another's (columns, edge to edge), but a boarder's
   * on the ship it lays alongside (`gap`): two foes, a foe that never boards and her ships, her ships among
   * themselves (fleet.rules.ts FLEET.room). About a cog's beam: read from above, their masts and sails apart.
   */
  room: 1.5,
  /** Her own turn carries her hull into a foe's: it is shouldered aside to this much water, at most `shove` columns. */
  shoved: 0.05,
  shove: 4,
  /**
   * The stern chase: a hunter that has chased her this many seconds in its reach with no bearing bears away, its bow
   * this many degrees off her, until it has fired; then it takes up the chase again.
   */
  chase: 4,
  bearOff: 40,
  /** Degrees a hunter in reach bends off its side toward her (or away) to keep its distance. */
  bend: 30,
  /**
   * After it fires, a hunter wears off for this many seconds to `wearTo` columns (beyond her long gun's 12), turning
   * away (a hard turn, which opens her ring), and comes back to lay its gun again: she gets a shot or two a round.
   */
  wear: 2,
  wearTo: 16,
  /** Seconds of the ring taken back by each second of her hard turn while it closes. */
  spoil: 4,
  /**
   * (Fighting 29) A practised crew (`armed.drilled`). A turn kept up one way longer than `steady` seconds is led: the ring
   * lies along the curve she sails and closes on her again, so a turn shakes off a shot and going round and round does
   * not. Two of an owner's crews never fire at one ship within `after` seconds of each other: their rings come one after
   * another, each to be turned out of. Her ship at the helm staying in one
   * place, lying to or going round and round on one spot (`still`: within `near` columns of where she has been these last
   * `over` seconds, `for` seconds on end), is found: they load for her in this share of the time.
   */
  steady: 2,
  after: 1.8,
  still: { near: 5.75, over: 5, for: 4, load: 0.6 },
  /** Degrees a second a foe turns. */
  turn: 60,
  /** Seconds of play after which where she was told is old (she has left the helm). */
  stale: 0.5,
  /** Seconds a fall and a told thing stay readable for the drawing. */
  kept: 8,
  /** (Fighting 15) A broadside: columns between its guns along its keel, and seconds between one gun's shot and the next. */
  spread: 0.85,
  ripple: 0.11,
  /** (Fighting 15) Each ball of a broadside strays this far besides (columns, at most): no two guns are laid alike. */
  scatter: 0.7,
} as const;

/** (Fighting 48) Seconds a ship of this kind takes to go down: its own (the carrier's), or every ship's. Under DUEL.kept. */
export const downOf = (kind: string): number => boatOf(kind)?.down ?? DUEL.down;

/** Half her hull (columns): she is laid alongside a prize from her bow, middle or stern. */
const HALF = 1.5;

export interface DuelBag {
  /** Hits on each of her craft (`first`, `dinghy`, `cog-3`, …). */
  hits: Record<string, number>;
  /** When each foe's fight was broken off with hits on it (seconds of play). */
  broke: Record<string, number>;
  /** Grapnels thrown on her: by which foe, when (seconds of play). */
  grapnels: { foe: string; at: number } | null;
  shots: number;
  /** (Fighting 12) Her ship at the helm going down, since when. */
  sinking: Sinking | null;
  /** The first boat went down: gone until it is laid at her berth again (never stuck). */
  firstLost: boolean;
  /** She was carried home after a sinking (the shell lays her at her pier and says what was lost). */
  came: Came | null;
  /** (Fighting 17) Ships of her fleet going down (they leave her ships DUEL.down seconds after their last hit). */
  going: Going[];
  /**
   * (Fighting 19) Command passed: her ship at the helm went down (`from`, now one of `going`) and she takes the helm of
   * the ship `to`, when (seconds of play). The shell takes it (`passDone`); left out: none pending.
   */
  pass?: { from: string; to: string; at: number; taken?: true } | null;
}

/** (Fighting 17) A ship of her fleet going down: its key, kind and shipyard id (null: the first boat), where, since when. */
export interface Going {
  key: string;
  kind: string;
  ship: number | null;
  x: number;
  z: number;
  heading: number;
  at: number;
  /** (Sea 56) Not sunk: the Harpooners took it (`takeShip`). It leaves her ships, afloat. */
  taken?: true;
}

/** Her ship going down: which (its key, kind, shipyard id or null for the first boat), where, since when, boarded. */
export interface Sinking {
  key: string;
  kind: string;
  ship: number | null;
  x: number;
  z: number;
  heading: number;
  at: number;
  boarded: boolean;
  /** (Sea 56) Not sunk but taken from her: afloat under her while the view goes dark. */
  taken?: true;
}


/** Her coming home: when, and laid at her pier by the shell yet. */
export interface Came {
  at: number;
  laid: boolean;
}

/** A ball in the air at her: from the foe, to where it lands, fired and landing (seconds of play), at which craft. */
export interface DuelBall {
  foe: string;
  fromX: number;
  fromZ: number;
  x: number;
  z: number;
  fired: number;
  lands: number;
  craft: string;
  /** (Fighting 15) One of a broadside's: it hits where it falls on her hull. */
  volley?: true;
  /** (World 13) Hits it does if it strikes her (its foe's `armed.power`); left out: one. */
  power?: number;
  /** (Fighting 45) A warning: it falls short of her, whatever she does. */
  warn?: true;
  /** (Lighthouses 11) What stood in its way: it bursts there. */
  stop?: Stopped;
}

export interface DuelFall {
  foe: string;
  x: number;
  z: number;
  at: number;
  hit: boolean;
  stop?: Stopped;
}

/**
 * What the drawing says (the lines' keys in ./duel.lines.ts): the grapnels, her ship sunk, a ship of her fleet sunk
 * (where, her bow, her kind), boarded, a foe striking, a prize taken, grapnels parted or cut, the first boat laid
 * at her berth again (`why`: no yard, or not the gold for a ship).
 */
export interface Told {
  what: 'grapnels' | 'sunk' | 'fleet-sunk' | 'boarded' | 'strikes' | 'taken' | 'clear' | 'cut' | 'first-back';
  at: number;
  foe: string | null;
  /** Boarded: gold gone. Taken: the new ship's id. */
  n?: number;
  sunk?: { key: string; kind: string; x: number; z: number; heading: number };
  why?: 'yard' | 'gold';
  /** (Fighting 19) `fleet-sunk` of her ship at the helm: command passed to this ship of hers (its key). */
  to?: string;
}

export interface DuelRing {
  foe: string;
  /** The ship of hers it lies round (`first`, `cog-3`). */
  craft: string;
  x: number;
  z: number;
  r: number;
  /** Seconds until it fires (it fires then whatever the ring: a hard turn of hers while it closes leaves it wide). */
  in: number;
  /** Closing: within its last `lay` seconds before the shot. */
  closing: boolean;
}

export interface Duel {
  /** Her hull: hits taken, hits it takes, going down or gone (her craft at the helm, else the first boat). */
  hull(craft?: FoeCraft): { hits: number; of: number; sunk: boolean };
  /** (Fighting 52) All the harm a ship of hers has taken since the page was opened, in hits and parts of one: it only grows. */
  harm(craft: FoeCraft): number;
  /** (Fighting 33) The hits it takes with one more hull upgrade. */
  hullNext(craft: FoeCraft): number;
  /** A foe's ring round her now (null: it does not bear on her); `in`: seconds to its shot. */
  ring(foe: string): DuelRing | null;
  rings(): DuelRing[];
  readonly balls: readonly DuelBall[];
  readonly falls: readonly DuelFall[];
  /** Grapnels on her now: whose, thrown when, seconds left. */
  readonly grapnels: { foe: string; at: number; left: number } | null;
  /** What happened in the last DUEL.kept seconds. */
  readonly told: readonly Told[];
  /** (Sea 37) The shell says how to see every hull drawn on the water (null: no more): what every raider keeps off. */
  hulls(fn: (() => readonly Afloat[]) | null): void;
  /** (Sea 37) Hulls that ran against each other in the last few seconds (./../bump draws them). */
  readonly bumps: readonly Bump[];
  /** Her craft's share of its pace: 1 and her sails' upgrades (Slice 05), or 0 going down. */
  craftPace(craft: FoeCraft): number;
  /** (Fighting 12) Her ship going down now (null: none). */
  readonly sinking: Sinking | null;
  /** Its share of the way down (0 to 1: heeled, settled, under), and of the fade to dark after (0 to 1). */
  sunkShare(): { down: number; dark: number } | null;
  /** The first boat is gone (sunk, not laid again yet). */
  readonly firstLost: boolean;
  /** She came home after a sinking and the shell has not laid her at her pier yet. */
  readonly came: Came | null;
  /** The shell laid her at her pier. */
  layHome(): void;
  /** What she sails next: the first boat, an idle ship of hers (its id), or none (the yard). */
  next(): 'first' | number | null;
  /** (Fighting 19) Command passed and not yet taken by the shell: from her ship going down to the ship `to` (keys). */
  readonly pass: { from: string; to: string; at: number; taken?: true } | null;
  /** (Fighting 19) The shell has her at the helm of the ship command passed to. */
  passDone(): void;
  /** Ships of her fleet going down now (not saved): for the drawing. */
  readonly sinkings: readonly { key: string; kind: string; x: number; z: number; heading: number; at: number }[];
  /** Beaten foes lying to be taken. */
  prizes(): Prize[];
  canTake(id: string): boolean;
  /** Takes her: a new cog. Its id, or null. */
  take(id: string): number | null;
  /** A prepared scene: lays `n` hits on her hull. */
  wounded(craft: FoeCraft, n: number): void;
  /** (Fighting 17) A ship of her fleet going down: its share of the way under (0 to 1), or null: not going down. */
  goingShare(key: string): number | null;
}

/** One of her ships as a foe sees it (foes.ts's `SeenShip`). */
type Mark = SeenShip;

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const FIRST: FoeCraft = { kind: 'first', ship: null };

/** A hull on the water as a rectangle, and the water between two (Sea 18: one rectangle and one test, sailing.ts's). */
export type { HullBox };
export { hullGap };
/** Her craft's length and beam as drawn (sailing.ts's `drawnHullOf`); a craft not told, or of a kind Sea does not know, is the first boat. */
export const hullBoxOf = (craft?: { kind: string } | null): readonly [long: number, beam: number] =>
  craft && Object.hasOwn(CRAFT, craft.kind) ? craftHull(craft.kind as CraftKind) : HULL;
/** Her hull as drawn: the craft she is in (a cog's, a galleon's), else the first boat's. */
export const boxOfShip = (o: { x: number; z: number; heading: number; craft?: { kind: string } | null }): HullBox => {
  const [long, beam] = hullBoxOf(o.craft);
  return { x: o.x, z: o.z, heading: o.heading, long, beam };
};
/** A foe's hull as its claim says it (its `long` and `beam`; else as long as its ring's hull and a third as wide). */
export const boxOfFoe = (f: Pick<Foe, 'x' | 'z' | 'heading' | 'r' | 'long' | 'beam'>, x = f.x, z = f.z, heading = f.heading ?? 0): HullBox => {
  const long = f.long ?? f.r * 2;
  return { x, z, heading, long, beam: f.beam ?? long / 3 };
};

/** (Fighting 15) A point on the water within a hull as drawn. */
export const onHull = (h: HullBox, x: number, z: number): boolean => {
  const [fx, fz] = directionOf(h.heading);
  const dx = x - h.x, dz = z - h.z;
  return Math.abs(dx * fx + dz * fz) <= h.long / 2 && Math.abs(-dx * fz + dz * fx) <= h.beam / 2;
};

/** Her craft's key in the bag (foes.ts's). */
export { craftKey };
/** Hits her kind takes. */
export const hullOf = (kind: string): number => DUEL.hulls[kind] ?? DUEL.hulls.first!;

/**
 * Per foe, not saved: the ship it aims at, seconds its gun has been laid, when it first bore, when its next shot
 * falls due, when it last fired, is loaded, whether it closes to board, when it may board again, its hits last
 * seen; seconds it has chased in reach with no bearing, and whether it is bearing away to fire.
 */
interface Aim {
  on: string | null;
  held: number;
  bore: number | null;
  due: number | null;
  fired: number | null;
  loaded: number;
  closing: boolean;
  off: number;
  taken: number;
  chased: number;
  away: boolean;
  /** (Fighting 26) Its bow is being brought round the long way, a shore on the short one: which way (0: it is not). */
  swing: number;
  /** (Fighting 26) A shore on both ways round, or no way made: it backs off till then. */
  astern: number;
  /** (Fighting 26) Making for her: where it last made way from, and when. */
  stood: { x: number; z: number; t: number } | null;
  /** (Sea 37) The side it last veered to, round a hull. */
  veer: 1 | -1;
}

/**
 * (Fighting 14) A blow on one of her ships from something that is no gun (the kraken's arm slammed down on her): her
 * hull takes it as a ball's hit, her Hull upgrades and all, and at her last she sinks the same way. False: no duel.
 */
const hurtBy = new WeakMap<Ctx, (c: FoeCraft, n: number) => void>();
export const hurtShip = (ctx: Ctx, craft: FoeCraft, n: number): boolean => {
  const h = hurtBy.get(ctx);
  if (!h || !(n > 0)) return false;
  h(craft, Math.floor(n));
  return true;
};

/** (Fighting 52) A bite of less than a hit, told as it is taken (its whole hits go by `hurtShip`). */
const partBy = new WeakMap<Ctx, (c: FoeCraft, part: number) => void>();
export const partOfHit = (ctx: Ctx, craft: FoeCraft, part: number): void => partBy.get(ctx)?.(craft, part);

/** (Sea 43, Fighting 31) Mends hits off one of her ships whatever goes on round her (a tug's crew, the living ship). False: she is whole, or going down. */
const mendBy = new WeakMap<Ctx, (c: FoeCraft, n: number) => boolean>();
export const mendShip = (ctx: Ctx, craft: FoeCraft, n: number): boolean => mendBy.get(ctx)?.(craft, n) ?? false;

/** (Sea 43) Asked at the hit that would sink a ship of hers (not one boarded): true, and she is left half whole instead (a figurehead's blessing). */
const spares = new WeakMap<Ctx, (c: FoeCraft) => boolean>();
export const spareShips = (ctx: Ctx, ask: (c: FoeCraft) => boolean): void => void spares.set(ctx, ask);

/**
 * (Sea 44) A race is on, while it names an owner: only that owner's foes lay a gun at her (a lookout by the course looks on), and
 * nothing sinks a ship of hers: her last hit is left her, and no figurehead's blessing is spent. Null: no race.
 */
const truces = new WeakMap<Ctx, () => string | null>();
export const truceFor = (ctx: Ctx, ask: () => string | null): void => void truces.set(ctx, ask);

/**
 * (Home 34) The lesson's fight: asked at the hit that would sink a ship of hers. True: she is out of it with her last hit
 * left, and whoever asked passes the helm on. No real ship is lost to a lesson. (Sea 56: nor one just won back.)
 */
const outs = new WeakMap<Ctx, ((c: FoeCraft) => boolean)[]>();
export const bowOut = (ctx: Ctx, ask: (c: FoeCraft) => boolean): void => void outs.set(ctx, [...(outs.get(ctx) ?? []), ask]);

/** (Fighting 15) Hits each of her craft has taken and takes, for another rules (a foe choosing her weakest ship). */
const hullsBy = new WeakMap<Ctx, (c: FoeCraft) => { hits: number; of: number }>();
export const hullLeft = (ctx: Ctx, craft: FoeCraft): { hits: number; of: number } | null => hullsBy.get(ctx)?.(craft) ?? null;

const takeBy = new WeakMap<Ctx, (c: FoeCraft) => 'passed' | 'home' | 'fleet' | null>();
/** (Sea 56) Boarders take this ship of hers. What became of her at the helm: command passed, or she is carried home (`fleet`: it was not hers to steer). Null: it is going down already, or spared. */
export const takeShip = (ctx: Ctx, craft: FoeCraft): 'passed' | 'home' | 'fleet' | null => takeBy.get(ctx)?.(craft) ?? null;
const backBy = new WeakMap<Ctx, (c: FoeCraft, left: number) => void>();
/** (Sea 56) A ship taken from her is hers again, with this share of its hull left (its upgrades given back before). */
export const shipBack = (ctx: Ctx, craft: FoeCraft, left: number): void => backBy.get(ctx)?.(craft, left);

const aimedBy = new WeakMap<Ctx, (key: string) => boolean>();
/** (Sea 48) A foe lays a gun on this ship of hers now. */
export const aimedAt = (ctx: Ctx, key: string): boolean => aimedBy.get(ctx)?.(key) ?? false;

/** (Fighting 29) Her ship has stayed in one place long enough to be found (DUEL.still): a practised squadron turns on her. */
const stillBy = new WeakMap<Ctx, (key: string) => boolean>();
export const liesStill = (ctx: Ctx, key: string): boolean => stillBy.get(ctx)?.(key) ?? false;

/** What the duel has told on each context (its `told`), for other rules to read (Slice 02: the wreckage of a sunk ship of hers). */
const toldBy = new WeakMap<Ctx, () => readonly Told[]>();
/** The duel's `told` on this context, the last DUEL.kept seconds' (none before the duel is installed). */
export const duelTold = (ctx: Ctx): readonly Told[] => toldBy.get(ctx)?.() ?? [];

/** (Sea 45) Where foes' balls came down, the last DUEL.kept seconds' (the same objects each time). */
const fallsBy = new WeakMap<Ctx, () => readonly DuelFall[]>();
export const duelFalls = (ctx: Ctx): readonly DuelFall[] => fallsBy.get(ctx)?.() ?? [];

export default defineRules<DuelBag, Duel>({
  name: 'duel',
  read(saved) {
    const o = rec(saved);
    const hits: Record<string, number> = {};
    // (A craft crippled in a save from before order 12, all its hits taken, loads whole: the install's, which knows
    // her Hull upgrades. Fighting 17: here, with her kind's hits alone, an upgraded ship's hits past them were lost.)
    for (const [k, v] of Object.entries(rec(o.hits))) if (num(v, 0) > 0 && num(v, 0) < 1000) hits[k] = Math.floor(num(v, 0));
    const sk = rec(o.sinking), cm = rec(o.came);
    const broke: Record<string, number> = {};
    for (const [k, v] of Object.entries(rec(o.broke))) if (Number.isFinite(v)) broke[k] = v as number;
    const g = rec(o.grapnels);
    return {
      hits,
      broke,
      grapnels: typeof g.foe === 'string' && Number.isFinite(g.at) ? { foe: g.foe, at: g.at as number } : null,
      shots: Math.max(0, Math.floor(num(o.shots, 0))),
      sinking:
        typeof sk.key === 'string' && typeof sk.kind === 'string'
          ? { key: sk.key, kind: sk.kind, ship: typeof sk.ship === 'number' ? sk.ship : null, x: num(sk.x, 0), z: num(sk.z, 0), heading: num(sk.heading, 0), at: num(sk.at, 0), boarded: sk.boarded === true, ...(sk.taken === true ? { taken: true as const } : {}) }
          : null,
      firstLost: o.firstLost === true,
      came: o.came && typeof o.came === 'object'
        ? { at: num(cm.at, 0), laid: cm.laid === true }
        : null,
      going: (Array.isArray(o.going) ? o.going : []).slice(0, 16).flatMap((raw): Going[] => {
        const g = rec(raw);
        return typeof g.key === 'string' && typeof g.kind === 'string'
          ? [{ key: g.key, kind: g.kind, ship: typeof g.ship === 'number' ? g.ship : null, x: num(g.x, 0), z: num(g.z, 0), heading: num(g.heading, 0), at: num(g.at, 0), ...(g.taken === true ? { taken: true as const } : {}) }]
          : [];
      }),
      ...(() => {
        const ps = rec(o.pass);
        return typeof ps.from === 'string' && typeof ps.to === 'string' && Number.isFinite(ps.at) ? { pass: { from: ps.from, to: ps.to, at: ps.at as number } } : {};
      })(),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    const aims = new Map<string, Aim>();
    /** Each seen ship's headings over the last second, where it was last told, and its way (columns a second). */
    const trails = new Map<string, { t: number; h: number }[]>();
    const wases = new Map<string, { x: number; z: number; t: number }>();
    const ways = new Map<string, { vx: number; vz: number }>();
    /** (Fighting 29) Seconds each seen ship has kept up a hard turn one way (its sign), and has stayed in one place (about x, z: where she has been of late). */
    const turns = new Map<string, { way: number; for: number; still: number; x: number; z: number }>();
    aimedBy.set(ctx, (key) => {
      for (const a of aims.values()) if (a.on === key) return true;
      return false;
    });
    stillBy.set(ctx, (key) => (turns.get(key)?.still ?? 0) > DUEL.still.for);
    /** The ships seen this tick. */
    let seen: SeenShip[] = [];
    /** (Platform 33) Half the diagonal of each one's hull. */
    let seenHalf: number[] = [];
    /** (Fighting 06c) Every foe afloat this tick: each keeps DUEL.room off the others. */
    let afloatFoes: Foe[] = [];
    let others: readonly HullBox[] = [];
    let balls: DuelBall[] = [];
    let falls: DuelFall[] = [];
    let told: Told[] = [];
    toldBy.set(ctx, () => told);
    fallsBy.set(ctx, () => falls);
    /** The prizes seen last tick (null until the first: a prize loaded from a save is not news). */
    let prizesSeen: Set<string> | null = null;

    const atHelm = (): FoeHer | null => atHelmOf(ctx);
    const craftOf = (c?: FoeCraft): FoeCraft => c ?? atHelm()?.craft ?? FIRST;
    const hitsOn = (c: FoeCraft): number => bag.hits[craftKey(c)] ?? 0;
    /** (Slice 05) Her upgrades (the dock card's): level 0 for a craft with none. */
    const upOf = (c: FoeCraft) => levelsOf(s.sea?.up, craftUpKey(c));
    /** Hits this craft takes before she sinks: her kind's, and her hull's upgrades. */
    // (Lighthouses 10: the Iron City's light. Fighting 33: a giant's item's price.) `more`: with so many more hull upgrades.
    const ofHull = (c: FoeCraft, more = 0): number => {
      const up = upOf(c), hull = hullShare(s.content.shop, craftUpKey(c), hullWith(hullOf(c.kind), more ? { ...up, hull: up.hull + more } : up));
      return Math.max(1, Math.round(hull * (powerOf(s, 'iron') ?? 1) * itemHull(itemOf(s.content, c))));
    };
    /** (Fighting 12) Going down, or gone: no foe sees it, it fires no more, it keeps no way. */
    const gone = (c: FoeCraft): boolean => bag.sinking?.key === craftKey(c) || (c.ship === null && c.kind === 'first' && bag.firstLost) || sunkKeys.has(craftKey(c));
    /** Ships of her fleet sunk (not saved: they have left her ships), and (Fighting 17) going down (saved, `going`). */
    const sunkKeys = new Set<string>(bag.going.map((g) => g.key));
    /** Ships of her fleet going down (not saved), for the drawing. */
    let sinkings: { key: string; kind: string; x: number; z: number; heading: number; at: number }[] = bag.going.filter((g) => !g.taken).map(({ key, kind, x, z, heading, at }) => ({ key, kind, x, z, heading, at }));
    const tell = (what: Told['what'], foe: string | null, n?: number, more?: Partial<Told>): void => {
      told.push({ what, at: s.played, foe, ...(n === undefined ? {} : { n }), ...more });
    };
    /** The guns fitted on this craft go down with her. (Home 32: the first boat's own gun is always hers; given back, she has it.) */
    const loseGuns = (key: string): void => {
      const g = s.content.gun as { fits?: Record<string, unknown> } | undefined;
      if (!g || typeof g !== 'object') return;
      if (g.fits && typeof g.fits === 'object') delete g.fits[key];
    };
    /** At her last hit she goes down: her ship at the helm slowly (`sinking`), a ship of her fleet at once. */
    const sink = (c: FoeCraft, boarded: boolean): void => {
      const key = craftKey(c), her = atHelm(), mark = seen.find((o) => o.key === key);
      const at = mark ?? (her && craftKey(craftOf(her.craft)) === key ? her : null);
      const where = { x: at?.x ?? 0, z: at?.z ?? 0, heading: at?.heading ?? 0 };
      delete bag.hits[key];
      bag.grapnels = null;
      loseGuns(key);
      dropUpgrades(s.sea?.up, craftUpKey(c)); // (Slice 05) her upgrades go down with her
      dropGear(s.content.shop, craftUpKey(c)); // (Sea 29) and what was fitted to her
      if (c.ship === null && c.kind === 'first') bag.firstLost = true;
      // (Fighting 19, Derek 2026-12-16: "If your ship gets sunk, you should transfer command to the next ship, and once
      // your entire fleet is gone, then you get reverted back to your start") Her ship at the helm going down with a
      // ship of hers in the fight with her: command passes to the nearest, and the one going down settles as a ship of
      // her fleet does. Only with none left is she carried home.
      const heir = her && craftKey(craftOf(her.craft)) === key && !boarded ? heirOf(key, where) : null;
      if (her && craftKey(craftOf(her.craft)) === key && !heir) {
        bag.sinking = { key, kind: c.kind, ship: c.ship, ...where, at: s.played, boarded };
        tell('sunk', null, undefined, { sunk: { key, kind: c.kind, ...where } });
      } else {
        // (Fighting 17) She settles over DUEL.down seconds, then leaves her ships (the tick's).
        sunkKeys.add(key);
        bag.going.push({ key, kind: c.kind, ship: c.ship, ...where, at: s.played });
        sinkings.push({ key, kind: c.kind, ...where, at: s.played });
        if (heir) bag.pass = { from: key, to: heir, at: s.played };
        // (Home 34) The one who was to take command goes down in the beat before the helm is hers: the next, if there is one.
        else if (bag.pass?.to === key) bag.pass = { ...bag.pass, to: heirOf(key, where) ?? key };
        tell('fleet-sunk', null, undefined, { sunk: { key, kind: c.kind, ...where }, ...(heir ? { to: heir } : {}) });
      }
    };
    /**
     * (Fighting 19) Who takes command when her ship at the helm (`key`) goes down at `where`: the nearest ship of hers the
     * foes see (her fleet out with her), whole, within DUEL.pass columns. Null: none.
     */
    function heirOf(key: string, where: { x: number; z: number }): string | null {
      let best: string | null = null, bd: number = DUEL.pass;
      for (const o of seen) {
        if (o.key === key || o.helm || o.craft.kind === 'dinghy' || gone(o.craft)) continue;
        const d = hyp(o.x - where.x, o.z - where.z);
        if (d <= bd) [best, bd] = [o.key, d];
      }
      return best;
    }
    /** (Fighting 52, not saved.) */
    const harms = new Map<string, number>();
    const felt = (c: FoeCraft, n: number): void => void harms.set(craftKey(c), (harms.get(craftKey(c)) ?? 0) + n);
    const hurt = (c: FoeCraft, n: number, boarded = false): void => {
      const key = craftKey(c), of = ofHull(c);
      // (Slice 06: nor in the moment's grace after a film.)
      if (gone(c) || spared(ctx)) return;
      felt(c, n);
      bag.hits[key] = Math.min(of, (bag.hits[key] ?? 0) + n);
      if (bag.hits[key]! >= of) {
        if (truces.get(ctx)?.() || outs.get(ctx)?.some((ask) => ask(c))) bag.hits[key] = of - 1;
        else if (!boarded && of > 1 && spares.get(ctx)?.(c)) bag.hits[key] = Math.floor(of / 2);
        else sink(c, boarded);
      }
      ctx.emit('changed', null);
    };
    hurtBy.set(ctx, (c, n) => hurt(c, n));
    partBy.set(ctx, (c, part) => {
      if (!gone(c) && !spared(ctx)) felt(c, part);
    });
    // (Sea 56) Taken by boarders: out of her ships with all that was fitted to it, as a ship sunk is, but afloat. Hers at the
    // helm: command passes to the nearest with her, else she is carried home.
    takeBy.set(ctx, (c) => {
      if (gone(c) || spared(ctx)) return null;
      const key = craftKey(c), her = atHelm(), helm = !!her && craftKey(craftOf(her.craft)) === key;
      const at = seen.find((o) => o.key === key) ?? (helm ? her : null), where = { x: at?.x ?? 0, z: at?.z ?? 0, heading: at?.heading ?? 0 };
      delete bag.hits[key];
      bag.grapnels = null;
      loseGuns(key);
      dropUpgrades(s.sea?.up, craftUpKey(c));
      dropGear(s.content.shop, craftUpKey(c));
      if (c.ship === null && c.kind === 'first') bag.firstLost = true;
      const heir = helm ? heirOf(key, where) : null;
      if (helm && !heir) bag.sinking = { key, kind: c.kind, ship: c.ship, ...where, at: s.played, boarded: false, taken: true };
      else {
        sunkKeys.add(key);
        bag.going.push({ key, kind: c.kind, ship: c.ship, ...where, at: s.played, taken: true });
        if (heir) bag.pass = { from: key, to: heir, at: s.played, taken: true };
        else if (bag.pass?.to === key) bag.pass = { ...bag.pass, to: heirOf(key, where) ?? key };
      }
      ctx.emit('changed', null);
      return helm ? (heir ? 'passed' : 'home') : 'fleet';
    });
    // (Sea 56) Won back: hers again, with `left` of its hull.
    backBy.set(ctx, (c, left) => {
      const key = craftKey(c), of = ofHull(c), hits = of - Math.max(1, Math.round(of * left));
      sunkKeys.delete(key);
      bag.going = bag.going.filter((g) => g.key !== key);
      if (c.ship === null && c.kind === 'first') bag.firstLost = false;
      if (hits > 0) bag.hits[key] = hits;
      else delete bag.hits[key];
      ctx.emit('changed', null);
    });
    mendBy.set(ctx, (c, n) => {
      const key = craftKey(c), had = bag.hits[key] ?? 0;
      if (!(had > 0) || !(n > 0) || gone(c)) return false;
      if (had <= n) delete bag.hits[key];
      else bag.hits[key] = had - n;
      ctx.emit('changed', null);
      return true;
    });
    // A craft crippled in a save from before order 12 (all its hits taken, her Hull upgrades counted) loads whole; the
    // first boat at her berth.
    for (const [k, v] of Object.entries(bag.hits)) {
      const c: FoeCraft = k === 'first' || k === 'dinghy' ? { kind: k, ship: null } : { kind: k.slice(0, k.lastIndexOf('-')), ship: Number(k.slice(k.lastIndexOf('-') + 1)) || 0 };
      if (v < ofHull(c)) continue;
      delete bag.hits[k];
      if (k === 'first' && !bag.came) bag.came = { at: 0, laid: false };
    }
    hullsBy.set(ctx, (c) => ({ hits: hitsOn(c), of: ofHull(c) }));
    /** (Fighting 15) Balls of a broadside not yet fired (its guns go one after another). */
    let queued: DuelBall[] = [];
    /** Her ship has gone down: she is carried home; a shipyard ship leaves her ships. */
    const ashore = (): void => {
      const k = bag.sinking!;
      if (k.ship !== null) ctx.loseShips([k.ship]);
      bag.sinking = null;
      bag.came = { at: s.played, laid: false };
      ctx.emit('changed', null);
    };
    /** Never stuck: no ship at all, and no yard or not the gold for the cheapest ship a yard of hers may build. */
    const stuck = (): 'yard' | 'gold' | null => {
      if (!bag.firstLost || bag.sinking || s.ships.length > 0) return null;
      if (!ctx.yardList.length && !ctx.boatyards.length) return 'yard';
      const cheapest = Math.min(...SHIP_KINDS.filter((k) => isUnlocked(s, k)).map((k) => SHIPS[k].build));
      return s.gold >= cheapest ? null : 'gold';
    };
    // (Sea 19b) The water as a craft sees it: no column anything is built in (a pier, a quay, a span). When it
    // changes (something built), the paths by water are laid again.
    let seaWas: ((x: number, z: number) => boolean) | null = null;
    let solid: ((x: number, z: number) => boolean) | null = null;
    const seaNow = (): ((x: number, z: number) => boolean) | null => {
      const sea = craftSea(ctx.isWater, ctx.world);
      if (sea !== seaWas) {
        seaWas = sea;
        solid = sea ? solidOfSea(sea) : null;
        fields.clear();
      }
      return sea;
    };
    const water = (x: number, z: number): boolean => {
      const sea = seaNow();
      return !!sea && sea(Math.floor(x), Math.floor(z));
    };
    /** Its whole hull no deeper in anything built or ashore than it lies now (Sea 19b). */
    const hullOk = (next: HullBox, now: HullBox): boolean => (seaNow(), !solid || hullMay(solid, next, now));
    const inHome = (f: Foe, x: number, z: number): boolean => !f.home || hyp(x - f.home.x, z - f.home.z) <= f.home.r;
    /** A ship's hard turn in the last second. */
    const hard = (key: string): boolean => {
      const tr = trails.get(key);
      return !!tr && tr.length >= 2 && Math.abs(turnFrom(tr[0]!.h, tr[tr.length - 1]!.h)) > DUEL.hard;
    };
    /** The ship lies off the foe's side (not within DUEL.arc of its bow or stern). */
    const bears = (f: Foe, her: Mark): boolean => {
      if (f.armed?.round) return true;
      const off = Math.abs(turnFrom(f.heading ?? 0, headingOf(her.x - f.x, her.z - f.z)));
      return off > DUEL.arc && off < 180 - DUEL.arc;
    };
    const arrivals = arrivalsOf(ctx);
    /** (Fighting 45) A guarded place's gun at a small ship: laid the wider the farther off she is, its ball longer in the air. */
    const small = (f: Foe, her: Mark): boolean => f.place !== undefined && ofHull(her.craft) < WARN.strong && !arrivals.fights(f.place, her.key, s.played);
    const ringOf = (a: Aim, f: Foe, her: Mark): number => {
      if (dazedOf(ctx, f.id)) return DUEL.dazed;
      const tight = small(f, her) ? tightAt(hyp(her.x - f.x, her.z - f.z), f.armed!.reach, DUEL.tight) : DUEL.tight, wide = Math.max(DUEL.wide, tight);
      return wide + (tight - wide) * Math.min(1, a.held / f.armed!.lay);
    };
    /** (Fighting 29) She has kept up one hard turn long enough for a practised crew to lead it. */
    const steadyTurn = (key: string): boolean => (turns.get(key)?.for ?? 0) > DUEL.steady;
    /** (Fighting 29) A practised crew loads in this share of the time for a ship lying still. */
    const loadOf = (f: Foe, key: string): number => (f.armed!.drilled && (turns.get(key)?.still ?? 0) > DUEL.still.for ? DUEL.still.load : 1);
    /** (Fighting 29) When a shot due at `due` falls: a practised crew waits its turn after its mates' on the same ship. */
    const afterMates = (f: Foe, on: string, due: number): number => {
      const { drilled, turns: line } = f.armed!;
      if (!drilled) return due;
      // (Each step passes one mate's shot; there are never many.)
      for (let n = 0; n < 12; n++) {
        let clash = -1;
        for (const g of afloatFoes) {
          if (g.id === f.id || !g.armed || (g.owner !== f.owner && (line === undefined || g.armed.turns !== line))) continue;
          const b = aims.get(g.id);
          if (b && b.on === on && b.due !== null && Math.abs(b.due - due) < DUEL.after - 1e-6) clash = Math.max(clash, b.due);
        }
        if (clash < 0) return due;
        due = clash + DUEL.after;
      }
      return due;
    };
    const centre = (her: Mark, f: Foe, flight: number = small(f, her) ? WARN.flight : DUEL.flight): { x: number; z: number } => {
      const w = ways.get(her.key) ?? { vx: 0, vz: 0 };
      if (f.armed?.drilled && steadyTurn(her.key)) {
        // Along the curve she sails: her way turned as fast as she turns, over the ball's flight.
        const tr = trails.get(her.key)!, secs = Math.max(0.2, tr[tr.length - 1]!.t - tr[0]!.t);
        const a = ((-turnFrom(tr[0]!.h, tr[tr.length - 1]!.h) / secs) * flight * Math.PI) / 180;
        if (Math.abs(a) > 1e-3) {
          const s = Math.sin(a) / a, c = (1 - Math.cos(a)) / a;
          return { x: her.x + (w.vx * s - w.vz * c) * flight, z: her.z + (w.vx * c + w.vz * s) * flight };
        }
      }
      return { x: her.x + w.vx * flight, z: her.z + w.vz * flight };
    };
    /** The foe's way may be taken: water under it and under its bow, inside its home, and its hull DUEL.gap clear of every ship of hers (or opening from one it lies too near). */
    const open = (f: Foe, x: number, z: number, h: number): boolean => {
      const [dx, dz] = directionOf(h);
      if (!water(x, z) || !water(x + dx * 0.9, z + dz * 0.9) || !inHome(f, x, z)) return false;
      const next = boxOfFoe(f, x, z, h), now = boxOfFoe(f);
      if (!hullOk(next, now)) return false;
      // DUEL.gap clear of her ships, or opening from one. (Fighting 06c) And DUEL.room clear of every other foe afloat,
      // and of her ships but for a boarder's: or no nearer one than now (so ships laid closer move off, never in).
      const gapOk = (b: HullBox): boolean => {
        const g = hullGap(next, b);
        return g >= DUEL.gap || g > hullGap(now, b) + 1e-9;
      };
      const roomOk = (b: HullBox): boolean => {
        if (Math.abs(b.x - x) > 12 || Math.abs(b.z - z) > 12) return true;
        const g = hullGap(next, b);
        return g >= DUEL.room || g >= hullGap(now, b) - 1e-9;
      };
      return seen.every((o) => gapOk(boxOfShip(o)) && (f.boards || roomOk(boxOfShip(o)))) && afloatFoes.every((g) => g.id === f.id || roomOk(boxOfFoe(g))) && mayLie(now, next, others);
    };
    /** Her way now (columns a second), from where she was told. */
    const wayOf = (key: string): number => {
      const w = ways.get(key);
      return w ? hyp(w.vx, w.vz) : 0;
    };
    /** The spot alongside her on the foe's side: beam to beam, DUEL.alongside of water between the hulls. */
    const beside = (f: Foe, her: Mark): { x: number; z: number } => {
      const [fx, fz] = directionOf(her.heading);
      const sx = -fz, sz = fx;
      const sign = (f.x - her.x) * sx + (f.z - her.z) * sz >= 0 ? 1 : -1;
      const sep = (hullBoxOf(her.craft)[1] + boxOfFoe(f).beam) / 2 + DUEL.alongside;
      return { x: her.x + sx * sign * sep, z: her.z + sz * sign * sep };
    };
    /** Each lies off the other's side (beam to beam): grapnels can be thrown. */
    const abeam = (f: Foe, her: Mark): boolean => {
      const off = Math.abs(turnFrom(her.heading, headingOf(f.x - her.x, f.z - her.z)));
      return bears(f, her) && off > DUEL.arc && off < 180 - DUEL.arc;
    };
    /** Its hull lies within DUEL.square degrees of parallel to hers (bow by bow, or bow by stern). */
    const square = (f: Foe, her: Mark): boolean => {
      const a = Math.abs(turnFrom(her.heading, f.heading ?? 0));
      return Math.min(a, 180 - a) <= DUEL.square;
    };
    /**
     * Her own turn carried her hull into the foe's (it never moves into hers): it is shouldered aside, out across
     * her beam on its own side, else along her keel, else across to her other side, onto water and DUEL.shoved clear
     * of every ship of hers. Its bow is kept. True if it moved.
     */
    function shoulder(f: Foe): boolean {
      const h = f.heading ?? 0;
      // (Platform 25) Every armed foe afloat (a wonder's every gun too) against each ship of hers, each frame: two hulls
      // whose middles lie farther apart than both their half-diagonals (and a margin) cannot touch, and are passed by
      // before their rectangles are made.
      const fb = boxOfFoe(f), fr = hyp(fb.long, fb.beam) / 2;
      for (let i = 0; i < seen.length; i++) {
        const o = seen[i]!, far = fr + seenHalf[i]! + 0.5;
        if (Math.abs(f.x - o.x) > far || Math.abs(f.z - o.z) > far) continue;
        if (hullGap(fb, boxOfShip(o)) >= 0) continue;
        const [hx, hz] = directionOf(o.heading);
        const side = (f.x - o.x) * -hz + (f.z - o.z) * hx >= 0 ? 1 : -1, along = (f.x - o.x) * hx + (f.z - o.z) * hz >= 0 ? 1 : -1;
        // (Sea 37) The nearest such place, and in no other hull there: a mate's, a trader's, a ship lying by.
        const by = [...afloatFoes.filter((g) => g.id !== f.id).map((g) => boxOfFoe(g)), ...others];
        const dirs = [[-hz * side, hx * side], [hx * along, hz * along], [hz * side, -hx * side], [-hx * along, -hz * along]] as const;
        for (let k = 0.05; k <= DUEL.shove; k += 0.05)
          for (const [ux, uz] of dirs) {
            const x = f.x + ux * k, z = f.z + uz * k;
            if (!water(x, z)) continue;
            const b = boxOfFoe(f, x, z, h);
            if (!hullOk(b, fb) || !mayLie(fb, b, by, DUEL.shoved)) continue;
            if (seen.every((p) => hullGap(b, boxOfShip(p)) >= DUEL.shoved)) return moveFoe(ctx, f.id, x, z, h);
          }
      }
      return false;
    }
    /** Steps by water to her cell, from every water cell inside the foe's home (or DUEL.apart × 2 of her): kept while she stays in her cell. */
    const fields = new Map<string, { key: string; step: Map<number, number> }>();
    const cell = (x: number, z: number): number => Math.floor(x) * 4096 + Math.floor(z);
    const fieldOf = (f: Foe, her: Mark): Map<number, number> => {
      const hx = Math.floor(her.x), hz = Math.floor(her.z), key = `${hx},${hz}`;
      const had = fields.get(f.id);
      if (had && had.key === key) return had.step;
      const box = f.home ? { x: f.home.x, z: f.home.z, r: f.home.r + 1 } : { x: her.x, z: her.z, r: DUEL.apart * 2 };
      const inBox = (x: number, z: number): boolean => hyp(x + 0.5 - box.x, z + 0.5 - box.z) <= box.r && hyp(x + 0.5 - her.x, z + 0.5 - her.z) <= DUEL.apart * 3;
      const wet = (x: number, z: number): boolean => inBox(x, z) && water(x + 0.5, z + 0.5);
      const step = new Map<number, number>([[cell(hx, hz), 0]]);
      const queue: Array<[number, number]> = [[hx, hz]];
      for (let i = 0; i < queue.length; i++) {
        const [x, z] = queue[i]!, n = step.get(cell(x, z))!;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
          const nx = x + dx, nz = z + dz;
          if (step.has(cell(nx, nz)) || !wet(nx, nz)) continue;
          if (dx && dz && (!wet(x + dx, z) || !wet(x, z + dz))) continue; // no cutting a corner of land
          step.set(cell(nx, nz), n + 1);
          queue.push([nx, nz]);
        }
      }
      fields.set(f.id, { key, step });
      return step;
    };
    /** Toward her by water: the heading to the neighbouring cell nearest her by the path; straight if no path is known. */
    const pathTo = (f: Foe, her: Mark): number | null => {
      const step = fieldOf(f, her);
      const fx = Math.floor(f.x), fz = Math.floor(f.z);
      const here = step.get(cell(fx, fz));
      if (here === undefined || here <= 1) return null;
      let best: [number, number] | null = null, bestN = here;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        const n = step.get(cell(fx + dx, fz + dz));
        if (n === undefined || n >= bestN) continue;
        if (dx && dz && (step.get(cell(fx + dx, fz)) === undefined || step.get(cell(fx, fz + dz)) === undefined)) continue;
        [best, bestN] = [[fx + dx, fz + dz], n];
      }
      return best ? headingOf(best[0] + 0.5 - f.x, best[1] + 0.5 - f.z) : null;
    };
    /**
     * (Sea 19d) Toward her round what is built, by 19c's way (keepoff.ts `wayRound`: near, then the whole sea, no
     * hairpin), laid for its hull and steered by the furthest point of it the hull fits straight to (`aimAlong`). Laid
     * again when she moves to another column or anything is built. Null where the hull fits all the straight way to
     * her: the water path below steers there, as before.
     */
    const rounds = new Map<string, { key: string; solid: Solid; pts: { x: number; z: number }[]; i: number }>();
    const roundTo = (f: Foe, her: Mark): number | null => {
      seaNow();
      if (!solid) return null;
      const b = boxOfFoe(f), key = `${Math.floor(her.x)},${Math.floor(her.z)}`;
      let r = rounds.get(f.id);
      if (!r || r.key !== key || r.solid !== solid) {
        r = { key, solid, pts: wayRound({ x: f.x, z: f.z, heading: b.heading }, her, solid, b.long, b.beam, undefined, true).points, i: 0 };
        rounds.set(f.id, r);
      }
      if (r.pts.length <= 2) return null;
      r.i = aimAlong(r.pts, r.i, f, solid, b.long, b.beam);
      const p = r.pts[r.i]!;
      return hyp(p.x - f.x, p.z - f.z) < 1e-6 ? null : headingOf(p.x - f.x, p.z - f.z);
    };
    /** Toward her, round land (by the water path), or away: the first heading (straight, then ever wider either way) with three columns of open water ahead. */
    const toward = (f: Foe, her: Mark, away: boolean): number => {
      if (!away) {
        const h = roundTo(f, her) ?? pathTo(f, her);
        if (h !== null) return h;
      }
      const straight = away ? headingOf(f.x - her.x, f.z - her.z) : headingOf(her.x - f.x, her.z - f.z);
      for (const off of [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150]) {
        const h = (straight + off + 360) % 360;
        const [dx, dz] = directionOf(h);
        if ([1, 2, 3].every((k) => water(f.x + dx * k, f.z + dz * k) && inHome(f, f.x + dx * k, f.z + dz * k))) return h;
      }
      return straight;
    };
    /** Bearing away in a stern chase: her bearing ± DUEL.bearOff, the nearer to its bow. */
    const bearAway = (f: Foe, her: Mark): number => {
      const b = headingOf(her.x - f.x, her.z - f.z), h = f.heading ?? 0;
      const a = (b + DUEL.bearOff) % 360, c = (b + 360 - DUEL.bearOff) % 360;
      return Math.abs(turnFrom(h, a)) <= Math.abs(turnFrom(h, c)) ? a : c;
    };
    /** Its side to her: the nearer of her bearing ± 90. */
    const side = (f: Foe, her: Mark): number => {
      const b = headingOf(her.x - f.x, her.z - f.z), h = f.heading ?? 0;
      const a = (b + 90) % 360, c = (b + 270) % 360;
      return Math.abs(turnFrom(h, a)) <= Math.abs(turnFrom(h, c)) ? a : c;
    };
    /** (Sea 37) `want` turned to the nearest heading whose way ahead is clear of land and every hull but the one it makes for. */
    const past = (f: Foe, a: Aim, her: Mark, want: number): number => {
      const me = boxOfFoe(f), near = hullsRound(ctx, `foe:${f.id}`, me, 7, (o) => o.what === hullWhat(her.craft));
      if (!near.length) return want;
      const c = clearHeading(me, want, near, (x, z, h) => water(x, z) && inHome(f, x, z) && hullOk({ ...me, x, z, heading: h }, me), ROOM, a.veer);
      if (c.side && c.clear) a.veer = c.side;
      return c.heading;
    };
    function steer(f: Foe, a: Aim, her: Mark, beaten: boolean, dt: number, t: number): void {
      if (f.moves !== 'hold' && f.moves !== 'hunt') return;
      const d = hyp(her.x - f.x, her.z - f.z);
      const h0 = f.heading ?? 0;
      const off = bag.grapnels?.foe === f.id ? null : shoved(ctx, `foe:${f.id}`, dt);
      if (off) {
        if (open(f, f.x + off.x, f.z + off.z, h0)) moveFoe(ctx, f.id, f.x + off.x, f.z + off.z, h0);
        return;
      }
      // (Sea 29) Torn by her chain shot, it sails slower for a while.
      let want: number, go = false, pace = (f.speed ?? 0) * paceOf(ctx, f.id);
      const reach = f.armed!.reach;
      if (beaten) {
        want = toward(f, her, true);
        go = f.moves === 'hunt' && d < DUEL.apart;
      } else if (f.moves === 'hunt' && her.helm && bag.grapnels?.foe === f.id) {
        // Grapnels on her: it keeps its bow and her way along it, so she holds them on a straight course and parts them by turning away.
        const w = ways.get(her.key), [dx, dz] = directionOf(h0);
        want = h0;
        pace = Math.min(pace, Math.max(0, w ? w.vx * dx + w.vz * dz : 0));
        go = pace > 0.02;
      } else if (f.moves === 'hunt' && her.helm && f.boards && a.closing) {
        // Laying alongside: to the spot off her beam on its own side, then along with her, her way.
        // Not yet on her course, it makes for a spot a length astern of that one first and turns there, so its
        // hull never swings across hers.
        const p = beside(f, her);
        const along = Math.abs(turnFrom(h0, her.heading)) <= 25, [hx, hz] = directionOf(her.heading), L = f.long ?? 2 * f.r;
        const q = along ? p : { x: p.x - hx * L, z: p.z - hz * L }, dq = hyp(q.x - f.x, q.z - f.z);
        if (!along && dq <= 0.6) {
          want = her.heading;
          pace = Math.min(pace, wayOf(her.key));
          go = pace > 0.05;
        } else if (dq > 0.4) {
          go = true;
          want = dq > 3 ? toward(f, { ...her, x: q.x, z: q.z }, false) : headingOf(q.x - f.x, q.z - f.z);
          pace = Math.min(pace, wayOf(her.key) + dq * 1.5);
        } else {
          want = her.heading;
          pace = Math.min(pace, wayOf(her.key));
          go = pace > 0.05;
        }
      } else if (f.moves === 'hunt') {
        const wearing = a.fired !== null && t - a.fired < DUEL.wear;
        const near = wearing ? DUEL.wearTo : reach - DUEL.stand;
        // The stern chase: in reach with no bearing for DUEL.chase seconds in all, it bears away until it has fired.
        if (d > reach + 2) [a.chased, a.away] = [0, false];
        else if (d <= reach && !a.away && !bears(f, her) && (a.chased += dt) >= DUEL.chase) a.away = true;
        if (a.away) {
          go = true;
          want = bearAway(f, her);
        } else if (d > near + 1 && !wearing) {
          go = true;
          want = toward(f, her, false);
        } else {
          // Its side to her, bent toward her beyond `near` and away inside it, under easy sail: it keeps its distance
          // without swinging about (a swing is a hard turn, and opens her ring on it).
          const s0 = side(f, her), b = headingOf(her.x - f.x, her.z - f.z);
          const bend = wearing ? Math.max(-90, Math.min(0, (d - near) * 20)) : Math.max(-DUEL.bend, Math.min(DUEL.bend, (d - near) * 20));
          want = (s0 + Math.sign(turnFrom(s0, b)) * bend + 360) % 360;
          go = true;
          if (!wearing) pace = Math.min(pace, Math.max(pace * 0.3, wayOf(her.key)));
        }
      } else want = side(f, her);
      // (Fighting 26) Coming alongside, or making for her with no gun bearing, and no way made for DUEL.chase seconds (her
      // hull, a shore or its own mate in the way): it backs off a second, and stands off to its gun again. Two longships
      // laid side by side at their pier, or a sloop with its bow against her, lay there for good and never fired.
      if (f.moves === 'hunt' && !beaten && t >= a.off && bag.grapnels?.foe !== f.id && (a.closing || (go && pace > 0.3 && a.bore === null))) {
        if (!a.stood || hyp(f.x - a.stood.x, f.z - a.stood.z) > 0.5) a.stood = { x: f.x, z: f.z, t };
        else if (t - a.stood.t >= DUEL.chase) [a.closing, a.stood, a.astern] = [false, null, t + 1];
      } else a.stood = null;
      if (go && f.moves === 'hunt' && bag.grapnels?.foe !== f.id) want = past(f, a, her, want);
      const short = turnFrom(h0, want), most = DUEL.turn * dt;
      // (Fighting 26) Once brought round the long way it goes on that way till its bow is where it wants it: it took one
      // step the long way and the next one back, for ever, and never made way.
      if (Math.abs(short) <= most) a.swing = 0;
      const turn = a.swing && Math.sign(short) !== a.swing ? a.swing * (360 - Math.abs(short)) : short;
      let h = (h0 + Math.sign(turn) * Math.min(Math.abs(turn), most) + 360) % 360;
      // Never swings its hull toward hers once within DUEL.gap (05e: the old guard let any turn through when its own
      // heading was not open either, and a turn on seed 18 swung it 0.13 into her).
      if (h !== h0 && !open(f, f.x, f.z, h)) {
        // (Sea 19d) A turn refused by a pier (not by her): its bow brought round the long way, or at once, where that
        // fits (keepoff.ts `bowTurns`, the Keeper's turn before it stops), rather than held on a heading it cannot sail.
        // (Fighting 26) Refused on the long way too, it keeps its bow and backs off a second, to where it can turn.
        if (a.swing) a.astern = t + 1;
        const byPier = !a.swing && !!solid && !hullOk(boxOfFoe(f, f.x, f.z, h), boxOfFoe(f));
        h = (byPier ? bowTurns(h0, want, Math.min(1, most / Math.max(1e-3, Math.abs(turn)))).slice(1).find((c) => open(f, f.x, f.z, c)) : undefined) ?? h0;
        const took = turnFrom(h0, h);
        a.swing = h !== h0 && Math.sign(took) !== Math.sign(turn) && Math.abs(took) <= most + 1e-6 ? Math.sign(took) : 0;
      }
      let x = f.x, z = f.z;
      if (t < a.astern) h = h0;
      if (go && pace > 0) {
        const [dx, dz] = directionOf(h);
        const nx = f.x + dx * pace * dt, nz = f.z + dz * pace * dt;
        if (t >= a.astern && open(f, nx, nz, h)) [x, z] = [nx, nz];
        else if (t < a.astern || (h === h0 && solid && !hullOk(boxOfFoe(f, nx, nz, h), boxOfFoe(f)))) {
          // (Sea 19d) Held by a pier with no turn that fits: it backs astern, or edges across, at a third of its pace,
          // until a turn fits again.
          for (const [ux, uz] of [[-dx, -dz], [-dz, dx], [dz, -dx]] as const) {
            const bx = f.x + ux * pace * dt * 0.35, bz = f.z + uz * pace * dt * 0.35;
            if (open(f, bx, bz, h)) {
              [x, z] = [bx, bz];
              break;
            }
          }
        }
      }
      if (x !== f.x || z !== f.z || h !== h0) moveFoe(ctx, f.id, x, z, h);
    }
    function fire(f: Foe, a: Aim, her: Mark, t: number): void {
      const short = f.place === undefined ? null : arrivals.shortBy(f.place, her.key, t, ofHull(her.craft) >= WARN.strong);
      const flight = short !== null || small(f, her) ? WARN.flight : DUEL.flight, warn = short === null ? {} : { warn: true as const };
      let c = centre(her, f, flight), r = ringOf(a, f, her);
      if (short !== null) {
        // (Fighting 45) Short of her, between the gun and her; with no room there, off to the side of that line.
        const away = short + hullBoxOf(her.craft)[0] / 2 + DUEL.scatter, d = hyp(f.x - c.x, f.z - c.z) || 1, ux = (f.x - c.x) / d, uz = (f.z - c.z) / d;
        c = d > away + 2 ? { x: c.x + ux * away, z: c.z + uz * away } : { x: c.x - uz * away, z: c.z + ux * away };
        r = DUEL.tight;
      }
      const n = f.armed!.volley ?? 1;
      const power = f.armed!.power && f.armed!.power > 1 ? { power: f.armed!.power } : {};
      const [kx, kz] = directionOf(f.heading ?? 0);
      // (Lighthouses 11) A ball stops on what stands in its way; a gun up on a wall fires over its own.
      const stopped = (b: DuelBall): DuelBall => stopBall(ctx.world, ctx.ground, b, { ...(f.muzzle === undefined ? {} : { muzzle: f.muzzle }), through: upHigh(f) });
      for (let i = 0; i < n; i++) {
        const ang = rand(seed, 'duel', bag.shots, 'a') * Math.PI * 2;
        const d = Math.sqrt(rand(seed, 'duel', bag.shots, 'r')) * r;
        bag.shots++;
        if (n === 1) {
          balls.push(stopped({ foe: f.id, fromX: f.x, fromZ: f.z, x: c.x + Math.cos(ang) * d, z: c.z + Math.sin(ang) * d, fired: t, lands: t + flight, craft: her.key, ...power, ...warn }));
          break;
        }
        // (Fighting 15) A broadside: gun by gun from bow to stern, each ball as far along its keel as its gun stands.
        const k = ((n - 1) / 2 - i) * DUEL.spread, at = t + i * DUEL.ripple;
        const sa = rand(seed, 'duel', bag.shots, 's') * Math.PI * 2, sd = Math.sqrt(rand(seed, 'duel', bag.shots, 'd')) * DUEL.scatter;
        const ball = stopped({ foe: f.id, fromX: f.x + kx * k, fromZ: f.z + kz * k, x: c.x + Math.cos(ang) * d + kx * k + Math.cos(sa) * sd, z: c.z + Math.sin(ang) * d + kz * k + Math.sin(sa) * sd, fired: at, lands: at + flight, craft: her.key, volley: true, ...power, ...warn });
        if (i === 0) balls.push(ball);
        else queued.push(ball);
      }
      a.fired = t;
      const load = loadOf(f, her.key);
      a.loaded = t + f.armed!.reload * load;
      a.held = 0;
      a.due = afterMates(f, her.key, t + Math.max(f.armed!.wait, f.armed!.reload) * load);
      [a.chased, a.away] = [0, false];
    }
    function craftPace(c: FoeCraft): number {
      // (Slice 05) Her sails' upgrades: a share more of her kind's pace, at the helm and following.
      // (Fighting 23 §5) And her fittings: copper sheathing, topsails, iron plating.
      return gone(c) ? 0 : paceWith(upOf(c)) * paceShare(s.content.shop, craftUpKey(c)) * itemPace(itemOf(s.content, c)) * (ctx.rushOf?.(craftKey(c)) ?? 1) * sailsLoose(ctx, craftKey(c)) * (powerOf(s, 'wind') ?? 1); // (Lighthouses 10: the Sky Village's following wind)
    }
    keepHull(ctx, gone);
    Object.assign(ctx, { craftPace });

    function ring(id: string): DuelRing | null {
      const a = aims.get(id);
      const her = a?.on ? seen.find((o) => o.key === a.on) : undefined;
      const f = her ? foeById(ctx, id) : undefined;
      if (!her || !a || !f?.armed || a.bore === null || a.due === null) return null;
      const t = s.played, lay = f.armed.lay;
      return { foe: id, craft: her.key, ...centre(her, f), r: ringOf(a, f, her), in: Math.max(0, a.due - t), closing: t >= a.due - lay - 1e-9 };
    }
    function canTake(id: string): boolean {
      const her = atHelm();
      if (!her || gone(craftOf(her.craft))) return false;
      const p = prizesOf(ctx).find((x) => x.id === id);
      if (!p) return false;
      const [fx, fz] = directionOf(her.heading);
      return Math.min(...[-HALF, 0, HALF].map((k) => hyp(p.x - her.x - fx * k, p.z - her.z - fz * k))) <= DUEL.board;
    }

    return {
      tick(dt) {
        const t = s.played;
        let changed = false;
        const her = atHelm();
        seen = shipsSeen(ctx);
        afloatFoes = foesOf(ctx).filter((f) => f.afloat);
        // (Sea 37) What neither of those lists: her ships moored and on routes, a trader, callers, raiders' boats, prizes.
        const listed = new Set([...seen.map((o) => hullWhat(o.craft)), ...afloatFoes.map((f) => `foe:${f.id}`)]);
        // Her ship run against a foe's: both stop, and it is shoved off her.
        for (const o of seen) {
          const w = ways.get(o.key);
          if (w) ram(ctx, hullWhat(o.craft), boxOfShip(o), w.vx, w.vz);
        }
        others = hullsOf(ctx).filter((o) => !listed.has(o.what));
        // Each seen ship's heading over the last second and its way (the helm's from when she was told).
        const keys = new Set(seen.map((o) => o.key));
        for (const k of [...trails.keys()]) if (!keys.has(k)) [trails, wases, ways, turns].forEach((m) => m.delete(k));
        for (const o of seen) {
          const at = o.helm && her ? her.at : t;
          const tr = trails.get(o.key) ?? [];
          tr.push({ t, h: o.heading });
          while (tr.length > 2 && tr[1]!.t <= t - 1) tr.shift();
          trails.set(o.key, tr);
          const was = wases.get(o.key);
          if (was && t > was.t && at > was.t) ways.set(o.key, { vx: (o.x - was.x) / (t - was.t), vz: (o.z - was.z) / (t - was.t) });
          if (!was || at > was.t) wases.set(o.key, { x: o.x, z: o.z, t });
          let tn = turns.get(o.key);
          if (!tn) turns.set(o.key, (tn = { way: 0, for: 0, still: 0, x: o.x, z: o.z }));
          const way = hard(o.key) ? Math.sign(turnFrom(tr[0]!.h, tr[tr.length - 1]!.h)) : 0;
          tn.for = way !== 0 && way === tn.way ? tn.for + dt : 0;
          tn.way = way;
          const k = Math.min(1, dt / DUEL.still.over);
          tn.x += (o.x - tn.x) * k;
          tn.z += (o.z - tn.z) * k;
          tn.still = o.helm && hyp(o.x - tn.x, o.z - tn.z) < DUEL.still.near ? tn.still + dt : 0;
        }
        const herMark = seen.find((o) => o.helm);
        // (Fighting 32) Nobody at a helm in a fight: the ship that leads her fleet on is grappled and boarded as hers is.
        const herCraft = herMark?.craft ?? craftOf(her?.craft);
        const beaten = !!herMark && gone(herCraft);
        const whole = seen.filter((o) => !gone(o.craft));
        // (Fighting 12) Her ship is down: she is carried home. With no ship left and none to be had, the first boat again.
        if (bag.sinking && t - bag.sinking.at >= downOf(bag.sinking.kind) + DUEL.dark) ashore();
        // (Fighting 19) Command passed and never taken (the ship she was to take is gone too): carried home as before.
        if (bag.pass && t - bag.pass.at > DUEL.passWait) {
          const still = herMark && herMark.key === bag.pass.from;
          bag.pass = null;
          if (still && !bag.came) bag.came = { at: t, laid: false };
          changed = true;
        }
        const why = stuck();
        if (why) {
          bag.firstLost = false;
          sunkKeys.delete('first');
          tell('first-back', null, undefined, { why });
          ctx.emit('changed', null);
        }
        if (sinkings.length && sinkings[0]!.at < t - DUEL.kept) sinkings = sinkings.filter((x) => x.at >= t - DUEL.kept);
        // (Fighting 17) A ship of her fleet gone under leaves her ships.
        if (bag.going.length) {
          const under = bag.going.filter((g) => t - g.at >= (g.taken ? DUEL.taken : downOf(g.kind)) - 1e-9);
          if (under.length) {
            const ids = under.flatMap((g) => (g.ship === null ? [] : [g.ship]));
            if (ids.length) ctx.loseShips(ids);
            bag.going = bag.going.filter((g) => !under.includes(g));
            changed = true;
          }
        }
        seenHalf = seen.map((o) => hyp(...hullBoxOf(o.craft)) / 2);
        for (const f of foesOf(ctx)) if (f.afloat && f.armed && shoulder(f)) changed = true;
        const only = truces.get(ctx)?.() ?? null, foes = foesOf(ctx).filter((f) => f.afloat && f.armed && (only === null || f.owner === only));
        const ids = new Set(foes.map((f) => f.id));
        for (const id of [...aims.keys()]) if (!ids.has(id)) aims.delete(id);
        if (bag.grapnels && !ids.has(bag.grapnels.foe)) bag.grapnels = null;
        for (const id of Object.keys(bag.broke)) if (!ids.has(id)) delete bag.broke[id];
        for (const f of foes) {
          let a = aims.get(f.id);
          if (!a) aims.set(f.id, (a = { on: null, held: 0, bore: null, due: null, fired: null, loaded: 0, closing: false, off: 0, taken: f.taken, chased: 0, away: false, swing: 0, astern: 0, stood: null, veer: 1 }));
          const hitNow = f.taken > a.taken;
          a.taken = f.taken;
          // A hit while it lays its gun throws its aim: it lays again from wide (its shot `lay` later).
          if (hitNow && a.due !== null && t >= a.due - f.armed!.lay) [a.due, a.held] = [t + f.armed!.lay, 0];
          // (Fighting 12) The nearest of her whole ships in its reach, hers at the helm first only when as near (within
          // DUEL.tie); none in reach, the nearest within DUEL.apart. Inside its home water.
          let on: SeenShip | null = null, d = Infinity;
          const nearer = (dd: number, o: SeenShip): boolean => dd < d - DUEL.tie || (dd <= d + DUEL.tie && o.helm && !on!.helm) || (Math.abs(dd - d) <= DUEL.tie && o.helm === on!.helm && dd < d);
          // (Fighting 15) The ship it names, when she is whole, in its reach and inside its home water (Home 34: a hunter that
          // names one goes for her from farther off).
          const pick = f.prefer ? whole.find((o) => o.key === f.prefer) : undefined;
          if (pick && hyp(pick.x - f.x, pick.z - f.z) <= (f.moves === 'hunt' ? DUEL.apart : f.armed!.reach) && inHome(f, pick.x, pick.z)) [on, d] = [pick, hyp(pick.x - f.x, pick.z - f.z)];
          for (const pass of on ? [] : [f.armed!.reach, DUEL.apart]) {
            for (const o of whole) {
              const dd = hyp(o.x - f.x, o.z - f.z);
              if (dd <= pass && inHome(f, o.x, o.z) && (on === null || nearer(dd, o))) [on, d] = [o, dd];
            }
            if (on) break;
          }
          if (f.place !== undefined)
            for (const o of whole) {
              const dd = hyp(o.x - f.x, o.z - f.z);
              if (dd <= f.armed!.reach) arrivals.see(f.place, o, f, dd, hard(o.key));
            }
          const engaged = on !== null;
          if (a.on !== (on?.key ?? null)) {
            a.on = on?.key ?? null;
            a.held = 0;
            a.bore = null;
            a.due = null;
          }
          // Water between its hull and hers (at the helm), and whether they lie beam to beam.
          const gapHer = engaged && on!.helm ? hullGap(boxOfFoe(f), boxOfShip(on!)) : Infinity;
          // Broken off: its hits are kept DUEL.whole seconds of play, then forgotten.
          if (engaged || f.taken === 0) delete bag.broke[f.id];
          else if (bag.broke[f.id] === undefined) bag.broke[f.id] = t;
          else if (t - bag.broke[f.id]! >= DUEL.whole) {
            delete bag.broke[f.id];
            wholeFoe(ctx, f.id);
            changed = true;
          }
          // Grapnels (only on her at the helm).
          if (bag.grapnels?.foe === f.id) {
            if (hitNow) {
              bag.grapnels = null;
              a.off = t + DUEL.off;
              a.closing = false;
              tell('cut', f.id);
            } else if (gapHer > DUEL.part) {
              bag.grapnels = null;
              a.closing = false;
              if (engaged && on!.helm) tell('clear', f.id);
            } else if (t - bag.grapnels.at >= DUEL.grapnels - 1e-6) {
              bag.grapnels = null;
              a.closing = false;
              const taken = stolenFrom(s.gold, false);
              s.gold -= taken;
              tell('boarded', f.id, taken);
              hurt(herCraft, ofHull(herCraft), true);
            }
            changed = true;
          } else if (f.boards && !bag.grapnels && gapHer <= DUEL.grapple && t >= a.off && abeam(f, on!) && square(f, on!)) {
            bag.grapnels = { foe: f.id, at: t };
            tell('grapnels', f.id);
            changed = true;
          }
          if (on) steer(f, a, on, false, dt, t);
          else if (beaten && herMark) steer(f, a, herMark, true, dt, t);
          // Its gun.
          // (Losing the bearing opens the ring, but its next shot is due no sooner than `wait` after its last.)
          if (!on || d > f.armed!.reach || !bears(f, on)) {
            a.held = 0;
            a.bore = null;
            a.due = null;
            continue;
          }
          const { lay, wait } = f.armed!;
          if (a.bore === null) a.bore = t;
          if (a.due === null) a.due = afterMates(f, on.key, Math.max(t - dt + lay, a.fired === null ? -Infinity : a.fired + wait * loadOf(f, on.key), a.loaded));
          // The ring closes over the last `lay` seconds before the shot; her hard turn takes it back. The shot comes on time.
          if (dazedOf(ctx, f.id)) a.held = 0;
          else if (t + 1e-9 >= a.due - lay) a.held = Math.max(0, Math.min(lay, a.held + (hard(on.key) && !(f.armed!.drilled && steadyTurn(on.key)) ? -dt * DUEL.spoil : dt)));
          else a.held = 0;
          if (t + 1e-6 >= a.due) fire(f, a, on, t);
        }
        arrivals.settle(t);
        // (Fighting 15) A broadside's guns fire one after another.
        if (queued.length) {
          const live = new Set(foes.map((f) => f.id));
          for (const b of queued) if (b.fired <= t + 1e-9 && live.has(b.foe)) balls.push(b);
          queued = queued.filter((b) => b.fired > t + 1e-9 && live.has(b.foe));
        }
        // The balls come down.
        const flying: DuelBall[] = [];
        for (const b of balls) {
          if (b.lands > t + 1e-9) {
            flying.push(b);
            continue;
          }
          const now = seen.find((o) => o.key === b.craft);
          const hit = !b.warn && !!now && !gone(now.craft) && (hyp(b.x - now.x, b.z - now.z) <= DUEL.hit || (!!b.volley && onHull(boxOfShip(now), b.x, b.z)));
          falls.push({ foe: b.foe, x: b.x, z: b.z, at: b.lands, hit, ...(b.stop ? { stop: b.stop } : {}) });
          if (hit) hurt(now!.craft, b.power ?? 1);
          // A boarder whose ball struck her at the helm closes to lay alongside.
          const by = aims.get(b.foe), bf = by && foeById(ctx, b.foe);
          if (hit && by && bf?.boards && now!.helm && !gone(now!.craft)) by.closing = true;
          changed = true;
        }
        balls = flying;
        // A foe struck its flag.
        const prizes = prizesOf(ctx);
        if (prizesSeen) for (const p of prizes) if (!prizesSeen.has(p.id)) tell('strikes', p.id);
        prizesSeen = new Set(prizes.map((p) => p.id));
        if (falls.length && falls[0]!.at < t - DUEL.kept) falls = falls.filter((f) => f.at >= t - DUEL.kept);
        if (told.length && told[0]!.at < t - DUEL.kept) told = told.filter((x) => x.at >= t - DUEL.kept);
        return changed;
      },
      api: {
        hull(c) {
          const k = craftOf(c);
          return { hits: hitsOn(k), of: ofHull(k), sunk: gone(k) };
        },
        harm: (c) => harms.get(craftKey(c)) ?? 0,
        hullNext: (c) => ofHull(c, 1),
        ring,
        rings: () => [...aims.keys()].sort().map(ring).filter((r): r is DuelRing => r !== null),
        get balls() {
          return balls;
        },
        get falls() {
          return falls;
        },
        get grapnels() {
          const g = bag.grapnels;
          return g ? { ...g, left: Math.max(0, DUEL.grapnels - (s.played - g.at)) } : null;
        },
        hulls: (fn) => tellHulls(ctx, fn),
        get bumps() {
          return bumpsOf(ctx);
        },
        get told() {
          return told;
        },
        craftPace,
        get sinking() {
          return bag.sinking;
        },
        sunkShare() {
          const k = bag.sinking;
          if (!k) return null;
          const t = s.played - k.at;
          return { down: k.taken ? 0 : Math.max(0, Math.min(1, t / downOf(k.kind))), dark: Math.max(0, Math.min(1, (t - downOf(k.kind)) / DUEL.dark)) };
        },
        get firstLost() {
          return bag.firstLost;
        },
        get came() {
          return bag.came && !bag.came.laid ? bag.came : null;
        },
        layHome() {
          const c = bag.came;
          if (!c || c.laid) return;
          c.laid = true;
          ctx.emit('changed', null);
        },
        next() {
          if (!bag.firstLost && !bag.sinking) return 'first';
          const idle = s.ships.filter((sh) => sh.state === 'idle' && craftKey({ kind: sh.kind, ship: sh.id }) !== bag.sinking?.key && !sunkKeys.has(craftKey({ kind: sh.kind, ship: sh.id }))).sort((a, b) => a.id - b.id);
          return idle[0]?.id ?? null;
        },
        get sinkings() {
          return sinkings;
        },
        get pass() {
          return bag.pass ?? null;
        },
        passDone() {
          if (!bag.pass) return;
          bag.pass = null;
          ctx.emit('changed', null);
        },
        prizes: () => prizesOf(ctx).map(({ id, x, z, heading, long, beam }) => ({ id, x, z, heading, ...(long && beam ? { long, beam } : {}) })),
        canTake,
        take(id) {
          const own = prizesOf(ctx).find((p) => p.id === id)?.own;
          if (!canTake(id) || !takePrize(ctx, id)) return null;
          // (Fighting 27) A ship of hers won back: her owner's hands gave her back as she was.
          if (own !== undefined) {
            prizesSeen?.delete(id);
            tell('taken', id, own);
            ctx.emit('changed', null);
            return own;
          }
          // Sea's own way of adding a hull afloat (a raised one: seaApi's `afloat`): an idle ship of her first yard.
          const ship = s.nextShip++;
          s.ships.push({ id: ship, kind: 'cog', state: 'idle', startedAt: 0, yard: ctx.yardList[0]?.key ?? '', route: null });
          prizesSeen?.delete(id);
          tell('taken', id, ship);
          ctx.emit('changed', null);
          return ship;
        },
        wounded(c, n) {
          if (n > 0) hurt(c, Math.floor(n));
        },
        goingShare(key) {
          const g = bag.going.find((x) => x.key === key);
          return g && !g.taken ? Math.max(0, Math.min(1, (s.played - g.at) / downOf(g.kind))) : null;
        },
      },
    };
  },
});
