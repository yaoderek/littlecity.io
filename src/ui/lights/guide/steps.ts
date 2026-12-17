// The guide's steps (docs/lights/requests/guide.md): what the gentle hand teaches, one thing at a time, as
// data. Pure: no DOM, no clock. Owner: Guide.
//
// Each step is `{ id, chapter, kind, when(facts), done(facts), text(facts), point(facts) }`. Nothing here is a
// script: `advance` picks, from what the rules say now, the first step that is wanted and not yet taught.
//   do        the player does a thing; the note waits, and passes the moment it is done (by any route)
//   read      nothing to do but read: a small "next"; it also passes by itself once another step waits
//   standing  the first step toward a goal the player cannot act on yet: it waits like a `do`, said whenever
//             nothing else is (the standing answer to "what now?")
// Steps marked `goal` move the chapter's goal on: The town asks leads with the first of them that is wanted
// (`firstThing`), taught or not, so that card always answers "what now?".

import { t } from '@/i18n';
import { boatSteps as boatRules, type BoatStep } from '@/empire/lights/sea/steps';
import { HALF_HOUR } from './half-hour';
import type { YardPart } from './yard-plan';
import type { BreadPart } from './bread-plan';
import firstSale from './first-sale.lines';
import firstSteps from './first-steps.lines';
import start from './start.lines';
import type { PromisedPhase } from '@/life/lights/shore/promised.rules';

/** Things that happened in this sitting (the rules' events, the interface's taps). */
/** (Home 06a4) `plot`: she has tapped the pencilled plot, or built, while the afternoon's invitation was up. */
/** (Slice 04) `dock`: she has clicked her dock. */
/** (Slice 04b) `almanac`: she has opened the Almanac; `almanac-more`: opened it with an orchard standing; `mend`: the mend asked for (its mission or the hammer clicked). */
export type Seen = 'discovered' | 'sail' | 'felled' | 'gathered' | 'spar' | 'asks' | 'helm' | 'relit' | 'traded' | 'raidBurnt' | 'plot' | 'dock' | 'almanac' | 'almanac-more' | 'mend' | 'sailed';

