// Ripe bubbles and gathering (design 7.2), as it is seen. Owner: Town. The people's part copied from the
// first Empire build's growers.system.ts (branch empire/town).
//
//   ripe       a bubble bobs over each `ripe()` grower with the thing in it (a sheaf, an apple, a fish),
//              big enough to read from the whole clearing; a golden one is gold and glints. It waits,
//              and swells as it waits (Round A, `Ripe.size`): plain, plump, heavy with a gold rim,
//              bursting (gold seeds round it); it grows to each size over a second, never pops
//   a tap      (`tapAt`, taps.ts: the interface asks the town first for any click) pops it with a puff and
//              asks the empire to gather it: `gather(key, 'tap')`
//   the work   the town's people come out (the residents, through the town's own chains: the board) and
//              do it where it grows (mow, pick, haul the net), then carry the goods stop by stop
//              (`gathering.stops`), telling the empire at each (`carried(id, stop)`). It was paid at the
//              tap and its coin has risen already: one, from the bubble, every time (Home 10, 10b;
//              gold.system.ts coinFrom); carrying it in pays nothing more
//   nobody     a town with nobody free to go (or a test without a board): the goods are taken along the
//              stops at a walk's pace all the same (a job's pay, or an old save's load, rises at the end)
//
// A big one is picked by more hands (`Gathering.crew`, 1 to 4) and goes home heaped: a wheat field's in a
// handcart, piled higher for a bursting one.
//
// Caps: hands per gathering 4 (3 on a phone, 1 at the rough levels); gatherings under way at once 3 (2 on a phone, 1 at
// the rough levels: the rest wait for hands, their bubble showing an hourglass); at the rough levels no
// glints and no bob.

