// The kraken (Fighting, order 14; made a real fight in order 18). Pure.
//
// Derek, 2026-12-16: "After you get guns, sometimes there'll be sea monsters … you have to shoot it to kill it, and
// it'll go away"; and after the first one: "the head should be shootable, every part should be shootable, it should
// take visible damage, and it shouldn't just be four static tentacles standing up … It should be an actual thing you
// struggle to fight."
//
// When. A thing met at sea, dealt by the deck (../../sea/met/deck/deck.rules.ts) like the squall, but only when:
//   - she sails a ship with a gun aboard (the first boat's fitted long gun, any shipyard ship's built-in guns);
//   - it is not her first sail out (her helm taken KRAKEN.sails times at least, counted here);
//   - (Fighting 23) she is out of home waters (./fair.ts: the home harbour and past its mouth, her shipyards' water):
//     no kraken rises there, and none follows her in: a kraken chasing her gives up at the line, its arms sinking
//     and its head turning away ("It won't follow you into the harbour");
//   - (Fighting 23) her fleet is strong enough to draw one (./fair.ts `fleetStrength`: 3 or more), and the rest that
//     strength gives has passed since the last kraken ended (or since her fleet first grew so strong): about 15
//     minutes of play at 3, down to about 5 at 12 and more; the deep and wild water shorten it gently;
//   - (Sea 33: her lamp's reach no longer limits where it rises: far water is where it is met)
//   - there is open water round her for it.
// At the helm she is told "Open sea" as she first leaves home waters on a sail and "Safe waters" as she first comes
// back; once her fleet is strong enough, "Bigger fleets draw krakens in open water" the first time she is out.
// It rises round her: the water churns (KRAKEN.churn seconds), then four to six arms rise in a ring KRAKEN.ring
// columns round her (one more for each ship of her fleet seen, to six), and its head surfaces KRAKEN.headOff off her
// bow, swimming after her.
//
// Every part is a foe (src/empire/lights/fighting/foes.ts) her hand's gun, her fleet's guns and any gun fire at:
//   - its head, at any time it is up out of the water: the most health (`healthOf`: KRAKEN.head, more against a
//     stronger fleet). A hit makes it recoil and duck under for a moment (KRAKEN.duck), coming up again where it was
//     or, every other time, on another side of her. Its health gone, it is driven off.
//   - each arm, along its length as it lies (its claim is the arm's footprint on the water: from its foot the way it
//     leans, lies or sweeps; `footOf`). KRAKEN.arm hits sever it (more against a stronger fleet); severing an arm hurts
//     the head too (KRAKEN.sever). A hit makes it flinch and drop whatever blow it was gathering, or let go of a ship.
//   - with every arm severed its head rears up out of the sea, and stays up to be shot.
// Its attacks, one at a time, every KRAKEN.every seconds (sooner against a fleet), each read a moment before it lands:
//   - slam:  an arm rears over where a ship lies (a red ring drawing tight there) and slams down: KRAKEN.blow round it.
//            The first attack of all falls short, a warning.
//   - sweep: an arm coils back low and sweeps across the water round its foot (a red arc on the water), hitting every
//            ship of hers inside its reach as it passes: dodged by getting out of its reach.
//   - grab:  an arm reaches out over where a ship lies (a red ring of hooks) and wraps it: held, it barely moves and is
//            swung round, and is squeezed for a hit every KRAKEN.squeeze seconds until the arm is shot loose (any hit on
//            it) or severed. A held ship of her fleet is dragged under if nobody helps (its last squeeze sinks it).
//   - ink:   its head rears back and spits ink over her: her aim circle is hidden for KRAKEN.inked seconds.
//   - lunge: its head sinks low facing a ship (a red lane on the water to it), then surges along it, beak open: a ship
//            still in the lane at the end takes KRAKEN.bite hits. Afterwards its head lies close by a while.
// Its blows go round her ships (Fighting 17), two at each: hers at the helm first, then each of her fleet in reach.
// An arm left more than KRAKEN.leash behind her dives and rises again round her (KRAKEN.diving at most at once),
// never farther than KRAKEN.tether from its head; its head swims after her at KRAKEN.swim columns a second and now and
// then dives and surfaces on another side (KRAKEN.roam). She cannot stand off and shoot, but she can outsail it.
//
// (Fighting 23) The kraken spear: bought in the Shop (src/empire/lights/sea/gear.ts) and carried on a ship as a count.
// At the helm while a kraken is up she may throw one (F): it flies from her bow on its rope to its head (or where its
// head lies under) and strikes, and the kraken is driven off at once: every arm lets go and sinks, its head sinks
// (sooner than when it is shot down), its hoard floats and the first time the hide is given. With none aboard, the
// first kraken that rises tells her of it.
//
// Rewards: its hoard floating where its head went down (the pickup: ../wreckage), and the first time it is driven off
// every ship of hers that fought takes KRAKEN.hull more level of Hull, free (the kraken's hide; Sea's `s.sea.up`).
// Fleeing ends it too: the head KRAKEN.flee columns behind her gives up and every arm goes under (no hoard). Her ship
// sunk (the duel's, order 12) or the helm left, the deck cuts it short.
//
// Its bag (`state.content.kraken`): her sails counted, krakens met and driven off, when the last ended (seconds of
// play), and only in a prepared scene's save `prep`. The fight itself is not saved: closing the game, it is gone.

import { rand } from '@/core/rand';
import { atHelmOf, craftKey, goneOf, shipsSeen, type FoeCraft, type FoeClaim } from '@/empire/lights/fighting/foes';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { craftUpKey, gunsWith, levelsOf, UPGRADE_TOP } from '@/empire/lights/sea/upgrades';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import { hurtShip } from '../duel/duel.rules';
import { leaveWreck } from '../wreckage/wreckage.rules';
import { joinDeck, type Her } from '../../sea/met/deck/deck.rules';
import { gripShip, letGoAll } from './held';
import { fleetStrength, restFor, safeWater, shipsOwned, type Wild } from './fair';
import { spearsOn, takeSpear } from '@/empire/lights/sea/gear';
import { keyX, keyZ } from '@/core/grid';
import { seaWildAt } from '../../sea/hostile/rough-sea/rough-sea.rules';

export const KRAKEN = {
  /** Never on her first sail out: her helm taken this many times at least. */
  sails: 2,
  /** (Fighting 23: when, and where it may rise, are ./fair.ts's.) */
  /** Arms: this many with her ship alone, one more for each ship of her fleet seen, this many at most. */
  arms: 4,
  most: 6,
  /** Arms rise this many columns from her middle (between), at least `apart` apart, and `clear` from the head. */
  ring: [3.8, 5.4] as readonly [number, number],
  apart: 2.4,
  clear: 2.6,
  /** The head lies this many columns off her bow. */
  headOff: 7.5,
  /** Seconds: the water churns before the first arm; one arm after another; an arm rising. */
  churn: 1.2,
  stagger: 0.45,
  rise: 1.5,
  /** Seconds an arm rears over its spot, comes down on it, lies there, and lifts again. */
  rear: 1.6,
  slam: 0.3,
  lie: 0.9,
  lift: 0.8,
  /** Seconds an arm coils back low before a sweep, and sweeps; radians it sweeps; columns it reaches sweeping. */
  coil: 1.4,
  sweep: 0.75,
  arc: 2.3,
  sweepReach: 6.2,
  /** Seconds an arm reaches out over a ship before it grabs, and lashes out; columns round the spot it catches a ship. */
  reachOut: 1.3,
  lash: 0.35,
  grabR: 1.35,
  /** Seconds held before the first squeeze, between squeezes; degrees a second a held ship is turned; columns a second it is swung round the arm. */
  firstSqueeze: 2.4,
  squeeze: 3.4,
  spin: 24,
  swing: 0.45,
  /** Seconds its head rears back before it spits ink; seconds her aim circle is hidden; columns it spits at most. */
  spit: 1.1,
  inked: 4.5,
  inkReach: 16,
  /** Seconds its head sinks low before a lunge, surges, and lies close after; columns: the lunge at most, its lane's half width; hits a bite does. */
  gather: 1.3,
  lunge: 0.55,
  after: 1.8,
  lungeReach: 11,
  lane: 1.25,
  bite: 2,
  /** Seconds an arm takes to dive, and lies under before it rises again round her. */
  dive: 1.0,
  under: 1.6,
  /** Seconds a severed arm sinks; the head rears out (every arm severed), and sinks at the last. */
  beaten: 3.0,
  headRise: 2.0,
  headSink: 2.6,
  /** Seconds its head recoils from a hit and lies under; seconds it surfaces again. */
  duck: 1.8,
  surface: 0.9,
  /** Seconds between its head's roaming dives (to come up on another side of her), its dive, and under. */
  roam: 16,
  roamDive: 0.9,
  roamUnder: 1.4,
  /** Hits: an arm's, its head's (against her lone first boat); a severed arm takes this much off its head. */
  arm: 3,
  head: 6,
  sever: 1,
  /** Its head's health grows by this much for each gun of hers beyond the first boat's one (balls a click or a reload), to `headMost`; an arm's by one for each `armBy` guns. */
  headBy: 1,
  headMost: 26,
  armBy: 2,
  armMost: 10,
  /** Seconds between two balls on its head that both count (a broadside's balls fall together: one hit). */
  headGap: 0.7,
  /** Its radius as a foe: an arm's (half its beam), the head's (columns). */
  armR: 0.95,
  headR: 1.9,
  /** Columns of an arm's footprint on the water standing (leaning toward her), and reared back. */
  stand: 2.4,
  reared: 1.4,
  /** Seconds after the first arm stands before the first attack, and between attacks (alone; with a fleet `every` over 1 + `quicker` a ship more, at least `fastest`). */
  first: 2.5,
  every: 5.2,
  quicker: 0.18,
  fastest: 3.4,
  /** Seconds a hit on an arm or its head gathering a blow holds the next attack off. */
  flinch: 1.5,
  /** Columns from its foot an arm reaches (a slam, a grab). */
  reach: 6.5,
  /** Columns from her ship's middle within which a slam hits. */
  blow: 1.1,
  /** The first attack of all falls this many columns short of her, toward its arm: a warning, a splash over her. */
  near: 2.6,
  /** An arm farther than this from her dives and rises round her; at most `diving` under at once. */
  leash: 11,
  diving: 2,
  /** Columns a second its head swims after her, to lie `headOff` from her (slower than any ship under full sail). */
  swim: 1.4,
  /** Its arms rise again no farther than this from its head. */
  tether: 13,
  /** She is this many columns from its head: it gives up. Seconds till it is all under then (its dive's and a little). */
  flee: 26,
  fled: 1.2,
  /** Its hoard: pieces of wreckage round where its head went down, each this much; more the first time. */
  hoard: { pieces: 3, gold: 40, blocks: 4 },
  firstHoard: { pieces: 4, gold: 50, blocks: 6 },
  /** Columns from the head its hoard floats. */
  spread: 2.2,
  /** Hull levels each ship of hers that fought takes the first time it is driven off (the kraken's hide). */
  hull: 1,
  /** Open water this many columns round her for it to rise (sampled on rings). */
  room: 7,
  tries: 24,
  /** Seconds a told thing stays readable for the drawing. */
  kept: 8,
  /**
   * (Sea 30) The deep: this many columns or more from her home berth. There, and more so in rough water or a storm
   * (../../sea/hostile/rough-sea), it comes back sooner (./fair.ts FAIR.wild) and is tougher (its health times `tough`).
   */
  deep: 220,
  wild: { deep: { tough: 1.25 }, rough: { tough: 1.4 }, storm: { tough: 1.6 } },
  /** (Fighting 23) Seconds its head turns away at the line of home waters before it goes under. */
  turn: 1.3,
  /** (Fighting 23) Seconds after it is dealt that she is told of the spear, with none aboard. */
  tellSpear: 2.6,
  /** (Fighting 23) The spear: seconds in the air (and a little more for each column), the kraken's end sooner by this share. */
  spear: { fly: 0.6, per: 0.045, end: 0.6 },
  /** (Its size against the ship she sails: a galleon's kraken is bigger all over, its ring, its arms, its head, its reach.) */
  size: { first: 1, dinghy: 1, skiff: 1, cog: 1.15, pathfinder: 1.2, frigate: 1.3, galleon: 1.45, ironclad: 1.55, explorer: 1.1, steamer: 1.2, salvager: 1.1 } as Record<string, number>,
} as const;

