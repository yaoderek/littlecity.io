// (Home 09) The logbook's To do: the story's next steps in order, as short orders, each with a small drawing
// of the thing, what it costs or needs and what it pays. Owner: Home.
//
// One source. The first line is always what the guide's goal card says now: the card's own stop (./steps.ts
// `cardStop`) from the first sale to the Flag; else the stop of the guide's first goal step (`firstStep`), and
// a goal step no stop owns is listed as itself, in its own words. The lines after it are the next stops of
// the story, in order, not yet done. A stop is no second copy of the guide's rules: it names the guide's
// steps it is (`steps`, where a tap on it points: ../logbook.ts) and reads whether it is done from the same
// facts the steps read (the same predicates, exported from ./steps.ts).
//
// The list is open. A stop the guide does not own (Sea 16's boat, read from the rules' `boatSteps()` through
// ./boat.ts `boatLog`) is added by giving `todoRows` more stops: see `boatStops`, which makes one stop per
// rules' step. Anything with an id, a done and a short order can join, at its place in the story.

import { SHAPE_ENTRY, PAY } from '@/life/lights/home/first-shape/first-shape.rules';
import { SPECIAL } from '@/empire/lights/tuning';
import type { Good } from '../api';
import lines from '../logbook.lines';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { townInSight } from '@/life/lights/towns/hail';
import { contentOf } from '@/empire/lights/shared/content';
import { nameOf } from '@/life/lights/lighthouses/chain';
import mole, { N as MOLE_N } from '@/life/lights/lighthouses/mole/mole.rules';
import townLines from '@/life/lights/sea/acts/towns.lines';
import { todosOf } from '@/life/lights/todo';
import { goldText, goodName } from '../words';
import { BOAT_STEP_IDS, boatLog } from './boat';
import { cardLine, cardStop, chained, fieldLaid, firstStep, millUp, peopleShort, STEPS, type Facts, type Step } from './steps';

/** The small drawing: the tray's picture of a piece, a building's drawing (an almanac entry), a good, a Block, the boat. */
export type TodoPicture = { icon: string } | { entry: string } | { good: Good } | { block: true } | { boat: true };
/** What it costs: Blocks, or gold; `free`: nothing. */
export interface TodoCost {
  blocks?: number;
  gold?: number;
  free?: true;
}
/** What it pays: Blocks, gold (a sum, or `true`: it earns gold), or a good the town will make. */
export interface TodoPay {
  blocks?: number;
  gold?: number | true;
  good?: Good;
}

export interface TodoStop {
  id: string;
  /** The guide's steps it is, in the order they come (a tap on its line shows the first that is wanted). */
  steps: readonly string[];
  /** In the story now (a thing the town may never be asked is not listed until it is). Default: always. */
  want?(f: Facts): boolean;
  done(f: Facts): boolean;
  text(f: Facts): string;
  picture(f: Facts): TodoPicture;
  cost?(f: Facts): TodoCost | null;
  pays?(f: Facts): TodoPay | null;
  /** (Platform 13) Where it is done, on the world (columns): a show's to-do (src/life/lights/todo.ts). */
  at?: { x: number; z: number };
}

export interface TodoRow {
  id: string;
  text: string;
  picture: TodoPicture;
  cost: TodoCost | null;
  pays: TodoPay | null;
  done: boolean;
  /** The guide's steps it is (where a tap points). */
  steps: readonly string[];
  /** (Platform 13) Where it is done, on the world (columns), for a show's to-do that has one. */
  at?: { x: number; z: number };
}

const stallUp = (f: Facts): boolean => !!f.stall && f.stall.built > 0;

