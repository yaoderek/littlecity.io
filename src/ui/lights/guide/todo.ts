// (Home 09) The logbook's To do: the story's next steps in order, as short orders, each with a small drawing
// of the thing, what it costs or needs and what it pays. Owner: Home.
//
// One source. The first line is always what the guide's goal card says now: the card's own stop (./steps.ts
// `cardStop`) in chapter 2 from the Stall's first load; else the stop of the guide's first goal step (`firstStep`), and
// a goal step no stop owns is listed as itself, in its own words. The lines after it are the next stops of
// the story, in order, not yet done. A stop is no second copy of the guide's rules: it names the guide's
// steps it is (`steps`, where a tap on it points: ../logbook.ts) and reads whether it is done from the same
// facts the steps read (the same predicates, exported from ./steps.ts).
//
// The list is open. A stop the guide does not own (Sea 16's boat, read from the rules' `boatSteps()` through
// ./boat.ts `boatLog`) is added by giving `todoRows` more stops: see `boatStops`, which makes one stop per
// rules' step. Anything with an id, a done and a short order can join, at its place in the story.

import type { Good } from '../api';
import { HANDS, IN_BLOCKS, RATE } from '@/empire/lights/home/tuning';
import breadLines from '@/life/lights/home/bread/bread.lines';
import { DOCK_FREE } from '@/empire/lights/sea/tuning';
import { townsAtSea } from '@/life/lights/towns/hail';
import { stepText, townStep, townStepDone } from '@/life/lights/towns/town-step';
import { todosOf, type TodoLine } from '@/life/lights/todo';
import { BOAT_STEP_IDS, boatLog } from './boat';
import { REALM_ID, realmText, type RealmAct } from './realm-todo';
import realmLines from '../works/realm.lines';
import { trayItem } from '../../pieces';
import { LIGHT_ID, lightDone } from './next-light';
import { cardLine, cardStop, firstStep, STEPS, type Facts, type Step } from './steps';
import half from './half-hour.lines';
import start from './start.lines';
import { LADDER, nextShipText } from './next-ship';
import type { Earner } from './earner-plan';
import earnLines from './earn.lines';
import { almanacSeen, broughtBack, claimed, docked, earnerUp, felled, homeAgain, roadAsked, sailed, twoHouses, waitsForGold } from './half-hour';
import sail from './setsail.lines';

/** The small drawing: the tray's picture of a piece, a building's drawing (a recipe's entry), a good, a Block, the boat. */
export type TodoPicture = { icon: string } | { entry: string } | { good: Good } | { block: true } | { boat: true } | { realm: RealmAct };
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
  /** (Home 30) Gold a second it adds. */
  rate?: number;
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
  /** (Home 36) What it waited for is there (the mend's gold): its line glows softly, nothing more. */
  ready?(f: Facts): boolean;
  /** (Fighting 16) A fight in sight now (a show's `lead`: a patrol, a pair, a lookout tower): it is the first line. */
  lead?: boolean;
}

export interface TodoRow {
  id: string;
  text: string;
  picture: TodoPicture;
  cost: TodoCost | null;
  pays: TodoPay | null;
  done: boolean;
  /** (Home 36) She has clicked it and its hints are up; what it waited for is there. */
  on?: true;
  ready?: true;
  /** The guide's steps it is (where a tap points). */
  steps: readonly string[];
  /** (Platform 13) Where it is done, on the world (columns), for a show's to-do that has one. */
  at?: { x: number; z: number };
}

const stallUp = (f: Facts): boolean => !!f.stall && f.stall.built > 0;
const selling = (f: Facts): boolean => !!f.stall && f.stall.earning > 0;

/** (Home 30) What would earn her more while she waits for gold (./half-hour.ts `earnStep`): listed only while it is offered. */
function earnStop(kind: Earner, cost: () => TodoCost): TodoStop {
  return {
    id: `earn-${kind}`,
    steps: [`earn-${kind}`],
    want: (f) => waitsForGold(f) && (f.earn?.kind === kind || earnerUp(f, kind)),
    done: (f) => earnerUp(f, kind),
    text: () => earnLines.line(`earn.log-${kind}`),
    picture: () => (kind === 'bakery' ? { icon: 'house' } : { icon: kind === 'shop' ? 'plaza' : 'stall' }),
    cost,
    pays: (f) => (f.earn?.kind === kind ? { rate: f.earn.gain } : null),
  };
}