import { inColumnBounds, key as keyOf, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { hash } from '@/core/rand';
import { defineSystem, type LifeStage } from '@/life/api';
import type { MeshData } from '@/gen/mesh';
import { CARD, cardMesh, glintMesh, type CardPicture } from '@/parts/lights/art';
import { popMesh } from '@/parts/lights/work';
import type { PoseName } from '@/parts/people/pose';
import type { ShapePlan } from '@/resolve/plan';
import { arc } from '../motion/ease';
import { onTwos } from '../motion/twos';
import type { Person } from '../people/crowd';
import type { Load } from '../people/errand';
import { phoneSized } from '../quality';
import { raidsOf } from '../raid/raids';
import type { Board, Chain, PlanStep } from '../town/board';
import { reaches } from '../town/hands';
import { empireOf, type Gathering, type ProducerKind, type Ripe, type TownEmpire } from './empire';
import { flagOn } from './flag.system';
import { coinFrom, TOKEN } from './gold.system';
import { addTapTargets, hitSphere, type TapTarget } from './taps';
import { capFor, facingCamera, MeshPool, rough, standAt, zoomScale } from './view';
import { treeHands } from './work/lend.system';

/** What each grower shows in its bubble, what its goods are carried as, and how its people work it. */
export const GROWN: Partial<Record<ProducerKind, { pic: CardPicture; load: Load; tool: Load | null; pose: PoseName; hands: number }>> = {
  'wheat-field': { pic: 'sheaf', load: 'sheaf', tool: 'scythe', pose: 'mow', hands: 2 },
  orchard: { pic: 'apple', load: 'apples', tool: 'basket', pose: 'tend', hands: 2 },
  pier: { pic: 'fish', load: 'fishes', tool: null, pose: 'fish', hands: 1 },
  paddock: { pic: 'wool', load: 'sack', tool: null, pose: 'tend', hands: 1 },
  'herb-garden': { pic: 'herbs', load: 'basket', tool: 'basket', pose: 'tend', hands: 1 },
  greenhouse: { pic: 'herbs', load: 'basket', tool: 'basket', pose: 'tend', hands: 1 },
  hives: { pic: 'honey', load: 'jug', tool: null, pose: 'tend', hands: 1 },
};
const PLAIN = { pic: 'coins' as CardPicture, load: 'sack' as Load, tool: null, pose: 'tend' as PoseName, hands: 1 };
const grown = (kind: ProducerKind): NonNullable<(typeof GROWN)[ProducerKind]> => GROWN[kind] ?? PLAIN;

/** Every bubble is drawn the same size whatever it holds (Derek: "I don't know why the bubbles are different sizes"): what it is worth still grows as it waits (the rules). */
export const SIZE_SCALE = [1, 1, 1, 1] as const;
/** Seconds a bubble's pop plays (its outline bursting into dashes). */
export const POP = 0.3;
/** Seconds a bubble takes to grow to its next size. */
export const SWELL = 1;

/** A bubble's size (0 plain … 3 bursting); a grower's ripe bonus without one (before Round A) is plain. */
export const sizeOf = (r: Ripe): 0 | 1 | 2 | 3 => r.size ?? 0;

/** How many go to pick a gathering: the rules' crew (1–4), within the device's cap. */
export function crewOf(g: Gathering, fallback: number, cap: number): number {
  return Math.max(1, Math.min(cap, Math.round(g.crew ?? fallback)));
}

/** What a gathering's hands carry home: a big wheat harvest goes in a handcart (heaped for a bursting one); else the grower's own load. */
export function heapOf(kind: ProducerKind, crew: number, i: number, plain: Load): Load {
  if (i === 0 && crew >= 3 && (kind === 'wheat-field' || kind === 'paddock')) return crew >= 4 ? 'cart-3' : 'cart-2';
  return plain;
}

/**
 * (Home 06c) Before the Flag (chapters 1 and 2) no more than this many kinds of bubble are on screen at once, so
 * each is read at a glance: what ripens of a fourth kind waits, unseen and untouched, until a kind shown has
 * none left. The kinds already shown keep their place; the rest come in the rules' order. From chapter 3 all show.
 */
export const KINDS_BEFORE_FLAG = 3;
const AFTER_FLAG = 3;

/**
 * The ripe to show: those of the first KINDS_BEFORE_FLAG pictures, the pictures `shown` already holds first (pure).
 * `others`: kinds already on screen in another bubble (the timber marks on the trees, src/ui/lights/spar-hand.ts),
 * which count against the three; one kind of crop always shows.
 */
export function fewKinds(ripe: readonly Ripe[], shown: readonly Ripe[], others = 0): Ripe[] {
  const most = Math.max(1, KINDS_BEFORE_FLAG - others);
  const pics: CardPicture[] = [];
  for (const r of [...shown, ...ripe]) {
    const pic = grown(r.kind).pic;
    if (pics.length >= most) break;
    if (!pics.includes(pic) && ripe.some((q) => grown(q.kind).pic === pic)) pics.push(pic);
  }
  return ripe.filter((r) => pics.includes(grown(r.kind).pic));
}

/** Seconds before any pay past which a first coin rises as the work begins. */
export const FIRST_COIN_AFTER = 10;
/** A walk's pace for the estimate and for goods taken along with nobody to carry them (columns a second). */
const PACE = 0.8;

interface Playing {
  g: Gathering;
  hands: Person[];
  told: Set<number>;
  done: boolean;
  age: number;
  /** Where the work is (the grower's cell). */
  at: CellKey;
  /** The estimate of seconds before the pay, and whether the first coin has risen. */
  wait: number;
  first: boolean;
  /** With nobody to carry: seconds along the stops. */
  alone: number;
}

interface State {
  stage: LifeStage;
  empire: TownEmpire | null;
  shape: ShapePlan | null;
  list: readonly Ripe[];
  /** Tapped and waiting for hands: their gatherings. */
  waiting: Gathering[];
  playing: Map<number, Playing>;
  pool: MeshPool;
  chain: Chain;
  untap: () => void;
  again: number;
  /** Each tappable bubble drawn this frame: its middle and reach, and the top of its card (no bob). */
  drawnAt: Map<string, { x: number; y: number; z: number; r: number; top: number }>;
  /** Each bubble's size and its drawn scale (gliding to the size's). */
  sizes: Map<string, { size: 0 | 1 | 2 | 3; scale: number }>;
  /** Bubbles gathered by themselves and popped (tests). */
  popped: number;
  /** Pops playing: where a bubble hung, and how long ago it burst. */
  pops: { x: number; y: number; z: number; age: number }[];
  /** Gatherings paid (tests). */
  paid: number;
  firsts: number;
}

const M = new Array<number>(16).fill(0);
const M2 = new Array<number>(16).fill(0);

/** A grower's cells to work: a field's squares, the trees about an orchard's anchor, else the structure or its cell. */
export function workCells(shape: ShapePlan | null, at: CellKey): readonly CellKey[] {
  if (!shape) return [at];
  const sid = shape.floorAt.get(at) ?? shape.structureAt.get(at);
  const s = sid !== undefined ? shape.structures.get(sid) : undefined;
  if (s?.kind === 'field') return s.cells;
  if (s?.kind === 'tree') {
    const out: CellKey[] = [];
    for (const t of shape.structures.values()) {
      if (t.kind !== 'tree') continue;
      const c = t.cells[0]!;
      if (Math.abs(keyX(c) - keyX(at)) <= 4 && Math.abs(keyZ(c) - keyZ(at)) <= 4) out.push(c);
    }
    return out;
  }
  return [at];
}

/** Where a ripe grower's bubble hangs: over its cell, above the trees and the people. */
function bubbleAt(shape: ShapePlan | null, r: Ripe): { x: number; y: number; z: number } {
  const p = standAt(shape, r.at);
  const tall = r.kind === 'orchard' || r.kind === 'hives' ? 1.9 : 1.4;
  return { x: p.x, y: p.y + tall, z: p.z };
}

/** Walkable cells to stand at for a cell: itself, then beside it, nearest first. */
function standCells(board: Board, c: CellKey): CellKey[] {
  const nav = board.nav;
  if (!nav) return [];
  const ok = (k: CellKey): boolean => nav.nodeAt.has(k) && !board.shape?.kinds.has(k);
  const out: CellKey[] = [];
  if (ok(c)) out.push(c);
  const x = keyX(c), z = keyZ(c), y = keyY(c);
  for (let r = 1; r <= 2; r++) {
    for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]] as const) {
      for (const dy of [0, 1, -1]) {
        if (y + dy < 0) continue;
        const k = cellKey(x + dx, y + dy, z + dz);
        if (k !== null && ok(k) && !out.includes(k)) out.push(k);
      }
    }
  }
  return out;
}
/** A cell's key, or null off the map. */
function cellKey(x: number, y: number, z: number): CellKey | null {
  return y >= 0 && inColumnBounds(x, z) ? keyOf(x, y, z) : null;
}