/** The story from landfall to the Flag and the beacon, in order. The boat's steps go in where `BOAT` stands. */
export const STOPS: readonly TodoStop[] = [
  {
    id: 'roof',
    steps: ['roof'],
    done: (f) => f.goalDone >= 1 || f.chapter > 1,
    text: () => lines.line('logbook.roof'),
    picture: () => ({ icon: 'house' }),
    cost: () => ({ blocks: 1 }),
  },
  {
    id: 'second',
    steps: ['second'],
    done: (f) => f.shapes >= 1 || f.chapter > 2,
    text: () => lines.line('logbook.second'),
    picture: () => ({ entry: SHAPE_ENTRY.beside }),
    cost: () => ({ blocks: 1 }),
    pays: () => ({ blocks: PAY.first }),
  },
  {
    id: 'stall',
    steps: ['stall-buy', 'stall-place'],
    done: (f) => stallUp(f) || f.chapter > 2,
    text: () => lines.line('logbook.stall'),
    picture: () => ({ icon: 'stall' }),
    cost: (f) => (!f.stall ? null : f.stall.blocks != null ? { blocks: f.stall.blocks } : { gold: f.stall.price }),
    pays: () => ({ gold: true }),
  },
  {
    id: 'block',
    steps: ['buy-block'],
    done: (f) => f.knows.buying || f.chapter > 2,
    text: () => lines.line('logbook.block'),
    picture: () => ({ block: true }),
    cost: (f) => (f.blockPrice > 0 ? { gold: f.blockPrice } : null),
    pays: () => ({ blocks: 1 }),
  },
  {
    id: 'field',
    steps: ['chain-field'],
    done: (f) => fieldLaid(f) || chained(f),
    text: () => lines.line('logbook.field'),
    picture: () => ({ icon: 'garden' }),
    cost: () => ({ free: true }),
    pays: () => ({ good: 'grain' }),
  },
  {
    id: 'mill',
    steps: ['chain-mill', 'chain-save'],
    done: (f) => millUp(f) || chained(f),
    text: () => lines.line('logbook.mill'),
    picture: () => ({ icon: 'windmill' }),
    // (Home 06b5) Its price is known before its step: the tray's while it is offered, else the rules' first price
    // (before, the line showed only flour until chapter 2 put the Windmill on the tray).
    cost: (f) => ({ gold: f.chain?.mill?.price || SPECIAL.windmill.price }),
    pays: () => ({ good: 'flour' }),
  },
  {
    id: 'plaza',
    steps: ['chain-plaza'],
    done: (f) => (!!f.chain && (f.chain.plazas > 0 || f.chain.bakery)) || chained(f),
    text: () => lines.line('logbook.plaza'),
    picture: () => ({ icon: 'plaza' }),
    cost: () => ({ free: true }),
  },
  {
    id: 'bakery',
    steps: ['chain-bakery'],
    done: (f) => !!f.chain?.bakery || chained(f),
    text: () => lines.line('logbook.bakery'),
    picture: () => ({ icon: 'house' }),
    cost: () => ({ blocks: 1 }),
    pays: () => ({ good: 'loaves' }),
  },
  {
    id: 'wish',
    steps: ['wish'],
    want: (f) => f.chapter <= 2,
    done: (f) => f.seen.has('wish') || f.taught.has('wish') || f.chapter > 2,
    text: () => lines.line('logbook.wish'),
    picture: () => ({ icon: 'heart' }),
  },
  {
    id: 'people',
    steps: ['homes', 'town-homes'],
    want: (f) => f.chapter <= 2,
    done: (f) => !peopleShort(f) || f.chapter > 2,
    text: (f) => lines.line('logbook.people', { n: Math.max(1, f.offer ? f.offer.people : 12 - f.people) }),
    picture: () => ({ icon: 'people' }),
    cost: () => ({ blocks: 1 }),
  },
  {
    id: 'goods',
    steps: ['wish-goods'],
    want: (f) => f.chapter === 2 && !!f.offer && f.offer.people === 0 && f.offer.goods > 0,
    done: (f) => f.chapter > 2 || (!!f.offer && f.offer.goods === 0),
    text: () => lines.line('logbook.goods'),
    picture: () => ({ good: 'loaves' }),
  },
  {
    id: 'flag',
    steps: ['flag'],
    done: (f) => !!f.flag?.raised || f.chapter > 2,
    text: () => lines.line('logbook.flag'),
    picture: () => ({ icon: 'flag' }),
  },
  // (Chapter 3: the boat's four steps go here: `boatStops`.)
  {
    id: 'beacon',
    steps: ['beacon'],
    want: (f) => f.chapter >= 3,
    done: (f) => f.seen.has('relit') || f.chapter > 3,
    text: () => lines.line('logbook.beacon'),
    picture: () => ({ icon: 'lighthouse' }),
    cost: (f) => (f.beaconPrice > 0 ? { gold: f.beaconPrice } : null),
  },
];

const BOAT_PICTURE: Readonly<Record<string, TodoPicture>> = { pier: { icon: 'dock' }, mend: { icon: 'mend' }, oil: { icon: 'torch' }, 'cast-off': { boat: true } };

/** (Sea 16) The first boat's steps as stops, from the rules' own list (./boat.ts `boatLog`): its name, its gold, done or not. */
export function boatStops(f: Facts): TodoStop[] {
  return boatLog(f).map((b) => {
    const gold = f.boatSteps?.find((s) => s.step === b.step)?.gold ?? 0;
    return {
      id: b.id,
      steps: [BOAT_STEP_IDS[b.step]],
      done: () => b.done,
      text: () => b.name,
      picture: () => BOAT_PICTURE[b.step] ?? { boat: true },
      cost: () => (gold > 0 ? { gold } : null),
    };
  });
}

/**
 * (Neighbours 03) The nearest town in sight, one stop: "Hail Haverstock" while she is not hailed, "Carry
 * Haverstock her apples" while her want is open, "Ask Haverstock to join: 800 gold" once she is friendly (its
 * act is Neighbours 05's); with her picture. None while there is nothing to do for her. (05) The Mole town:
 * "Carry Penmarsh her loaves, then relight The Mole Light", then "Relight The Mole Light: Penmarsh joins you".
 * Joined, the stop is done: the nearest town in sight not joined is the next (./start.ts skips joined towns).
 */