/**
 * The story from landfall to the open sea, in order (Slice 04, the first half hour: ./half-hour.ts). Each stop is
 * one of the guide's steps; the boat's own list (`boatStops`) is no longer put in, the mend and the dock are here.
 */
export const STOPS: readonly TodoStop[] = [
  // (Home 36) The guided part: a house, another, a tree, new ground, a stall, an orchard. Then what she could do, the mend first.
  {
    id: 'roof',
    steps: ['roof'],
    done: (f) => f.goalDone >= 1 || f.chapter > 1,
    text: () => start.line('start.log-house'),
    picture: () => ({ icon: 'house' }),
    cost: () => ({ blocks: 1 }),
  },
  {
    id: 'house-2',
    steps: ['house-2'],
    done: twoHouses,
    text: () => start.line('start.log-house-2'),
    picture: () => ({ icon: 'house' }),
    cost: () => ({ blocks: 1 }),
  },
  {
    // (Home 36) A tree in the guided part, before new ground is claimed: Blocks (Slice 04c's mission, by its id).
    id: 'fell',
    steps: ['fell'],
    want: (f) => f.chapter <= 3 && f.orchards === 0 && !stallUp(f),
    done: felled,
    text: () => start.line('start.log-fell'),
    picture: () => ({ icon: 'tree' }),
    pays: () => ({ blocks: HANDS.fellBlocks }),
  },
  {
    id: 'claim',
    steps: ['claim'],
    want: (f) => f.chapter <= 3 && f.orchards === 0 && !stallUp(f),
    done: claimed,
    text: () => start.line('start.log-claim'),
    picture: () => ({ icon: 'house' }),
    cost: () => ({ blocks: 1 }),
  },
  {
    id: 'stall',
    steps: ['stall'],
    done: (f) => stallUp(f) || f.chapter > 2,
    text: () => start.line('start.log-stall'),
    picture: () => ({ icon: 'stall' }),
    cost: (f) => (!f.stall ? null : f.stall.blocks != null ? { blocks: f.stall.blocks } : { gold: f.stall.price }),
    pays: () => ({ gold: true }),
  },
  {
    id: 'grow',
    steps: ['stall-empty'],
    done: (f) => selling(f) || f.orchards > 0 || f.chapter > 2,
    text: () => start.line('start.log-grow'),
    picture: () => ({ entry: 'orchard' }),
    pays: () => ({ good: 'apples' }),
  },
  {
    // (Home 39) Roads bring customers.
    id: 'road',
    steps: ['road'],
    want: (f) => roadAsked(f) || (f.road?.joined ?? 0) > 0,
    done: (f) => (f.road?.joined ?? 0) > 0,
    text: (f) => earnLines.line(f.road?.to === 'shop' ? 'earn.log-road-shop' : 'earn.log-road'),
    picture: () => ({ icon: 'path' }),
    cost: () => ({ free: true }),
    pays: () => ({ gold: true }),
  },
  {
    id: 'mend',
    steps: ['boat-mend'],
    want: (f) => f.chapter >= 3 || f.orchards > 0,
    ready: (f) => f.gold >= f.boat.cost,
    done: (f) => f.boat.repaired,
    text: () => start.line('start.log-mend'),
    picture: () => ({ icon: 'mend' }),
    cost: (f) => ({ gold: f.boat.cost }),
  },
  {
    // (Slice 04d) "Set sail and get exploring!" (Home 32) Right after the mend. (Home 36: a line of its own once she is mended.)
    id: 'set-sail',
    steps: ['set-sail'],
    want: (f) => f.boat.repaired,
    done: (f) => sailed(f) || f.yards > 0,
    text: () => sail.line('setsail.log'),
    picture: () => ({ boat: true }),
  },
  {
    // (Home 32) Her first sail's errand: the nearest wreck or dead lighthouse.
    id: 'bring-home',
    steps: ['bring-home'],
    want: (f) => f.boat.repaired && sailed(f) && !!f.sailTo && f.chapter <= 3,
    done: broughtBack,
    text: (f) => half.line(f.sailTo === 'wreck' ? 'half.sail-wreck' : f.sailTo === 'beacon' ? 'half.sail-beacon' : 'half.log-sail'),
    picture: () => ({ boat: true }),
  },
  {
    id: 'almanac',
    steps: ['almanac'],
    // (Home 36) A line, never a step: her click on it opens the Almanac (../index.ts). An older town that has a yard knows it.
    want: (f) => (f.chapter >= 3 || f.orchards > 0) && f.yards === 0,
    done: almanacSeen,
    text: () => start.line('start.log-almanac'),
    picture: () => ({ icon: 'guide' }),
  },
  earnStop('shop', () => ({ free: true })),
  earnStop('stall', () => ({ blocks: 1 })),
  {
    // (Slice 04e; Home 36, Derek: "Don't have them build the bakery, just windmill and wheat field is enough, make that
    // mission later too") Once she is home from her first voyage. Both pay by themselves (RATE).
    id: 'bread',
    steps: ['bread-field', 'bread-mill'],
    want: (f) => homeAgain(f) && f.orchards > 0 && !!f.bread,
    done: (f) => !!f.bread && f.bread.part === null,
    text: () => breadLines.line('bread.log'),
    picture: () => ({ entry: 'wheat-field' }),
    cost: () => ({ blocks: 1 + (IN_BLOCKS.windmill ?? 0) }),
    pays: () => ({ rate: RATE['wheat-field'] + RATE.windmill }),
  },
  {
    id: 'dock',
    steps: ['dock'],
    // (Home 32) Listed once she has sailed.
    want: homeAgain,
    // (Slice 04f) Done for good once she has had her dock (a dock taken up asks for nothing again).
    done: docked,
    text: () => half.line('half.log-dock'),
    picture: () => ({ icon: 'dock' }),
    // (Slice 04d) Her first two Docks are free: the pier's three cost one Dock's gold.
    cost: (f) => ({ blocks: 3, gold: Math.max(0, 3 - DOCK_FREE) * (f.dockGold ?? 0) }),
  },
  {
    id: 'yard',
    steps: ['yard-part'],
    want: (f) => f.chapter >= 3 && (homeAgain(f) || f.yards > 0),
    done: (f) => f.yards > 0,
    text: () => half.line('half.log-yard'),
    picture: () => ({ entry: 'shipyard' }),
    // (Sea 24) Four Docks.
    cost: (f) => ({ blocks: 4, gold: 4 * (f.dockGold ?? 0) }),
  },
  earnStop('bakery', () => ({ blocks: 1 })),
  {
    id: 'ship',
    steps: ['yard-ship'],
    want: (f) => f.chapter >= 3 && (homeAgain(f) || f.yards > 0),
    done: (f) => f.ships > 0,
    text: () => half.line('half.log-ship'),
    picture: () => ({ boat: true }),
  },
  {
    id: 'helm',
    steps: ['fleet-helm'],
    // (Sea 34b) Only once her ship is launched: while she was still on the slip "Take the helm" was listed already.
    want: (f) => f.chapter >= 3 && (f.afloat ?? f.ships) > 0,
    done: (f) => f.seen.has('ship-helm') || f.taught.has('fleet-helm'),
    text: () => half.line('half.log-helm'),
    picture: () => ({ boat: true }),
  },
  {
    id: 'sail-out',
    steps: ['sail-out'],
    // (Home 30: once her ship is launched; from chapter 4 the next lighthouse's line leads. It came for the seconds she was on
    // the slip and was ticked as she launched, sailed nowhere.)
    want: (f) => f.chapter === 3 && (f.afloat ?? f.ships) > 0,
    done: (f) => f.seen.has('relit'),
    text: (f) => half.line(f.sailTo === 'wreck' ? 'half.sail-wreck' : f.sailTo === 'beacon' ? 'half.sail-beacon' : 'half.log-sail'),
    picture: () => ({ icon: 'lighthouse' }),
  },
];

