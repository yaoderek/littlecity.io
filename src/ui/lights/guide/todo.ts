// The story's part of the Missions (Home 09, Home 42): what may be done now, each a short order, with a small drawing of the
// thing, what it costs and what it pays. Owner: Home.
//
// A stop is no second copy of the guide's rules: it names the guide's steps it is (`steps`, what a click on it says) and reads
// whether it is done from the same facts the steps read (the same predicates, exported from ./steps.ts).
//
// The list is open. Whatever has an id, a done and a short order can join, at its place in the story: the shows' own rows come
// through src/life/lights/todo.ts. Which of them are missions, what each pays and which is picked: ../missions.

import type { Good } from '../api';
import { HANDS, IN_BLOCKS, RATE, STEP } from '@/empire/lights/home/tuning';
import breadLines from '@/life/lights/home/bread/bread.lines';
import { DOCK_FREE } from '@/empire/lights/sea/tuning';
import { townsAtSea } from '@/life/lights/towns/hail';
import { stepText, townStep, townStepDone } from '@/life/lights/towns/town-step';
import { todosOf, type TodoLine } from '@/life/lights/todo';
import { BOAT_STEP_IDS, boatLog } from './boat';
import { REALM_ID, realmText, type RealmAct } from './realm-todo';
import realmLines from '../works/realm.lines';
import { trayItem } from '../../pieces';
import { lightDone } from './next-light';
import { firstStep, STEPS, type Facts, type Step } from './steps';
import half from './half-hour.lines';
import start from './start.lines';
import { LADDER, nextShipText } from './next-ship';
import type { Earner } from './earner-plan';
import earnLines from './earn.lines';
import { broughtBack, claimed, docked, earnerUp, felled, homeAgain, sailed, twoHouses, waitsForGold } from './half-hour';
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
  /** (Home 47) The share more a block works makes by it: 0.05 is "+5%". */
  makes?: number;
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
  /** (Home 42) A show's own row, whole. */
  line?: TodoLine;
}

/** (Home 42) A stop that may be done now, as the Missions read it. */
export interface OpenStop {
  id: string;
  text: string;
  picture: TodoPicture;
  steps: readonly string[];
  cost?: TodoCost | null;
  pays: TodoPay | null;
  at?: { x: number; z: number };
  line?: TodoLine;
}

const stallUp = (f: Facts): boolean => !!f.stall && f.stall.built > 0;
const selling = (f: Facts): boolean => !!f.stall && f.stall.earning > 0;

/** (Home 30) What would earn her more while she waits for gold (./half-hour.ts `earnStep`): listed only while it is offered. */
function earnStop(kind: Earner, cost: (f: Facts) => TodoCost): TodoStop {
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
    id: 'house-near',
    steps: ['house-near'],
    want: (f) => f.chapter <= 3 && f.orchards > 0 && selling(f) && !f.boat.repaired && !!f.helps,
    done: (f) => f.helps?.sells === true || f.taught.has('house-near'),
    text: () => start.line('start.log-near'),
    picture: () => ({ icon: 'house' }),
    cost: () => ({ blocks: 1 }),
    pays: (f) => ({ rate: f.helps?.gain ?? 0 }),
  },
  {
    // (Home 47) Her first block works stands alone.
    id: 'house-works',
    steps: ['house-works'],
    want: (f) => !!f.helps?.works,
    done: (f) => !f.helps?.works,
    text: (f) => start.line('start.log-near-works', { name: f.helps?.works?.name ?? '' }),
    picture: () => ({ icon: 'house' }),
    cost: () => ({ blocks: 1 }),
    pays: () => ({ makes: STEP }),
  },
  {
    id: 'mend',
    steps: ['boat-mend'],
    want: (f) => f.chapter >= 3 || (f.stall?.built ?? 0) > 0,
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
  earnStop('shop', () => ({ free: true })),
  earnStop('stall', (f) => ({ blocks: f.stall?.blocks ?? 1 })),
  {
    // (Slice 04e; Home 36, Derek: "Don't have them build the bakery, just windmill and wheat field is enough, make that
    // mission later too") Once she is home from her first voyage. Both pay by themselves (RATE).
    id: 'bread',
    steps: ['bread-field', 'bread-mill'],
    want: (f) => homeAgain(f) && f.orchards > 0 && !!f.bread,
    done: (f) => !!f.bread && f.bread.part === null,
    text: () => breadLines.line('bread.log'),
    picture: () => ({ entry: 'wheat-field' }),
    cost: () => ({ blocks: 1 + IN_BLOCKS.windmill }),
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
    // (Home 42) Only once a yard can build her: what she cannot do yet is not listed.
    want: (f) => f.chapter >= 3 && f.yards > 0,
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
 * (Neighbours 03) The one stop of the town near her boat (Home 44: a choice, never a visit): "Ask Haverstock to join you: 800
 * gold" once hailed (Neighbours 09: not wary of her; short of gold too, the gold is the way on); with her picture.
 * Of the towns near, the nearest with something to do (src/life/lights/towns/town-step.ts); none while none has. Its id
 * names her and the act (`town-town-1:join`): done is the rules' word, so the line is ticked as she joins.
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
      cost: () => ({ gold: step.gold }),
      at: step.at,
    },
  ];
}

/**
 * (Home 18) Her first trade route and first great work, one at a time and only while it can be done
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
  return todosOf().map((line) => ({ id: `show-${line.id}`, steps: [], done: () => false, text: () => line.text, picture: () => ({ icon: line.picture }), ...(line.at ? { at: { x: line.at.x, z: line.at.z } } : {}), line }));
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

/** The whole story now: the stops in order, `more` after them, her first route or great work, the next lighthouse's, the town in sight's, then the shows' own. */
export function storyOf(f: Facts, more: readonly TodoStop[] = []): TodoStop[] {
  // (Home 32) Her boat mended and never sailed: a show's errand (a net to buy) waits, so nothing leads away from the helm.
  const shows = showStops();
  return [...STOPS, ...more, ...realmStops(f), ...nextStops(f), ...lightStops(f), ...townStops(), ...(firstSail(f) ? shows.filter((s) => s.line?.lead) : shows)];
}

/** (Sea 47) The story's stops that send her to the nearest wreck or dark lighthouse (`Facts.sailAt`). */
const SAILS: readonly string[] = ['bring-home', 'sail-out'];
/**
 * (Home 42) Every stop that may be done now, in the story's order. `guided`: the first minutes' one step, which stands alone
 * (Home 36: the one thing the note asks, and nothing yet of what is to come), but for a fight in sight.
 */
export function openStops(f: Facts, steps: readonly Step[] = STEPS): { guided: string | null; stops: OpenStop[] } {
  const open = storyOf(f).filter((s) => (s.want?.(f) ?? true) && !s.done(f)), step = firstStep(steps, f);
  const guided = step?.says === 'start' && !open.some((s) => s.line?.lead) ? (open.find((s) => s.steps.includes(step.id))?.id ?? null) : null;
  return {
    guided,
    stops: open.map((s) => {
      const at = s.at ?? (SAILS.includes(s.id) ? f.sailAt : null);
      return { id: s.id, text: s.text(f), picture: s.picture(f), steps: s.steps, cost: s.cost?.(f) ?? null, pays: s.pays?.(f) ?? null, ...(at ? { at } : {}), ...(s.line ? { line: s.line } : {}) };
    }),
  };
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
