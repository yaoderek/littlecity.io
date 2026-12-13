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
import kitLines from '@/life/lights/sea/kit.lines';
import { goldText } from '../words';

/** Things that happened in this sitting (the rules' events, the interface's taps). */
export type Seen = 'discovered' | 'sail' | 'felled' | 'fished' | 'gathered' | 'spar' | 'asks' | 'almanac' | 'helm' | 'relit' | 'traded' | 'raidBurnt';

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
  /** The piece in hand, or null (just looking). */
  inHand: string | null;
  fire: { level: number; price: number | null };
  /** The Stall: its price, held unplaced, standing, earning. Null: not on the tray yet. */
  stall: { price: number; held: number; built: number; earning: number } | null;
  /** A building of the player's stands shut for want of a worker. */
  shut: boolean;
  /** The Flag: held unplaced, raised. Null: not on the tray. */
  flag: { held: number; raised: boolean } | null;
  ripe: boolean;
  /** The town's pencilled suggestion is on the screen. */
  pencil: boolean;
  /** A spar's hand is offered on the sand (the first night). */
  sparHand: boolean;
  /** The jobs' hands on screen now. */
  hands: { tree: boolean; fisher: boolean };
  /** (`oil`: the lamp oil is aboard; she cannot cast off without it.) */
  boat: { repaired: boolean; cost: number; oil?: boolean };
  beaconPrice: number;
  atHelm: boolean;
  /** A trader is at the shore; a raid is under way; a gun's bubble is up. */
  trader: boolean;
  raid: boolean;
  gun: boolean;
  /** Goods are carried, none by handcart. */
  carriedOnFoot: boolean;
  yards: number;
  ships: number;
  /** A cog lies idle and a friendly town has no route. */
  cogToSend: boolean;
  seen: ReadonlySet<Seen>;
  taught: ReadonlySet<string>;
}

/** Where the hand points: a thing of the interface (a soft ring), or a thing in the town (the small arrow). */
export type Target =
  | { ui: string }
  /** A button that floats over the town (a spar's hand, a job's hand, the boat's wheel): the arrow over it. */
  | { over: string }
  /** `spot`: the marked ground for the first roof; `beside`: a marked square beside the player's houses. */
  | { world: 'spot' | 'beside' | 'fire' | 'skiff' | 'trader' | 'wreck' | 'discovery' | 'ripe' | 'shut' | 'yard' | 'cart' };

