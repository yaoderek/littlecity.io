// What answers a wish (Home 06d): the rules' own answer to "what would give this home the good it lacks?", so a
// tap on a wish can point at something the player can do. Owner: Home. Pure.
//
// By the rules of what reaches a home (./goods.ts): a good reaches a home from a seller holding it within
// EATEN.seller steps of the door, or from its own staffed maker within EATEN.source. So for a home's wish:
//
//   nothing makes the good                    build: the maker (`wishesOf` names it, the first offered)
//   its makers stand, none staffed            hands: the maker nearest the door is shut for want of a worker
//   a seller can hold it (apples, loaves…)    a seller of that kind standing in reach but shut: hands on it;
//                                             else nearer: a seller (the Stall first) within EATEN.seller steps
//                                             of the door, fed from the staffed maker nearest the door
//   no seller holds it (grain, flour)         nearer: its maker itself within EATEN.source steps of the door
//
// The range is steps on foot from the door (the interface marks squares within it: steps along the grid are the
// least a walk can be). The nearest piece standing is counted on foot over the town's walking graph where it
// knows the home's door (`onFoot`), else along the grid.

import { type CellKey, keyX, keyZ } from '@/core/grid';
import type { NavGraph } from '@/resolve/plan';
import type { Good, ProducerKind, Wish, WishAnswer, WouldAnswer } from '../../lights-api';
import { MAKES, placesOf } from './chains';
import { MAKER } from './goods';
import type { Found } from './gold';
import type { Walks } from './staff';
import { CARRY, EATEN, PEOPLE_PER_WORKER } from './tuning';

/** The sellers, the one the player is offered first first (the Stall is on the bar from the orchard on). */
const SELLER_ORDER: readonly ProducerKind[] = ['stall', 'inn', 'shop', 'bakery'];

export interface AnswerIn {
  wish: Pick<Wish, 'at' | 'good' | 'why' | 'build' | 'entry'>;
  found: readonly Found[];
  /** Producer keys staffed now. */
  staffed: ReadonlySet<string>;
  /** People counted now (every PEOPLE_PER_WORKER-th, from the first, works). */
  people: number;
  /** Whether the player is offered a producer kind now. */
  offered(kind: ProducerKind): boolean;
  /** Steps on foot from the home's door to each producer reached (`walkSteps`); absent: along the grid. */
  walked?: ReadonlyMap<string, number> | null;
}

/** Steps on foot from a home's door to each producer within `max` steps (null: the walking graph does not know the door). */
export function walkSteps(walks: Walks, home: number, max = CARRY.reach): Map<string, number> | null {
  const nav = walks.nav;
  const start = walks.door.get(home);
  if (!nav || start === undefined) return null;
  const out = new Map<string, number>();
  const depth = new Map<number, number>([[start, 0]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head]!;
    const d = depth.get(node)!;
    for (const p of walks.at.get(node) ?? []) if (!out.has(p.key)) out.set(p.key, d);
    if (d + 1 > max) continue;
    for (let k = nav.linkStart[node]!; k < nav.linkStart[node + 1]!; k++) {
      const l = nav.links[nav.linkOf[k]!]!;
      const o = l.a === node ? l.b : l.a;
      if (depth.has(o)) continue;
      depth.set(o, d + 1);
      queue.push(o);
    }
  }
  return out;
}

/** Steps along the grid from a door to the nearest cell of a producer. */
export function stepsTo(door: CellKey, p: Pick<Found, 'at' | 'cells'>): number {
  const x = keyX(door), z = keyZ(door);
  let d = Infinity;
  for (const c of p.cells.length > 0 ? p.cells : [p.at]) d = Math.min(d, Math.abs(keyX(c) - x) + Math.abs(keyZ(c) - z));
  return d;
}

/** The sellers that hold `good` as itself (a bakery makes flour into loaves, so flour is held by none). */
export function sellersOf(good: Good): ProducerKind[] {
  const takers = MAKES[MAKER[good]]?.to ?? [];
  return SELLER_ORDER.filter((k) => takers.includes(k) && !(k === 'bakery' && good === 'flour'));
}

/** Workers `people` make (the first person works, then every PEOPLE_PER_WORKER-th). */
export const workersOf = (people: number): number => Math.ceil(Math.max(0, people) / PEOPLE_PER_WORKER);

interface Near {
  p: Found;
  steps: number;
  onFoot: boolean;
}
/** The nearest of `ps`: on foot first (any reached on foot is nearer than one that is not), else along the grid. */
function nearest(i: AnswerIn, ps: readonly Found[]): Near | null {
  let best: Near | null = null;
  for (const p of ps) {
    const w = i.walked?.get(p.key);
    const n: Near = w !== undefined ? { p, steps: w, onFoot: true } : { p, steps: stepsTo(i.wish.at, p), onFoot: false };
    if (!best || (n.onFoot && !best.onFoot) || (n.onFoot === best.onFoot && n.steps < best.steps)) best = n;
  }
  return best;
}
const said = (n: Near) => ({ key: n.p.key, at: n.p.at, steps: n.steps, onFoot: n.onFoot });

