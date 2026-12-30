// The kraken (Fighting, order 14; made a real fight in order 18, and tuned to two or three minutes with a turn in 28:
// ./kraken-fight.test.ts sails and shoots it through). Pure.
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
//   - its head, at any time it is up out of the water: the most health (`healthOf`). A hit makes it recoil and duck under for
//     a moment (KRAKEN.duck), coming up again where it was or, every other time, on another side of her, always over her
//     bow or her beams, where she sees it. Its health gone, it is driven off.
//   - each arm, along its length as it lies (its claim is the arm's footprint on the water: from its foot the way it
//     leans, lies or sweeps; `footOf`). KRAKEN.arm hits sever it (more against a stronger fleet); all its arms severed take
//     KRAKEN.sever of its head's health. A hit makes it flinch and drop whatever blow it was gathering, or let go of a ship.
//   - with every arm severed its head rears up out of the sea, and stays up to be shot.
// Its attacks, one at a time, every KRAKEN.every seconds (sooner against a fleet), each read a moment before it lands (what
// lies inside its sign when it is full is struck: ./kraken.signs.ts), dodged by plain sailing, and each an opening after:
//   - slam:  an arm rears over its lane and comes down along it, its whole length (KRAKEN.long, KRAKEN.blow to each side):
//            sail out across it. It lies there KRAKEN.lie seconds, an easy shot. The first of all falls beside her.
//   - sweep: an arm coils back low and sweeps across the water round its foot, hitting every ship of hers inside its reach
//            as it passes: dodged by getting out of its reach.
//   - grab:  an arm reaches out over where a ship lies and wraps it: held, it barely moves and is swung round, and is
//            squeezed for a hit every KRAKEN.squeeze seconds until the arm is shot loose (any hit on it) or severed. A held
//            ship of her fleet is dragged under if nobody helps (its last squeeze sinks it).
//   - ink:   its head rears back and spits ink over her: her aim circle is hidden for KRAKEN.inked seconds.
//   - lunge: its head sinks low facing a ship, then surges along its lane, beak open: a ship still in the lane takes KRAKEN.bite
//            hits. Missed, it lies spent and close, KRAKEN.after seconds: every ball counts and it does not duck.
// Its turn (Fighting 28), once, about half way (KRAKEN.turnAt of its first arms severed, or of its head's health gone): all of
// it goes under, its dark swims round her, and it bursts up over her bow, roaring, with the arms it had kept under
// (KRAKEN.fresh). From then on it is angry: its attacks come sooner and read a little shorter, a slam is followed by a second led
// to where she is going, and a lunge that misses comes again.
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

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { craftKey, goneOf, leadOf, shipsSeen, type FoeCraft, type FoeClaim } from '@/empire/lights/fighting/foes';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { craftUpKey, gunsWith, levelsOf, UPGRADE_TOP } from '@/empire/lights/sea/upgrades';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import { hurtShip } from '../duel/duel.rules';
import { leaveWreck } from '../wreckage/wreckage.rules';
import { joinDeck, type Her } from '../../sea/met/deck/deck.rules';
import { gripShip, letGoAll } from './held';
import { claimDangers, type Danger } from '../mate/danger';
import { fleetStrength, restFor, safeWater, shipsOwned, type Wild } from './fair';
import { spearsOn, takeSpear } from '@/empire/lights/sea/gear';
import { keyX, keyZ } from '@/core/grid';
import { unarmed } from '../../sea/rescue/early';
import { seaWildAt } from '../../sea/hostile/rough-sea/rough-sea.rules';
import { inSight } from '@/empire/lights/shared/births';