export type ArmPhase = 'wait' | 'rise' | 'up' | 'rear' | 'slam' | 'lie' | 'lift' | 'coil' | 'sweep' | 'reach' | 'lash' | 'hold' | 'dive' | 'under' | 'beaten' | 'gone';
export type HeadPhase = 'lurk' | 'dive' | 'under' | 'surface' | 'duck' | 'spit' | 'gather' | 'lunge' | 'after' | 'rise' | 'up' | 'sink' | 'away' | 'gone';
export type Attack = 'slam' | 'sweep' | 'grab' | 'ink' | 'lunge';

export interface Arm {
  i: number;
  /** Its foot on the water (columns). */
  x: number;
  z: number;
  phase: ArmPhase;
  /** Seconds in its phase. */
  pt: number;
  taken: number;
  /** Seconds of the fight it was last hit (-Infinity: never). */
  hitAt: number;
  /** The way it leans from its foot (radians: (sin, cos) on the water), turned smoothly. */
  yaw: number;
  /** Where it rears over and comes down, or reaches out over (columns); `short`: a warning, short of her. */
  aim: { x: number; z: number; short?: boolean } | null;
  /** A sweep: round its foot from `from` to `to` (radians, as `yaw`), where it is now, and the ships it has hit. */
  sweep: { from: number; to: number; at: number; hit: string[] } | null;
  /** The ship it holds (her craft's key), its craft, how far from the foot and at what angle, and when it squeezes next (seconds of the fight). */
  holds: { key: string; craft: FoeCraft; r: number; ang: number; next: number; helm: boolean; heading: number } | null;
}

export interface Head {
  x: number;
  z: number;
  phase: HeadPhase;
  pt: number;
  taken: number;
  /** Its health (hits). */
  of: number;
  hitAt: number;
  /** The way it faces (radians, as an arm's yaw). */
  yaw: number;
  /** A lunge: from where, to where. */
  lane: { x0: number; z0: number; x1: number; z1: number; hit: string[] } | null;
  /** Where it comes up again after a dive (null: where it went down). */
  next: { x: number; z: number } | null;
  /** Seconds of the fight it last roamed. */
  roamed: number;
  /** Hits it has ducked (every other one it comes up on another side). */
  ducks: number;
  /** Seconds of the fight a ball last counted on it. */
  ballAt: number;
}

/** The kraken up now (not saved). */
export interface KrakenNow {
  /** Krakens met, counted, this one included (its foes' ids: `kraken-<n>-…`). */
  n: number;
  /** Seconds since it was dealt. */
  t: number;
  arms: Arm[];
  head: Head;
  /** Hits an arm takes before it is severed. */
  armOf: number;
  /** How big it is (1: against her first boat; KRAKEN.size): every length of it is so much longer. */
  size: number;
  /** It is ending: driven off (its head going under) or given up (she fled); since when (seconds of the fight). */
  ending: 'won' | 'fled' | null;
  endAt: number;
  /** Attacks made, counted. */
  attacks: number;
  /** The attack gathering or striking now, if any; the last made. */
  attack: Attack | null;
  last: Attack | null;
  /** Her aim is hidden under its ink until (seconds of the fight), and where the ink fell. */
  ink: { x: number; z: number; at: number; until: number } | null;
  /** (Fighting 23) It gave up at the line of home waters (its ending is 'fled'). */
  shore: boolean;
  /** (Fighting 23) A spear in the air: thrown when (seconds of the fight), from her bow to where, landing when; struck: driven off by it. */
  spear: { at: number; x0: number; z0: number; x1: number; z1: number; lands: number; head: boolean } | null;
  speared: boolean;
}

/** What the drawing says. */
export interface KrakenTold {
  what: 'up' | 'blow' | 'miss' | 'hit' | 'sever' | 'head' | 'won' | 'fled' | 'hide' | 'swept' | 'grab' | 'loose' | 'squeeze' | 'ink' | 'bite' | 'duck' | 'shore' | 'open' | 'safe' | 'fleet' | 'spear' | 'speared' | 'nospear';
  /** Seconds of play. */
  at: number;
  x: number;
  z: number;
  /** Which ship (her craft's key), or how many ships took the hide. */
  ship?: string;
  n?: number;
  /** Which arm (its `i`), or -1: its head. */
  part?: number;
  /** A ship of hers held is hers at the helm. */
  helm?: boolean;
}

interface KrakenBag {
  sails: number;
  met: number;
  won: number;
  /** When the last ended (seconds of play), or null: never met. */
  last: number | null;
  /** A prepared scene's: the next dealt is at its last moment ('won'), with its arms severed and its head up ('head'), or holding a ship of her fleet ('grab'). */
  prep?: 'won' | 'head' | 'grab' | 'shore' | 'half';
  /** (Fighting 23) Seconds of play her fleet first grew strong enough to draw a kraken (null: not yet). */
  since: number | null;
  /** (Fighting 23) She was told bigger fleets draw krakens; she was told of the spear (a kraken rose with none aboard). */
  warned: boolean;
  spearTold: boolean;
}

export interface Kraken {
  /** The kraken up now, or null. */
  readonly now: Readonly<KrakenNow> | null;
  /** Driven off, counted (0: the next is the first: the hand shows, the hide is given). */
  readonly won: number;
  readonly met: number;
  /** Seconds of play when the last ended, or null. */
  readonly last: number | null;
  /** What happened in the last KRAKEN.kept seconds. */
  readonly told: readonly KrakenTold[];
  /** Her aim is under its ink now. */
  readonly inked: boolean;
  /** Whether it would be dealt to her as she is (the deck's word, for the scenes and the tests). */
  may(her: Readonly<Her>): boolean;
  /** A prepared scene: the next kraken dealt is at its last moment (its last arm going under, its hoard afloat). */
  prepareWon(): void;
  /** A prepared scene: the next kraken dealt has its arms severed already, its head rearing up out of the sea. */
  prepareHead(): void;
  /** A prepared scene: the next kraken dealt has its arms up, one holding a ship of her fleet (else hers). */
  prepareGrab(): void;
  /** (Fighting 24) A prepared scene: the next kraken dealt is half fought (two arms severed, a third hurt). */
  prepareHalf(): void;
  /** (Fighting 23) A prepared scene: the next kraken dealt rises ahead of her bow just past the line of home waters (she lies inside it), and gives up. */
  prepareShore(): void;
  /** (Fighting 23) Her fleet's strength now (./fair.ts). */
  readonly strength: number;
  /** (Fighting 23) Seconds of play between krakens for her fleet as it is, in calm water (Infinity: none come). */
  readonly rest: number;
  /** (Fighting 23) (x, z) lies in home waters for her as the deck last told her (none told: false). */
  safe(x: number, z: number): boolean;
  /** (Fighting 23) Kraken spears aboard the ship she has at the helm. */
  readonly spears: number;
  /** (Fighting 23) She may throw a spear now: a kraken is up and fighting, none in the air, one aboard, at the helm. */
  readonly canSpear: boolean;
  /** (Fighting 23) Throws one: false if she may not (`canSpear`). */
  throwSpear(): boolean;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const ARMED_KINDS = SHIP_WAR.guns as Record<string, number>;
const TAU = Math.PI * 2;
/** An angle brought within −π to π. */
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);

