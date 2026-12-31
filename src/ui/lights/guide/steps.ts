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

import type { Earner } from './earner-plan';
import { item } from './item';
import { num, t } from '@/i18n';
import townStep from '@/life/lights/towns/town-step.lines';
import type { NextLight } from './next-light';
import type { NextShip } from './next-ship';
import type { RealmStep } from './realm-todo';
import { boatSteps as boatRules, type BoatStep } from '@/empire/lights/sea/steps';
import { HALF_HOUR } from './half-hour';
import type { YardPart } from './yard-plan';
import type { BreadPart } from './bread-plan';
import firstSale from './first-sale.lines';
import start from './start.lines';

/** Things that happened in this sitting (the rules' events, the interface's taps). */
/** (Home 06a4) `plot`: she has tapped the pencilled plot, or built, while the afternoon's invitation was up. */
/** (Slice 04) `dock`: she has clicked her dock. */
/** (Slice 04b) `almanac`: she has opened the Almanac; `almanac-more`: opened it with an orchard standing; `mend`: the mend asked for (its mission or the hammer clicked). */
/** (Home 32) `brought`: something came aboard at the helm (a wreck's chest, a find, a light lit). */
/** (Home 30) `ship-helm`: at the helm of a ship from her yard (`helm`: any, the first boat's too). */
export type Seen = 'discovered' | 'sail' | 'felled' | 'gathered' | 'asks' | 'helm' | 'relit' | 'traded' | 'plot' | 'dock' | 'almanac' | 'almanac-more' | 'mend' | 'sailed' | 'brought' | 'ship-helm';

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
  /** The sky's dusk is on (the first evening, before the first night falls). */
  dusk: boolean;
  boat: { repaired: boolean; cost: number; pier?: boolean };
  atHelm: boolean;
  /** A trader is at the shore; a raid is under way; a gun's bubble is up. */
  trader: boolean;
  raid: boolean;
  /** (Fighting 03b) What is said of a raid now (the warning, the shore's line till the keel, the end line), or null. */
  raidSaid: string | null;
  gun: boolean;
  yards: number;
  ships: number;
  /** (Home 36) A house of hers stands by the light's edge, and has carried it on over new ground. Absent: not looked at. */
  claimed?: boolean;
  /** (Sea 34) Her ships afloat: launched, not on a slip (absent: as `ships`). "Take the helm" waits for one. */
  afloat?: number;
  /** (Home 18) Her first trade route or great work, whichever can be done now, and which are done (./realm-todo.ts). */
  realm?: RealmStep | null;
  realmDone?: ReadonlySet<string>;
  /** (Sea 16) The first boat's four steps as the rules give them (`Empire.boatSteps()`): empty before chapter 3 and once she has cast off. */
  boatSteps?: readonly BoatStep[];
  /** (Slice 04) What one Dock costs in gold besides its Block. */
  dockGold?: number;
  /**
   * Her shipyard to build: its slip where the guide plans it (./yard-plan.ts), and the Blocks short for it; null: none planned.
   * Once a yard stands, `part` is `slip` only while a Dock of it is gone (`tier` 0), else null.
   */
  yard?: { part: YardPart | null; short: number; tier?: number } | null;
  /** (Slice 04) The nearest thing in the mist worth sailing to, by kind; null: none; absent: not known yet. */
  sailTo?: 'wreck' | 'beacon' | 'find' | null;
  /** (Sea 47) Where that is (columns). */
  sailAt?: { x: number; z: number } | null;
  /** (Home 41) The first sail's errand is still open: no beacon lit yet in any sitting, and no wreck emptied or a beacon the nearest thing. */
  errand?: boolean;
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
  /**
   * (Home 30) What would earn her more now, while she waits for the boat's gold or the first ship's (./earner-plan.ts): what
   * to build, the gold a second it adds, the Blocks short for it. Null or absent: nothing to offer.
   */
  earn?: { kind: Earner; gain: number; short: number } | null;
  /**
   * (Home 47) Houses help what stands near them. `sells`: since her stall sold, a house has joined a building that sells (or no
   * square is good for one); `gain`: gold a second the good square brings. `works`: her first block works with no house by it, by name,
   * and the Blocks a minute a house there adds (null: she has none, or one has had its house). Absent: not looked at.
   */
  helps?: { sells: boolean; gain: number; works: { name: string; gain: number } | null };
  /** (Home 30) Her shops, and her bakeries, standing. */
  shops?: number;
  bakeries?: number;
  /**
   * (Neighbours 09) The town in sight's step (src/life/lights/towns/town-step.ts): her name, what to do (hail her, ask
   * her to join for `gold`). Absent or null: none.
   */
  town?: { name: string; act: 'join' | 'sorry'; gold?: number } | null;
  /**
   * (Neighbours 09b) The next lighthouse's line in the Missions (./next-light.ts): its words, what stands in the way, where
   * it is. Absent or null: none (before chapter 4, or every light lit).
   */
  light?: NextLight | null;
  /** (Neighbours 09b) The chain's numbers lit now (a next-light line that has left is ticked if its light is lit). */
  lit?: ReadonlySet<number>;
  /** (Neighbours 09) Her Cannons standing. Absent: not counted. */
  cannons?: number;
  /** (Home 33) The ship she builds next, and her name (./next-ship.ts). Absent or null: none. */
  next?: (NextShip & { name: string }) | null;
  seen: ReadonlySet<Seen>;
  taught: ReadonlySet<string>;
}