export const KRAKEN = {
  /** Never on her first sail out: her helm taken this many times at least. */
  sails: 2,
  /** (Fighting 23: when, and where it may rise, are ./fair.ts's.) */
  /** Arms it rises with: this many with her ship alone, one more for each ship of her fleet seen, this many at most. */
  arms: 4,
  most: 6,
  /** (Fighting 28) Arms it keeps under till its turn (eight in all, at most). */
  fresh: 2,
  /** (Fighting 28) Its turn: this share of its first arms severed, or of its head's health gone; never before `turnFirst` seconds. */
  turnAt: 0.4,
  turnFirst: 4,
  /** Seconds it is under for (its shadow circling her, `turnR` columns off), then bursts up, roaring. */
  turnFor: 3.4,
  turnR: 5.2,
  burst: 2.4,
  /** Angry: its attacks come sooner and read a little shorter by these shares; its second slam comes this long after the first, aimed where she is going. */
  angry: { every: 0.72, sign: 0.85, echo: 0.95, lead: 0.75 },
  /** Arms rise this many columns from her middle (between), at least `apart` apart, and `clear` from the head. */
  ring: [3.8, 5.4] as readonly [number, number],
  apart: 2.4,
  clear: 2.6,
  /** The head lies this many columns off her bow. */
  headOff: 7.5,
  /** (Fighting 28) … and this many more for each size it is over her first boat's (its roots are wide). No arm rises nearer than `face` to the line from it to her: its face is seen. */
  headMore: 4.5,
  face: 1.7,
  /** Seconds: the water churns before the first arm; one arm after another; an arm rising. */
  churn: 1.2,
  /** (Fighting 48) Where she is looking the sea boils and darkens round her this long first, from nothing, going with her. */
  omen: 2.8,
  stagger: 0.45,
  rise: 1.5,
  /** Seconds an arm rears over its spot, comes down on it, lies there, and lifts again. */
  rear: 1.9,
  slam: 0.34,
  lie: 1.7,
  lift: 1.1,
  /** Seconds an arm coils back low before a sweep, and sweeps; radians it sweeps; columns it reaches sweeping. */
  coil: 1.8,
  sweep: 0.75,
  arc: 2.3,
  sweepReach: 6.2,
  /** Seconds an arm reaches out over a ship before it grabs, and lashes out; columns round the spot it catches a ship. */
  reachOut: 1.7,
  lash: 0.35,
  grabR: 1.35,
  /** Seconds held before the first squeeze, between squeezes; degrees a second a held ship is turned; columns a second it is swung round the arm. */
  firstSqueeze: 2.4,
  squeeze: 3.4,
  spin: 24,
  swing: 0.45,
  /** Seconds its head rears back before it spits ink; seconds her aim circle is hidden; columns it spits at most. */
  spit: 1.5,
  inked: 4.5,
  inkReach: 16,
  /** Seconds its head sinks low before a lunge, surges, and lies close after, spent (it takes balls and does not duck: her chance), or not so long if it bit; between two lunges, angry; columns: the lunge at most, its lane's half width; hits a bite does. */
  gather: 1.8,
  lunge: 0.6,
  after: 3.4,
  sated: 1.5,
  again: 0.7,
  lungeReach: 13,
  lane: 1.15,
  /** (Fighting 28) Columns its beak reaches before its head's middle. */
  jaws: 3.7,
  bite: 2,
  /** Seconds an arm takes to dive, and lies under before it rises again round her. */
  dive: 1.0,
  under: 1.6,
  /** Seconds a severed arm sinks; the head rears out (every arm severed), and sinks at the last. */
  beaten: 3.8,
  headRise: 2.0,
  headSink: 5.4,
  /** (Fighting 28) Seconds its arms take to die with it (each `stagger` after the last). */
  dying: 4.2,
  /** Seconds its head recoils from a hit and lies under; seconds it surfaces again. */
  duck: 1.8,
  surface: 0.9,
  /** Seconds between its head's roaming dives (to come up on another side of her), its dive, and under. */
  roam: 16,
  roamDive: 0.9,
  roamUnder: 1.4,
  /**
   * (Fighting 28) Hits: an arm's, its head's against her lone first boat; each ball more her fleet fires at once makes an arm
   * tougher by `armBy`; each ship more her head by `headBy` times her balls to the power `volley` (a broadside's balls fall together,
   * and count once on its head). Sized so that a fit fleet, however big, needs two to three minutes (./kraken-fight.test.ts).
   * All its arms severed take `sever` of its head's health, each an equal share.
   */
  arm: 3,
  head: 12,
  headBy: 9,
  volley: 0.55,
  armBy: 2.4,
  sever: 0.5,
  /** … and against one small boat all alone, one gun aboard: an arm's hits, its head's, the arms it keeps for its turn, its attacks this much farther apart. */
  alone: { arm: 2, head: 10, fresh: 1, every: 1.2 },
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
  /** (Fighting 28) A slam strikes all along the arm: `long` columns from its foot, this far to each side of it (her ship's middle). */
  blow: 1.0,
  long: 6.3,
  /** The first attack of all falls beside her, this many columns off: a warning, a splash over her. */
  near: 2.7,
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
  hoard: PAY.monsters.kraken,
  firstHoard: PAY.monsters.krakenFirst,
  /** Columns from the head its hoard floats. */
  spread: 2.2,
  /** Hull levels each ship of hers that fought takes the first time it is driven off (the kraken's hide). */
  hull: 1,
  /** Open water this many columns round her for it to rise (sampled on rings), this share of it at least. */
  room: 7,
  open: 0.8,
  /** (Derek, 2026-12-30: "genuinely invisible" in a strait) None of it can come up where she is for this many seconds: it gives up. */
  stuck: 4,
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
  spear: { fly: 0.6, per: 0.045, end: 0.45 },
  /** (Its size against the ship she sails: a galleon's kraken is bigger all over, its ring, its arms, its head, its reach.) */
  size: { first: 1, dinghy: 1, skiff: 1, cog: 1.15, pathfinder: 1.2, frigate: 1.3, galleon: 1.45, ironclad: 1.55, explorer: 1.1, steamer: 1.2, salvager: 1.1, firecracker: 1.25, carrier: 1.8 } as Record<string, number>,
} as const;

/** (Slice 06) Seconds a prepared kraken at its last hit has left. */
const LAST = 3.2;