/**
 * Who can be called to a gathering: a grown-up out and about or at home, not held by a chain of their own
 * nor in a scuffle; somebody on an ordinary errand (a stroll, a loaf home) drops it and comes.
 */
function handy(board: Board, p: Person): boolean {
  if (p.child || p.raider || p.shutIn || p.leaving || p.mode === 'gone' || p.scuffle) return false;
  if (!(p.visible || p.mode === 'home') || board.claimedBy(p) !== null) return false;
  const plan = board.plans.get(p);
  return !plan || (!plan.chain.id.startsWith('lights') && plan.chain.id !== 'raid' && plan.chain.id !== 'wedding');
}

/** The pay rises where the journey ends; the empire is told of every stop not yet told (nothing is lost). */
function finish(st: State, pl: Playing): void {
  if (pl.done) return;
  const e = st.empire!;
  const n = pl.g.stops.length;
  for (let i = 0; i < n; i++) if (!pl.told.has(i)) {
    pl.told.add(i);
    e.carried(pl.g.id, i);
  }
  pl.done = true;
  st.paid++;
  // (Home 10b) A tap was paid at the tap, its coin with it; only a load from an old save pays here, once.
}

/** Seconds from the start to the pay, roughly: the walk to the grower, the work, the stops, a pause at each. */
function estimate(board: Board | null, hands: readonly Person[], g: Gathering, at: CellKey): number {
  const c = (k: CellKey): { x: number; z: number } => ({ x: keyX(k) + 0.5, z: keyZ(k) + 0.5 });
  let d = 0;
  const p0 = hands[0];
  if (p0) d += p0.visible ? Math.hypot(p0.x - c(at).x, p0.z - c(at).z) : 6;
  let from = c(at);
  for (const s of g.stops) {
    const to = c(s);
    d += Math.hypot(to.x - from.x, to.z - from.z) * 1.3;
    from = to;
  }
  void board;
  return d / PACE + 2.5 + g.stops.length * 0.7;
}