export interface Step {
  id: string;
  /** The chapter it belongs to: "Show the guide again" starts over from the chapter being played. */
  chapter: number;
  kind: 'do' | 'read' | 'standing';
  /** It moves the chapter's goal on (The town asks leads with it). */
  goal?: true;
  /** It is said at the helm too (everything else waits while the interface is put away). */
  aboard?: true;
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
const setDown = (piece: string) => (f: Facts): readonly Target[] => (f.inHand === piece ? (piece === 'house' ? [{ world: 'beside' }] : []) : [item(piece)]);
const BLOCKS = { ui: '[data-ui="blocks-open"]' };
const GOAL: Target = { ui: '[data-ui="goal-line"]' };
const firstNight = (f: Facts): boolean => f.chapter <= 1 && f.night > 0 && f.night < 1;
const morning = (f: Facts): boolean => f.chapter >= 2;
const stallUp = (f: Facts): boolean => !!f.stall && f.stall.built > 0;
const needPeople = (f: Facts, n: number): boolean => f.people < n;

/** The people chapter 2 and chapter 5 ask for (the rules' FIRST_SETTLERS and CH5.people). */
const PEOPLE_2 = 12;
const PEOPLE_5 = 80;

/** A chapter's beginning, marked once: its name and one line of story. */
const chapterMark = (n: number, text: () => string): Step => ({ id: `chapter-${n}`, chapter: n, kind: 'read', aboard: true, when: (f) => f.chapter === n, text });

export const STEPS: readonly Step[] = [
  // ── 1. Landfall ──
  {
    id: 'roof',
    chapter: 1,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter <= 1 && f.goalDone < 1,
    done: (f) => f.goalDone >= 1 || f.chapter > 1,
    text: (f) => (f.inHand === 'house' ? t('The House is in your hand. Tap the marked ground to put up a roof.') : t('Pick up the House, then tap the ground by the fire.')),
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
    text: () => t('Night. Tap a spar on the sand to feed the fire.'),
    // (Never the fire itself: a tap on it in the night throws one of the player's blocks on.)
    point: () => [{ over: '[data-ui="spar-hand"]' }],
  },
  {
    id: 'night-low',
    chapter: 1,
    kind: 'read',
    when: (f) => firstNight(f) && f.seen.has('spar'),
    text: () => t('Each spar brings something out of the dark. Nothing is lost if it burns low.'),
  },
  {
    // The first house is the first Discovery: said as it happens, in whatever chapter.
    id: 'discovery',
    chapter: 1,
    kind: 'read',
    when: (f) => f.seen.has('discovered'),
    text: () => t('A new kind of building is a Discovery. It pays Blocks and gold.'),
    point: () => [{ world: 'discovery' }],
  },
  {
    id: 'second',
    chapter: 1,
    kind: 'do',
    when: (f) => f.chapter <= 2 && f.goalDone >= 1 && f.placed < 2 && f.blocks > 0,
    done: (f) => f.placed >= 2,
    text: () => t('Each piece costs one Block. Add another beside it: room for more people.'),
    point: setDown('house'),
    look: BLOCKS,
  },
  {
    id: 'blocks',
    chapter: 1,
    kind: 'read',
    when: (f) => f.chapter <= 2 && f.placed >= 2,
    text: () => t('Blocks are all you build with. More come from discoveries, trees, the tide and trade.'),
    look: BLOCKS,
  },
  {
    // The quiet of the first evening: what the pencil on the ground is, and where the town's ideas are kept.
    id: 'pencil',
    chapter: 1,
    kind: 'do',
    when: (f) => f.pencil && f.goalDone >= 1 && !firstNight(f) && f.taught.has('blocks'),
    done: (f) => f.seen.has('asks') && f.taught.has('blocks'),
    text: () => t('An idea is pencilled on the ground. Tap the goal to see how to build it.'),
    // (Only the goal is pointed at: an arrow over the pencil too was followed instead of the words.)
    point: () => [GOAL, { ui: '[data-ui="asks-open"]' }],
  },

  // ── 2. Staying ──
  chapterMark(2, () => t('Chapter 2: Staying. People must eat.')),
  {
    id: 'asks',
    chapter: 2,
    kind: 'do',
    when: morning,
    done: (f) => f.seen.has('asks'),
    text: () => t('Tap here any time: your people say what they want next.'),
    point: () => [GOAL, { ui: '[data-ui="asks-open"]' }],
  },
  {
    id: 'almanac',
    chapter: 2,
    kind: 'do',
    when: (f) => morning(f) && f.taught.has('discovery'),
    done: (f) => f.seen.has('almanac'),
    text: () => t('Every building you can discover is in the almanac. Tap it.'),
    point: () => [{ ui: '[data-ui="guide-button"]' }],
  },
  {
    id: 'sail',
    chapter: 2,
    kind: 'read',
    when: (f) => f.seen.has('sail'),
    text: () => t('A boat! People come to settle when there are empty homes.'),
    point: () => [{ world: 'skiff' }],
  },
  {
    id: 'fish',
    chapter: 2,
    kind: 'do',
    when: (f) => morning(f) && f.hands.fisher,
    done: (f) => f.seen.has('fished'),
    text: () => t('Gold by hand: tap the hand over the fisher.'),
    point: () => [{ over: '.lc-job-hand[data-job="fishing"]' }],
  },
  {
    id: 'fell',
    chapter: 2,
    kind: 'do',
    when: (f) => morning(f) && f.hands.tree,
    done: (f) => f.seen.has('felled'),
    text: () => t('Blocks by hand: tap the hand over a tree.'),
    point: () => [{ over: '.lc-job-hand[data-job="felling"]' }],
  },
  {
    id: 'no-blocks',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => morning(f) && f.blocks <= 0,
    text: () => t('Out of Blocks. Fell a tree by hand, or tap Blocks to buy some.'),
    point: () => [{ over: '.lc-job-hand[data-job="felling"]' }],
    look: BLOCKS,
  },
  {
    id: 'homes',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter === 2 && needPeople(f, PEOPLE_2) && f.homes <= f.people && f.blocks > 0,
    text: () => t('No empty homes, so no boat comes. Add House blocks.'),
    point: setDown('house'),
  },
  {
    id: 'stall-buy',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => morning(f) && !!f.stall && f.stall.built === 0 && f.stall.held === 0 && f.gold >= f.stall.price,
    done: (f) => !!f.stall && (f.stall.built > 0 || f.stall.held > 0),
    text: (f) => t('A Stall costs {gold} gold and earns by itself. Buy it from the tray.', { gold: goldText(f.stall?.price ?? 0) }),
    point: () => [item('stall')],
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
    id: 'shut',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => morning(f) && f.shut && f.blocks > 0,
    text: () => t('A building with nobody to work it is shut. Build a home beside it.'),
    point: (f) => (f.inHand === 'house' ? [{ world: 'shut' }] : [item('house')]),
  },
  {
    id: 'stall-earns',
    chapter: 2,
    kind: 'read',
    when: (f) => !!f.stall && f.stall.earning > 0 && f.rate > 0,
    text: () => t('The Stall earns by itself now. This is your gold each second.'),
    look: { ui: '[data-ui="rate"]' },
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
    when: (f) => morning(f) && f.fire.level === 0 && f.fire.price !== null && f.gold >= f.fire.price,
    done: (f) => f.fire.level > 0,
    text: () => t('Tap the fire to build it up. More light is more land.'),
    point: () => [{ world: 'fire' }],
  },
  {
    id: 'flag',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter === 2 && !!f.flag && !f.flag.raised && !!f.stall && f.stall.earning > 0,
    done: (f) => !!f.flag && f.flag.raised,
    text: (f) => (f.inHand === 'flag' ? t('Tap the ground in your town to plant the Flag.') : t('Pick the Flag from the tray and plant it. The town is yours.')),
    point: setDown('flag'),
  },
  {
    id: 'stall-save',
    chapter: 2,
    kind: 'standing',
    goal: true,
    when: (f) => f.chapter === 2 && !!f.stall && f.stall.built === 0 && f.stall.held === 0 && f.gold < f.stall.price,
    text: (f) =>
      f.hands.fisher
        ? t('A Stall costs {gold} gold. Fish by hand to earn it.', { gold: goldText(f.stall?.price ?? 0) })
        : t('A Stall costs {gold} gold. Discoveries pay: tap the goal for ideas to build.', { gold: goldText(f.stall?.price ?? 0) }),
    card: (f) =>
      f.hands.fisher
        ? t('A Stall costs {gold} gold. Fish by hand to earn it.', { gold: goldText(f.stall?.price ?? 0) })
        : t('A Stall costs {gold} gold. Discoveries pay: build one of the ideas below.', { gold: goldText(f.stall?.price ?? 0) }),
    point: (f) => (f.hands.fisher ? [{ over: '.lc-job-hand[data-job="fishing"]' }] : []),
    // (Ringed, not pointed at: the goal's card holds the ideas, and the note stays while the gold is saved.)
    look: (f) => (f.hands.fisher ? null : GOAL),
  },
  {
    id: 'people-wait',
    chapter: 2,
    kind: 'read',
    goal: true,
    when: (f) => f.chapter === 2 && needPeople(f, PEOPLE_2) && f.homes > f.people,
    text: () => t('Boats bring people while homes stand empty. More are on the way.'),
  },

  // ── 3. Into the mist ──
  chapterMark(3, () => t('Chapter 3: Into the mist. Shapes show out there.')),
  {
    id: 'repair-save',
    chapter: 3,
    kind: 'standing',
    goal: true,
    when: (f) => f.chapter === 3 && !f.boat.repaired && f.gold < f.boat.cost,
    text: (f) => kitLines.line('kit.guide-save', { gold: f.boat.cost }),
    look: { ui: '[data-ui="rate"]' },
  },
  {
    id: 'repair',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 3 && !f.boat.repaired && f.gold >= f.boat.cost,
    done: (f) => f.boat.repaired,
    text: () => t('Tap the wreck on the beach to repair the boat.'),
    point: () => [{ over: '[data-ui="sea-repair"]' }, { world: 'wreck' }],
  },
  {
    // (Sea, order 04) A fresh mend has no lamp oil: its crate on the pier is pointed at until it is bought.
    id: 'fit-out',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 3 && f.boat.repaired && f.boat.oil === false && !f.seen.has('relit'),
    done: (f) => f.boat.oil !== false,
    text: () => kitLines.line('kit.guide-oil'),
    point: () => [{ over: '[data-ui="sea-kit-oil"]' }],
  },
  {
    id: 'helm',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 3 && f.boat.repaired && f.boat.oil !== false && !f.atHelm && !f.seen.has('relit'),
    done: (f) => f.seen.has('helm'),
    text: () => t('Tap the wheel over the boat to take the helm.'),
    point: () => [{ over: '[data-ui="sea-helm"]' }],
  },
  {
    id: 'reach',
    chapter: 3,
    kind: 'read',
    aboard: true,
    // (The keys are the helm's own hint: src/empire/jobs/helm.ts.)
    when: (f) => f.atHelm,
    text: () => t('Things in reach show a pill. Press E or tap it to act.'),
  },
  {
    id: 'beacon',
    chapter: 3,
    kind: 'standing',
    goal: true,
    aboard: true,
    when: (f) => f.chapter === 3 && f.boat.repaired && (f.atHelm || f.seen.has('helm') || f.taught.has('helm')),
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
    id: 'raid',
    chapter: 4,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 4 && f.raid,
    text: (f) => (f.gun ? t('Raiders! Tap the bubble over a cannon to man the gun yourself.') : t('Raiders! A Cannon by the shore sees them off.')),
    point: (f) => (f.gun ? [{ over: '[data-ui="gun-bubble"]' }] : [item('cannon')]),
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
    point: () => [{ ui: '[data-ui="guide-button"]' }],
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
  /** `paused`: the note cannot be seen now (only what was done is marked). `only`: the steps that may be said now. */
  o: { paused?: boolean; only?(s: Step): boolean } = {},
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
  const wanted = (s: Step): boolean => !p.taught.has(s.id) && (o.only?.(s) ?? true) && s.when(f);
  const current = p.showing ? (steps.find((s) => s.id === p.showing) ?? null) : null;
  if (current) {
    p.shownFor += dt;
    if (p.taught.has(current.id)) p.showing = null;
    else if (!(o.only?.(current) ?? true)) p.showing = null;
    else if (!current.when(f)) {
      // No longer wanted: acted on if it was read long enough, else it comes back when wanted again.
      if (p.shownFor >= ACTED) teach(current.id);
      p.showing = null;
    } else if (current.kind === 'read' && p.shownFor >= READ && steps.some((s) => s !== current && wanted(s))) {
      teach(current.id);
      p.showing = null;
    }
  }
  const first = steps.find(wanted) ?? null;
  const held = p.showing ? (steps.find((s) => s.id === p.showing) ?? null) : null;
  // The one on screen holds a moment against a more pressing one.
  const step = held && first && held !== first && p.shownFor < HOLD ? held : first;
  if ((step?.id ?? null) !== p.showing) {
    p.showing = step?.id ?? null;
    p.shownFor = 0;
  }
  return { step, changed };
}

/** The single next thing toward the chapter's goal (The town asks leads with it), or null. */
export function firstThing(steps: readonly Step[], f: Facts): string | null {
  const s = steps.find((x) => x.goal && x.when(f) && !x.done?.(f));
  return s ? (s.card?.(f) ?? s.text(f)) : null;
}

/** The steps an empire opened at `chapter` without a guide's memory counts as taught: every earlier chapter's. */
export function taughtBefore(steps: readonly Step[], chapter: number): string[] {
  return steps.filter((s) => s.chapter < chapter).map((s) => s.id);
}

/** The steps' own facts for a test or a fake: a new empire at landfall, the House in hand. */
export function factsAt(over: Partial<Facts> = {}): Facts {
  return {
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
    inHand: 'house',
    fire: { level: 0, price: 60 },
    stall: null,
    shut: false,
    flag: null,
    ripe: false,
    pencil: false,
    sparHand: true,
    hands: { tree: false, fisher: false },
    boat: { repaired: false, cost: 20 },
    beaconPrice: 900,
    atHelm: false,
    trader: false,
    raid: false,
    gun: false,
    carriedOnFoot: false,
    yards: 0,
    ships: 0,
    cogToSend: false,
    seen: new Set(),
    taught: new Set(),
    ...over,
  };
}