/** Where the hand points: a thing of the interface (a soft ring), or a thing in the town (the small arrow). */
export type Target =
  | { ui: string }
  /** A button that floats over the town (a job's hand, the boat's wheel): the arrow over it. */
  | { over: string }
  /** `spot`: the marked ground for the first roof; `beside`: a marked square beside the player's houses; `second`: that square and the first roof's top, both marked. */
  /** (Home 06a) `sand`: the settlers standing on the sand; `plot`: the next free square for a tree in the Orchard's pencilled plot, marked; `stall`: the Stall. */
  /** (Sea 16) `pier`: the three squares in the water where a first pier would pass the rules' test, marked (those not yet built). */
  /** (Home 36) `claim`: the square by the light's edge where a house claims the most new ground. */
  /** (Home 47) `near`: the good square for a house near her stall; `near-works`: the one near her first block works. */
  /** (Slice 04) `dock`: her dock's head; `part`: the shipyard's next part's squares, pale on the ground. */
  /** (Slice 04c) `tree`: the nearest tree she may fell. (Slice 04e) `bread`: the bread chain's next part's squares, pale on the ground. */
  /** (Sea 27) `boat`: her mended boat (or the ship she sails) as she lies, over her masthead: a click on her takes the helm. */
  /** (Neighbours 09) `town`: the town in sight's banner, over her roofs. (09b) `light`: the next lighthouse's tower. */
  | { world: 'spot' | 'beside' | 'second' | 'fire' | 'skiff' | 'sand' | 'plot' | 'stall' | 'trader' | 'wreck' | 'discovery' | 'ripe' | 'yard' | 'pier' | 'claim' | 'near' | 'near-works' | 'dock' | 'part' | 'tree' | 'bread' | 'earn' | 'boat' | 'ship' | 'town' | 'light' };