/** Plays a gathering: the hands come out, work where it grows, and carry the goods along the stops. */
function play(st: State, g: Gathering, board: Board | null): boolean {
  const e = st.empire!;
  const r = st.list.find((q) => q.key === g.key);
  const at = r?.at ?? g.stops[0] ?? 0;
  const crew = grown(g.kind);
  const pl: Playing = { g, hands: [], told: new Set(), done: false, age: 0, at, wait: 0, first: false, alone: 0 };
  const cells = workCells(st.shape, at);
  let hands: Person[] = [];
  let first: CellKey | null = null;
  if (board?.nav) {
    const free = board.crowd.people.filter((p) => handy(board, p));
    const c0 = board.centre(cells[0] ?? at);
    free.sort((a, b) => Math.hypot(a.x - c0.x, a.z - c0.z) - Math.hypot(b.x - c0.x, b.z - c0.z) || a.index - b.index);
    const near = free.slice(0, 12);
    for (const c of [...cells, at]) {
      first = standCells(board, c).find((k) => near.some((p) => reaches(board, p, k))) ?? null;
      if (first !== null) break;
    }
    if (first !== null) hands = near.filter((p) => reaches(board, p, first!)).slice(0, rough() ? 1 : crewOf(g, crew.hands, capFor(4, 3, 1)));
  }
  pl.wait = estimate(board, hands, g, at);
  st.playing.set(g.id, pl);
  if (!board || hands.length === 0 || first === null) return true;
  pl.hands = hands;
  const tell = (i: number): void => {
    if (pl.told.has(i) || pl.done) return;
    pl.told.add(i);
    e.carried(g.id, i);
    if (i === g.stops.length - 1) finish(st, pl);
  };
  const work = cells.length ? cells : [at];
  hands.forEach((p, i) => {
    const steps: PlanStep[] = [];
    for (const c of work.filter((_, k) => k % hands.length === i).slice(0, 3)) {
      const stand = standCells(board, c).find((k) => reaches(board, p, k)) ?? null;
      if (stand === null) continue;
      const cc = board.centre(c), sc = board.centre(stand);
      steps.push(board.stepAt(stand, { face: Math.atan2(cc.x - sc.x, cc.z - sc.z), pose: crew.pose, linger: g.kind === 'pier' ? 3.2 : 1.8, load: crew.tool, brisk: true, tag: 'lights:grow', done: () => void startedWork(st, pl) }));
    }
    if (steps.length === 0) steps.push(board.stepAt(first!, { pose: crew.pose, linger: 2, load: crew.tool, tag: 'lights:grow', done: () => void startedWork(st, pl) }));
    // The first hand tells the empire at each stop; the others go along carrying.
    if (g.stops.length === 0) {
      steps.push(board.stepAt(first!, { load: heapOf(g.kind, hands.length, i, crew.load), linger: 0.5, pose: 'tend', tag: 'lights:gathered', done: () => void (i === 0 && finish(st, pl)) }));
    } else {
      g.stops.forEach((stop, k) => {
        const here = standCells(board, stop).find((c) => reaches(board, p, c)) ?? stop;
        const last = k === g.stops.length - 1;
        steps.push(board.stepAt(here, { load: heapOf(g.kind, hands.length, i, crew.load), linger: 0.7, pose: 'tend', brisk: true, tag: 'lights:chain', done: (q) => {
          if (i === 0) tell(k);
          if (last) q.load = null;
        } }));
      });
    }
    const home = board.homeStep(p, { tag: 'lights:grow-home', linger: 0.3, load: null });
    if (home) steps.push(home);
    board.claim(p, st.chain);
    board.assign(p, { chain: st.chain, at: 0, steps, fail: () => {
      // Called away before the end: the empire is told of the rest at once and the pay rises (nothing is lost).
      if (i === 0) finish(st, pl);
    } });
  });
  return true;
}

