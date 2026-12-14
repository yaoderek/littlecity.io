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
import hands from '../hands.lines';
import { boatSteps as boatRules, type BoatStep } from '@/empire/lights/sea/steps';
import { boatGuide } from './boat';
import chain from './chain.lines';
import firstRoof from './first-roof.lines';
import firstSale from './first-sale.lines';
import firstSteps from './first-steps.lines';
import promised from '@/life/lights/shore/promised.lines';
import type { PromisedPhase } from '@/life/lights/shore/promised.rules';
import { goldText, kindName } from '../words';

/** Things that happened in this sitting (the rules' events, the interface's taps). */
/** (Home 06a4) `plot`: she has tapped the pencilled plot, or built, while the afternoon's invitation was up. */
/** (Home 06b) `wish`: she has tapped a wish's picture over a door. */
export type Seen = 'discovered' | 'sail' | 'felled' | 'gathered' | 'spar' | 'asks' | 'almanac' | 'helm' | 'relit' | 'traded' | 'raidBurnt' | 'plot' | 'wish';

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
  /** The Empire's almanac has been opened once (kept with the save). */
  almanac: boolean;
  /** The piece in hand, or null (just looking). */
  inHand: string | null;
  fire: { level: number; price: number | null };
  /** The Stall: its price in gold (and, before gold, in Blocks: else null), held unplaced, standing, earning. Null: not on the tray yet. */
  stall: { price: number; blocks?: number | null; held: number; built: number; earning: number } | null;
  /** (Home 06a) The ideas the town has (the rules' `knows`): each new thing waits for its own. */
  knows: { people: boolean; orchard: boolean; gold: boolean; buying: boolean; chain?: boolean; wish?: boolean; flag?: boolean };
  /**
   * (Home 06b) The town's first chain as it stands: the garden squares of its biggest patch, a wheat field
   * found, the Windmill (its price, held unplaced, standing; null: not offered yet), plaza squares laid, a
   * bakery found.
   */
  chain?: { gardens: number; field: boolean; mill: { price: number; held: number; built: number } | null; plazas: number; bakery: boolean };
  /** (Home 06b) A wish's picture is over a door on the screen (../wanted.ts). */
  wish?: boolean;
  /** (Home 06b) The Flag is offered: it can be planted (./offer.ts `flagOffered`). Unset: as before, whenever it is held. */
  flagOffered?: boolean;
  /** (Home 06b3) What the rules' own offer of the Flag still waits for (./offer.ts `flagShort`); null or unset: offered, or not known. */
  offer?: { people: number; goods: number } | null;
  /** (Home 06b3) The wish she tapped last and what answers it, while its note stands (./answer.ts); null or unset: none. */
  asked?: Asked | null;
  /** (Home 06b) Seconds since the Flag's moment ended in this sitting (the banner up, the town gone back to its day); null: none was seen. */
  flagFor?: number | null;
  /** (Home 06a) Settlers on the sand now: off the boat with their bundles, not yet up from the shore. */
  sand: number;
  /** (Home 06a) Orchards standing. */
  orchards: number;
  /** (Home 06a) The almanac entry whose plot is pencilled on the ground now, or null. */
  plot: string | null;
  /** (Home 06a) The gold count is on the bar (src/ui/lights/count.ts `goldHere`): it comes with the first coin. */
  goldShown: boolean;
  /** (Home 06a) What one Block costs in gold now. */
  blockPrice: number;
  /** The Flag: held unplaced, raised. Null: not on the tray. */
  flag: { held: number; raised: boolean } | null;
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
  seen: ReadonlySet<Seen>;
  taught: ReadonlySet<string>;
}

/**
 * (Home 06b3) A tapped wish's answer as the note says it, from the rules' `wishAnswer`. `nearer`: the good is
 * made, and a `piece` of the bar set nearer this door would bring it. (Home 12b: the `hands` answer is gone;
 * every place works the moment it stands.)
 */
export interface Asked {
  kind: 'nearer';
  /** The producer's kind the note names (../words.ts `kindName`). */
  piece: string;
}