/** What the steps read: the rules' numbers and what is on the screen, gathered a few times a second. */
export interface Facts {
  chapter: number;
  goalDone: number;
  blocks: number;
  gold: number;
  rate: number;
  people: number;
  homes: number;
  /** The first night: 0 before it, 0–1 through it, 1 from its dawn. */
  night: number;
  spars: number;
  /** Blocks the player has put down so far. */
  placed: number;
  /** Discoveries the town has made so far (kept with the save), and how many of them are the first shapes (a second Block set beside or on top). */
  found: number;
  shapes: number;
  /** The piece in hand, or null (just looking). */
  inHand: string | null;
  fire: { level: number; price: number | null };
  /** The Stall: its price in gold (and, before gold, in Blocks: else null), held unplaced, standing, earning. Null: not on the tray yet. */
  stall: { price: number; blocks?: number | null; held: number; built: number; earning: number } | null;
  /** (Home 06a) The ideas the town has (the rules' `knows`): each new thing waits for its own. */
  knows: { people: boolean; orchard: boolean; gold: boolean; buying: boolean };
  /** (Home 06a) Settlers on the sand now: off the boat with their bundles, not yet up from the shore. */
  sand: number;
  /** (Home 06a) Orchards standing. */
  orchards: number;
  /** (Home 06a) The logbook entry whose plot is pencilled on the ground now, or null. */
  plot: string | null;
  /** (Home 06a) The gold count is on the bar (src/ui/lights/count.ts `goldHere`): it comes with the first coin. */
  goldShown: boolean;
  /** (Home 06a) What one Block costs in gold now. */
  blockPrice: number;
  ripe: boolean;
  /** The town's pencilled suggestion is on the screen. */
  pencil: boolean;
  /**
   * Home 05d: the boat promised on the first night (src/life/lights/shore/promised.rules.ts): `coming` by night
   * and until she is at anchor, `waits` at anchor for a roof, `landing` as she comes in, `kept` for the rest
   * of that morning. Null: no boat was promised, or the morning is over.
   */
  promised: PromisedPhase | null;
  /** The sky's dusk is on (the first evening, before the first night falls). */
  dusk: boolean;
  /** A spar's hand is offered on the sand (the first night). */
  sparHand: boolean;
  /** The jobs' hands on screen now. */
  hands: { tree: boolean };
  /** (`oil`: the lamp oil is aboard; she cannot cast off without it.) */
  boat: { repaired: boolean; cost: number; oil?: boolean; pier?: boolean };
  beaconPrice: number;
  atHelm: boolean;
  /** A trader is at the shore; a raid is under way; a gun's bubble is up. */
  trader: boolean;
  raid: boolean;
  /** (Fighting 03b) What is said of a raid now (the warning, the shore's line till the keel, the end line), or null. */
  raidSaid: string | null;
  gun: boolean;
  /** Goods are carried, none by handcart. */
  carriedOnFoot: boolean;
  yards: number;
  ships: number;
  /** A cog lies idle and a friendly town has no route. */
  cogToSend: boolean;
  /** (Sea 16) The first boat's four steps as the rules give them (`Empire.boatSteps()`): empty before chapter 3 and once she has cast off. */
  boatSteps?: readonly BoatStep[];
  /** (Slice 04) What one Dock costs in gold besides its Block. */
  dockGold?: number;
  /** (Slice 04) The shipyard's next part to build where the guide plans it (./yard-plan.ts), and the Blocks short for it; null: none planned. */
  /**
   * (Sea 28) Once a yard stands, all of it is her first yard's (the rules' `Yard.grow`): `part` its next part (`slip`: a
   * Dock of its slip to put back), `left` the Blocks that part still takes, `begun` some of it stands already,
   * `cramped` nowhere beside the yard fits it, `tier` the yard's tier now.
   */
  yard?: { part: YardPart | null; short: number; left?: number; begun?: boolean; cramped?: boolean; tier?: number } | null;
  /** (Sea 28) A shipyard of hers was taken up a moment ago (its slip gone): said once. */
  yardGone?: boolean;
  /** (Slice 04) The nearest thing in the mist worth sailing to, by kind; null: none. */
  sailTo?: 'wreck' | 'beacon' | 'find' | null;
  /** (Slice 04b) Her House Blocks standing by the landing. */
  houses?: number;
  /** (Slice 04b) Buildings found so far: the first shapes and the rules' Discoveries. */
  discoveries?: number;
  /**
   * (Slice 04e) The bread chain by her stall (./bread-plan.ts): its next part to build where the guide plans it (null: all
   * three stand), the Blocks short for that part, and whether her stall sells loaves yet. Null: not in the story (no
   * stall, or nowhere it fits).
   */
  bread?: { part: BreadPart | null; short: number; sold: boolean } | null;
  seen: ReadonlySet<Seen>;
  taught: ReadonlySet<string>;
}

/** Where the hand points: a thing of the interface (a soft ring), or a thing in the town (the small arrow). */
export type Target =
  | { ui: string }
  /** A button that floats over the town (a spar's hand, a job's hand, the boat's wheel): the arrow over it. */
  | { over: string }
  /** `spot`: the marked ground for the first roof; `beside`: a marked square beside the player's houses; `second`: that square and the first roof's top, both marked. */
  /** (Home 06a) `sand`: the settlers standing on the sand; `plot`: the next free square for a tree in the Orchard's pencilled plot, marked; `stall`: the Stall. */
  /** (Sea 16) `pier`: the three squares in the water where a first pier would pass the rules' test, marked (those not yet built). */
  /** (Slice 04) `dock`: her dock's head; `part`: the shipyard's next part's squares, pale on the ground. */
  /** (Slice 04c) `tree`: the nearest tree she may fell. (Slice 04e) `bread`: the bread chain's next part's squares, pale on the ground. */
  /** (Sea 27) `boat`: her mended boat (or the ship she sails) as she lies, over her masthead: a click on her takes the helm. */
  | { world: 'spot' | 'beside' | 'second' | 'fire' | 'skiff' | 'sand' | 'plot' | 'stall' | 'trader' | 'wreck' | 'discovery' | 'ripe' | 'yard' | 'cart' | 'pier' | 'dock' | 'part' | 'tree' | 'bread' | 'boat' };