/**
 * The work has begun. (Home 10: no coin here any more. With a long wait before the pay a first coin used to
 * rise where the work began, and with a short one none did until the journey's end: "I don't know why it
 * doesn't play that for some, and it does for others". The coin now rises at the tap, always: tapRipe.)
 */
function startedWork(_st: State, pl: Playing): void {
  if (pl.first || pl.done || pl.wait <= FIRST_COIN_AFTER) return;
  pl.first = true;
}

/** A tap on a ripe bubble: popped, and gathered (now, or as soon as hands are free). */
export function tapRipe(stage: LifeStage, key: string): boolean {
  const st = states.get(stage);
  const e = st?.empire;
  if (!st || !e) return false;
  const r = st.list.find((q) => q.key === key);
  if (!r) return false;
  const b = bubbleAt(st.shape, r);
  st.pops.push({ x: b.x, y: b.y, z: b.z, age: 0 });
  const g = e.gather(key, 'tap');
  if (!g) return false;
  // (Home 10) A click that pays raises its coin at the click, from the bubble, every time. (Home 10b) The
  // rules paid it just now, at the crop's cell (`stops[0]`): that pay raises no second coin.
  if (g.gold > 0) {
    coinFrom(stage, b.x, b.y, b.z, g.stops[0]);
    st.firsts++;
  }
  st.list = st.list.filter((q) => q.key !== key);
  st.waiting.push(g);
  // Remember where it grows (the list no longer has it).
  st.drawnAt.delete(key);
  ripeCell.set(g.id, r.at);
  st.again = 0;
  return true;
}
const ripeCell = new Map<number, CellKey>();

function step(st: State, dt: number): void {
  const e = st.empire!;
  const board = raidsOf(st.stage).board;
  st.again -= dt;
  if (st.again <= 0) {
    st.again = 0.5;
    const busy = new Set([...st.playing.values()].filter((p) => !p.done).map((p) => p.g.key));
    const was = st.list;
    const all = e.ripe().filter((r) => !busy.has(r.key) && !st.waiting.some((g) => g.key === r.key));
    // (The timber marks are a kind on screen too: a log in a bubble.)
    st.list = e.chapter < AFTER_FLAG ? fewKinds(all, was, treeHands(st.stage, 1, null).length > 0 ? 1 : 0) : all;
    // Gathered by itself (a barn, the taught gatherer): it pops where it hung, never just goes.
    for (const r of was) {
      if (st.list.some((q) => q.key === r.key) || busy.has(r.key)) continue;
      // (Home 06c) Still ripe, only waiting its kind's turn to show: it stays as it was until then.
      if (all.some((q) => q.key === r.key)) {
        st.list = [...st.list, r];
        continue;
      }
      const b = bubbleAt(st.shape, r);
      st.pops.push({ x: b.x, y: b.y, z: b.z, age: 0 });
      st.popped++;
    }
  }
  // Gatherings waiting for hands start as hands allow.
  const cap = capFor(3, 2, 1);
  while (st.waiting.length && [...st.playing.values()].filter((p) => !p.done).length < cap) {
    const g = st.waiting.shift()!;
    const at = ripeCell.get(g.id);
    if (at !== undefined && !st.list.some((r) => r.key === g.key)) st.list = [...st.list, { key: g.key, at, kind: g.kind, golden: false }];
    play(st, g, board);
    st.list = st.list.filter((r) => r.key !== g.key);
  }
  for (const [id, pl] of st.playing) {
    pl.age += dt;
    if (!pl.done && pl.hands.length === 0) {
      // Nobody to carry it: taken along the stops at a walk's pace, the empire told at each.
      if (pl.alone === 0) startedWork(st, pl);
      pl.alone += dt;
      let t = 2.5;
      let from = { x: keyX(pl.at), z: keyZ(pl.at) };
      for (let i = 0; i < pl.g.stops.length; i++) {
        const s = pl.g.stops[i]!;
        t += Math.hypot(keyX(s) - from.x, keyZ(s) - from.z) / PACE + 0.7;
        from = { x: keyX(s), z: keyZ(s) };
        if (pl.alone >= t && !pl.told.has(i) && i < pl.g.stops.length - 1) {
          pl.told.add(i);
          e.carried(pl.g.id, i);
        }
      }
      if (pl.alone >= t) finish(st, pl);
    }
    const going = pl.hands.some((p) => board?.plans.get(p)?.chain === st.chain && p.mode !== 'gone');
    if (pl.hands.length > 0 && (!going || pl.age > 300)) finish(st, pl);
    if (pl.done && !going) {
      for (const p of pl.hands) board?.unclaim(p);
      st.playing.delete(id);
      ripeCell.delete(id);
    }
  }
}