const BOAT_PICTURE: Readonly<Record<string, TodoPicture>> = { pier: { icon: 'dock' }, mend: { icon: 'mend' }, 'cast-off': { boat: true } };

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
 * (Neighbours 03) The town in sight's one stop: "Talk to Haverstock" while she is not hailed, "Ask Haverstock to join you:
 * 800 gold" once hailed (Neighbours 09: not wary of her; short of gold too, the gold is the way on); with her picture.
 * Of the towns in sight, the nearest to Home with something to do (src/life/lights/towns/town-step.ts); none while none has. Its id
 * names her and the act (`town-town-1:hail`): done is the rules' word, so the line is ticked as she is hailed or joins.
 * A tap on it says how (the guide's `town` step) and points at her, or at the boat.
 */
export function townStops(): TodoStop[] {
  const step = townStep();
  const empire = townsAtSea()?.empire;
  if (!step || !empire) return [];
  const tw = step.town;
  const text = stepText(step);
  return [
    {
      id: step.id,
      steps: ['town'],
      want: (f) => f.chapter >= 4,
      done: () => townStepDone(step.id) === true,
      text: () => text,
      picture: () => ({ icon: `town-${tw.character}` }),
      ...(step.act !== 'hail' ? { cost: () => ({ gold: step.gold ?? 0 }) } : {}),
      at: step.at,
    },
  ];
}

/**
 * (Home 18) Her first charter, first trade route and first great work, one at a time and only while it can be done
 * (./realm-todo.ts). A tap on it goes there and opens its card (../index.ts).
 */
export function realmStops(f: Facts): TodoStop[] {
  const r = f.realm;
  if (!r) return [];
  return [
    {
      id: r.id,
      steps: [],
      done: (q) => q.realmDone?.has(r.id) === true,
      text: () => (r.act === 'earner' ? realmLines.line('realm.build', { name: trayItem(r.work!, true).label }) : realmText(r.act)),
      picture: () => (r.act === 'earner' ? { icon: r.work! } : { realm: r.act }),
      ...(r.gold ? { cost: () => ({ gold: r.gold! }) } : {}),
      ...(r.act === 'route' || r.act === 'earner' ? { pays: () => ({ gold: true as const }) } : {}),
    },
  ];
}

/**
 * The goal's one stop (./next-light.ts): "Light Wreckers' Rock". Done the moment that light is lit (its id
 * names its number), so it is ticked as it leaves and the next comes. A tap on it is the guide's `light` step: what holds
 * it or how, the hand on its tower.
 */
export function lightStops(f: Facts): TodoStop[] {
  const l = f.light;
  if (!l) return [];
  return [
    {
      id: l.id,
      steps: ['light'],
      done: (q) => lightDone(l.id, q.lit) === true,
      text: () => l.text,
      picture: () => ({ icon: 'lighthouse' }),
      at: { ...l.at },
    },
  ];
}

/**
 * (Platform 13) The shows' own to-dos (src/life/lights/todo.ts `todosOf`): a fort held, a ship crippled, a tale told.
 * Each a row while its show gives it, never done (it goes when its show stops giving it).
 */
export function showStops(): TodoStop[] {
  // (Neighbours 09b) The next lighthouse's line is given to the hook for the helm; ashore it is its own stop (`lightStops`).
  return todosOf().filter((l) => !l.id.startsWith(LIGHT_ID) && !SAILS.includes(l.id)).map((l) => ({ id: `show-${l.id}`, steps: [], done: () => false, text: () => l.text, picture: () => ({ icon: l.picture }), ...(l.at ? { at: { x: l.at.x, z: l.at.z } } : {}), ...(l.gold ? { pays: () => ({ gold: l.gold! }) } : {}), ...(l.lead ? { lead: true } : {}) }));
}

/**
 * (Home 33) The next goal: the ship she builds next and what is missing for her. Always the last line of the fold but the
 * lighthouse's; done (ticked) once a ship of that kind is hers.
 */
export const NEXT_ID = 'next-ship-';
export function nextStops(f: Facts): TodoStop[] {
  const n = f.next;
  if (!n) return [];
  return [
    {
      id: `${NEXT_ID}${n.kind}`,
      steps: [],
      done: () => false,
      text: () => nextShipText(n.name, n),
      picture: () => ({ boat: true }),
    },
  ];
}

/** (Home 32) She waits for her first sail: mended, no yard, never out. */
const firstSail = (f: Facts): boolean => f.boat.repaired && f.yards === 0 && f.chapter <= 3 && !sailed(f);

/** The whole story now: the stops in order, `more` after them, her first charter, route or great work, the next lighthouse's, the town in sight's, then the shows' own. */
export function storyOf(f: Facts, more: readonly TodoStop[] = []): TodoStop[] {
  // (Home 32) Her boat mended and never sailed: a show's errand (a net to buy) waits, so nothing leads away from the helm.
  const shows = showStops();
  return [...STOPS, ...more, ...realmStops(f), ...nextStops(f), ...lightStops(f), ...townStops(), ...(firstSail(f) ? shows.filter((s) => s.lead) : shows)];
}

/** (Sea 47) The story's stops that send her to the nearest wreck or dark lighthouse (`Facts.sailAt`). */
const SAILS: readonly string[] = ['bring-home', 'sail-out'];
/** The same as the logbook's hook has them, for the helm's Missions and the maps. */
export function sailTodos(f: Facts): TodoLine[] {
  const at = f.sailAt;
  if (!at) return [];
  // (Home 41) The first errand stands till it is done itself: coins fished up at the harbour's mouth had ended it, and nothing led on.
  const open = (q: TodoStop): boolean => !q.done(f) || (q.id === 'bring-home' && !!f.errand && f.yards === 0);
  const s = STOPS.find((q) => SAILS.includes(q.id) && (q.want?.(f) ?? true) && open(q));
  return s ? [{ id: s.id, text: s.text(f), picture: 'lighthouse', at }] : [];
}

const rowOf = (s: TodoStop, f: Facts, text?: string, on: string | null = null): TodoRow => ({
  ...(on === s.id ? { on: true as const } : {}),
  ...(!s.done(f) && s.ready?.(f) ? { ready: true as const } : {}),
  id: s.id,
  text: text ?? s.text(f),
  picture: s.picture(f),
  cost: s.cost?.(f) ?? null,
  pays: s.pays?.(f) ?? null,
  done: s.done(f),
  steps: s.steps,
  ...(s.at ? { at: s.at } : SAILS.includes(s.id) && f.sailAt ? { at: f.sailAt } : {}),
});

/**
 * The To do now: up to `n` lines, the first what the goal card says now, then the story's stops not yet done:
 * (Slice 04b) those before the first, still not done (what it is for), then the next ones in order.
 */
export function todoRows(f: Facts, o: { steps?: readonly Step[]; story?: readonly TodoStop[]; n?: number; mission?: string | null } = {}): TodoRow[] {
  const on = o.mission ?? null;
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
      // (Home 36) The guided part: the one thing the note asks, and nothing yet of what is to come.
      if (step.says === 'start' && at >= 0 && !story.some((s) => s.lead)) return [rowOf(story[at]!, f)];
      // A goal step no stop owns: listed as itself, in its own words (its card's, else its note's).
      first = at >= 0 ? rowOf(story[at]!, f, undefined, on) : { id: step.id, text: step.card?.(f) ?? step.text(f), picture: { icon: 'point' }, cost: null, pays: null, done: false, steps: [step.id], ...(on === step.id ? { on: true as const } : {}) };
    }
  }
  if (!first && open[0]) {
    at = story.indexOf(open[0]);
    first = rowOf(open[0], f, undefined, on);
  }
  if (!first) return [];
  const after = at >= 0 ? story.slice(at + 1).filter((s) => !s.done(f)) : open;
  const before = at >= 0 ? story.slice(0, at).filter((s) => !s.done(f)) : [];
  // (Slice 04b) A mission still open before the one now comes next (the mend under the stall that earns it), then those after.
  const all = [...before, ...after].filter((s) => s.id !== first.id);
  // (Neighbours 09b) The next lighthouse's line is always in the first fold, its last line: the rest are folded above it.
  const light = n > 1 ? all.find((s) => s.id.startsWith(LIGHT_ID)) : undefined;
  // (Home 33) And before it the next ship and what is missing: a line of its own, so nothing is put out for it.
  const next = n > 1 ? all.find((s) => s.id.startsWith(NEXT_ID)) : undefined;
  // (Home 41) And while she saves for her, the nearest trip that pays (src/life/lights/sea/jobs): there is always one.
  const trip = f.next && n > 1 ? all.find((s) => s.id.startsWith('show-jobs-')) : undefined;
  const rows = foldRows(f, story, first, all.filter((s) => s !== light && s !== next && s !== trip), light ? n - 1 : n, on);
  return [...rows, ...(trip ? [rowOf(trip, f, undefined, on)] : []), ...(next ? [rowOf(next, f, undefined, on)] : []), ...(light ? [rowOf(light, f, undefined, on)] : [])];
}