export interface Step {
  id: string;
  /** The chapter it belongs to: "Show the guide again" starts over from the chapter being played. */
  chapter: number;
  kind: 'do' | 'read' | 'standing';
  /** It moves the chapter's goal on (The town asks leads with it). */
  goal?: true;
  /** A chapter's card (Platform 07): said before anything else the moment it can be seen, never held back. */
  mark?: true;
  /** (Home 06b3) Asked each time it is wanted: acting on it does not teach it for good (a home each time the town is full). */
  again?: true;
  /**
   * (Home 06b7) Steps that share a rank stand level: where the first of them stands in the list. One on screen is
   * never put out by another of them (only by a step listed above them all), so a note she is reading holds
   * still while the town's waits come and go.
   */
  rank?: 'waits';
  when(f: Facts): boolean;
  /** The player has done it already, by any route: taught without being shown. */
  done?(f: Facts): boolean;
  text(f: Facts): string;
  /** Where to point, the first that is on the screen. */
  point?(f: Facts): readonly Target[];
  /** A thing of the interface the note is about (ringed, when nothing of the interface is pointed at). */
  look?: { ui: string } | ((f: Facts) => { ui: string } | null);
  /** Its line inside The town asks, where it differs (the card is already open there). */
  card?(f: Facts): string;
}

const item = (id: string): Target => ({ ui: `.lc-item[data-item="${id}"]` });
/** Chapter 2 still wants people (its goal's twelve: no longer asked, Slice 04; kept for the logbook's old callers). */
export const peopleShort = (f: Facts): boolean => f.people < PEOPLE_2;
/**
 * (Home 06b) The goal card's line from the Stall's first load, in the guide's words. (Slice 04) None now: the card
 * and the logbook follow the guide's own steps (./half-hour.ts) from the roof to the sea.
 */
export function cardLine(f: Facts): string | null {
  const c = cardStop(f);
  return c === null ? null : firstSale.line(`first-sale.card-${c}`);
}
/** (Home 09) Which of the logbook's stops the goal card is on (`cardLine` says it), or null: (Slice 04) always null. */
export type CardStop = 'sale' | 'block' | 'people';
export function cardStop(_f: Facts): CardStop | null {
  return null;
}
const firstNight = (f: Facts): boolean => f.chapter <= 1 && f.night > 0 && f.night < 1;
const needPeople = (f: Facts, n: number): boolean => f.people < n;

/**
 * (Home 06a4) The first dawn waits for the lantern's note to be read (src/life/lights/shore/runon.ts
 * `holdDawn`): true while that note is still owed in the first night, or is on the screen and has not been
 * up long enough to read. Read and passed, or up for READ seconds with nobody tapping it on, the dawn is
 * free to be called (a note left standing never keeps the night).
 */
export function dawnWaits(f: Pick<Facts, 'chapter' | 'night'>, p: Progress): boolean {
  if (f.chapter > 1 || f.night <= 0 || f.night >= 1 || p.taught.has('lantern')) return false;
  return p.showing !== 'lantern' || p.shownFor < READ;
}

/**
 * The promised boat as the guide speaks of her (Home 05d), from the rules' word (`waits` at anchor, `kept`
 * once her people are counted) and the town's (how she is drawn): still on her way to her anchor nothing is
 * said of her; her people going ashore nothing is said of boats. (Home 06a) Once the rules have her people
 * ashore she is landing only while a skiff is still coming in or they are stepping off (`stepping`): her lamp
 * is not let go until she is far out and the last of them is through a door, and on a shore a long walk from
 * the homes that was over a minute with "They have a roof now." never said.
 */
export function promisedSaid(phase: 'waits' | 'kept', drawn: string | null, stepping: boolean): Facts['promised'] {
  if (drawn === 'landing' && (phase === 'waits' || stepping)) return 'landing';
  return phase === 'waits' && drawn !== 'anchor' ? 'coming' : phase;
}