/** Each bubble's drawn scale glides to its size's (SIZE_SCALE) over SWELL seconds: it swells, never pops. */
export function swell(now: number, size: 0 | 1 | 2 | 3, dt: number): number {
  const to = SIZE_SCALE[size];
  const step = ((SIZE_SCALE[1] - SIZE_SCALE[0]) / SWELL) * dt;
  return now < to ? Math.min(to, now + step) : Math.max(to, now - step);
}

function draw(st: State, seconds: number, dt: number): void {
  st.pool.begin();
  st.drawnAt.clear();
  const k0 = zoomScale(0.65, 2.1) * (phoneSized() ? 1.25 : 1);
  const cheap = rough();
  const queued = new Set(st.waiting.map((g) => g.key));
  const list: Ripe[] = [...st.list, ...st.waiting.map((g) => ({ key: g.key, at: ripeCell.get(g.id) ?? 0, kind: g.kind, golden: false, size: st.sizes.get(g.key)?.size ?? 0 }))];
  const seen = new Set<string>();
  for (const r of list) {
    seen.add(r.key);
    const size = sizeOf(r);
    let sz = st.sizes.get(r.key);
    if (!sz) st.sizes.set(r.key, (sz = { scale: SIZE_SCALE[size], size }));
    sz.size = size;
    sz.scale = swell(sz.scale, size, dt);
    const k = k0 * sz.scale;
    const p = bubbleAt(st.shape, r);
    const bob = cheap ? 0 : Math.sin((onTwos(seconds) + (hash(0, r.key, 'bob') % 10) * 0.1) * 2.4) * 0.05 * k0;
    const wait = queued.has(r.key);
    const pic: CardPicture = wait ? 'hourglass' : grown(r.kind).pic;
    // One bubble, one look (Derek: "I don't know why it's a yellow bubble and a white bubble"): never gold.
    const golden = false;
    const m = facingCamera(p.x, p.y + bob - 0.25 * k0, p.z, k * 1.3, M);
    // (Home 06b6) Lit as a coin on its way to the count is (TOKEN: self-lit, its own colours at any hour): the
    // night's grade turned the white card a dark violet out of the firelight, and the player saw no bubble.
    st.pool.draw(`card:${pic}:${golden}`, (): MeshData => cardMesh(pic, golden), m).setParams(1, 0, 0, TOKEN);
    if (!wait) st.drawnAt.set(r.key, { x: p.x, y: p.y + 0.05 * k, z: p.z, r: 0.3 * k, top: p.y - 0.25 * k0 + (CARD.cy + CARD.ry + CARD.t) * k * 1.3 });
    if (golden && !cheap) {
      const g = ((onTwos(seconds) + (hash(0, r.key) % 7) * 0.2) % 1.1) / 0.3;
      if (g < 1) st.pool.draw('glint', glintMesh, facingCamera(p.x + 0.18 * k, p.y + 0.25 * k + bob, p.z, k0 * (0.6 + 1.2 * arc(g)), M2));
    }
  }
  for (const key of st.sizes.keys()) if (!seen.has(key)) st.sizes.delete(key);
  // A bubble's pop: its outline breaks into dashes flying out, three poses over POP seconds.
  let kept = 0;
  for (const q of st.pops) {
    q.age += dt;
    if (q.age >= POP) continue;
    st.pops[kept++] = q;
    const pose = q.age < POP * 0.28 ? 0 : q.age < POP * 0.66 ? 1 : 2;
    st.pool.draw(`pop:${pose}`, (): MeshData => popMesh(pose), facingCamera(q.x, q.y - 0.25 * k0, q.z, k0 * 1.3, M)).setParams(1, 0, 0, TOKEN);
  }
  st.pops.length = kept;
  st.pool.end();
}