export function townStops(): TodoStop[] {
  const sight = townInSight();
  if (!sight) return [];
  const { town: tw, empire } = sight;
  const n = neighboursOf(empire);
  const st = empire.towns().find((q) => q.id === tw.id);
  const want = n.hailed(tw.id) ? n.wantOf(tw.id) : null;
  const price = n.joinPrice(tw.id);
  // (Neighbours 05) The Mole town is the Mole Light's: her bread, then its relight, and she joins.
  const held = contentOf(empire, mole)?.town();
  const light = nameOf(MOLE_N);
  const text = !n.hailed(tw.id)
    ? townLines.line('towns.hail', { town: tw.name })
    : held && held.id === tw.id && n.joinWhy(tw.id) === 'lighthouse'
      ? held.met
        ? townLines.line('towns.mole-relight', { town: tw.name, light })
        : townLines.line('towns.mole', { town: tw.name, good: goodName(want?.good ?? (held.want as Good)), light })
      : want
        ? townLines.line('towns.carry', { town: tw.name, good: goodName(want.good) })
        : st?.stance === 'friendly' && !st.joined && price !== null
          ? townLines.line('towns.join', { town: tw.name, gold: goldText(price) })
          : null;
  if (text === null) return [];
  return [{ id: `town-${tw.id}`, steps: [], want: (f) => f.chapter >= 4, done: () => false, text: () => text, picture: () => ({ icon: `town-${tw.character}` }) }];
}

/**
 * (Platform 13) The shows' own to-dos (src/life/lights/todo.ts `todosOf`): a fort held, a ship crippled, a tale told.
 * Each a row while its show gives it, never done (it goes when its show stops giving it).
 */
export function showStops(): TodoStop[] {
  return todosOf().map((l) => ({ id: `show-${l.id}`, steps: [], done: () => false, text: () => l.text, picture: () => ({ icon: l.picture }), ...(l.at ? { at: { x: l.at.x, z: l.at.z } } : {}) }));
}

/** The whole story now: the stops in order, the boat's in their place (before the beacon), the town in sight's after, then the shows' own. */
export function storyOf(f: Facts, more: readonly TodoStop[] = boatStops(f)): TodoStop[] {
  const at = STOPS.findIndex((s) => s.id === 'beacon');
  return [...STOPS.slice(0, at), ...more, ...STOPS.slice(at), ...townStops(), ...showStops()];
}

const rowOf = (s: TodoStop, f: Facts, text?: string): TodoRow => ({
  id: s.id,
  text: text ?? s.text(f),
  picture: s.picture(f),
  cost: s.cost?.(f) ?? null,
  pays: s.pays?.(f) ?? null,
  done: s.done(f),
  steps: s.steps,
  ...(s.at ? { at: s.at } : {}),
});

/**
 * The To do now: up to `n` lines, the first what the goal card says now, then the story's next stops not yet
 * done, in order (those before the first, still not done, after them).
 */
export function todoRows(f: Facts, o: { steps?: readonly Step[]; story?: readonly TodoStop[]; n?: number } = {}): TodoRow[] {
  const steps = o.steps ?? STEPS;
  const story = (o.story ?? storyOf(f)).filter((s) => s.want?.(f) ?? true);
  const n = o.n ?? 3;
  const open = story.filter((s) => !s.done(f));
  const card = cardStop(f);
  let first: TodoRow | null = null;
  let at = -1;
  if (card) {
    at = story.findIndex((s) => s.id === card);
    if (at >= 0) first = rowOf(story[at]!, f, cardLine(f) ?? undefined);
  }
  if (!first) {
    const step = firstStep(steps, f);
    if (step) {
      at = story.findIndex((s) => s.steps.includes(step.id));
      // A goal step no stop owns: listed as itself, in its own words (its card's, else its note's).
      first = at >= 0 ? rowOf(story[at]!, f) : { id: step.id, text: step.card?.(f) ?? step.text(f), picture: { icon: 'point' }, cost: null, pays: null, done: false, steps: [step.id] };
    }
  }
  if (!first && open[0]) {
    at = story.indexOf(open[0]);
    first = rowOf(open[0], f);
  }
  if (!first) return [];
  const after = at >= 0 ? story.slice(at + 1).filter((s) => !s.done(f)) : open;
  const before = at >= 0 ? story.slice(0, at).filter((s) => !s.done(f)) : [];
  const rest = [...after, ...before].filter((s) => s.id !== first.id);
  let shown = rest.slice(0, n - 1);
  // (Neighbours 03b) The town in sight's stop keeps the last line of the first fold, not behind the story's.
  const town = rest.find((s) => s.id.startsWith('town-'));
  if (town && n > 1 && !shown.includes(town)) shown = [...shown.slice(0, n - 2), town];
  return [first, ...shown.map((s) => rowOf(s, f))];
}

/** Whether a to-do is done now: its stop's own test, or (a goal step no stop owns) the step's. */
export function todoDone(f: Facts, id: string, o: { steps?: readonly Step[]; story?: readonly TodoStop[] } = {}): boolean {
  const stop = (o.story ?? storyOf(f)).find((s) => s.id === id);
  if (stop) return stop.done(f);
  const step = (o.steps ?? STEPS).find((s) => s.id === id);
  return !!step?.done?.(f);
}