export type ArmPhase = 'wait' | 'rise' | 'up' | 'rear' | 'slam' | 'lie' | 'lift' | 'coil' | 'sweep' | 'reach' | 'lash' | 'hold' | 'dive' | 'under' | 'beaten' | 'gone';
export type HeadPhase = 'burst' | 'lurk' | 'dive' | 'under' | 'surface' | 'duck' | 'spit' | 'gather' | 'lunge' | 'after' | 'rise' | 'up' | 'sink' | 'away' | 'gone';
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
  /** (Fighting 28) Kept under till its turn. */
  fresh: boolean;
  /** (Fighting 28) Under, it is on its way to where it rises next (its x and z already). */
  moved: boolean;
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
  lane: { x0: number; z0: number; x1: number; z1: number; hit: string[]; again: boolean } | null;
  /** Where it comes up again after a dive (null: where it went down). */
  next: { x: number; z: number } | null;
  /** Seconds of the fight it last roamed. */
  roamed: number;
  /** (Fighting 28) Its last lunge bit; it means to lunge again. */
  sated: boolean;
  more: boolean;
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
  /** Hits an arm takes before it is severed, and what severing one takes off its head. */
  armOf: number;
  severs: number;
  /** How big it is (1: against her first boat; KRAKEN.size): every length of it is so much longer. */
  size: number;
  /** It is ending: driven off (its head going under) or given up (she fled); since when (seconds of the fight). */
  ending: 'won' | 'fled' | null;
  endAt: number;
  /** Attacks made, counted. */
  /** (Fighting 48) Seconds of the sea boiling before any of it stirs (0: over, or none). */
  omen?: number;
  attacks: number;
  /** The attack gathering or striking now, if any; the last made. */
  attack: Attack | null;
  last: Attack | null;
  /** Her aim is hidden under its ink until (seconds of the fight), and where the ink fell. */
  ink: { x: number; z: number; at: number; until: number } | null;
  /** (Fighting 28) Its turn, half way: it is under since (seconds of the fight), null: not now; and its blood is up since (null: not yet). */
  turning: number | null;
  angry: number | null;
  /** (Fighting 28) A second slam to come (seconds of the fight), or null. */
  echo: number | null;
  /** (Fighting 23) It gave up at the line of home waters (its ending is 'fled'). */
  shore: boolean;
  /** Seconds none of it has found water to come up in (KRAKEN.stuck). */
  stuck: number;
  /** (Fighting 23) A spear in the air: thrown when (seconds of the fight), from her bow to where, landing when; struck: driven off by it. */
  spear: { at: number; x0: number; z0: number; x1: number; z1: number; lands: number; head: boolean } | null;
  speared: boolean;
}

/** What the drawing says. */
export interface KrakenTold {
  what: 'up' | 'blow' | 'miss' | 'hit' | 'sever' | 'head' | 'won' | 'fled' | 'hide' | 'swept' | 'grab' | 'loose' | 'squeeze' | 'ink' | 'bite' | 'duck' | 'shore' | 'open' | 'safe' | 'fleet' | 'spear' | 'speared' | 'nospear' | 'half' | 'angry' | 'narrow';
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
  prep?: 'won' | 'head' | 'grab' | 'shore' | 'half' | 'turn' | 'last';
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
  /** (Fighting 28) A prepared scene: the next kraken dealt is at its turn: once its arms are up it goes under, and comes up angry. */
  prepareTurn(): void;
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
  /** (Slice 06) Its end has been shown (its film): one that is ending is gone at once, its hoard afloat. */
  over(): void;
  /** (Slice 06) A prepared scene: the next kraken dealt is beaten a few seconds after its arms are up. */
  prepareLast(): void;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const ARMED_KINDS = SHIP_WAR.guns as Record<string, number>;
const TAU = Math.PI * 2;
/** An angle brought within −π to π. */
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);