/** The first line and the `n - 1` after it (the town in sight's and a show's own kept in the fold; a fight in sight first). */
function foldRows(f: Facts, story: readonly TodoStop[], first: TodoRow, rest: readonly TodoStop[], n: number, on: string | null): TodoRow[] {
  // Three kinds of line keep a place in the first fold, not behind the story's, the last named the surest of it: the town in
  // sight's stop (Neighbours 03b), a show's own mission (World 11: a lookout tower that has seen her), and (Home 18) her
  // first charter, route or great work, which is done in a moment, once.
  const room = n - 1;
  // (Home 34) And the small fight that teaches her fleet, which waits for her click and is done once: the surest of all.
  // (Fighting 40) "Guard your harbour" is as sure, just behind it.
  const taught = ['show-guard-harbour', 'show-fleet-lesson'], others = rest.filter((s) => !taught.includes(s.id)), lesson = taught.flatMap((id) => rest.filter((s) => s.id === id));
  const kept = [...['town-', 'show-', REALM_ID, ...(on ? [on] : [])].map((p) => others.find((s) => s.id.startsWith(p))).filter((s): s is TodoStop => !!s), ...lesson];
  let shown = rest.slice(0, room);
  if (room > 0 && kept.some((s) => !shown.includes(s))) {
    const keep = kept.slice(-room);
    shown = [...rest.filter((s) => !keep.includes(s)).slice(0, room - keep.length), ...keep];
  }
  // (Fighting 16) A fight in sight (a show's row that says `lead`) is the first line; what the card says comes after it.
  const fight = story.find((s) => s.lead && !s.done(f));
  if (fight && fight.id !== first.id) return [rowOf(fight, f, undefined, on), first, ...shown.filter((s) => s !== fight).map((s) => rowOf(s, f, undefined, on))].slice(0, Math.max(n, 1));
  return [first, ...shown.map((s) => rowOf(s, f, undefined, on))];
}