function targets(st: State): TapTarget[] {
  const out: TapTarget[] = [];
  for (const [key, d] of st.drawnAt) out.push({ hit: (o, dir) => hitSphere(o, dir, d, Math.max(0.55, d.r * 1.6)), act: () => void tapRipe(st.stage, key), near: { at: d, r: d.r } });
  return out;
}

const states = new WeakMap<LifeStage, State>();

/**
 * (Home 06b6) The top of a ripe bubble as drawn this frame (its card's top edge, without the bob), for the
 * guide's arrow to stand on: the grower's own bubble, or null while it is not drawn or not tappable (being
 * gathered, waiting for hands).
 */
export function ripeTop(stage: LifeStage, key: string): { x: number; y: number; z: number } | null {
  const d = states.get(stage)?.drawnAt.get(key);
  return d ? { x: d.x, y: d.top, z: d.z } : null;
}

/** The bubbles and gatherings as the town draws them (tests, the pictures). */
export function ripeOn(stage: LifeStage): { bubbles: readonly string[]; popped: number; scales: Readonly<Record<string, number>>; waiting: number; playing: number; paid: number; firsts: number; hands: number } | null {
  const st = states.get(stage);
  return st ? { bubbles: [...st.drawnAt.keys()], popped: st.popped, scales: Object.fromEntries([...st.sizes].map(([k, v]) => [k, v.scale])), waiting: st.waiting.length, playing: [...st.playing.values()].filter((p) => !p.done).length, paid: st.paid, firsts: st.firsts, hands: [...st.playing.values()].reduce((n, p) => n + p.hands.length, 0) } : null;
}

export default defineSystem<State>({
  id: 'lights.ripe',
  order: 42,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, shape: null, list: [], waiting: [], playing: new Map(), pool: new MeshPool(ctx.stage), chain: { id: 'lights-gather', sync() {}, offer: () => null, keeps: () => true }, untap: () => {}, again: 0, drawnAt: new Map(), sizes: new Map(), popped: 0, pops: [], paid: 0, firsts: 0 };
    st.untap = addTapTargets(ctx.stage, () => targets(st));
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.again = 0;
  },
  update(st, dt, signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) {
      st.empire = empire;
      st.list = [];
      st.waiting = [];
    }
    if (!empire) {
      if (st.pool.live > 0) {
        st.pool.begin();
        st.pool.end();
      }
      st.drawnAt.clear();
      return;
    }
    step(st, dt);
    // (Home 06b4) While the town gathers at the Flag and the banner runs up, no bubble asks for a tap: the
    // moment is hers. They come back as they were once the banner is up.
    const flag = flagOn(ctx.stage)?.phase;
    if (flag === 'gather' || flag === 'raise') {
      st.pool.begin();
      st.pool.end();
      st.drawnAt.clear();
      return;
    }
    draw(st, signals.time.seconds, dt);
  },
  dispose(st) {
    st.untap();
    st.pool.release();
    states.delete(st.stage);
  },
});