function hands(i: AnswerIn, p: Found): WishAnswer {
  const workers = workersOf(i.people);
  const short = Math.max(0, i.found.length - workers);
  // (No worker short: the workers are there, but none lives within WORK_REACH steps of this one.)
  const people = short > 0 ? PEOPLE_PER_WORKER * workers + 1 - i.people : 0;
  return { kind: 'hands', good: i.wish.good, piece: { key: p.key, kind: p.kind, at: p.at }, short, people };
}

/** What would answer a home's wish. */
export function answerTo(i: AnswerIn): WishAnswer {
  const { wish: w, found } = i;
  const good = w.good;
  const maker = MAKER[good];
  const makers = found.filter((p) => p.kind === maker);
  if (w.why === 'unmade' || makers.length === 0) {
    const piece = w.build ?? maker;
    return { kind: 'build', good, piece, entry: w.entry ?? null, offered: i.offered(piece) };
  }
  const working = makers.filter((p) => i.staffed.has(p.key));
  if (working.length === 0) return hands(i, nearest(i, makers)!.p);
  const kinds = sellersOf(good);
  if (kinds.length === 0) {
    const n = nearest(i, working)!;
    return { kind: 'nearer', good, piece: maker, within: { at: w.at, steps: EATEN.source }, nearest: said(n), from: null };
  }
  const sellers = found.filter((p) => kinds.includes(p.kind));
  const shut = nearest(
    i,
    sellers.filter((p) => !i.staffed.has(p.key)),
  );
  if (shut && shut.steps <= EATEN.seller) return hands(i, shut.p);
  const n = nearest(i, sellers);
  const f = nearest(i, working)!;
  return {
    kind: 'nearer',
    good,
    piece: kinds[0]!,
    within: { at: w.at, steps: EATEN.seller },
    nearest: n ? said(n) : null,
    from: { key: f.p.key, kind: f.p.kind, at: f.p.at, steps: CARRY.reach },
  };
}

/** Steps on foot from `starts` to every node within `max` (one walk out over the town's walking graph). */
function depthsFrom(nav: NavGraph, starts: readonly number[], max: number): Map<number, number> {
  const depth = new Map<number, number>();
  const queue: number[] = [];
  for (const s of starts)
    if (!depth.has(s)) {
      depth.set(s, 0);
      queue.push(s);
    }
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head]!;
    const d = depth.get(node)!;
    if (d + 1 > max) continue;
    for (let k = nav.linkStart[node]!; k < nav.linkStart[node + 1]!; k++) {
      const l = nav.links[nav.linkOf[k]!]!;
      const o = l.a === node ? l.b : l.a;
      if (depth.has(o)) continue;
      depth.set(o, d + 1);
      queue.push(o);
    }
  }
  return depth;
}

export interface WouldIn {
  /** The home's door, and its id (to find the door on the walking graph). */
  home: number;
  door: CellKey;
  good: Good;
  piece: ProducerKind;
  at: CellKey;
  walks: Walks;
  found: readonly Found[];
  staffed: ReadonlySet<string>;
}

/**
 * (Home 06e) Would `piece` standing on `at` answer a home's wish for `good`? As the rules count what reaches a
 * home (./goods.ts): the good's own maker answers within EATEN.source steps on foot of the door (once it has a
 * worker); a seller that holds the good answers within EATEN.seller steps, if a staffed maker of the good stands
 * within CARRY.reach steps on foot of it to feed it. Steps are walked from the door to the walking graph's
 * places at or beside the square; where the graph does not know the door, or has no place by the square, steps
 * along the grid stand in (`onFoot: false`). `steps` is null when no walk reaches the square within range.
 */
export function wouldAnswer(i: WouldIn): WouldAnswer {
  const maker = MAKER[i.good];
  const within = i.piece === maker ? EATEN.source : sellersOf(i.good).includes(i.piece) ? EATEN.seller : 0;
  const fed = within === 0 || i.piece === maker ? null : (feeds(i) ?? false);
  if (within === 0) return { answers: false, steps: null, within, onFoot: false, fed };
  const nav = i.walks.nav;
  const start = i.walks.door.get(i.home);
  const places = nav ? placesOf({ structure: null, cells: [i.at] }, nav) : [];
  let steps: number | null;
  let onFoot = false;
  if (!nav || start === undefined || places.length === 0) steps = stepsTo(i.door, { at: i.at, cells: [i.at] });
  else {
    const depth = depthsFrom(nav, [start], within);
    const ds = places.map((n) => depth.get(n)).filter((d): d is number => d !== undefined);
    steps = ds.length > 0 ? Math.min(...ds) : null;
    onFoot = true;
  }
  return { answers: steps !== null && steps <= within && fed !== false, steps, within, onFoot, fed };
}

/** Whether a staffed maker of the good stands within CARRY.reach steps of the square (on foot where known). */
function feeds(i: WouldIn): boolean {
  const makers = i.found.filter((p) => p.kind === MAKER[i.good] && i.staffed.has(p.key));
  if (makers.length === 0) return false;
  const nav = i.walks.nav;
  const places = nav ? placesOf({ structure: null, cells: [i.at] }, nav) : [];
  if (!nav || places.length === 0) return makers.some((p) => stepsTo(i.at, p) < CARRY.reach);
  const depth = depthsFrom(nav, places, CARRY.reach - 1);
  return makers.some((p) => placesOf(p, nav).some((n) => depth.has(n)));
}