/** Where the hand points: a thing of the interface (a soft ring), or a thing in the town (the small arrow). */
export type Target =
  | { ui: string }
  /** A button that floats over the town (a spar's hand, a job's hand, the boat's wheel): the arrow over it. */
  | { over: string }
  /** `spot`: the marked ground for the first roof; `beside`: a marked square beside the player's houses; `second`: that square and the first roof's top, both marked. */
  /** (Home 06a) `sand`: the settlers standing on the sand; `plot`: the next free square for a tree in the Orchard's pencilled plot, marked; `stall`: the Stall. */
  /** (Home 06b3) `answer`: a square where the piece in hand would answer the tapped wish (the rules' `wouldAnswer`). */
  /** (Home 06b) `field`: the next square for the garden patch; `mill`: a square beside the patch; `plaza`: a square near the Windmill; `shop`: a square against the plaza; `loaves`: where the chain's loads set out. */
  /** (Sea 16) `pier`: the three squares in the water where a first pier would pass the rules' test, marked (those not yet built). */
  | { world: 'spot' | 'beside' | 'second' | 'fire' | 'skiff' | 'sand' | 'plot' | 'stall' | 'trader' | 'wreck' | 'discovery' | 'ripe' | 'yard' | 'cart' | 'field' | 'mill' | 'plaza' | 'shop' | 'loaves' | 'flagpole' | 'answer' | 'pier' };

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
/** A House block to add: in hand, a marked square beside the houses; else its button on the tray. */
// (Home 04: any piece the guide asks for has its square, the Flag too; none found, the hand shows nothing.)
// (Home 06a: the bar may be left on another drawer, Nature after the Orchard's trees; then the Build tab is ringed.)
const BUILD: Target = { ui: '.lc-drawer-tab[data-drawer="build"], [role="tab"][data-drawer="build"]' };
const setDown = (piece: string) => (f: Facts): readonly Target[] => (f.inHand === piece ? [{ world: 'beside' }] : [item(piece), BUILD]);
/** The Empire's almanac, its button (src/ui/lights/almanac.ts). */
const ALMANAC: Target = { ui: '[data-ui="almanac-open"]' };
const GOAL: Target = { ui: '[data-ui="goal-line"]' };
/** (Home 06a) The Orchard's drawing on the almanac's sheet (when it is open), and the Nature drawer's tab. */
const ORCHARD_DRAWING: Target = { ui: '.lc-almanac-try[data-entry="orchard"]' };
const NATURE: Target = { ui: '.lc-drawer-tab[data-drawer="nature"], [role="tab"][data-drawer="nature"]' };
const GROUND: Target = { ui: '.lc-drawer-tab[data-drawer="ground"], [role="tab"][data-drawer="ground"]' };
/** (Home 06b) The first chain is being built: gold buys things now, and no loaf has reached a home yet. */
const chaining = (f: Facts): boolean => f.chapter === 2 && f.knows.buying && !f.knows.chain && !!f.chain;
export const chained = (f: Facts): boolean => !!f.knows.chain || f.chapter > 2;
/** The garden patch is big enough to be a wheat field (the base game's four squares), or is one already. */
export const fieldLaid = (f: Facts): boolean => !!f.chain && (f.chain.field || f.chain.gardens >= 4);
export const millUp = (f: Facts): boolean => !!f.chain?.mill && f.chain.mill.built > 0;
const millAfforded = (f: Facts): boolean => !!f.chain?.mill && (f.chain.mill.held > 0 || f.gold >= f.chain.mill.price);
/**
 * (Home 06b3, line 3) From the first sale to the Flag's offer the town waits on gold, on boats and on crops, and
 * the guide said nothing for minutes (the Windmill's 90 gold is six of them). In those waits the town's own
 * next things are asked, each already in the game and each wanted by the Flag: a ripe thing to gather, a home
 * when none stands empty.
 */
const waiting = (f: Facts): boolean =>
  f.chapter === 2 && f.goldShown && !!f.stall && f.stall.earning > 0 && f.flagOffered === false && !f.flag?.raised && (f.knows.buying || f.taught.has('stall-earns'));
/** The Flag's offer still waits for people (the rules' count; a fake without it: twelve). */
export const peopleShort = (f: Facts): boolean => (f.offer ? f.offer.people > 0 : f.people < 12);
/** Blocks kept back for the chain's own pieces (the plaza square and the bakery's House) until the bakery stands. */
const kept = (f: Facts): number => (f.chain && !f.chain.bakery && !f.knows.chain ? 2 : 0);
/** (Home 06b) Seconds the guide keeps quiet after the Flag's one note, before chapter 3's own notes begin. */
export const AFTER_FLAG = 45;
/** (Home 06b) Seconds after the Flag's moment in which nothing is said at all. */
export const FLAG_HUSH = 6;
/**
 * (Home 06b) The goal card's line from the first sale to the Flag: one next thing at a time, in the guide's
 * words (the rules' own goal line promises the Flag from the first sale, long before it can be planted).
 * Null: the card keeps the rules' words (any other chapter, a town with no gold yet, the Flag raised).
 */