/** The arm's ids, and the head's, as foes. */
export const armId = (n: number, i: number): string => `kraken-${n}-arm-${i}`;
export const headId = (n: number): string => `kraken-${n}-head`;

/** An arm may be fired at: risen out of the water and not severed. */
export const armStands = (a: Arm): boolean =>
  (a.phase === 'rise' && a.pt >= KRAKEN.rise * 0.4) ||
  a.phase === 'up' || a.phase === 'rear' || a.phase === 'slam' || a.phase === 'lie' || a.phase === 'lift' ||
  a.phase === 'coil' || a.phase === 'sweep' || a.phase === 'reach' || a.phase === 'lash' || a.phase === 'hold';

/** Its head may be fired at: up out of the water (not under, not going under from a hit, not driven off). */
export const headUp = (h: Head): boolean =>
  h.phase === 'lurk' || h.phase === 'spit' || h.phase === 'gather' || h.phase === 'lunge' || h.phase === 'after' || h.phase === 'up' ||
  (h.phase === 'rise' && h.pt >= KRAKEN.headRise * 0.35) ||
  (h.phase === 'surface' && h.pt >= KRAKEN.surface * 0.5) ||
  (h.phase === 'dive' && h.pt < KRAKEN.roamDive * 0.5) ||
  (h.phase === 'duck' && h.pt < 0.3);

/** Its length lying on the water from its foot to a point `d` away (columns). */
const spanTo = (d: number, z: number): number => Math.min(6.4 * z, d + 1.4 * z);

/**
 * An arm's footprint on the water now: from its foot along `dir` (radians, as `yaw`) for `long` columns. What a ball
 * must fall on to hit it; the drawing lays the arm over it.
 */
export function footOf(a: Readonly<Arm>, out: { dir: number; long: number } = { dir: 0, long: 0 }, z = 1): { dir: number; long: number } {
  out.dir = a.yaw;
  out.long = KRAKEN.stand * z;
  switch (a.phase) {
    case 'rear':
      out.long = KRAKEN.reared * z;
      break;
    case 'slam':
    case 'lie':
    case 'lift':
      if (a.aim) {
        out.dir = Math.atan2(a.aim.x - a.x, a.aim.z - a.z);
        const span = spanTo(Math.hypot(a.aim.x - a.x, a.aim.z - a.z), z);
        out.long = a.phase === 'lift' ? KRAKEN.stand * z + (span - KRAKEN.stand * z) * Math.max(0, 1 - a.pt / KRAKEN.lift) : span;
      }
      break;
    case 'coil':
      if (a.sweep) [out.dir, out.long] = [a.sweep.from, KRAKEN.sweepReach * z * 0.6];
      break;
    case 'sweep':
      if (a.sweep) [out.dir, out.long] = [a.sweep.at, KRAKEN.sweepReach * z];
      break;
    case 'reach':
    case 'lash':
      if (a.aim) {
        out.dir = Math.atan2(a.aim.x - a.x, a.aim.z - a.z);
        out.long = Math.max(KRAKEN.stand * z, Math.hypot(a.aim.x - a.x, a.aim.z - a.z) * (a.phase === 'reach' ? 0.6 : 1));
      }
      break;
    case 'hold':
      if (a.holds) [out.dir, out.long] = [a.holds.ang, Math.max(1, a.holds.r)];
      break;
    default:
      break;
  }
  return out;
}