/** The people chapter 2 and chapter 5 ask for (the rules' FIRST_SETTLERS and CH5.people). */
const PEOPLE_2 = 12;
const PEOPLE_5 = 80;

// (Slice 01b) No chapter cards: a chapter's name and story line no longer stand on the screen. The logbook keeps
// the goal. One thing on screen at a time.

export const STEPS: readonly Step[] = [
  // (Fighting 03b) A raid's lines, said on this note over anything else while they stand (src/life/lights/raid/kept.ts):
  // a friendly town's warning, the shore's line from the bell till the first keel touches, the end line.
  {
    id: 'raid',
    chapter: 4,
    kind: 'do',
    again: true,
    when: (f) => f.raidSaid !== null,
    text: (f) => f.raidSaid ?? '',
  },
  // ── 1. Landfall ──
  {
    id: 'roof',
    chapter: 1,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter <= 1 && f.goalDone < 1,
    done: (f) => f.goalDone >= 1 || f.chapter > 1,
    // (Home 04: at most eight words, and never "marked": the square glows where one is found.)
    // (Slice 04b, Derek: "you start off, place the house down") "Place a house."
    text: (f) => start.line(f.inHand === 'house' ? 'start.house' : 'start.house-pick'),
    point: (f) => (f.inHand === 'house' ? [{ world: 'spot' }] : [item('house')]),
  },
  {
    // (Only while a spar's hand is offered: the arrow always has something to point at.)
    id: 'night',
    chapter: 1,
    kind: 'do',
    goal: true,
    when: (f) => firstNight(f) && f.spars > 0 && f.sparHand,
    done: (f) => f.seen.has('spar') || f.chapter > 1,
    text: () => firstSteps.line('first-steps.night'),
    // (Never the fire itself: a tap on it in the night throws one of the player's blocks on.)
    point: () => [{ over: '[data-ui="spar-hand"]' }],
  },
  {
    // Home 05: after the third spar a lantern shows far out on the water (src/life/lights/shore/lantern.system.ts).
    id: 'lantern',
    chapter: 1,
    kind: 'read',
    when: (f) => firstNight(f) && f.spars <= 2,
    text: () => firstSteps.line('first-steps.lantern'),
  },
  {
    id: 'night-low',
    chapter: 1,
    kind: 'read',
    when: (f) => firstNight(f) && f.seen.has('spar'),
    text: () => t('Each spar brings something out of the dark. Nothing is lost if it burns low.'),
  },
  // ── 2, 3. (Slice 04) The first half hour: a stall, something for it to sell, the boat mended, her dock, the
  // shipyard part by part, a ship, the helm (./half-hour.ts). The first night's steps above stay for a player who
  // lets the dusk come before her roof; nothing else of the old opening is asked.
  ...HALF_HOUR,

  // ── 4. Not alone ──
  {
    id: 'trader',
    chapter: 4,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 4 && f.trader,
    done: (f) => f.seen.has('traded'),
    text: () => t('A trader is at your shore. Tap her bubble to see her deals.'),
    point: () => [{ world: 'trader' }],
  },
  {
    id: 'mend',
    chapter: 4,
    kind: 'read',
    goal: true,
    when: (f) => f.chapter >= 4 && f.seen.has('raidBurnt') && !f.raid,
    text: () => t('What they burnt stays burnt. Mend, in Tools, repairs it for Blocks or gold.'),
    look: { ui: '[data-drawer="tools"]' },
  },
  {
    id: 'trader-wait',
    chapter: 4,
    kind: 'read',
    goal: true,
    when: (f) => f.chapter === 4 && f.goalDone < 1 && !f.trader,
    text: () => t('A trader will come to your shore. Keep the town earning until she does.'),
  },
  {
    id: 'cannon',
    chapter: 4,
    kind: 'read',
    goal: true,
    when: (f) => f.chapter === 4 && f.goalDone >= 1 && !f.raid,
    text: () => t('Raiders will come out of the mist. Set a Cannon by the shore.'),
    look: { ui: '.lc-item[data-item="cannon"]' },
  },

  // ── 5. The town works ──
  {
    id: 'cart',
    chapter: 5,
    kind: 'read',
    when: (f) => f.chapter >= 5 && f.carriedOnFoot,
    text: () => t('A handcart needs a paved lane. Lay Path from the maker to the seller.'),
    point: () => [{ world: 'cart' }],
  },
  {
    id: 'cog',
    chapter: 5,
    kind: 'do',
    when: (f) => f.chapter >= 5 && f.cogToSend,
    text: () => t('Tap the shipyard and send your cog to a friendly town: steady gold.'),
    point: () => [{ world: 'yard' }],
  },
  {
    id: 'grow',
    chapter: 5,
    kind: 'read',
    goal: true,
    when: (f) => f.chapter === 5 && needPeople(f, PEOPLE_5),
    text: (f) => t({ one: '{n} more person to house. Boats come to empty homes.', other: '{n} more people to house. Boats come to empty homes.' }, { n: Math.max(1, PEOPLE_5 - f.people) }),
  },

  // ── 6, 7 ──
];