export function cardLine(f: Facts): string | null {
  const c = cardStop(f);
  if (c === null) return null;
  if (c === 'people') {
    // (Home 06b5) One to come reads "1 more person", not "1 more people" (seen in the seed 12 play).
    const n = f.offer ? f.offer.people : 12 - f.people;
    return chain.line(n === 1 ? 'firstchain.card-person' : 'firstchain.card-people', { n });
  }
  return chain.line(`firstchain.card-${c}`);
}
/** (Home 09) Which of the logbook's stops the goal card is on (`cardLine` says it), or null: the card keeps the rules' words. */
export type CardStop = 'sale' | 'block' | 'field' | 'mill' | 'bakery' | 'wish' | 'flag' | 'people' | 'goods';
export function cardStop(f: Facts): CardStop | null {
  // (Home 06b4) A Stall set down and earning, its first load not yet sold: the one next thing is that sale (the
  // rules' words would say "7 more people, and raise the flag", two things and neither the next).
  if (f.chapter === 2 && !f.goldShown && f.stall && f.stall.earning > 0 && !f.flag?.raised) return 'sale';
  if (f.chapter !== 2 || !f.goldShown || !f.stall || f.flag?.raised) return null;
  if (!f.knows.buying) return f.stall.earning > 0 ? 'block' : null;
  // (Home 06b3: with the bakery up the card never asks for hands; it says what the rules' offer waits for.)
  if (chaining(f) && !(fieldLaid(f) && millUp(f) && f.chain!.bakery)) {
    if (!fieldLaid(f)) return 'field';
    if (!millUp(f)) return 'mill';
    return 'bakery';
  }
  if (f.knows.chain && f.wish && !f.seen.has('wish') && !f.taught.has('wish')) return 'wish';
  if (f.flag && !f.flag.raised && f.flagOffered !== false) return 'flag';
  // (Home 06b3) What the rules' own offer still waits for: people first, then goods at one home.
  if (f.offer) return f.offer.people > 0 ? 'people' : 'goods';
  if (f.people < 12) return 'people';
  return 'goods';
}
/** (Home 06b3) A tapped wish's answer, in the note's words: the piece by name, then the plain thing to do. */
export function askedText(a: Asked): string {
  return chain.line('firstchain.answer-nearer', { piece: kindName(a.piece) });
}
/** Where a tapped wish's answer points: the piece on the bar, and once it is in hand, a marked square. */
function askedPoint(f: Facts): readonly Target[] {
  const a = f.asked;
  if (!a) return [];
  if (f.inHand !== a.piece) return [item(a.piece), BUILD];
  return [{ world: 'answer' }];
}
const flagQuiet = (f: Facts, s: number): boolean => f.flagFor !== null && f.flagFor !== undefined && f.flagFor < s;
const firstNight = (f: Facts): boolean => f.chapter <= 1 && f.night > 0 && f.night < 1;
const morning = (f: Facts): boolean => f.chapter >= 2;
/** The first evening and night, from the dusk on (Home 05d): the hours that are the fire's. */
const firstEvening = (f: Facts): boolean => f.chapter <= 1 && (firstNight(f) || (f.dusk && f.night <= 0));
const stallUp = (f: Facts): boolean => !!f.stall && f.stall.built > 0;
/** (Home 06a) The first Stall is paid for in Blocks until the town has gold: what it costs, or null (gold's price holds). */
const stallBlocks = (f: Facts): number | null => f.stall?.blocks ?? null;
/** The Stall can be paid for now. */
const stallAfforded = (f: Facts): boolean => !!f.stall && (stallBlocks(f) !== null ? f.blocks >= stallBlocks(f)! : f.gold >= f.stall.price);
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

/**
 * A chapter's beginning, marked once: its name and one line of story. (Platform 07) It waits while nothing can
 * be seen (at a helm, in a fight, while a film plays) and is said first the moment she is left; a chapter
 * already passed is done by that route, so only the latest chapter's card is ever owed.
 */