/** How far its head lies from her, `z` big. */
export const headOff = (z: number): number => KRAKEN.headOff * z + KRAKEN.headMore * (z - 1);
/** How far (x, z) lies from the line between its head and her. */
function veils(x: number, z: number, head: Readonly<{ x: number; z: number }>, her: Readonly<{ x: number; z: number }>): number {
  const dx = her.x - head.x, dz = her.z - head.z, u = Math.max(0, Math.min(1, ((x - head.x) * dx + (z - head.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - head.x - dx * u, z - head.z - dz * u);
}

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
  h.phase === 'lurk' || h.phase === 'spit' || h.phase === 'gather' || h.phase === 'lunge' || h.phase === 'after' || h.phase === 'up' || (h.phase === 'burst' && h.pt >= 0.5) ||
  (h.phase === 'rise' && h.pt >= KRAKEN.headRise * 0.35) ||
  (h.phase === 'surface' && h.pt >= KRAKEN.surface * 0.5) ||
  (h.phase === 'dive' && h.pt < KRAKEN.roamDive * 0.5) ||
  (h.phase === 'duck' && h.pt < 0.3);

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
        const span = KRAKEN.long * z;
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

const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
/** (Fighting 28) How long its signs are now, a share of their whole (angry, a little less). */
export const signOf = (k: Readonly<KrakenNow>): number => (k.angry !== null ? KRAKEN.angry.sign : 1);
/** (Fighting 28) Half beaten: half of the arms it rose with severed, or half its head's health gone. */
export function halfGone(k: Readonly<KrakenNow>): boolean {
  let first = 0, cut = 0;
  for (const a of k.arms) if (!a.fresh) {
    first++;
    if (a.taken >= k.armOf) cut++;
  }
  return cut >= first * KRAKEN.turnAt || k.head.taken >= k.head.of * KRAKEN.turnAt;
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
      ...(o.prep === 'won' || o.prep === 'head' || o.prep === 'grab' || o.prep === 'shore' || o.prep === 'half' || o.prep === 'turn' || o.prep === 'last' ? { prep: o.prep } : {}),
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
    /** (Slice 06) A prepared scene's last hit, in so many seconds (Infinity: none). */
    let lastIn = Infinity;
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
      if (unarmed(ctx)) return true;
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
    const herCraft = (her: Readonly<Her>): FoeCraft => leadOf(ctx)?.craft ?? { kind: her.kind, ship: null };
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
        const x = her.x + (fx * a - fz * sd) * headOff(z), hz = her.z + (fz * a + fx * sd) * headOff(z);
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
          if (veils(x, az, head, her) < KRAKEN.face * z) continue;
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
      let balls = 0, fire = 0;
      for (const o of all) {
        const n = gunsOn(o.craft);
        balls += n;
        if (n > 0) fire += Math.pow(n, KRAKEN.volley);
      }
      if (balls <= 1) return { head: KRAKEN.alone.head, arm: KRAKEN.alone.arm };
      return { head: Math.round(KRAKEN.head + KRAKEN.headBy * Math.max(0, fire - 1)), arm: Math.round(KRAKEN.arm + KRAKEN.armBy * Math.max(0, balls - 1)) };
    };
    /** Seconds between its attacks against this many ships. */
    const everyFor = (n: number, angry = false): number => Math.max(KRAKEN.fastest, (KRAKEN.every * (n <= 1 ? KRAKEN.alone.every : 1)) / (1 + KRAKEN.quicker * Math.max(0, n - 1))) * (angry ? KRAKEN.angry.every : 1);

    /** (Sea 30) How wild the sea is where she is: the deep, rough water, a storm (or none). */
    const wildOf = (her: Readonly<Her>): Wild => {
      const w = seaWildAt(ctx, her.x, her.z);
      if (w.storm > 0.5) return 'storm';
      if (w.rough > 0.4) return 'rough';
      return Math.hypot(her.x - her.home.x, her.z - her.home.z) >= KRAKEN.deep ? 'deep' : null;
    };
    /** Open sea round her, and no strait or cove: KRAKEN.open of it out to KRAKEN.room. */
    const roomy = (her: Readonly<Her>): boolean => {
      let n = 0, of = 0;
      for (const r of [KRAKEN.room * 0.5, KRAKEN.room, KRAKEN.room * 1.5]) for (let i = 0; i < 12; i++, of++) if (wet(her.x + Math.cos((i * Math.PI) / 6) * r, her.z + Math.sin((i * Math.PI) / 6) * r, 1)) n++;
      return n >= of * KRAKEN.open;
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
      if (!armed(her) || !roomy(her)) return false;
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
      return h === 'burst' || (h === 'after' && k.head.more) || h === 'spit' || h === 'gather' || h === 'lunge';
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
        leaveWreck(ctx, x, z, { gold: at(hoard.gold, stageOf(ctx.s, x, z)), blocks: hoard.blocks });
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
        d = Math.min(d, (veils(x, z, k.head, her) - KRAKEN.face * k.size) * 1.5);
        for (const o of k.arms) if (o !== a && o.phase !== 'gone' && o.phase !== 'under' && o.phase !== 'beaten') d = Math.min(d, Math.hypot(x - o.x, z - o.z) - KRAKEN.apart * k.size);
        if (!best || d > best.d) best = { x, z, d };
      }
      return best && best.d > -1 ? best : null;
    };
    /** A spot for its head on another side of her than it is now, over her bow or her beams (where she sees it from her helm: never astern), on open water. */
    const headSpot = (k: KrakenNow, her: Readonly<Her>, salt: number): { x: number; z: number } | null => {
      const [fx, fz] = directionOf(her.heading), bow = Math.atan2(fx, fz), was = wrap(Math.atan2(k.head.x - her.x, k.head.z - her.z) - bow);
      for (let j = 0; j < 12; j++) {
        const side = (was > 0 ? -1 : 1) * (j % 3 === 2 ? -1 : 1), a = bow + side * (0.2 + 0.85 * rand(seed, 'kraken', k.n, salt, j, 'head'));
        const x = her.x + Math.sin(a) * headOff(k.size), z = her.z + Math.cos(a) * headOff(k.size);
        if (wet(x, z, 2) && Math.hypot(x - k.head.x, z - k.head.z) <= KRAKEN.tether * k.size + headOff(k.size)) return { x, z };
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
    /** (Fighting 28) The arm to slam a ship with: near enough, and rather one abeam of her than ahead or astern, so that sailing on, or backing, takes her out from under it. */
    const armAbeam = (k: KrakenNow, o: Ship): Arm | null => {
      const [fx, fz] = directionOf(o.heading);
      let best: Arm | null = null, bd = Infinity;
      for (const a of k.arms) {
        const e = Math.hypot(a.x - o.x, a.z - o.z);
        if (a.phase !== 'up' || e > KRAKEN.long * k.size - 0.6) continue;
        const s = e * 0.4 + 5 * Math.abs(((a.x - o.x) * fx + (a.z - o.z) * fz) / (e || 1)) ** 2;
        if (s < bd) [best, bd] = [a, s];
      }
      return best;
    };
    /** (Fighting 28) One arm rears to slam (x, z). */
    const slamAt = (a: Arm, x: number, z: number, short = false): void => {
      setArm(a, 'rear');
      a.aim = short ? { x, z, short: true } : { x, z };
    };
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
            return !!armAbeam(k, o);
          case 'sweep':
            return !!armNear(k, o.x, o.z, KRAKEN.sweepReach * k.size - 0.9, 1.2);
          case 'grab':
            return !holding(k) && !!armNear(k, o.x, o.z, KRAKEN.reach * k.size);
          case 'ink':
            return o.helm && (h.phase === 'lurk' || h.phase === 'up') && Math.hypot(h.x - o.x, h.z - o.z) <= KRAKEN.inkReach && !(k.ink && k.t < k.ink.until + 4);
          case 'lunge':
            return (h.phase === 'lurk' || h.phase === 'up') && Math.hypot(h.x - o.x, h.z - o.z) <= KRAKEN.lungeReach * k.size && Math.hypot(h.x - o.x, h.z - o.z) >= 3;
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
          const a = armAbeam(k, on)!;
          // (The first attack of all falls beside her: the arm comes down along a line that passes her by.)
          const e = Math.hypot(on.x - a.x, on.z - a.z) || 1;
          if (warning) {
            const off = Math.asin(Math.min(0.95, KRAKEN.near / e)) * (rand(seed, 'kraken', k.n, 'near') < 0.5 ? 1 : -1), at = Math.atan2(on.x - a.x, on.z - a.z) + off;
            slamAt(a, a.x + Math.sin(at) * e, a.z + Math.cos(at) * e, true);
          } else {
            slamAt(a, on.x, on.z);
            if (k.angry !== null) k.echo = k.t + KRAKEN.angry.echo;
          }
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
          h.lane = { x0: h.x, z0: h.z, x1: h.x + ((on.x - h.x) / d) * go, z1: h.z + ((on.z - h.z) / d) * go, hit: [], again: k.angry !== null };
          break;
        }
      }
      return true;
    };

    /** Columns from (x, z) to a slamming arm as it lies: from its foot the way of its aim, its whole length. */
    const offArm = (a: Arm, x: number, z: number, size: number): number => {
      const dir = Math.atan2(a.aim!.x - a.x, a.aim!.z - a.z), fx = Math.sin(dir), fz = Math.cos(dir);
      const on = Math.max(0, Math.min(KRAKEN.long * size, (x - a.x) * fx + (z - a.z) * fz));
      return Math.hypot(x - a.x - fx * on, z - a.z - fz * on);
    };
    /** A slam comes down: every ship of hers under the arm takes a hit (a warning, none). */
    const land = (k: KrakenNow, a: Arm, all: readonly Ship[]): void => {
      const p = a.aim!;
      let hit = false;
      for (const o of all) {
        if (p.short || offArm(a, o.x, o.z, k.size) > KRAKEN.blow * Math.sqrt(k.size)) continue;
        hit = true;
        fought.set(o.key, o);
        hurtShip(ctx, o.craft, 1);
        tell('blow', o.x, o.z, { ship: o.key, part: a.i });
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
      if (k.omen) {
        // (The boiling goes with her; as it ends, where they rise is laid round where she is now.)
        for (const q of [k.head, ...k.arms]) [q.x, q.z] = [q.x + her.x - was.x, q.z + her.z - was.z];
        const over = k.t >= k.omen;
        if (over) {
          k.omen = 0;
          setHead(k.head, 'surface');
          k.head.pt = -KRAKEN.churn * 0.6;
          const l = layOut(her, k.arms.filter((a) => !a.fresh).length, bag.met);
          if (l) {
            [k.head.x, k.head.z] = [l.head.x, l.head.z];
            k.arms.forEach((a, i) => ([a.x, a.z] = a.fresh ? [l.head.x, l.head.z] : l.arms[i] ? [l.arms[i]!.x, l.arms[i]!.z] : [a.x, a.z]));
          }
          for (const q of [k.head, ...k.arms]) q.yaw = Math.atan2(her.x - q.x, her.z - q.z);
        }
        [was.x, was.z, was.seen] = [her.x, her.z, true];
        if (over) return true;
        // (Home again before it rose: it never does.)
        if (safe(her.x, her.z, her)) end();
        return now !== null;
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
        for (const a of k.arms) if ((a.phase === 'dive' && a.pt >= KRAKEN.dying * e) || (a.phase === 'beaten' && a.pt >= KRAKEN.beaten * e)) setArm(a, 'gone');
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
      if (safe(her.x, her.z, her) && !k.arms.some((a) => (a.phase === 'wait' && !a.fresh) || a.phase === 'rise')) {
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

      // In a strait or a cove its arms go under to follow her and find no water to come up in, and its head cannot swim to her:
      // the fight went on with nothing of it to see by her. It gives up.
      const reach = KRAKEN.long * k.size + 3, off = (p: { x: number; z: number }): number => Math.hypot(p.x - her.x, p.z - her.z);
      const living = k.arms.some((a) => a.phase !== 'beaten' && a.phase !== 'gone' && !a.fresh);
      const by = living ? k.arms.some((a) => a.phase === 'hold' || ((armStands(a) || a.phase === 'rise' || (a.phase === 'wait' && !a.fresh)) && off(a) <= reach)) : off(h) <= headOff(k.size) + 4;
      const lost = !by && k.turning === null && !k.omen && !roomy(her);
      k.stuck = lost ? k.stuck + dt : 0;
      if (k.stuck >= KRAKEN.stuck) {
        k.ending = 'fled';
        k.endAt = k.t;
        k.attack = null;
        k.spear = null;
        const up = h.phase !== 'under' && h.phase !== 'dive' && h.phase !== 'duck' && h.phase !== 'gone';
        for (const a of k.arms) setArm(a, 'gone');
        setHead(h, up ? 'dive' : 'gone');
        tell('narrow', her.x, her.z);
        return true;
      }

      // ── (Fighting 28) its turn, half way: under, its shadow circling her, then up again roaring, its last arms with it ──
      const sign = signOf(k);
      if (k.angry === null && k.turning === null && k.t >= KRAKEN.turnFirst && !k.arms.some((a) => a.phase === 'rise' || (a.phase === 'wait' && !a.fresh)) && halfGone(k)) {
        k.turning = k.t;
        k.attack = null;
        k.echo = null;
        nextBlow = Infinity;
        for (const a of k.arms) if (armStands(a) || a.phase === 'under' || a.phase === 'dive') setArm(a, a.phase === 'under' ? 'under' : 'dive');
        if (h.phase !== 'under') setHead(h, h.phase === 'duck' && h.pt > 0.5 ? 'under' : 'dive');
        h.next = null;
        tell('half', h.x, h.z);
      }
      if (k.turning !== null) {
        const p = k.t - k.turning, left = KRAKEN.turnFor - p;
        if (h.phase === 'under' || left <= 0) {
          // (It goes round her, and ends off her bow, where she looks.)
          const [fx, fz] = directionOf(her.heading), a = Math.atan2(fx, fz) + Math.max(0, left) * 2.1, r = KRAKEN.turnR * k.size * (1 + 0.25 * (1 - clamp01(left / 1.2)));
          const x = her.x + Math.sin(a) * r, z = her.z + Math.cos(a) * r, e = Math.min(1, dt * 5);
          if (wet(x, z, 1)) [h.x, h.z] = [h.x + (x - h.x) * e, h.z + (z - h.z) * e];
          h.yaw = Math.atan2(her.x - h.x, her.z - h.z);
        }
        if (left <= 0) {
          k.turning = null;
          k.angry = k.t;
          setHead(h, 'burst');
          let i = 0;
          for (const a of k.arms) {
            if (a.phase === 'gone' || a.phase === 'beaten') continue;
            a.fresh = false;
            const p1 = spotNear(k, a, her, KRAKEN.rise);
            if (p1) [a.x, a.z] = [p1.x, p1.z];
            else [a.x, a.z] = [h.x + Math.sin(i * 2.1) * 3 * k.size, h.z + Math.cos(i * 2.1) * 3 * k.size];
            a.yaw = Math.atan2(her.x - a.x, her.z - a.z);
            setArm(a, 'wait');
            a.pt = -(0.35 + i++ * 0.16);
          }
          h.roamed = k.t;
          nextBlow = k.t + KRAKEN.burst + 0.8;
          tell('angry', h.x, h.z);
        }
      }
      if (k.echo !== null && k.t >= k.echo) {
        // (Angry: a second arm comes down where she is going.)
        k.echo = null;
        const on = all[0]!, a = armAbeam(k, on), ahead = (KRAKEN.rear * sign + KRAKEN.slam) * KRAKEN.angry.lead;
        if (a && !k.arms.some((q) => q.holds?.key === on.key)) slamAt(a, on.x + way.x * ahead, on.z + way.z * ahead);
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
            if (a.pt >= KRAKEN.rear * sign) setArm(a, 'slam');
            break;
          case 'slam':
            if (a.pt >= KRAKEN.slam) {
              land(k, a, all);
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
            if (a.pt >= KRAKEN.coil * sign) setArm(a, 'sweep');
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
            if (a.pt >= KRAKEN.reachOut * sign) setArm(a, 'lash');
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
            // (Left too far behind her; or, Fighting 28, its head has come round behind it: out of the way of its face.)
            if (under < KRAKEN.diving && (Math.hypot(a.x - her.x, a.z - her.z) > KRAKEN.leash * k.size || (a.pt > 3 && !k.attack && headUp(k.head) && veils(a.x, a.z, k.head, her) < KRAKEN.face * 0.5 * k.size))) {
              setArm(a, 'dive');
              under++;
            }
            break;
          case 'dive':
            if (a.pt >= KRAKEN.dive) {
              setArm(a, 'under');
              // (Fighting 28) Where it goes is settled as it goes under: its dark is seen to slide there.
              const p = k.turning === null ? spotNear(k, a, her, KRAKEN.under + KRAKEN.rise * 0.5) : null;
              if (p) [a.x, a.z] = [p.x, p.z];
              a.moved = !!p;
            }
            break;
          case 'under':
            if (k.turning === null && a.pt >= KRAKEN.under) {
              const p = a.moved ? a : spotNear(k, a, her, KRAKEN.rise);
              if (p) {
                a.x = p.x;
                a.z = p.z;
                a.moved = false;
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
      const standing = k.arms.some((a) => a.phase !== 'beaten' && a.phase !== 'gone' && !a.fresh);
      // It swims after her, to lie KRAKEN.headOff from her, over water only (closer, it backs off to it).
      if (h.phase === 'lurk' || h.phase === 'up' || h.phase === 'after') {
        const dx = her.x - h.x, dz = her.z - h.z, d = Math.hypot(dx, dz) || 1;
        const hurt = 1 - 0.35 * Math.min(1, h.taken / h.of);
        const pace = KRAKEN.swim * dt * hurt * (h.phase === 'up' ? 0.7 : h.phase === 'after' ? 0.25 : 1);
        const off = headOff(k.size);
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
          } else if (k.t - h.roamed >= KRAKEN.roam && nextBlow - k.t > KRAKEN.roamDive + KRAKEN.roamUnder + KRAKEN.surface && !busy(k) && k.echo === null) {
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
          if (k.turning === null && h.pt >= KRAKEN.roamUnder) {
            if (h.next) [h.x, h.z] = [h.next.x, h.next.z];
            h.next = null;
            h.yaw = Math.atan2(her.x - h.x, her.z - h.z);
            setHead(h, 'surface');
          }
          break;
        case 'burst':
          if (h.pt >= KRAKEN.burst) setHead(h, standing ? 'lurk' : 'up');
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
          if (h.pt >= KRAKEN.gather * sign) setHead(h, 'lunge');
          break;
        case 'lunge': {
          const l = h.lane!;
          const e = Math.min(1, h.pt / KRAKEN.lunge);
          // (Its beak goes to the lane's end, its head stopping short by its own reach: it bites her, it does not lie on her.)
          const jx = l.x0 + (l.x1 - l.x0) * e, jz = l.z0 + (l.z1 - l.z0) * e, d = Math.hypot(l.x1 - l.x0, l.z1 - l.z0) || 1, go = Math.max(0, 1 - (KRAKEN.jaws * k.size) / d) * e;
          const nx = l.x0 + (l.x1 - l.x0) * go, nz = l.z0 + (l.z1 - l.z0) * go;
          if (wet(nx, nz, 1)) [h.x, h.z] = [nx, nz];
          // Every ship of hers its jaws pass within KRAKEN.lane of is bitten (once a lunge).
          for (const o of all) {
            if (l.hit.includes(o.key) || Math.hypot(o.x - jx, o.z - jz) > KRAKEN.lane * k.size + 0.4) continue;
            l.hit.push(o.key);
            fought.set(o.key, o);
            hurtShip(ctx, o.craft, KRAKEN.bite);
            tell('bite', o.x, o.z, { ship: o.key, part: -1 });
          }
          if (h.pt >= KRAKEN.lunge) {
            if (!l.hit.length) tell('miss', h.x, h.z, { part: -1 });
            k.attack = null;
            h.sated = l.hit.length > 0;
            h.more = l.again && !h.sated;
            setHead(h, 'after');
            // (Her chance: nothing else falls on her till it has its breath back.)
            nextBlow = Math.max(nextBlow, k.t + (h.more ? KRAKEN.again : h.sated ? KRAKEN.sated : KRAKEN.after) + 0.6);
          }
          break;
        }
        case 'after':
          if (h.more && h.pt >= KRAKEN.again) {
            // (Angry: it turns and comes again, once, for where she lies now.)
            h.more = false;
            const d = Math.hypot(her.x - h.x, her.z - h.z) || 1;
            if (d >= 2.5 && d <= KRAKEN.lungeReach * k.size) {
              setHead(h, 'gather');
              k.attack = 'lunge';
              h.lane = { x0: h.x, z0: h.z, x1: her.x, z1: her.z, hit: [], again: false };
              nextBlow = Math.max(nextBlow, k.t + KRAKEN.gather + KRAKEN.lunge + 0.5);
              break;
            }
          }
          if (h.pt >= (h.sated ? KRAKEN.sated : KRAKEN.after)) setHead(h, standing ? 'lurk' : 'up');
          break;
        case 'rise':
          if (h.pt >= KRAKEN.headRise) setHead(h, 'up');
          break;
        default:
          break;
      }

      if ((lastIn -= dt) <= 0) {
        lastIn = Infinity;
        hurtHead(k, k.head.of, true);
        return true;
      }
      // ── an attack, now and then (none while her ship at the helm goes down) ──
      if (k.attack && !busy(k)) k.attack = null;
      const down = goneOf(ctx, herCraft(her));
      if (!down && k.turning === null && k.t >= nextBlow && !busy(k) && k.echo === null) nextBlow = k.t + (attack(k, all) ? everyFor(all.length, k.angry !== null) : 0.5);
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
      if (ball && h.phase !== 'rise' && h.phase !== 'up' && h.phase !== 'after' && h.phase !== 'burst') {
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
    const struck = (id: string, hits = 1): void => {
      const k = now;
      if (!k || k.ending) return;
      if (id === headId(k.n)) {
        if (!headUp(k.head) || (hits === 1 && k.t - k.head.ballAt < KRAKEN.headGap)) return;
        k.head.ballAt = k.t;
        hurtHead(k, hits, true);
        ctx.emit('changed', null);
        return;
      }
      const a = k.arms.find((x) => armId(k.n, x.i) === id);
      if (!a || !armStands(a)) return;
      a.taken = Math.min(k.armOf, a.taken + hits);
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
        hurtHead(k, k.severs, false);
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
      (id) => struck(id),
      { blow: struck },
    );

    // (Fighting 32) Its signs, for her mate when nobody is at a helm.
    claimDangers(ctx, 'kraken', () => {
      const k = now, out: Danger[] = [];
      if (!k || k.ending) return out;
      const sign = signOf(k), z = k.size;
      for (const a of k.arms) {
        const id = `kraken-${k.n}-${a.i}-${a.phase}`;
        if (a.phase === 'rear' && a.aim) {
          const at = KRAKEN.rear * sign + KRAKEN.slam - a.pt, dir = Math.atan2(a.aim.x - a.x, a.aim.z - a.z), fx = Math.sin(dir), fz = Math.cos(dir);
          out.push({
            id, ends: at + 0.2,
            hits: (t, h) => {
              const on = Math.max(0, Math.min(KRAKEN.long * z, (h.x - a.x) * fx + (h.z - a.z) * fz));
              return t >= at - 0.1 && Math.hypot(h.x - a.x - fx * on, h.z - a.z - fz * on) < KRAKEN.blow * Math.sqrt(z) + 0.35;
            },
          });
        } else if (a.phase === 'coil' && a.sweep) {
          const at = KRAKEN.coil * sign - a.pt;
          out.push({ id, ends: at + KRAKEN.sweep, hits: (t, h) => t >= at && Math.hypot(h.x - a.x, h.z - a.z) < KRAKEN.sweepReach * z + 0.6 });
        } else if (a.phase === 'reach' && a.aim) {
          const at = KRAKEN.reachOut * sign + KRAKEN.lash - a.pt, q = a.aim;
          out.push({ id, ends: at + 0.2, hits: (t, h) => t >= at - 0.1 && Math.hypot(h.x - q.x, h.z - q.z) < KRAKEN.grabR + 0.35 });
        }
      }
      const l = k.head.lane;
      if (k.head.phase === 'gather' && l) {
        const at = KRAKEN.gather * sign - k.head.pt, dx = l.x1 - l.x0, dz = l.z1 - l.z0, dl = Math.hypot(dx, dz) || 1;
        out.push({
          id: `kraken-${k.n}-lunge`, ends: at + KRAKEN.lunge,
          hits: (t, h) => {
            const on = Math.max(0, Math.min(dl, ((h.x - l.x0) * dx + (h.z - l.z0) * dz) / dl));
            return t >= at && Math.hypot(h.x - l.x0 - (dx / dl) * on, h.z - l.z0 - (dz / dl) * on) < KRAKEN.lane * z + 0.6;
          },
        });
      }
      return out;
    });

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
        const fresh = Math.min(health.arm <= KRAKEN.alone.arm ? KRAKEN.alone.fresh : KRAKEN.fresh, 8 - lay.arms.length);
        // (Sea 30) Tougher in the deep and in wild water.
        const wild = wildOf(her);
        const tough = wild ? KRAKEN.wild[wild].tough : 1;
        health.head = Math.round(health.head * tough);
        health.arm = Math.round(health.arm * tough);
        const k: KrakenNow = {
          n: bag.met,
          t: 0,
          head: { x: lay.head.x, z: lay.head.z, phase: 'surface', pt: -KRAKEN.churn * 0.6, taken: 0, of: health.head, hitAt: -Infinity, yaw: Math.atan2(her.x - lay.head.x, her.z - lay.head.z), lane: null, next: null, roamed: 0, sated: false, more: false, ducks: 0, ballAt: -Infinity },
          arms: [...lay.arms, ...Array.from({ length: fresh }, () => lay.head)].map((p, i) => ({ i, x: p.x, z: p.z, phase: 'wait' as ArmPhase, pt: i < lay.arms.length ? -(KRAKEN.churn + i * KRAKEN.stagger) : -Infinity, taken: 0, hitAt: -Infinity, yaw: Math.atan2(her.x - p.x, her.z - p.z), aim: null, sweep: null, fresh: i >= lay.arms.length, moved: false, holds: null })),
          turning: null,
          angry: null,
          echo: null,
          armOf: health.arm,
          severs: Math.max(1, Math.round((health.head * KRAKEN.sever) / (lay.arms.length + fresh))),
          size: sizeFor(her),
          ending: null,
          endAt: 0,
          attacks: 0,
          attack: null,
          last: null,
          ink: null,
          shore: false,
          stuck: 0,
          spear: null,
          speared: false,
        };
        now = k;
        if (!bag.prep && inSight(ctx, lay.head.x, lay.head.z)) {
          k.omen = KRAKEN.omen;
          k.head.phase = 'under';
        }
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
          k.head.taken = k.head.of - 2;
          k.angry = 0;
          if (prep === 'won') {
            setHead(k.head, 'sink');
            k.head.taken = k.head.of;
            won(her);
          } else {
            setHead(k.head, 'rise');
            tell('head', k.head.x, k.head.z);
          }
        } else if (prep === 'half') {
          // (A prepared scene, Fighting 24: half fought and angry: two arms severed, a third one hit from it, its last two up.)
          const [r0, r1] = [k.arms[0]!, k.arms[1]!];
          k.arms.filter((a) => a.fresh).forEach((a, i) => {
            const from = i === 0 ? r0 : r1;
            [a.x, a.z, a.yaw, a.pt, a.fresh] = [from.x, from.z, from.yaw, from.pt, false];
          });
          k.arms.forEach((a, i) => {
            if (i < 2) [a.taken, a.phase, a.pt] = [k.armOf, 'gone', 0];
            else if (i === 2) a.taken = k.armOf - 1;
          });
          k.angry = 0;
          k.head.taken = 2 * k.severs;
          hurtShip(ctx, herCraft(her), 1);
        } else if (prep === 'last') {
          // (A prepared scene, Slice 06: angry, two arms left, its head at its last hit; beaten LAST seconds on if she has not shot it.)
          for (const a of k.arms) if (a.fresh || a.i >= 2) [a.taken, a.phase, a.pt] = [k.armOf, 'gone', 0];
          k.head.taken = k.head.of - 1;
          k.angry = 0;
          lastIn = LAST;
        } else if (prep === 'turn') {
          // (A prepared scene, Fighting 28: it has had half of what it can take.)
          k.arms[0]!.taken = k.armOf;
          [k.arms[0]!.phase, k.arms[0]!.pt] = ['gone', 0];
          k.head.taken = Math.ceil(k.head.of * KRAKEN.turnAt);
        } else if (prep === 'grab') {
          // (A prepared scene: its arms up, the one nearest a ship of her fleet holding it already: the one lying
          // furthest ahead of her bow, where she looks; else hers.)
          for (const a of k.arms) if (!a.fresh) setArm(a, 'up');
          setHead(k.head, 'lurk');
          const [fx, fz] = directionOf(her.heading);
          let on = all[0]!, ahead = -Infinity;
          for (const o of all) {
            const d = (o.x - her.x) * fx + (o.z - her.z) * fz;
            if (!o.helm && d > ahead) [on, ahead] = [o, d];
          }
          let arm: Arm | null = null, bd = Infinity;
          for (const a of k.arms) {
            const d = a.fresh ? Infinity : Math.hypot(a.x - on.x, a.z - on.z);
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
        prepareTurn() {
          bag.prep = 'turn';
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
        over() {
          if (now?.ending) end();
        },
        prepareLast() {
          bag.prep = 'last';
        },
      },
    };
  },
});