export default defineRules<KrakenBag, Kraken>({
  name: 'kraken',
  read(saved) {
    const o = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
    const whole = (v: unknown): number => Math.max(0, Math.floor(num(v, 0)));
    return {
      sails: whole(o.sails),
      met: whole(o.met),
      won: whole(o.won),
      last: typeof o.last === 'number' && Number.isFinite(o.last) ? o.last : null,
      ...(o.prep === 'won' || o.prep === 'head' || o.prep === 'grab' || o.prep === 'shore' || o.prep === 'half' ? { prep: o.prep } : {}),
      since: typeof o.since === 'number' && Number.isFinite(o.since) ? o.since : null,
      warned: o.warned === true,
      spearTold: o.spearTold === true,
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let now: KrakenNow | null = null;
    let told: KrakenTold[] = [];
    let helm = false;
    /** Her last place, her way as seen (columns a second, smoothed), and the set the kraken last gave her. */
    const was = { x: 0, z: 0, seen: false };
    const way = { x: 0, z: 0 };
    const set = { x: 0, z: 0 };
    const lastSet = { x: 0, z: 0 };
    const NO_SET = { x: 0, z: 0 };
    /** Seconds of the fight the next attack falls due. */
    let nextBlow = Infinity;
    /** The ships of hers that fought it (their crafts, by key). */
    const fought = new Map<string, { craft: FoeCraft; key: string }>();
    const foot = { dir: 0, long: 0 };
    /** Her as the deck last told her (the hide is given to the ships round her then; home waters are hers). */
    let herNow: Readonly<Her> | null = null;
    /** (Fighting 23) This sail: she was out of home waters last step (null: not at the helm), and told "Open sea" and "Safe waters". */
    let wasSafe: boolean | null = null;
    const sail = { open: false, safe: false };
    const yards: { x: number; z: number }[] = [];
    /** (Fighting 23) Home waters for her as she is told (./fair.ts): her home harbour, her shipyards' water. */
    const safe = (x: number, z: number, her: Readonly<Her> | null = herNow): boolean => {
      if (!her) return false;
      yards.length = 0;
      for (const y of [...ctx.yardList, ...ctx.boatyards]) yards.push({ x: keyX(y.at) + 0.5, z: keyZ(y.at) + 0.5 });
      return safeWater(x, z, her.home, her.bay, yards);
    };
    /** (Fighting 23) Her fleet's strength now. */
    const strengthNow = (): number => fleetStrength(shipsOwned(s));

    const tell = (what: KrakenTold['what'], x: number, z: number, more: Partial<KrakenTold> = {}): void => {
      told.push({ what, at: s.played, x, z, ...more });
      if (told.length && told[0]!.at < s.played - KRAKEN.kept) told = told.filter((t) => t.at >= s.played - KRAKEN.kept);
    };
    const sea = (): ((x: number, z: number) => boolean) | null => craftSea(ctx.isWater, ctx.world);
    /** Open water at (x, z) and `r` columns round (sampled), out of home waters (it never comes in). */
    const wet = (x: number, z: number, r = 1): boolean => {
      if (safe(x, z)) return false;
      const w = sea();
      if (!w) return !ctx.isWater; // (no sea told: tests' open water)
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (!w(Math.floor(x) + dx, Math.floor(z) + dz)) return false;
      return true;
    };
    /** Her craft at the helm (with its shipyard id, as the gun's act tells it). */
    const herCraft = (her: Readonly<Her>): FoeCraft => atHelmOf(ctx)?.craft ?? { kind: her.kind, ship: null };
    /** Guns a ship of hers fires at a click or a reload (her first boat's long gun one). */
    const gunsOn = (c: FoeCraft): number => {
      const base = ARMED_KINDS[c.kind] ?? (c.kind === 'first' ? 1 : 0);
      const key = craftUpKey(c);
      const all = key === null ? base : gunsWith(base, levelsOf(s.sea?.up, key));
      return Math.max(c.kind === 'first' ? 1 : 0, all > 1 ? Math.ceil(all / 2) : all);
    };
    /** She has a gun aboard the ship she sails. */
    const armed = (her: Readonly<Her>): boolean => {
      const g = s.content.gun as { fitted?: boolean; fits?: Record<string, unknown> } | undefined;
      const craft = herCraft(her);
      const key = craftKey(craft);
      const fits = g && typeof g === 'object' && g.fits && typeof g.fits === 'object' ? g.fits[key] : null;
      if (Array.isArray(fits) && fits.length > 0) return true;
      if (her.kind === 'first') return !!g && g.fitted === true;
      if (her.kind === 'dinghy' || her.kind === 'skiff') return levelsOf(s.sea?.up, craftUpKey(craft)).guns > 0;
      return (ARMED_KINDS[her.kind] ?? 0) > 0;
    };
    type Ship = { craft: FoeCraft; key: string; x: number; z: number; heading: number; helm: boolean };
    /** Her ships an attack may fall on: hers at the helm (always, as the deck tells her), and her fleet's afloat and not going down. */
    const ships = (her: Readonly<Her>): Ship[] => {
      const mine = herCraft(her);
      const out: Ship[] = [{ craft: mine, key: craftKey(mine), x: her.x, z: her.z, heading: her.heading, helm: true }];
      for (const o of shipsSeen(ctx)) if (o.key !== out[0]!.key && !goneOf(ctx, o.craft)) out.push({ craft: o.craft, key: o.key, x: o.x, z: o.z, heading: o.heading, helm: false });
      return out;
    };

    /** Where its arms and head may lie round her now (null: not water enough). `count`: arms wanted. */
    const layOut = (her: Readonly<Her>, count: number, k: number, z = sizeFor(her)): { head: { x: number; z: number }; arms: { x: number; z: number }[] } | null => {
      const [fx, fz] = directionOf(her.heading);
      let head: { x: number; z: number } | null = null;
      for (const [a, sd] of [[1, 0], [0.85, 0.5], [0.85, -0.5], [0.5, 0.85], [0.5, -0.85], [0, 1], [0, -1], [-0.7, 0.7], [-0.7, -0.7], [-1, 0]] as const) {
        const x = her.x + (fx * a - fz * sd) * KRAKEN.headOff * z, hz = her.z + (fz * a + fx * sd) * KRAKEN.headOff * z;
        if (wet(x, hz, 2)) {
          head = { x, z: hz };
          break;
        }
      }
      if (!head) return null;
      const arms: { x: number; z: number }[] = [];
      // (Over her bow and her beams, not astern: where she looks from her helm. Further tries anywhere.)
      const a0 = Math.atan2(fz, fx), arc = (Math.PI * 4) / 3;
      for (let i = 0; i < count; i++) {
        for (let j = 0; j < KRAKEN.tries; j++) {
          const a = j >= 3 ? rand(seed, 'kraken', k, i, j, 'aa') * Math.PI * 2 : a0 - arc / 2 + (arc * (i + 0.5 + (j === 0 ? (rand(seed, 'kraken', k, i, 'j') - 0.5) * 0.5 : (j - 1.5) * 0.4))) / count;
          const r = (KRAKEN.ring[0] + rand(seed, 'kraken', k, i, j, 'r') * (KRAKEN.ring[1] - KRAKEN.ring[0])) * z;
          const x = her.x + Math.cos(a) * r, az = her.z + Math.sin(a) * r;
          if (!wet(x, az, 1)) continue;
          if (Math.hypot(x - head.x, az - head.z) < KRAKEN.clear * z) continue;
          if (arms.some((p) => Math.hypot(p.x - x, p.z - az) < KRAKEN.apart * z)) continue;
          arms.push({ x, z: az });
          break;
        }
      }
      return arms.length >= 3 ? { head, arms } : null;
    };
    /** (A prepared scene, 'shore') Its arms and head laid round the first open water ahead of her bow past home waters. */
    const shoreLay = (her: Readonly<Her>): ReturnType<typeof layOut> => {
      const [fx, fz] = directionOf(her.heading);
      for (let d = 4; d < 40; d++) {
        const x = her.x + fx * d, z = her.z + fz * d;
        if (safe(x, z, her)) continue;
        const at = { ...her, x: x + fx * KRAKEN.ring[1] * sizeFor(her), z: z + fz * KRAKEN.ring[1] * sizeFor(her) };
        const l = layOut(at, armsFor(her), bag.met + 1);
        if (l) return l;
      }
      return null;
    };
    /** Its size against the ship she sails. */
    const sizeFor = (her: Readonly<Her>): number => KRAKEN.size[her.kind] ?? 1;
    const armsFor = (her: Readonly<Her>): number => Math.min(KRAKEN.most, KRAKEN.arms + Math.max(0, ships(her).length - 1));
    /** Its health against her ships as they are: its head's and an arm's. */
    const healthOf = (all: readonly Ship[]): { head: number; arm: number } => {
      let guns = 0;
      for (const o of all) guns += gunsOn(o.craft);
      const more = Math.max(0, guns - 1);
      return { head: Math.min(KRAKEN.headMost, Math.round(KRAKEN.head + KRAKEN.headBy * more)), arm: Math.min(KRAKEN.armMost, KRAKEN.arm + Math.floor(more / KRAKEN.armBy)) };
    };
    /** Seconds between its attacks against this many ships. */
    const everyFor = (n: number): number => Math.max(KRAKEN.fastest, KRAKEN.every / (1 + KRAKEN.quicker * Math.max(0, n - 1)));

    /** (Sea 30) How wild the sea is where she is: the deep, rough water, a storm (or none). */
    const wildOf = (her: Readonly<Her>): Wild => {
      const w = seaWildAt(ctx, her.x, her.z);
      if (w.storm > 0.5) return 'storm';
      if (w.rough > 0.4) return 'rough';
      return Math.hypot(her.x - her.home.x, her.z - her.home.z) >= KRAKEN.deep ? 'deep' : null;
    };
    const may = (her: Readonly<Her>, prepared = false): boolean => {
      if (bag.sails < KRAKEN.sails || her.kind === 'dinghy') return false;
      // (Fighting 23) Never in home waters; only against a fleet strong enough, its rest passed since the last one
      // (or since her fleet first grew so strong). (A prepared scene's is asked only where, not when.)
      if (safe(her.x, her.z, her)) return false;
      if (prepared) return armed(her) && layOut(her, armsFor(her), bag.met + 1) !== null;
      const rest = restFor(strengthNow(), wildOf(her));
      if (!Number.isFinite(rest)) return false;
      const from = bag.last ?? bag.since;
      if (from !== null && s.played - from < rest) return false;
      if (!armed(her)) return false;
      return layOut(her, armsFor(her), bag.met + 1) !== null;
    };

    const setArm = (a: Arm, phase: ArmPhase): void => {
      a.phase = phase;
      a.pt = 0;
      if (phase !== 'rear' && phase !== 'slam' && phase !== 'lie' && phase !== 'lift' && phase !== 'reach' && phase !== 'lash' && phase !== 'hold') a.aim = null;
      if (phase !== 'coil' && phase !== 'sweep') a.sweep = null;
      if (phase !== 'hold' && a.holds) {
        gripShip(ctx, a.holds.key, null);
        a.holds = null;
      }
    };
    const setHead = (h: Head, phase: HeadPhase): void => {
      h.phase = phase;
      h.pt = 0;
      if (phase !== 'gather' && phase !== 'lunge' && phase !== 'after') h.lane = null;
    };
    const busy = (k: KrakenNow): boolean => {
      for (const a of k.arms) if (a.phase === 'rear' || a.phase === 'slam' || a.phase === 'coil' || a.phase === 'sweep' || a.phase === 'reach' || a.phase === 'lash') return true;
      const h = k.head.phase;
      return h === 'spit' || h === 'gather' || h === 'lunge';
    };

    /** It is driven off: its hoard floats where its head went down, and the first time, the hide. */
    const won = (her: Readonly<Her>): void => {
      const k = now!;
      const first = bag.won === 0;
      bag.won++;
      k.ending = 'won';
      k.endAt = k.t;
      k.attack = null;
      for (const a of k.arms) if (a.phase !== 'gone' && a.phase !== 'beaten' && a.phase !== 'wait' && a.phase !== 'under') setArm(a, 'dive');
      for (const a of k.arms) if (a.phase === 'wait' || a.phase === 'under') setArm(a, 'gone');
      const hoard = first ? KRAKEN.firstHoard : KRAKEN.hoard;
      for (let i = 0; i < hoard.pieces; i++) {
        const a = rand(seed, 'kraken', k.n, i, 'hoard') * Math.PI * 2 + (i * Math.PI * 2) / hoard.pieces;
        let x = k.head.x + Math.cos(a) * KRAKEN.spread * (i === 0 ? 0.3 : 1), z = k.head.z + Math.sin(a) * KRAKEN.spread * (i === 0 ? 0.3 : 1);
        if (!wet(x, z, 0)) [x, z] = [k.head.x, k.head.z];
        leaveWreck(ctx, x, z, { gold: hoard.gold, blocks: hoard.blocks });
      }
      tell('won', k.head.x, k.head.z);
      if (first) {
        // (The kraken's hide: every ship of hers that fought takes a level of Hull, free, to the top at most.)
        const mine = herCraft(her);
        fought.set(craftKey(mine), { craft: mine, key: craftKey(mine) });
        let n = 0;
        const up = s.sea?.up;
        if (up) {
          for (const c of fought.values()) {
            const key = craftUpKey(c.craft);
            if (key === null) continue;
            const l = levelsOf(up, key);
            if (l.hull >= UPGRADE_TOP) continue;
            up[key] = { ...l, hull: Math.min(UPGRADE_TOP, l.hull + KRAKEN.hull) };
            n++;
          }
        }
        tell('hide', k.head.x, k.head.z, { n });
      }
      ctx.emit('changed', null);
    };
    const end = (): void => {
      now = null;
      bag.last = s.played;
      nextBlow = Infinity;
      fought.clear();
      letGoAll(ctx);
      set.x = set.z = 0;
    };

    /** A new spot for an arm round where she will be (spread from the others), or null. */
    const spotNear = (k: KrakenNow, a: Arm, her: Readonly<Her>, ahead: number): { x: number; z: number } | null => {
      let px = her.x + way.x * ahead, pz = her.z + way.z * ahead;
      // (Tethered to its head: round the nearest point to her it may reach.)
      const off = Math.hypot(px - k.head.x, pz - k.head.z), most = (KRAKEN.tether - KRAKEN.ring[1]) * k.size;
      if (off > most) [px, pz] = [k.head.x + ((px - k.head.x) * most) / off, k.head.z + ((pz - k.head.z) * most) / off];
      let best: { x: number; z: number; d: number } | null = null;
      for (let j = 0; j < 12; j++) {
        const ang = rand(seed, 'kraken', k.n, a.i, Math.floor(k.t * 10), j, 'spot') * Math.PI * 2;
        const r = (KRAKEN.ring[0] + rand(seed, 'kraken', k.n, a.i, Math.floor(k.t * 10), j, 'spot-r') * (KRAKEN.ring[1] - KRAKEN.ring[0])) * k.size;
        const x = px + Math.cos(ang) * r, z = pz + Math.sin(ang) * r;
        if (!wet(x, z, 1)) continue;
        let d = Math.hypot(x - k.head.x, z - k.head.z) - KRAKEN.clear * k.size;
        for (const o of k.arms) if (o !== a && o.phase !== 'gone' && o.phase !== 'under' && o.phase !== 'beaten') d = Math.min(d, Math.hypot(x - o.x, z - o.z) - KRAKEN.apart * k.size);
        if (!best || d > best.d) best = { x, z, d };
      }
      return best && best.d > -1 ? best : null;
    };
    /** A spot for its head on the far side of her from where it is (or `side` of her), `headOff` off, on open water. */
    const headSpot = (k: KrakenNow, her: Readonly<Her>, salt: number): { x: number; z: number } | null => {
      const from = Math.atan2(k.head.x - her.x, k.head.z - her.z);
      for (let j = 0; j < 10; j++) {
        const a = from + Math.PI * (0.55 + 0.9 * rand(seed, 'kraken', k.n, salt, j, 'head')) * (j % 2 ? 1 : -1);
        const x = her.x + Math.sin(a) * KRAKEN.headOff * k.size, z = her.z + Math.cos(a) * KRAKEN.headOff * k.size;
        if (wet(x, z, 2) && Math.hypot(x - k.head.x, z - k.head.z) <= (KRAKEN.tether + KRAKEN.headOff) * k.size) return { x, z };
      }
      return null;
    };

    /** The arm in phase `up` nearest (x, z) within `most` columns of its foot, or null. */
    const armNear = (k: KrakenNow, x: number, z: number, most: number, least = 0): Arm | null => {
      let best: Arm | null = null, bd = Infinity;
      for (const a of k.arms) {
        if (a.phase !== 'up') continue;
        const e = Math.hypot(a.x - x, a.z - z);
        if (e <= most && e >= least && e < bd) [best, bd] = [a, e];
      }
      return best;
    };
    const holding = (k: KrakenNow): boolean => k.arms.some((a) => a.phase === 'hold' || a.phase === 'reach' || a.phase === 'lash');

    /**
     * One attack, on the ship whose turn it is (two at each, hers at the helm first: Fighting 17), of the kind whose
     * turn it is: the first five in a set order (each seen once), then by the seed, never the same twice running.
     * False: nothing can be made now (tried again soon).
     */
    const attack = (k: KrakenNow, every: readonly Ship[]): boolean => {
      // (A ship held is squeezed, and nothing else falls on her: she cannot get out from under it.)
      const all = every.filter((o) => !k.arms.some((a) => a.holds?.key === o.key));
      if (!all.length) return false;
      const turn = all[Math.floor(k.attacks / 2) % all.length]!;
      const ORDER: readonly Attack[] = ['slam', 'sweep', 'ink', 'grab', 'lunge'];
      const h = k.head;
      const can = (w: Attack, o: Ship): boolean => {
        switch (w) {
          case 'slam':
            return !!armNear(k, o.x, o.z, KRAKEN.reach * k.size);
          case 'sweep':
            return !!armNear(k, o.x, o.z, KRAKEN.sweepReach * k.size - 0.9, 1.2);
          case 'grab':
            return !holding(k) && !!armNear(k, o.x, o.z, KRAKEN.reach * k.size);
          case 'ink':
            return o.helm && (h.phase === 'lurk' || h.phase === 'up') && Math.hypot(h.x - o.x, h.z - o.z) <= KRAKEN.inkReach && !(k.ink && k.t < k.ink.until + 4);
          case 'lunge':
            return h.phase === 'lurk' && Math.hypot(h.x - o.x, h.z - o.z) <= KRAKEN.lungeReach * k.size && Math.hypot(h.x - o.x, h.z - o.z) >= 3;
        }
      };
      let pick: Attack | null = null, on: Ship = turn;
      const first = k.attacks < ORDER.length ? ORDER[k.attacks]! : null;
      const start = first ? ORDER.indexOf(first) : Math.floor(rand(seed, 'kraken', k.n, k.attacks, 'kind') * ORDER.length);
      for (let j = 0; j < ORDER.length && !pick; j++) {
        const w = ORDER[(start + j) % ORDER.length]!;
        if (!first && w === k.last) continue;
        if (can(w, turn)) [pick, on] = [w, turn];
        else if (can(w, all[0]!)) [pick, on] = [w, all[0]!];
      }
      if (!pick) return false;
      const warning = k.attacks === 0;
      k.attacks++;
      k.attack = k.last = pick;
      switch (pick) {
        case 'slam': {
          const a = armNear(k, on.x, on.z, KRAKEN.reach * k.size)!;
          setArm(a, 'rear');
          // (The first attack of all falls short of her toward its arm: the sea leaps beside her.)
          const ux = a.x - on.x, uz = a.z - on.z, ul = Math.hypot(ux, uz) || 1;
          a.aim = warning ? { x: on.x + (ux / ul) * Math.min(KRAKEN.near, ul * 0.6), z: on.z + (uz / ul) * Math.min(KRAKEN.near, ul * 0.6), short: true } : { x: on.x, z: on.z };
          break;
        }
        case 'sweep': {
          const a = armNear(k, on.x, on.z, KRAKEN.sweepReach * k.size - 0.9, 1.2)!;
          setArm(a, 'coil');
          const at = Math.atan2(on.x - a.x, on.z - a.z);
          const side = rand(seed, 'kraken', k.n, k.attacks, 'side') < 0.5 ? -1 : 1;
          // (It comes from one side and sweeps past her: from well before her bearing to a little past it.)
          a.sweep = { from: at - side * KRAKEN.arc * 0.62, to: at + side * KRAKEN.arc * 0.38, at: at - side * KRAKEN.arc * 0.62, hit: [] };
          break;
        }
        case 'grab': {
          const a = armNear(k, on.x, on.z, KRAKEN.reach * k.size)!;
          setArm(a, 'reach');
          a.aim = { x: on.x, z: on.z };
          break;
        }
        case 'ink':
          setHead(h, 'spit');
          break;
        case 'lunge': {
          setHead(h, 'gather');
          const d = Math.hypot(on.x - h.x, on.z - h.z) || 1;
          // (To just short of where the ship lies: it bites where she was as it gathered.)
          const go = Math.max(0, d - 0.6);
          h.lane = { x0: h.x, z0: h.z, x1: h.x + ((on.x - h.x) / d) * go, z1: h.z + ((on.z - h.z) / d) * go, hit: [] };
          break;
        }
      }
      return true;
    };

    /** A slam comes down: every ship of hers whose middle lies within KRAKEN.blow of the spot takes a hit (a warning, none). */
    const land = (a: Arm, all: readonly Ship[]): void => {
      const p = a.aim!;
      let hit = false;
      for (const o of all) {
        if (p.short || Math.hypot(o.x - p.x, o.z - p.z) > KRAKEN.blow) continue;
        hit = true;
        fought.set(o.key, o);
        hurtShip(ctx, o.craft, 1);
        tell('blow', p.x, p.z, { ship: o.key, part: a.i });
      }
      if (!hit) tell('miss', p.x, p.z, { part: a.i });
    };
    /** A lash: the ship nearest the spot within KRAKEN.grabR is held. */
    const lash = (k: KrakenNow, a: Arm, all: readonly Ship[]): boolean => {
      const p = a.aim!;
      let best: Ship | null = null, bd: number = KRAKEN.grabR;
      for (const o of all) {
        const d = Math.hypot(o.x - p.x, o.z - p.z);
        if (d <= bd) [best, bd] = [o, d];
      }
      if (!best) return false;
      fought.set(best.key, best);
      const r = Math.max(1.6, Math.hypot(best.x - a.x, best.z - a.z));
      a.holds = { key: best.key, craft: best.craft, r, ang: Math.atan2(best.x - a.x, best.z - a.z), next: k.t + KRAKEN.firstSqueeze, helm: best.helm, heading: best.heading };
      tell('grab', best.x, best.z, { ship: best.key, part: a.i, helm: best.helm });
      return true;
    };

    const step = (dt: number, her: Readonly<Her>): boolean => {
      const k = now;
      if (!k) return false;
      k.t += dt;
      // Her way as seen, from where she was (smoothed over about a quarter of a second).
      if (was.seen && dt > 0) {
        const vx = (her.x - was.x) / dt, vz = (her.z - was.z) / dt;
        const f = Math.min(1, dt / 0.25);
        if (Math.hypot(vx, vz) < 20) [way.x, way.z] = [way.x + (vx - way.x) * f, way.z + (vz - way.z) * f];
      }
      [was.x, was.z, was.seen] = [her.x, her.z, true];
      const all = ships(her);
      for (const o of all) if (!fought.has(o.key) && k.arms.some((a) => a.phase !== 'gone' && Math.hypot(a.x - o.x, a.z - o.z) < KRAKEN.reach * k.size + 4)) fought.set(o.key, o);
      const h = k.head;
      h.pt += dt;
      for (const a of k.arms) a.pt += dt;
      set.x = set.z = 0;
      // (Fighting 23) The first time one is up and she has no spear aboard, she is told of the spear. (Asked as it is
      // said, not as it rises: on the helm's first frame which ship she steers is not told yet, and counted none.)
      if (!bag.spearTold && !k.ending && k.t >= KRAKEN.tellSpear && spearsNow(her) === 0) {
        bag.spearTold = true;
        tell('nospear', her.x, her.z);
      }

      // ── the end: given up, or driven off ──
      if (k.ending === 'fled') {
        for (const a of k.arms) if (a.phase === 'dive' && a.pt >= KRAKEN.dive) setArm(a, 'gone');
        if (h.phase === 'away') {
          // (Fighting 23) At the line of home waters its head turns away from her, then goes under.
          const want = Math.atan2(h.x - her.x, h.z - her.z), d = wrap(want - h.yaw), most = dt * 2.6;
          h.yaw = wrap(h.yaw + Math.max(-most, Math.min(most, d)));
          if (h.pt >= KRAKEN.turn) setHead(h, 'dive');
        }
        if (h.phase === 'dive' && h.pt >= KRAKEN.dive) setHead(h, 'gone');
        if (k.t - k.endAt >= KRAKEN.fled && k.arms.every((a) => a.phase === 'gone') && (h.phase === 'gone' || h.phase === 'under')) {
          end();
          return false;
        }
        return true;
      }
      if (k.ending === 'won') {
        // (A spear's end is sooner: KRAKEN.spear.end of the time.)
        const e = k.speared ? KRAKEN.spear.end : 1;
        for (const a of k.arms) if ((a.phase === 'dive' && a.pt >= KRAKEN.dive * e) || (a.phase === 'beaten' && a.pt >= KRAKEN.beaten * e)) setArm(a, 'gone');
        if (h.phase === 'sink' && h.pt >= KRAKEN.headSink * e) setHead(h, 'gone');
        if (h.phase === 'gone' && k.arms.every((a) => a.phase === 'gone')) {
          end();
          return false;
        }
        return true;
      }
      // (Fighting 23) A spear strikes: it is driven off at once.
      if (k.spear && k.t >= k.spear.lands) {
        const sp = k.spear;
        k.spear = null;
        k.speared = true;
        tell('speared', sp.x1, sp.z1, { part: -1 });
        h.taken = h.of;
        h.hitAt = k.t;
        setHead(h, 'sink');
        won(her);
        return true;
      }
      // (Fighting 23) She is in home waters: it gives up at the line, its arms sinking, its head turning away (once it
      // has risen: it never rises there, but she may slip in while the water still churns).
      if (safe(her.x, her.z, her) && !k.arms.some((a) => a.phase === 'wait' || a.phase === 'rise')) {
        k.ending = 'fled';
        k.endAt = k.t;
        k.attack = null;
        k.shore = true;
        k.spear = null;
        for (const a of k.arms) if (a.phase !== 'gone' && a.phase !== 'under') setArm(a, a.phase === 'beaten' ? 'gone' : 'dive');
        for (const a of k.arms) if (a.phase === 'under' || a.phase === 'wait') setArm(a, 'gone');
        const up = h.phase !== 'under' && h.phase !== 'dive' && h.phase !== 'duck' && h.phase !== 'gone';
        setHead(h, up ? 'away' : 'gone');
        tell('shore', h.x, h.z);
        return true;
      }
      if (Math.hypot(her.x - h.x, her.z - h.z) > KRAKEN.flee * k.size) {
        k.ending = 'fled';
        k.endAt = k.t;
        k.attack = null;
        for (const a of k.arms) if (a.phase !== 'gone' && a.phase !== 'under') setArm(a, a.phase === 'beaten' ? 'gone' : 'dive');
        for (const a of k.arms) if (a.phase === 'under' || a.phase === 'wait') setArm(a, 'gone');
        setHead(h, 'dive');
        tell('fled', h.x, h.z);
        return true;
      }

      // ── its arms ──
      let under = 0;
      for (const a of k.arms) if (a.phase === 'dive' || a.phase === 'under') under++;
      for (const a of k.arms) {
        // Its lean: toward her, a little to one side (so from her helm its curve is seen, never end on), turned smoothly.
        if (a.phase === 'up' || a.phase === 'rise' || a.phase === 'rear' || a.phase === 'dive') {
          const want = a.aim ? Math.atan2(a.aim.x - a.x, a.aim.z - a.z) : Math.atan2(her.x - a.x, her.z - a.z) + (a.i % 2 === 0 ? 0.75 : -0.75);
          const d = wrap(want - a.yaw), most = dt * (a.phase === 'rear' ? 3 : 1.6);
          a.yaw = wrap(a.yaw + Math.max(-most, Math.min(most, d)));
        }
        switch (a.phase) {
          case 'wait':
            if (a.pt >= 0) setArm(a, 'rise');
            break;
          case 'rise':
            if (a.pt >= KRAKEN.rise) {
              setArm(a, 'up');
              if (!Number.isFinite(nextBlow)) nextBlow = k.t + KRAKEN.first;
            }
            break;
          case 'rear':
            if (a.pt >= KRAKEN.rear) setArm(a, 'slam');
            break;
          case 'slam':
            if (a.pt >= KRAKEN.slam) {
              land(a, all);
              setArm(a, 'lie');
            }
            break;
          case 'lie':
            if (a.pt >= KRAKEN.lie) setArm(a, 'lift');
            break;
          case 'lift':
            if (a.pt >= KRAKEN.lift) setArm(a, 'up');
            break;
          case 'coil':
            if (a.pt >= KRAKEN.coil) setArm(a, 'sweep');
            break;
          case 'sweep': {
            const sw = a.sweep!;
            const was0 = sw.at;
            const e = Math.min(1, a.pt / KRAKEN.sweep);
            sw.at = sw.from + (sw.to - sw.from) * e * e * (3 - 2 * e);
            // Every ship of hers its length passes over (not yet hit by this sweep) takes a hit.
            for (const o of all) {
              if (sw.hit.includes(o.key)) continue;
              const d = Math.hypot(o.x - a.x, o.z - a.z);
              if (d > KRAKEN.sweepReach * k.size + 0.4 || d < 0.6) continue;
              // (Passed over her this step: her bearing from its foot lies between where it was and where it is.)
              const g = Math.atan2(o.x - a.x, o.z - a.z);
              const u0 = wrap(g - was0), u1 = wrap(g - sw.at);
              if (u0 >= 0 === u1 >= 0 || Math.abs(u0) + Math.abs(u1) > Math.PI) continue;
              sw.hit.push(o.key);
              fought.set(o.key, o);
              hurtShip(ctx, o.craft, 1);
              tell('blow', o.x, o.z, { ship: o.key, part: a.i });
            }
            if (a.pt >= KRAKEN.sweep) {
              tell('swept', a.x + Math.sin(sw.at) * KRAKEN.sweepReach * k.size * 0.7, a.z + Math.cos(sw.at) * KRAKEN.sweepReach * k.size * 0.7, { part: a.i, n: sw.hit.length });
              a.yaw = sw.at;
              setArm(a, 'lift');
              a.aim = { x: a.x + Math.sin(a.yaw) * 4, z: a.z + Math.cos(a.yaw) * 4 };
            }
            break;
          }
          case 'reach':
            if (a.pt >= KRAKEN.reachOut) setArm(a, 'lash');
            break;
          case 'lash':
            if (a.pt >= KRAKEN.lash) {
              if (lash(k, a, all)) setArm(a, 'hold');
              else {
                tell('miss', a.aim!.x, a.aim!.z, { part: a.i });
                setArm(a, 'lie');
              }
            }
            break;
          case 'hold': {
            const hd = a.holds!;
            const o = all.find((x) => x.key === hd.key);
            // (Gone: sunk, or out of sight: it lets go.)
            if (!o || goneOf(ctx, hd.craft)) {
              setArm(a, 'lift');
              break;
            }
            // It swings her round its foot, drawing her in a little.
            hd.r = Math.max(1.8, hd.r - dt * 0.25);
            hd.ang = wrap(hd.ang + (KRAKEN.swing / hd.r) * dt * (a.i % 2 === 0 ? 1 : -1));
            const gx = a.x + Math.sin(hd.ang) * hd.r, gz = a.z + Math.cos(hd.ang) * hd.r;
            a.aim = { x: o.x, z: o.z };
            hd.heading = o.heading;
            a.yaw = Math.atan2(o.x - a.x, o.z - a.z);
            if (hd.helm) {
              // Her ship at the helm: the deck's sideways set takes her own way off her and holds her to it.
              let sx = -(way.x - lastSet.x) + (gx - o.x) * 3, sz = -(way.z - lastSet.z) + (gz - o.z) * 3;
              const l = Math.hypot(sx, sz);
              if (l > 4) [sx, sz] = [(sx * 4) / l, (sz * 4) / l];
              [set.x, set.z] = [sx, sz];
            } else gripShip(ctx, hd.key, { x: gx, z: gz, spin: KRAKEN.spin * (a.i % 2 === 0 ? 1 : -1) });
            if (k.t >= hd.next) {
              hd.next = k.t + KRAKEN.squeeze;
              hurtShip(ctx, hd.craft, 1);
              tell('squeeze', o.x, o.z, { ship: hd.key, part: a.i, helm: hd.helm });
            }
            break;
          }
          case 'up':
            if (Math.hypot(a.x - her.x, a.z - her.z) > KRAKEN.leash * k.size && under < KRAKEN.diving) {
              setArm(a, 'dive');
              under++;
            }
            break;
          case 'dive':
            if (a.pt >= KRAKEN.dive) setArm(a, 'under');
            break;
          case 'under':
            if (a.pt >= KRAKEN.under) {
              const p = spotNear(k, a, her, KRAKEN.rise);
              if (p) {
                a.x = p.x;
                a.z = p.z;
                a.yaw = Math.atan2(her.x - a.x, her.z - a.z);
                setArm(a, 'rise');
              } else a.pt = KRAKEN.under * 0.5;
            }
            break;
          case 'beaten':
            if (a.pt >= KRAKEN.beaten) setArm(a, 'gone');
            break;
          default:
            break;
        }
      }
      lastSet.x = set.x;
      lastSet.z = set.z;

      // ── its head ──
      const standing = k.arms.some((a) => a.phase !== 'beaten' && a.phase !== 'gone');
      // It swims after her, to lie KRAKEN.headOff from her, over water only (closer, it backs off to it).
      if (h.phase === 'lurk' || h.phase === 'up' || h.phase === 'after') {
        const dx = her.x - h.x, dz = her.z - h.z, d = Math.hypot(dx, dz) || 1;
        const hurt = 1 - 0.35 * Math.min(1, h.taken / h.of);
        const pace = KRAKEN.swim * dt * hurt * (h.phase === 'up' ? 0.7 : h.phase === 'after' ? 0.25 : 1);
        const off = KRAKEN.headOff * k.size;
        const go = d > off ? Math.min(d - off, pace) : d < off - 1.5 && h.phase !== 'after' ? -Math.min(off - 1.5 - d, pace * 0.6) : 0;
        if (go !== 0 && wet(h.x + (dx / d) * go, h.z + (dz / d) * go, 2)) {
          h.x += (dx / d) * go;
          h.z += (dz / d) * go;
        }
      }
      if (h.phase !== 'under' && h.phase !== 'dive' && h.phase !== 'gone') {
        const want = Math.atan2(her.x - h.x, her.z - h.z), d = wrap(want - h.yaw), most = dt * (h.phase === 'gather' ? 2.4 : 1.1);
        if (h.phase !== 'lunge') h.yaw = wrap(h.yaw + Math.max(-most, Math.min(most, d)));
      }
      switch (h.phase) {
        case 'lurk':
          if (!standing) {
            setHead(h, 'rise');
            tell('head', h.x, h.z);
          } else if (k.t - h.roamed >= KRAKEN.roam && !busy(k)) {
            // Now and then it goes under and comes up on another side of her (its next attack waits for it).
            const p = headSpot(k, her, Math.floor(k.t));
            if (p) {
              h.next = p;
              h.roamed = k.t;
              setHead(h, 'dive');
              nextBlow = Math.max(nextBlow, k.t + KRAKEN.roamDive + KRAKEN.roamUnder + KRAKEN.surface);
            }
          }
          break;
        case 'dive':
          if (h.pt >= KRAKEN.roamDive) setHead(h, 'under');
          break;
        case 'under':
          if (h.pt >= KRAKEN.roamUnder) {
            if (h.next) [h.x, h.z] = [h.next.x, h.next.z];
            h.next = null;
            h.yaw = Math.atan2(her.x - h.x, her.z - h.z);
            setHead(h, 'surface');
          }
          break;
        case 'surface':
          if (h.pt >= KRAKEN.surface) setHead(h, standing ? 'lurk' : 'rise');
          break;
        case 'duck':
          if (h.pt >= KRAKEN.duck) {
            if (h.next) [h.x, h.z] = [h.next.x, h.next.z];
            h.next = null;
            h.yaw = Math.atan2(her.x - h.x, her.z - h.z);
            setHead(h, 'surface');
          }
          break;
        case 'spit':
          if (h.pt >= KRAKEN.spit) {
            // The ink falls over her: her aim is hidden a while.
            k.ink = { x: her.x, z: her.z, at: k.t, until: k.t + KRAKEN.inked };
            tell('ink', her.x, her.z, { part: -1 });
            k.attack = null;
            setHead(h, standing ? 'lurk' : 'up');
          }
          break;
        case 'gather':
          if (h.pt >= KRAKEN.gather) setHead(h, 'lunge');
          break;
        case 'lunge': {
          const l = h.lane!;
          const e = Math.min(1, h.pt / KRAKEN.lunge);
          const nx = l.x0 + (l.x1 - l.x0) * e, nz = l.z0 + (l.z1 - l.z0) * e;
          if (wet(nx, nz, 1)) [h.x, h.z] = [nx, nz];
          // Every ship of hers its jaws pass within KRAKEN.lane of is bitten (once a lunge).
          for (const o of all) {
            if (l.hit.includes(o.key) || Math.hypot(o.x - h.x, o.z - h.z) > KRAKEN.lane * k.size + 0.4) continue;
            l.hit.push(o.key);
            fought.set(o.key, o);
            hurtShip(ctx, o.craft, KRAKEN.bite);
            tell('bite', o.x, o.z, { ship: o.key, part: -1 });
          }
          if (h.pt >= KRAKEN.lunge) {
            if (!l.hit.length) tell('miss', h.x, h.z, { part: -1 });
            k.attack = null;
            setHead(h, 'after');
          }
          break;
        }
        case 'after':
          if (h.pt >= KRAKEN.after) setHead(h, standing ? 'lurk' : 'up');
          break;
        case 'rise':
          if (h.pt >= KRAKEN.headRise) setHead(h, 'up');
          break;
        default:
          break;
      }

      // ── an attack, now and then (none while her ship at the helm goes down) ──
      if (k.attack && !busy(k)) k.attack = null;
      const down = goneOf(ctx, herCraft(her));
      if (!down && k.t >= nextBlow && !busy(k)) nextBlow = k.t + (attack(k, all) ? everyFor(all.length) : 0.5);
      return true;
    };

    /** Its head takes `n` hits (a ball, or an arm severed): it recoils and ducks under, or at its last is driven off. */
    const hurtHead = (k: KrakenNow, n: number, ball: boolean): void => {
      const h = k.head;
      h.taken = Math.min(h.of, h.taken + n);
      h.hitAt = k.t;
      tell('hit', h.x, h.z, { part: -1 });
      if (h.taken >= h.of) {
        setHead(h, 'sink');
        won(herNow!);
        return;
      }
      // A ball on its head while it is out of the water among its arms: it recoils and ducks under a moment
      // (every other time coming up on another side of her). Reared up (its arms all severed) it only flinches.
      if (ball && h.phase !== 'rise' && h.phase !== 'up') {
        if (h.phase === 'spit' || h.phase === 'gather' || h.phase === 'lunge') {
          k.attack = null;
          nextBlow = Math.max(nextBlow, k.t + KRAKEN.flinch);
        }
        h.ducks++;
        h.next = h.ducks % 2 === 0 && herNow ? headSpot(k, herNow, 1000 + h.ducks) : null;
        setHead(h, 'duck');
        tell('duck', h.x, h.z, { part: -1 });
      }
    };
    /** One ball hit an arm or the head (its gun's owner told the foes: `strikeFoe`). */
    const struck = (id: string): void => {
      const k = now;
      if (!k || k.ending) return;
      if (id === headId(k.n)) {
        if (!headUp(k.head) || k.t - k.head.ballAt < KRAKEN.headGap) return;
        k.head.ballAt = k.t;
        hurtHead(k, 1, true);
        ctx.emit('changed', null);
        return;
      }
      const a = k.arms.find((x) => armId(k.n, x.i) === id);
      if (!a || !armStands(a)) return;
      a.taken++;
      a.hitAt = k.t;
      tell('hit', a.x, a.z, { part: a.i });
      if (a.taken >= k.armOf) {
        // Severed: it lets go of whatever it held and sinks; its head feels it.
        if (a.holds) tell('loose', a.x, a.z, { ship: a.holds.key, part: a.i, helm: a.holds.helm });
        const was = a.phase;
        setArm(a, 'beaten');
        a.sweep = null;
        tell('sever', a.x, a.z, { part: a.i });
        if (was === 'rear' || was === 'coil' || was === 'reach' || was === 'slam' || was === 'sweep' || was === 'lash') k.attack = null;
        hurtHead(k, KRAKEN.sever, false);
      } else if (a.phase === 'hold') {
        // Shot loose: it lets go.
        tell('loose', a.x, a.z, { ship: a.holds!.key, part: a.i, helm: a.holds!.helm });
        setArm(a, 'lift');
        a.aim = { x: a.x + Math.sin(a.yaw) * 3, z: a.z + Math.cos(a.yaw) * 3 };
      } else if (a.phase === 'rear' || a.phase === 'coil' || a.phase === 'reach') {
        // (A hit on an arm gathering a blow: it flinches and drops it.)
        setArm(a, 'up');
        k.attack = null;
        nextBlow = Math.max(nextBlow, k.t + KRAKEN.flinch);
      }
      ctx.emit('changed', null);
    };
    /** (Fighting 23) Spears aboard the ship she sails (her craft at the helm). */
    const spearsNow = (her: Readonly<Her> | null = herNow): number => (her ? spearsOn(s.content.shop, craftUpKey(herCraft(her))) : 0);
    const canSpear = (): boolean => {
      const k = now, her = herNow;
      if (!k || k.ending || k.spear || !her || !her.helm) return false;
      if (!headUp(k.head) && !k.arms.some(armStands)) return false;
      return spearsNow(her) > 0;
    };
    /** She throws a spear: from her bow to its head (where its head lies, if under). */
    const throwSpear = (): boolean => {
      if (!canSpear()) return false;
      const k = now!, her = herNow!, h = k.head;
      if (!takeSpear(s.content.shop, craftUpKey(herCraft(her)))) return false;
      const [fx, fz] = directionOf(her.heading);
      const x0 = her.x + fx * 0.9, z0 = her.z + fz * 0.9;
      const d = Math.hypot(h.x - x0, h.z - z0);
      k.spear = { at: k.t, x0, z0, x1: h.x, z1: h.z, lands: k.t + KRAKEN.spear.fly + KRAKEN.spear.per * d, head: headUp(h) };
      // (Nothing more lands on her while it flies: its next blow waits.)
      nextBlow = Math.max(nextBlow, k.spear.lands + 1);
      tell('spear', h.x, h.z, { part: -1 });
      ctx.emit('changed', null);
      return true;
    };

    ctx.claimFoes(
      'kraken',
      () => {
        const k = now;
        if (!k || k.ending) return [];
        const out: FoeClaim[] = [];
        for (const a of k.arms) {
          if (!armStands(a)) continue;
          // Its footprint on the water: from its foot, the way it lies; a ball falling on any of it hits it.
          footOf(a, foot, k.size);
          const half = foot.long / 2;
          out.push({ id: armId(k.n, a.i), x: a.x + Math.sin(foot.dir) * half, z: a.z + Math.cos(foot.dir) * half, r: KRAKEN.armR * k.size, heading: headingOf(Math.sin(foot.dir), Math.cos(foot.dir)), long: foot.long, beam: KRAKEN.armR * 2 * k.size, hits: k.armOf, taken: a.taken, afloat: true });
        }
        const h = k.head;
        if (headUp(h)) out.push({ id: headId(k.n), x: h.x, z: h.z, r: KRAKEN.headR * k.size, long: KRAKEN.headR * 2 * k.size, beam: KRAKEN.headR * 2 * k.size, hits: h.of, taken: h.taken, afloat: true });
        return out;
      },
      struck,
    );

    joinDeck(ctx, {
      name: 'kraken',
      fight: true,
      may: (_at, her, prepared) => may(her, prepared === true),
      begin(_at, her) {
        herNow = her;
        bag.met++;
        const all = ships(her);
        // (A prepared scene, 'shore': she lies just inside home waters, bow out; it rises ahead of her past the line.)
        let lay = bag.prep === 'shore' ? shoreLay(her) : null;
        lay ??= layOut(her, armsFor(her), bag.met) ?? { head: { x: her.x, z: her.z - KRAKEN.headOff }, arms: [] };
        const health = healthOf(all);
        // (Sea 30) Tougher in the deep and in wild water.
        const wild = wildOf(her);
        const tough = wild ? KRAKEN.wild[wild].tough : 1;
        health.head = Math.round(health.head * tough);
        health.arm = Math.round(health.arm * tough);
        const k: KrakenNow = {
          n: bag.met,
          t: 0,
          head: { x: lay.head.x, z: lay.head.z, phase: 'surface', pt: -KRAKEN.churn * 0.6, taken: 0, of: health.head, hitAt: -Infinity, yaw: Math.atan2(her.x - lay.head.x, her.z - lay.head.z), lane: null, next: null, roamed: 0, ducks: 0, ballAt: -Infinity },
          arms: lay.arms.map((p, i) => ({ i, x: p.x, z: p.z, phase: 'wait' as ArmPhase, pt: -(KRAKEN.churn + i * KRAKEN.stagger), taken: 0, hitAt: -Infinity, yaw: Math.atan2(her.x - p.x, her.z - p.z), aim: null, sweep: null, holds: null })),
          armOf: health.arm,
          size: sizeFor(her),
          ending: null,
          endAt: 0,
          attacks: 0,
          attack: null,
          last: null,
          ink: null,
          shore: false,
          spear: null,
          speared: false,
        };
        now = k;
        [was.x, was.z, was.seen] = [her.x, her.z, true];
        way.x = way.z = 0;
        set.x = set.z = lastSet.x = lastSet.z = 0;
        nextBlow = Infinity;
        fought.clear();
        letGoAll(ctx);
        for (const o of all) fought.set(o.key, o);
        tell('up', her.x, her.z);
        const prep = bag.prep;
        delete bag.prep;
        if (prep === 'won' || prep === 'head') {
          // (A prepared scene: every arm severed, the last just going under; its head driven off, or rearing up.)
          const last = k.arms.length - 1;
          for (const a of k.arms) {
            a.taken = k.armOf;
            a.phase = a.i === last ? 'beaten' : 'gone';
            a.pt = 0;
          }
          k.head.taken = Math.min(k.head.of - 2, k.arms.length * KRAKEN.sever);
          if (prep === 'won') {
            setHead(k.head, 'sink');
            k.head.taken = k.head.of;
            won(her);
          } else {
            setHead(k.head, 'rise');
            tell('head', k.head.x, k.head.z);
          }
        } else if (prep === 'half') {
          // (A prepared scene, Fighting 24: two arms severed, a third one hit from it.)
          k.arms.forEach((a, i) => {
            if (i < 2) [a.taken, a.phase, a.pt] = [k.armOf, 'gone', 0];
            else if (i === 2) a.taken = k.armOf - 1;
          });
          k.head.taken = 2 * KRAKEN.sever;
          hurtShip(ctx, herCraft(her), 1);
        } else if (prep === 'grab') {
          // (A prepared scene: its arms up, the one nearest a ship of her fleet holding it already: the one lying
          // furthest ahead of her bow, where she looks; else hers.)
          for (const a of k.arms) setArm(a, 'up');
          setHead(k.head, 'lurk');
          const [fx, fz] = directionOf(her.heading);
          let on = all[0]!, ahead = -Infinity;
          for (const o of all) {
            const d = (o.x - her.x) * fx + (o.z - her.z) * fz;
            if (!o.helm && d > ahead) [on, ahead] = [o, d];
          }
          let arm: Arm | null = null, bd = Infinity;
          for (const a of k.arms) {
            const d = Math.hypot(a.x - on.x, a.z - on.z);
            if (d < bd) [arm, bd] = [a, d];
          }
          if (arm) {
            arm.aim = { x: on.x, z: on.z };
            if (bd > KRAKEN.reach * k.size) {
              // (Too far for its foot where it rose: it rises beside that ship.)
              const ang = Math.atan2(arm.x - on.x, arm.z - on.z);
              [arm.x, arm.z] = [on.x + Math.sin(ang) * 3.4 * k.size, on.z + Math.cos(ang) * 3.4 * k.size];
            }
            if (lash(k, arm, [on])) {
              setArm(arm, 'hold');
              arm.holds!.next = KRAKEN.firstSqueeze + 1.5;
            }
          }
          k.attacks = 1;
          nextBlow = KRAKEN.first + 2;
        }
      },
      step(dt, her) {
        herNow = her;
        return step(dt, her);
      },
      cut() {
        if (now) end();
      },
      effect: () => (now && (set.x !== 0 || set.z !== 0) ? { set } : { set: NO_SET }),
      always(_dt, her) {
        herNow = her;
        if (her.helm && !helm) {
          bag.sails++;
          sail.open = sail.safe = false;
          wasSafe = null;
        }
        helm = her.helm;
        // (Fighting 23) Her fleet first strong enough to draw one: the first one's rest counts from now.
        const strong = Number.isFinite(restFor(strengthNow()));
        if (strong && bag.since === null) bag.since = s.played;
        if (!her.helm || her.kind === 'dinghy') {
          wasSafe = null;
          return;
        }
        // At the helm: "Open sea" as she first leaves home waters on a sail, "Safe waters" as she first comes back
        // (not as a kraken gives up at the line: that says itself); out, once ever, "Bigger fleets draw krakens".
        const inside = safe(her.x, her.z, her);
        if (wasSafe !== null && inside !== wasSafe) {
          if (!inside && !sail.open) {
            sail.open = true;
            tell('open', her.x, her.z);
          } else if (inside && !sail.safe) {
            sail.safe = true;
            // (A kraken up now gives up at the line this very step: its own line says it.)
            if (!now || now.ending) tell('safe', her.x, her.z);
          }
        }
        wasSafe = inside;
        if (!inside && strong && !bag.warned) {
          bag.warned = true;
          tell('fleet', her.x, her.z);
        }
      },
    });

    return {
      tick() {
        if (told.length && told[0]!.at < s.played - KRAKEN.kept) told = told.filter((t) => t.at >= s.played - KRAKEN.kept);
        return false;
      },
      api: {
        get now() {
          return now;
        },
        get won() {
          return bag.won;
        },
        get met() {
          return bag.met;
        },
        get last() {
          return bag.last;
        },
        get told() {
          return told;
        },
        get inked() {
          return !!now && !!now.ink && now.t < now.ink.until && !now.ending;
        },
        may,
        prepareWon() {
          bag.prep = 'won';
        },
        prepareHead() {
          bag.prep = 'head';
        },
        prepareGrab() {
          bag.prep = 'grab';
        },
        prepareHalf() {
          bag.prep = 'half';
        },
        prepareShore() {
          bag.prep = 'shore';
        },
        get strength() {
          return strengthNow();
        },
        get rest() {
          return restFor(strengthNow());
        },
        safe: (x, z) => safe(x, z),
        get spears() {
          return spearsNow();
        },
        get canSpear() {
          return canSpear();
        },
        throwSpear,
      },
    };
  },
});