/** A step once shown holds at least this long before another takes its place (s): nothing flickers. */
export const HOLD = 2.5;
/** A note that is only read passes by itself after this long, once another step waits (s). */
export const READ = 9;
/** A step that stops being wanted after this long on screen was acted on: it counts as taught (s). */
export const ACTED = 3;

/** What the guide remembers between frames: the steps taught, the one on screen and for how long (s). */
export interface Progress {
  taught: Set<string>;
  showing: string | null;
  shownFor: number;
}

/**
 * One turn of the guide, `dt` seconds after the last: marks what the player has done, and answers the step
 * to show now (null: nothing to say). `p` is written in place; true is also returned in `changed` when the
 * taught list grew (the caller saves it).
 */
export function advance(
  steps: readonly Step[],
  f: Facts,
  p: Progress,
  dt: number,
  /** `paused`: the note cannot be seen now (only what was done is marked): `outOfSight`. */
  o: { paused?: boolean } = {},
): { step: Step | null; changed: boolean } {
  let changed = false;
  const teach = (id: string): void => {
    if (!p.taught.has(id)) {
      p.taught.add(id);
      changed = true;
    }
  };
  // Done by any route: taught, shown or not.
  for (const s of steps) if (!p.taught.has(s.id) && s.done?.(f)) teach(s.id);
  // Out of sight, nothing is being read: the note on screen keeps its place and its time.
  if (o.paused) return { step: null, changed };
  const wanted = (s: Step): boolean => !p.taught.has(s.id) && s.when(f);
  const current = p.showing ? (steps.find((s) => s.id === p.showing) ?? null) : null;
  if (current) {
    p.shownFor += dt;
    if (p.taught.has(current.id)) p.showing = null;
    else if (!current.when(f)) {
      // No longer wanted: acted on if it was read long enough, else it comes back when wanted again.
      if (p.shownFor >= ACTED && !current.again) teach(current.id);
      p.showing = null;
    } else if (current.kind === 'read' && p.shownFor >= READ && steps.some((s) => s !== current && wanted(s))) {
      teach(current.id);
      p.showing = null;
    }
  }
  // A chapter's card owed goes first (a chapter that turned while nothing could be seen is told at once).
  const mark = steps.find((s) => s.mark === true && wanted(s)) ?? null;
  const first = mark ?? steps.find(wanted) ?? null;
  const held = p.showing ? (steps.find((s) => s.id === p.showing) ?? null) : null;
  // The one on screen holds a moment against a more pressing one (never against a chapter's card), and for good
  // against one of its own rank (Home 06b7: the town's waits never trade places while both are wanted).
  const step = held && first && held !== first && !mark && (p.shownFor < HOLD || rankOf(steps, first) >= rankOf(steps, held)) ? held : first;
  if ((step?.id ?? null) !== p.showing) {
    p.showing = step?.id ?? null;
    p.shownFor = 0;
  }
  return { step, changed };
}