/** (Home 36) The mission she clicked is over: done, or no longer in the story. */
export function missionOver(f: Facts, id: string): boolean {
  if (todoDone(f, id)) return true;
  const stop = storyOf(f).find((s) => s.id === id);
  return stop ? stop.want?.(f) === false : !STEPS.some((s) => s.id === id && s.when(f));
}

/** Whether a to-do is done now: its stop's own test, or (a goal step no stop owns) the step's. */
export function todoDone(f: Facts, id: string, o: { steps?: readonly Step[]; story?: readonly TodoStop[] } = {}): boolean {
  const stop = (o.story ?? storyOf(f)).find((s) => s.id === id);
  if (stop) return stop.done(f);
  // (Neighbours 09b) The next lighthouse's line gone from the list (lit, and the next one comes): its light's word.
  const light = lightDone(id, f.lit);
  if (light !== null) return light;
  // (Home 33) The next ship's line gone from the list: she is hers, and the one after is asked.
  // (Home 41: only a ship further up the ladder. Her cog sunk, "Frigate: 1,812 more gold" was ticked as done.)
  if (id.startsWith(NEXT_ID)) return f.next ? LADDER.indexOf(f.next.kind) > (LADDER as readonly string[]).indexOf(id.slice(NEXT_ID.length)) : f.ships > 0;
  if (id.startsWith(REALM_ID)) return f.realmDone?.has(id) === true;
  // (Neighbours 09) A town's stop gone from the list (she was hailed, or joined, and the next is asked): the rules' word.
  const town = townStepDone(id);
  if (town !== null) return town;
  const step = (o.steps ?? STEPS).find((s) => s.id === id);
  return !!step?.done?.(f);
}