const chapterMark = (n: number, text: () => string): Step => ({ id: `chapter-${n}`, chapter: n, kind: 'read', mark: true, when: (f) => f.chapter === n, done: (f) => f.chapter > n, text });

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
    text: (f) => firstRoof.line(f.inHand === 'house' ? 'first-roof.put' : 'first-roof.pick'),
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
  {
    // Home 05d: the morning after, the promised boat lies at anchor off the wreck (lantern.system.ts) and the
    // note says what she is looking at. Before the second Block's note: a House set down is both.
    id: 'promised',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter === 2 && f.promised === 'waits' && f.homes <= f.people,
    done: (f) => f.promised === 'landing' || f.promised === 'kept',
    text: () => promised.line('promised.waits'),
    point: setDown('house'),
  },
  {
    // Home 05: the second Block, either way it is set, is the first Discovery. Both squares are marked.
    // (Home 05d: from the first dusk to the dawn the hours are the fire's: "Pick up the House again." is said
    // only by day. With the House already in hand its squares are marked at any hour.)
    id: 'second',
    chapter: 1,
    kind: 'do',
    when: (f) => f.chapter <= 2 && f.goalDone >= 1 && f.shapes < 1 && f.blocks > 0 && (f.inHand === 'house' || !firstEvening(f)),
    done: (f) => f.shapes >= 1,
    text: (f) => firstSteps.line(f.inHand === 'house' ? 'first-steps.second' : 'first-steps.pick'),
    point: (f) => (f.inHand === 'house' ? [{ world: 'second' }] : [item('house')]),
  },
  {
    // Home 05d: the first evening, a roof up: what the dusk wants of her is the fire, once it is dark.
    id: 'dusk',
    chapter: 1,
    kind: 'read',
    when: (f) => f.chapter <= 1 && f.goalDone >= 1 && f.dusk && f.night <= 0,
    done: (f) => f.night > 0 || f.chapter > 1,
    text: () => firstSteps.line('first-steps.dusk'),
  },
  {
    // The almanac's button comes with the first Discovery; the note points at it once. Never in the first
    // night (the fire's note comes first): it waits for morning.
    id: 'almanac',
    chapter: 1,
    kind: 'do',
    when: (f) => f.found >= 1 && !firstNight(f),
    done: (f) => f.almanac,
    text: () => firstSteps.line('first-steps.almanac'),
    point: () => [ALMANAC],
  },
  {
    // Home 06a4: the first afternoon's one invitation. Her roof is up and her first Discovery is found; the
    // afternoon runs on (src/life/lights/shore/runon.ts) and in it the pencilled plot is pointed out, once:
    // its little picture ringed, until she taps it or builds, or the dusk comes. Never after the first day.
    // (Not `pencil`: a note of that name was read in Home 04 and is in older saves' taught lists.)
    id: 'afternoon',
    chapter: 1,
    kind: 'do',
    when: (f) => f.chapter <= 1 && f.night <= 0 && !f.dusk && f.found >= 1 && f.pencil,
    done: (f) => f.seen.has('plot') || f.night > 0 || f.chapter > 1,
    text: () => firstSteps.line('first-steps.pencil'),
    // Ringed as a thing to look at, not a button: the picture never takes a tap (the ground under it does).
    look: { ui: '[data-ui="pencil"]' },
  },

  // ── 2. Staying ──
  chapterMark(2, () => t('Chapter 2: Staying. People must eat.')),
  {
    id: 'sail',
    chapter: 2,
    kind: 'read',
    // (Home 05d: the promised boat coming in to land is not news; nothing is said of boats while she does.)
    // (Home 06a4) No note before its thing: never on the first day or night (the first roof's neighbour
    // brings a boat within the minute, before anything of boats has been seen). The first night's lantern
    // on the water and the promised boat herself are told by their own notes; this waits for the morning.
    when: (f) => morning(f) && f.seen.has('sail') && (f.promised === null || f.promised === 'kept'),
    text: () => t('A boat! People come to settle when there are empty homes.'),
    point: () => [{ world: 'skiff' }],
  },
  {
    // Out of Blocks: a person of the town fells a tree when its hand is tapped (Home 02).
    id: 'tree',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => morning(f) && f.blocks <= 0 && f.hands.tree,
    text: () => hands.line('hands.tree'),
    point: () => [{ over: '.lc-job-hand[data-job="felling"]' }],
  },
  {
    // (Home 06b3) A wish tapped: what the rules say answers it (./answer.ts), said in the note and pointed at.
    // It stands while that wish stands unanswered (a minute at most), and is said again at each tap: the
    // guide un-teaches it when a wish is tapped (./index.ts `asked`). Never asked for by the guide itself.
    id: 'wish-answer',
    chapter: 2,
    kind: 'do',
    when: (f) => !!f.asked,
    text: (f) => (f.asked ? askedText(f.asked) : chain.line('firstchain.wants')),
    point: askedPoint,
  },
  {
    // Before the morning's other notes: the sale is a moment, and the note belongs to it.
    // (Home 06a, step 3) The first sale: one coin has risen from the Stall and the gold count has come to the
    // bar (../count.ts `goldHere`). The count is a number and nothing else: no rate is shown or spoken of.
    id: 'stall-earns',
    chapter: 2,
    kind: 'read',
    when: (f) => !!f.stall && f.stall.earning > 0 && f.goldShown,
    done: (f) => f.knows.buying || f.chapter > 2,
    text: () => firstSale.line('first-sale.sold'),
    look: { ui: '[data-ui="gold-open"]' },
  },
  {
    // Home 06a, step 4: the Blocks count has grown its price tag (../tray.ts, with the gold count); she buys one.
    // (Home 06a2: a moment too, the price tag's arrival, so it stands here before the morning's standing notes.
    // After them it was never said in the built game: "No empty homes…" held the turn for as long as she had a
    // Block.)
    id: 'buy-block',
    chapter: 2,
    kind: 'do',
    when: (f) => f.chapter === 2 && f.goldShown && !f.knows.buying && f.gold >= f.blockPrice,
    done: (f) => f.knows.buying || f.chapter > 2,
    text: () => firstSale.line('first-sale.buy'),
    point: () => [{ ui: '[data-ui="buy-blocks-1"]' }, { ui: '[data-ui="blocks-open"]' }],
  },
  // ── Home 06b, step 5: the first chain, one piece named at a time ──
  {
    // The field first: garden squares, free, from the Nature drawer. Four in one patch are a wheat field once a
    // Windmill stands within two squares (the base game's recipe); the next square is marked each time.
    id: 'chain-field',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => chaining(f) && !fieldLaid(f),
    done: (f) => fieldLaid(f) || chained(f),
    text: (f) => chain.line(f.inHand === 'garden' ? 'firstchain.field-lay' : 'firstchain.field'),
    point: (f) => (f.inHand === 'garden' ? [{ world: 'field' }] : [item('garden'), NATURE]),
  },
  {
    id: 'chain-mill',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => chaining(f) && fieldLaid(f) && !millUp(f) && millAfforded(f),
    done: (f) => millUp(f) || chained(f),
    text: (f) => chain.line(f.inHand === 'windmill' ? 'firstchain.mill-put' : 'firstchain.mill'),
    point: (f) => (f.inHand === 'windmill' ? [{ world: 'mill' }] : [item('windmill'), BUILD]),
  },
  {
    // The bakery is a shop the miller can walk to: a house opening straight onto a plaza. The plaza square first.
    id: 'chain-plaza',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => chaining(f) && millUp(f) && !f.chain!.bakery && f.chain!.plazas === 0,
    done: (f) => (!!f.chain && (f.chain.plazas > 0 || f.chain.bakery)) || chained(f),
    text: (f) => chain.line(f.inHand === 'plaza' ? 'firstchain.plaza-lay' : 'firstchain.plaza'),
    point: (f) => (f.inHand === 'plaza' ? [{ world: 'plaza' }] : [item('plaza'), GROUND]),
  },
  {
    id: 'chain-bakery',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => chaining(f) && millUp(f) && !f.chain!.bakery && f.chain!.plazas > 0,
    done: (f) => !!f.chain?.bakery || chained(f),
    text: (f) => chain.line(f.inHand === 'house' ? 'firstchain.bakery-put' : 'firstchain.bakery'),
    point: (f) => (f.inHand === 'house' ? [{ world: 'shop' }] : [item('house'), BUILD]),
  },
  // (Home 06b3: "Every third person works. More homes, more hands." stood here once all three were up. The guide
  // does not ask for hands before the Flag: a home's wish does, when she taps it (`wish-answer`, `wish-goods`).)
  // ── Home 06b3, line 3: the waits ──
  {
    id: 'town-ripe',
    rank: 'waits',
    chapter: 2,
    kind: 'do',
    again: true,
    when: (f) => waiting(f) && f.ripe,
    text: () => t('Something is ripe. Tap its bubble to gather it.'),
    point: () => [{ world: 'ripe' }],
  },
  {
    // The Flag wants twelve people, and a boat comes only for an empty home: asked each time the town is full.
    id: 'town-homes',
    rank: 'waits',
    chapter: 2,
    kind: 'do',
    again: true,
    when: (f) => waiting(f) && peopleShort(f) && f.homes <= f.people && f.blocks > kept(f) && f.sand === 0 && (f.promised === null || f.promised === 'kept'),
    text: () => t('No empty homes, so no boat comes. Add House blocks.'),
    point: setDown('house'),
  },
  {
    // People enough, and the offer waits for a second good at a home: the homes say which over their doors, and
    // the tap says the plain thing to do (a bakery nobody works: one more home).
    id: 'wish-goods',
    rank: 'waits',
    chapter: 2,
    kind: 'do',
    again: true,
    when: (f) => waiting(f) && !!f.offer && f.offer.people === 0 && f.offer.goods > 0 && !!f.wish && !f.asked && f.homes <= f.people && f.sand === 0,
    text: () => chain.line('firstchain.wish'),
    // (A wish for bread first: its answer is the bakery's, a thing she can do now. Then any.)
    point: () => [{ over: '[data-ui="wish"][data-good="loaves"]' }, { over: '[data-ui="wish"]' }],
  },
  {
    // The Windmill's price is not saved yet: said and left standing, the gold count ringed (no rate is spoken of).
    id: 'chain-save',
    rank: 'waits',
    chapter: 2,
    kind: 'standing',
    goal: true,
    when: (f) => chaining(f) && fieldLaid(f) && !millUp(f) && !!f.chain?.mill && !millAfforded(f),
    done: (f) => millUp(f) || chained(f),
    text: (f) => chain.line('firstchain.mill-save', { gold: goldText(f.chain?.mill?.price ?? 0) }),
    look: { ui: '[data-ui="gold-open"]' },
  },
  {
    // The first loaves are carried: one note, the arrow where the loads set out. Only in a town taught the chain
    // here (an older town's bread was never news).
    id: 'chain-carried',
    chapter: 2,
    kind: 'read',
    when: (f) => f.chapter === 2 && !!f.knows.chain && (f.taught.has('chain-field') || f.taught.has('chain-bakery') || f.taught.has('chain-hands')),
    done: (f) => f.chapter > 2,
    text: () => chain.line('firstchain.carried'),
    point: () => [{ world: 'loaves' }],
  },
  {
    // Home 06b, step 6: a home that lacks a good shows it as one small picture over its door (../wanted.ts). The
    // note points at the first of them; her tap opens the almanac at what would answer it, and that is the lesson.
    id: 'wish',
    chapter: 2,
    kind: 'do',
    goal: true,
    // (Home 06b3: from the bakery up, not from the first loaf: a bakery nobody works is what the wish is for.)
    when: (f) => f.chapter === 2 && (!!f.knows.chain || !!f.chain?.bakery) && !!f.wish,
    done: (f) => f.seen.has('wish') || f.chapter > 2,
    text: () => chain.line('firstchain.wish'),
    point: () => [{ over: '[data-ui="wish"]' }],
  },
  {
    // Home 06a, step 1: a boat's people stand on the sand with their bundles. Said of the rules' boats, not the
    // promised one (05d: nothing is said while she lands; her note is `homes`'). Read, with the arrow over
    // them: there is nothing to tap on the sand. It passes by her "Next" or by the town, when they have gone
    // up from the shore.
    // (Home 06a2: said only when it is true. A boat brings as many as there are empty homes, so it is said
    // only where the town has fewer homes than people while they stand there: a home taken down as she came in.)
    id: 'people',
    chapter: 2,
    kind: 'read',
    when: (f) => f.chapter === 2 && f.sand > 0 && f.homes < f.people && (f.promised === null || f.promised === 'kept'),
    done: (f) => f.chapter > 2,
    text: () => firstSale.line('first-sale.people'),
    point: () => [{ world: 'sand' }],
  },
  {
    id: 'homes',
    chapter: 2,
    kind: 'do',
    goal: true,
    // (Home 05d: never "no boat comes" on a morning a boat was promised: nothing while she lies out there or
    // comes in, and once her people are ashore, what another roof brings.)
    when: (f) => f.chapter === 2 && needPeople(f, PEOPLE_2) && f.homes <= f.people && f.blocks > 0 && f.sand === 0 && (f.promised === null || f.promised === 'kept'),
    text: (f) => (f.promised === 'kept' ? promised.line('promised.more') : t('No empty homes, so no boat comes. Add House blocks.')),
    point: setDown('house'),
  },
  {
    // Home 06a, step 2: the Orchard comes through the almanac (05c's sheet: a tap on its drawing pencils the
    // plot), never as a piece on the bar. The note leads to the button, then the drawing, then the Tree in the
    // Nature drawer, then each square of the plot in turn; it passes when an orchard stands, however made.
    id: 'orchard',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter === 2 && f.knows.people && f.orchards === 0 && !f.knows.orchard && f.sand === 0 && (f.taught.has('people') || f.taught.has('homes') || f.people >= 5),
    done: (f) => f.orchards > 0 || f.knows.orchard || f.chapter > 2,
    text: (f) => firstSale.line(f.plot !== 'orchard' ? 'first-sale.orchard' : f.inHand === 'tree' ? 'first-sale.plant' : 'first-sale.tree'),
    point: (f) => (f.plot !== 'orchard' ? [ORCHARD_DRAWING, ALMANAC] : f.inHand === 'tree' ? [{ world: 'plot' }] : [item('tree'), NATURE]),
  },
  {
    // Home 06a: one note when the Orchard is found (the rules mark the idea `orchard` at its Discovery, before
    // anyone has eaten: 06a2's words are true then).
    id: 'apples',
    chapter: 2,
    kind: 'read',
    when: (f) => f.chapter === 2 && f.knows.orchard && !stallUp(f),
    done: (f) => stallUp(f) || f.chapter > 2,
    text: () => firstSale.line('first-sale.apples'),
  },
  {
    // (Home 06a, step 3) The first Stall is paid for in Blocks (the town has no gold yet): picked from the bar
    // and set down, which is the purchase (../gate.ts).
    id: 'stall-buy',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => morning(f) && !!f.stall && f.stall.built === 0 && f.stall.held === 0 && stallAfforded(f),
    done: (f) => !!f.stall && (f.stall.built > 0 || f.stall.held > 0),
    text: (f) =>
      stallBlocks(f) !== null
        ? f.inHand === 'stall'
          ? t('Now tap the ground near your homes to set the Stall down.')
          : firstSale.line('first-sale.stall', { n: stallBlocks(f)! })
        : t('A Stall costs {gold} gold and earns by itself. Buy it from the tray.', { gold: goldText(f.stall?.price ?? 0) }),
    point: (f) => (stallBlocks(f) !== null ? setDown('stall')(f) : [item('stall'), BUILD]),
  },
  {
    id: 'stall-place',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => morning(f) && !!f.stall && f.stall.held > 0 && f.stall.built === 0,
    done: stallUp,
    text: (f) => (f.inHand === 'stall' ? t('Now tap the ground near your homes to set the Stall down.') : t('The Stall is yours. Pick it from the tray and set it down.')),
    point: setDown('stall'),
  },
  {
    id: 'ripe',
    chapter: 2,
    kind: 'do',
    when: (f) => morning(f) && f.ripe,
    done: (f) => f.seen.has('gathered'),
    text: () => t('Something is ripe. Tap its bubble to gather it.'),
    point: () => [{ world: 'ripe' }],
  },
  {
    id: 'fire',
    chapter: 2,
    kind: 'do',
    // (Home 06b3: one thing at a time. With the Flag hers to plant the Flag comes first: the timed play stood on
    // this note for four minutes, the Flag on its bar, its taps under the arrow never building the fire up.)
    // (Home 06b5: "hers to plant" as the Flag's own step reads it: on her bar, not raised, not held back by the
    // offer; an old save with no offer known plants the Flag first too.)
    when: (f) => morning(f) && f.fire.level === 0 && f.fire.price !== null && f.gold >= f.fire.price && !(f.flagOffered !== false && !!f.flag && !f.flag.raised),
    done: (f) => f.fire.level > 0,
    text: () => t('Tap the fire to build it up. More light is more land.'),
    point: () => [{ world: 'fire' }],
  },
  {
    id: 'flag',
    chapter: 2,
    kind: 'do',
    goal: true,
    // (Home 06a: one thing at a time. With the gold count just come to the bar, buying one Block comes first.
    // Home 06a2: and never in the seconds between the Stall set down and its first sale, where the built game
    // said it before the coin: an old town that has bought, or been asked to buy, is asked as before.)
    // (Home 06b: and not before it is offered, at twelve people with three goods reaching a home: ./offer.ts.)
    when: (f) => f.chapter === 2 && !!f.flag && !f.flag.raised && f.flagOffered !== false && !!f.stall && f.stall.earning > 0 && (f.knows.buying || f.taught.has('buy-block')),
    done: (f) => !!f.flag && f.flag.raised,
    text: (f) => (f.inHand === 'flag' ? t('Tap the ground in your town to plant the Flag.') : t('Pick the Flag from the tray and plant it. The town is yours.')),
    // (Home 06b: its square is open ground clear of every roof, not the nearest square beside a house, which a
    // roof could hide so the tap fell on the house and the Flag showed its red box.)
    point: (f) => (f.inHand === 'flag' ? [{ world: 'flagpole' }] : [item('flag'), BUILD]),
  },
  {
    id: 'stall-save',
    chapter: 2,
    kind: 'standing',
    goal: true,
    when: (f) => f.chapter === 2 && !!f.stall && stallBlocks(f) === null && f.stall.built === 0 && f.stall.held === 0 && f.gold < f.stall.price,
    text: (f) => t('A Stall costs {gold} gold. Discoveries pay: tap the goal for ideas to build.', { gold: goldText(f.stall?.price ?? 0) }),
    card: (f) => t('A Stall costs {gold} gold. Discoveries pay: build one of the ideas below.', { gold: goldText(f.stall?.price ?? 0) }),
    // (Ringed, not pointed at: the goal's card holds the ideas, and the note stays while the gold is saved.)
    look: GOAL,
  },
  {
    id: 'people-wait',
    chapter: 2,
    kind: 'read',
    goal: true,
    when: (f) => f.chapter === 2 && needPeople(f, PEOPLE_2) && f.homes > f.people && (f.promised === null || f.promised === 'kept'),
    text: () => t('Boats bring people while homes stand empty. More are on the way.'),
  },

  // ── 3. Into the mist ──
  {
    // (Home 06b, step 7) After the Flag's moment nothing is said for FLAG_HUSH seconds; then this one note, the
    // arrow over the beached boat; then the guide is quiet (chapter 3's own notes wait AFTER_FLAG seconds).
    // A chapter 3 opened from a save has its card as before.
    ...chapterMark(3, () => t('Chapter 3: Into the mist. Shapes show out there.')),
    when: (f) => f.chapter === 3 && !flagQuiet(f, FLAG_HUSH),
    text: (f) => (f.flagFor !== null && f.flagFor !== undefined ? chain.line('firstchain.boat') : t('Chapter 3: Into the mist. Shapes show out there.')),
    point: (f) => (f.flagFor !== null && f.flagFor !== undefined ? [{ world: 'wreck' }] : []),
  },
  // (Sea 16) The first boat, step by step: a pier, the mend, the lamp oil, the helm (./boat.ts), each read from
  // the rules' own list (`Facts.boatSteps`). They stand where `repair-save`, `repair`, `fit-out` and `helm` stood.
  ...boatGuide((f) => flagQuiet(f, AFTER_FLAG), item('dock')),
  // (Platform 07: the helm's own lesson, "Things in reach…", is cut. At a helm the guide says nothing; the sea's
  // ring round the thing in reach, with its one word and its E, and its keys line once, teach the helm.)
  {
    id: 'beacon',
    chapter: 3,
    kind: 'standing',
    goal: true,
    // (Said ashore once the helm is known, and the goal's line; at a helm it waits like everything else.)
    when: (f) => f.chapter === 3 && f.boat.repaired && (f.atHelm || f.seen.has('helm') || f.taught.has('helm') || f.taught.has('boat-cast-off')),
    done: (f) => f.seen.has('relit') || f.chapter > 3,
    text: (f) => t('Sail to the dead beacon and relight it for {gold} gold: that shore clears.', { gold: goldText(f.beaconPrice) }),
  },

  // ── 4. Not alone ──
  chapterMark(4, () => t('Chapter 4: Not alone. Smoke on the horizon.')),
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
  chapterMark(5, () => t('Chapter 5: The town works. It does what you did by hand.')),
  {
    id: 'cart',
    chapter: 5,
    kind: 'read',
    when: (f) => f.chapter >= 5 && f.carriedOnFoot,
    text: () => t('A handcart needs a paved lane. Lay Path from the maker to the seller.'),
    point: () => [{ world: 'cart' }],
  },
  {
    id: 'yard',
    chapter: 5,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 5 && f.yards > 0 && f.ships === 0,
    done: (f) => f.ships > 0,
    text: () => t('Tap the shipyard to lay down a ship.'),
    point: () => [{ world: 'yard' }],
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
    id: 'yard-build',
    chapter: 5,
    kind: 'standing',
    goal: true,
    when: (f) => f.chapter === 5 && f.yards === 0,
    text: () => t('The town needs a shipyard. The almanac shows how to make one.'),
    point: () => [ALMANAC],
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
  chapterMark(6, () => t('Chapter 6: Across the water. They will come for you.')),
  chapterMark(7, () => t('Chapter 7: The Great Light. Rebuild it, and the mist lifts.')),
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
 * fight, the flag's moment or another film), or she is at a helm (src/life/lights/at-helm). Then `advance` is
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
    almanac: false,
    inHand: 'house',
    fire: { level: 0, price: 60 },
    stall: null,
    flag: null,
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