/** (Home 06b7) A step's place in the guide's order: its own, or the first of its rank's. Smaller is more pressing. */
function rankOf(steps: readonly Step[], s: Step): number {
  return s.rank ? steps.findIndex((x) => x.rank === s.rank) : steps.indexOf(s);
}

/**
 * Nothing the guide says can be seen now (Platform 07): the view is a map, the interface is put away (a job, a
 * fight or another film), or she is at a helm (src/life/lights/at-helm). Then `advance` is
 * paused: the note on screen keeps its place and its time, nothing times out or counts as seen.
 */
export function outOfSight(o: { map: boolean; hud: boolean; helm: boolean }): boolean {
  return o.map || o.hud || o.helm;
}

/** What the empire's save keeps of the guide (`state.guide`). */
export interface KeptGuide {
  v: 1;
  taught: string[];
  off: boolean;
}

export function keptOf(p: Progress, off: boolean): KeptGuide {
  return { v: 1, taught: [...p.taught], off };
}

/**
 * The guide's memory from the save's `state.guide`. None (or a broken one): a new empire starts from nothing; an
 * empire saved before the guide (or opened at a later chapter) counts every earlier chapter as taught.
 */
export function progressFrom(kept: unknown, fresh: boolean, chapter: number): { progress: Progress; off: boolean; had: boolean } {
  const g = kept as { taught?: unknown; off?: unknown } | null | undefined;
  const had = !!g && typeof g === 'object' && Array.isArray(g.taught);
  const taught = had ? (g!.taught as unknown[]).filter((x): x is string => typeof x === 'string') : fresh ? [] : taughtBefore(STEPS, chapter);
  return { progress: { taught: new Set(taught), showing: null, shownFor: 0 }, off: had && g!.off === true, had };
}

/** The single next thing toward the chapter's goal (The town asks leads with it), or null. */
export function firstThing(steps: readonly Step[], f: Facts): string | null {
  const s = firstStep(steps, f);
  return s ? (s.card?.(f) ?? s.text(f)) : null;
}
/** (Home 09) The step `firstThing` says: the first goal step wanted and not done, or null. */
export function firstStep(steps: readonly Step[], f: Facts): Step | null {
  return steps.find((x) => x.goal && x.when(f) && !x.done?.(f)) ?? null;
}

/** The steps an empire opened at `chapter` without a guide's memory counts as taught: every earlier chapter's. */
export function taughtBefore(steps: readonly Step[], chapter: number): string[] {
  return steps.filter((s) => s.chapter < chapter).map((s) => s.id);
}

/** The steps' own facts for a test or a fake: a new empire at landfall, the House in hand. */
export function factsAt(over: Partial<Facts> = {}): Facts {
  const f: Facts = {
    chapter: 1,
    goalDone: 0,
    blocks: 6,
    gold: 0,
    rate: 0,
    people: 0,
    homes: 0,
    night: 0,
    spars: 5,
    placed: 0,
    found: 0,
    shapes: 0,
    inHand: 'house',
    fire: { level: 0, price: 60 },
    stall: null,
    ripe: false,
    pencil: false,
    knows: { people: false, orchard: false, gold: false, buying: false },
    sand: 0,
    orchards: 0,
    plot: null,
    goldShown: false,
    blockPrice: 10,
    promised: null,
    dusk: false,
    sparHand: true,
    hands: { tree: false },
    boat: { repaired: false, cost: 20 },
    beaconPrice: 400,
    atHelm: false,
    trader: false,
    raid: false,
    raidSaid: null,
    gun: false,
    carriedOnFoot: false,
    yards: 0,
    ships: 0,
    cogToSend: false,
    seen: new Set(),
    taught: new Set(),
    ...over,
  };
  // (Sea 16) The boat's steps by the rules' own word for these facts (a pier standing unless said otherwise, the
  // oil aboard unless said otherwise, never cast off), as the game's Empire would give them.
  if (!over.boatSteps) f.boatSteps = boatRules({ chapter: f.chapter, gold: f.gold, repaired: f.boat.repaired, pier: f.boat.pier ?? true, oil: f.boat.oil ?? f.boat.repaired, sailed: false, mendGold: f.boat.cost, oilGold: 60 });
  return f;
}