export interface Step {
  id: string;
  /** The chapter it belongs to: "Show the guide again" starts over from the chapter being played. */
  chapter: number;
  kind: 'do' | 'read' | 'standing';
  /** It moves the chapter's goal on (The town asks leads with it). */
  goal?: true;
  /**
   * (Home 36) It is said by itself: `start`, the short guided part (two houses, a tree, new ground, a stall, an orchard);
   * `danger`, a raid. Every other step is silent till she clicks its mission (Derek, 2026-12-24: "Trigger the mission only
   * when the mission is clicked"). `hand`: only the pointing hand comes by itself (Sea 46: on her boat the moment she floats).
   */
  says?: 'start' | 'danger' | 'hand';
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
  /** (Sea 46) A few words over the hand itself, in place of the note, while the thing is on the screen. */
  hand?(f: Facts): string;
  /** Where to point, the first that is on the screen. */
  point?(f: Facts): readonly Target[];
  /** A thing of the interface the note is about (ringed, when nothing of the interface is pointed at). */
  look?: { ui: string } | ((f: Facts) => { ui: string } | null);
  /** Its line inside The town asks, where it differs (the card is already open there). */
  card?(f: Facts): string;
}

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
const needPeople = (f: Facts, n: number): boolean => f.people < n;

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
    says: 'danger',
    when: (f) => f.raidSaid !== null,
    text: (f) => f.raidSaid ?? '',
  },
  // ── 1. Landfall ──
  {
    id: 'roof',
    chapter: 1,
    kind: 'do',
    goal: true,
    says: 'start',
    when: (f) => f.chapter <= 1 && f.goalDone < 1,
    done: (f) => f.goalDone >= 1 || f.chapter > 1,
    // (Home 04: at most eight words, and never "marked": the square glows where one is found. Home 36: one line, whether
    // or not the House is in hand: the hand at it says the rest.)
    text: () => start.line('start.house'),
    point: (f) => (f.inHand === 'house' ? [{ world: 'spot' }] : [item('house')]),
  },
  // ── 2, 3. (Slice 04) The first half hour: a stall, something for it to sell, the boat mended, her dock, the
  // shipyard part by part, a ship, the helm (./half-hour.ts). (Platform 29: the first night asks nothing: its spars
  // and the boat they promised are cut.) Nothing else of the old opening is asked.
  ...HALF_HOUR,

  // ── 4. Not alone ──
  {
    id: 'trader',
    chapter: 4,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 4 && f.trader,
    done: (f) => f.seen.has('traded'),
    text: () => t('A trader is here! See what’s for sale.'),
    point: () => [{ world: 'trader' }],
  },
  {
    id: 'cannon',
    chapter: 4,
    kind: 'read',
    goal: true,
    when: (f) => f.chapter === 4 && f.goalDone >= 1 && !f.raid,
    // (Neighbours 09) Done once a Cannon stands: it stayed the first line of the Missions till the chapter ended.
    done: (f) => (f.cannons ?? 0) > 0,
    text: () => t('Raiders will come out of the mist. Set a Cannon by the shore.'),
    look: item('cannon'),
  },

  {
    // (Neighbours 09) The town in sight's line in the Missions (./todo.ts `townStops`), tapped: how it is done, said
    // here, the hand on her banner (else on the boat that takes her there). Never said by itself: only when tapped.
    id: 'town',
    chapter: 4,
    kind: 'do',
    when: () => false,
    done: (f) => !f.town,
    text: (f) => {
      const tw = f.town;
      if (!tw) return '';
      return townStep.line(tw.act === 'sorry' ? 'town-step.sorry' : 'town-step.join', { town: tw.name, gold: num(tw.gold ?? 0) });
    },
    point: (f) => (f.town ? [{ world: 'town' }, { world: 'boat' }] : []),
  },
  {
    // (Lighthouses 10) The goal's line in the Missions (./todo.ts `lightStops`), tapped: what holds it or how it is done, said here; the hand on its tower, else on the boat
    // that takes her there. Never said by itself: only when tapped.
    id: 'light',
    chapter: 4,
    kind: 'do',
    when: () => false,
    done: (f) => !f.light,
    text: (f) => f.light?.how ?? '',
    point: (f) => (f.light ? [{ world: 'light' }, { world: 'boat' }] : []),
  },

  // ── 5. The town works ──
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
  /**
   * `paused`: the note cannot be seen now (only what was done is marked): `outOfSight`. `speaks`: which steps may be said
   * now (the game's guide: `speaksOf`); left out, every step may, as a test walks the whole story.
   */
  o: { paused?: boolean; speaks?: (s: Step) => boolean } = {},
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
  // (Fighting 26b) While a raid is on only the raid speaks: between its own lines the note is put away.
  if (f.raid && f.raidSaid === null) {
    p.showing = null;
    return { step: null, changed };
  }
  const speaks = o.speaks ?? ((): boolean => true);
  const wanted = (s: Step): boolean => !p.taught.has(s.id) && speaks(s) && s.when(f);
  const current = p.showing ? (steps.find((s) => s.id === p.showing) ?? null) : null;
  if (current) {
    p.shownFor += dt;
    if (p.taught.has(current.id)) p.showing = null;
    else if (!current.when(f) || !speaks(current)) {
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

/** (Home 36) What the guide says by itself: the start's few steps, the hand on her mended boat and a danger, nothing else. */
export const speaksOf = (s: Step): boolean => s.says !== undefined;

/**
 * (Home 36) What a mission she has clicked says now: of its steps, the one wanted, else the first not done that has
 * somewhere to point. Null: nothing to say (she is short of nothing, or it is over).
 */
export function missionStep(steps: readonly Step[], ids: readonly string[], f: Facts): Step | null {
  const list = ids.map((id) => steps.find((s) => s.id === id)).filter((s): s is Step => !!s && !s.mark);
  return list.find((s) => s.when(f) && !s.done?.(f)) ?? list.find((s) => !s.done?.(f) && (s.point?.(f).length ?? 0) > 0) ?? null;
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
    dusk: false,
    boat: { repaired: false, cost: 20 },
    atHelm: false,
    trader: false,
    raid: false,
    raidSaid: null,
    gun: false,
    yards: 0,
    ships: 0,
    seen: new Set(),
    taught: new Set(),
    ...over,
  };
  // (Sea 16) The boat's steps by the rules' own word for these facts (a pier standing unless said otherwise, the
  // never cast off), as the game's Empire would give them.
  if (!over.boatSteps) f.boatSteps = boatRules({ chapter: f.chapter, gold: f.gold, repaired: f.boat.repaired, pier: f.boat.pier ?? true, sailed: false, mendGold: f.boat.cost });
  return f;
}
