// Gold rising (design 7.2), as it is seen. Owner: Town. Copied from the first Empire build's
// income.system.ts (branch empire/town).
//
// On each `earned` event a gold coin as big as a door rises from the building, turns over, and flies
// up into the gold count (its place on the screen from `setCoinTarget`, taps.ts). A gentle fountain,
// never a storm: at most one coin a second on screen (six in ten seconds on a phone); coins waiting
// their turn from one building are merged into one.
//
// Round A (Derek, 2026-12-09): steady income raises no coin at all: the gold count and the gold a second
// simply tick, and a working building is read from the town itself (open shutters, turning sails, people
// carrying). A coin rises only for one-time pay: a tapped bubble's pay, a job's, salvage, a trader's
// deal, a spar's barrel (the `earned` events that are not `why: 'rate'` nor, Home 10b, `'auto'`: what a barn
// or the taught gatherer gathers by itself comes in as quietly as steady income; before the rules give `why`, any
// `earned` at a producer's coin place is taken as steady), a discovery's prize, and the return from time
// away, when each roof gives up its coins in turn over five seconds, the biggest earner first (mend 10).
// Every coin is drawn at COIN_SIZE of the first build's (1/1.4).
//
// Home 06a: the one exception is the town's first sale. The first steady pay a town with no gold has ever
// had raises one coin from the building that earned it (the Stall), once: the gold count comes to the bar
// with it (src/ui/lights/count.ts). No coin rises for steady income again.
//
// Home 10 (Derek, 2026-12-13: "when you click on anything that should give you money, like an apple, it
// should literally just show the coin going up animation"): every click that pays gold raises this one coin,
// the fountain's own (one coin, its size, its puff, its rise and flight), from where the click was, at the
// click (`coinFrom`): a ripe bubble as it is tapped, the spar's barrel as it is opened, a trader's load as
// it goes aboard, salvage as it is landed, a discovery's gold. A pay the rules count later, or at another
// cell, raises no second coin (`coinFrom`'s `at`, `coinTaken`). Any other one-time pay still rises from the
// cell the rules name, by the `earned` event.
//
// Other things fly to the counts the same way (`riseTo`): a discovery's stars and blocks, block cards (they
// fly to the tray's Blocks count, `setBlocksTarget`). They are not queued.
//
// Caps: one coin a second (0.6 on a phone); a shower 30 coins (14 on a phone, 8 at the rough levels);
// at the rough levels the coin does not turn and has no glint.

import { type CellKey } from '@/core/grid';
import { hash } from '@/core/rand';
import { defineSystem, type LifeStage } from '@/life/api';
import type { MeshData } from '@/gen/mesh';
import { cardMesh, glintMesh, markerMesh, starMesh, type CardPicture } from '@/parts/lights/art';
import type { ShapePlan } from '@/resolve/plan';
import { fxOf } from '../fx/fx';
import { arc, easeIn, easeOut } from '../motion/ease';
import { place } from '../motion/pose';
import { phoneSized } from '../quality';
import { empireOf, type TownEmpire } from './empire';
import { logbookTargetNow, blocksTargetNow, coinTargetNow } from './taps';
import { appView, capFor, facingCamera, MeshPool, rough, standAt, zoomScale } from './view';
import { returnShower } from './work/coins';

/** Coins allowed to set off: one a second on a desktop, six in ten seconds on a phone. */
export const COIN_RATE = { desktop: 1, phone: 0.6 } as const;
/** Seconds a coin rises, then flies to the count. */
export const RISE = 0.9, FLY = 1.1;
/** Seconds the return's shower takes, roof by roof (mend 10). */
export const SHOWER_OVER = 5;
/** Every coin's size against the first build's (Derek: they were about 1.4 times too big). */
export const COIN_SIZE = 1 / 1.4;

/** Whether an `earned` is steady income (no coin): the rules' `why: 'rate'`, or, before they give `why`, any pay at a producer's coin place. */
export function steady(p: { at: CellKey; why?: string }, producers: () => readonly { at: CellKey }[]): boolean {
  if (p.why !== undefined) return p.why === 'rate';
  return producers().some((q) => q.at === p.at);
}

interface Waiting {
  at: CellKey;
  x: number;
  y: number;
  z: number;
  gold: number;
}

interface Flying {
  x: number;
  y: number;
  z: number;
  age: number;
  seed: number;
  ox: number;
  oz: number;
  /** A coin, a gold star, or a picture card. */
  card: CardPicture | null;
  star: boolean;
  /** The count it flies into (a discovery's stars: the logbook's button). */
  to: 'gold' | 'blocks' | 'logbook';
  /** How high it rises before it flies. */
  up: number;
  big: number;
}

interface State {
  stage: LifeStage;
  empire: TownEmpire | null;
  offs: (() => void)[];
  shape: ShapePlan | null;
  waiting: Waiting[];
  flying: Flying[];
  tokens: number;
  pool: MeshPool;
  seq: number;
  arrived: number;
  launched: number;
  /** (Home 06a) The first sale's coin has risen (or the town had gold before this sitting): never again. */
  firstSold: boolean;
  /** (Home 10) Cells whose next one-time pay has had its coin already (it rose at the click). */
  owed: CellKey[];
}

/**
 * An instance's params.w that marks a token flying to the interface (art-1 fix 3): the renderer draws it
 * self-lit and over the mist (src/render/shaders/surface.ts, composite.ts), so it keeps its colours and its
 * size all the way to the count, by day and at night.
 */
export const TOKEN = 2;

/** (Home 06a4) The puff under a coin as it leaves its building, at its biggest (it was 0.9). */
export const PUFF = 0.3;

const M = new Array<number>(16).fill(0);
const M2 = new Array<number>(16).fill(0);

/** Where a building's coin rises from: in front of its door (the producer's cell), above head height. */
function fromCell(shape: ShapePlan | null, at: CellKey): { x: number; y: number; z: number } {
  const p = standAt(shape, at);
  return { x: p.x, y: p.y + 0.6, z: p.z };
}

/** A building has earned: its coin waits its turn (merged with any of its own still waiting). */
function earned(st: State, at: CellKey, gold: number): void {
  const w = st.waiting.find((q) => q.at === at);
  if (w) {
    w.gold += gold;
    return;
  }
  st.waiting.push({ at, ...fromCell(st.shape, at), gold });
  // Never a long queue: the oldest are merged away (their gold is already counted).
  if (st.waiting.length > 12) st.waiting.splice(0, st.waiting.length - 12);
}

function launch(st: State, w: Pick<Waiting, 'x' | 'y' | 'z'>): void {
  st.flying.push({ x: w.x, y: w.y, z: w.z, age: 0, seed: ++st.seq, ox: 0, oz: 0, card: null, star: false, to: 'gold', up: 1.7, big: 1 });
  st.launched++;
  const k = zoomScale(1, 2);
  // (Home 06a4) A small soft puff under the coin: it swells to a third of what it was and is gone to nothing
  // as it rises (it grew to a pale boulder beside the Stall, as big as the Stall, and popped off at its biggest).
  fxOf(st.stage).play(
    { actor: 'puff', variant: 'pop' },
    0.35,
    (t, out) => {
      const s = PUFF * k * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.85));
      return place(w.x, w.y + 0.15 * t, w.z, 0, s, s, s, out);
    },
    { smooth: true },
  );
}

/** The return (mend 10): each roof gives up its coins in turn over five seconds, the biggest earner first, capped. */
function shower(st: State, list: readonly { at: CellKey; gold: number }[]): void {
  for (const r of returnShower(list, SHOWER_OVER, capFor(12, 8, 5), capFor(30, 14, 8))) {
    const p = fromCell(st.shape, r.at);
    for (let j = 0; j < r.n; j++) {
      const a = (hash(r.at, j, 'shower') % 628) / 100;
      const spread = r.n > 1 ? 0.35 : 0;
      st.flying.push({ ...p, age: -(r.start + j * 0.14), seed: ++st.seq, ox: Math.cos(a) * spread, oz: Math.sin(a) * spread, card: null, star: false, to: 'gold', up: 1.7, big: r.big });
      st.launched++;
    }
  }
}

/** A place on the screen, or null where there is none (a hidden element reports the corner, 0, 0). */
function shown(at: readonly [number, number] | null): readonly [number, number] | null {
  return at && (at[0] > 2 || at[1] > 2) ? at : null;
}

/** The world point under a place on the screen, as far along the eye's ray as the thing is, a little nearer. */
function target(on: readonly [number, number] | null, fallback: (w: number) => [number, number], x: number, y: number, z: number): [number, number, number] {
  const view = appView();
  if (!view?.screenToRay || !view.canvas || view.canvas.clientWidth === 0) return [x, y + 7, z];
  const t = on ?? fallback(view.canvas.clientWidth);
  const ray = view.screenToRay(t[0], t[1]);
  const o = ray.origin, d = ray.dir;
  const dist = Math.hypot(x - o[0]!, y - o[1]!, z - o[2]!) * 0.7;
  return [o[0]! + d[0]! * dist, o[1]! + d[1]! * dist, o[2]! + d[2]! * dist];
}

function draw(st: State, dt: number): void {
  st.pool.begin();
  const k0 = zoomScale(1.8, 4.6) * (phoneSized() ? 1.3 : 1);
  // Before the gold count exists (chapter 1: the interface's count is hidden, and a hidden thing's place is
  // the screen's corner), gold flies to where the Blocks count is, never to a corner (art-1 fix 3).
  // (Asked for only while something is on its way: where they are on the page is the page's to work out.)
  const going = st.flying.some((f) => f.age + dt >= RISE);
  const blocksTo = going ? shown(blocksTargetNow()) : null;
  const coinTo = going ? (shown(coinTargetNow()) ?? blocksTo) : null;
  const logbookTo = going ? (shown(logbookTargetNow()) ?? coinTo) : null;
  let kept = 0;
  let cards = 0;
  let stars = 0;
  for (const f of st.flying) {
    f.age += dt;
    if (f.age >= RISE + FLY) {
      st.arrived++;
      if (f.to === 'blocks') cards++;
      if (f.to === 'logbook') stars++;
      continue;
    }
    st.flying[kept++] = f;
    if (f.age < 0) continue;
    let x: number, y: number, z: number;
    if (f.age < RISE) {
      // Up out of the building, turning over as it goes.
      const u = easeOut(f.age / RISE);
      x = f.x + f.ox * u;
      y = f.y + u * f.up + arc(u) * 0.2;
      z = f.z + f.oz * u;
    } else {
      const u = easeIn((f.age - RISE) / FLY);
      const sx = f.x + f.ox, sy = f.y + f.up, sz = f.z + f.oz;
      const [tx, ty, tz] = f.to === 'blocks' ? target(blocksTo, (w) => [w / 2, 860], sx, sy, sz) : f.to === 'logbook' ? target(logbookTo, () => [33, 87], sx, sy, sz) : target(coinTo, (w) => [w - 140, 36], sx, sy, sz);
      x = sx + (tx - sx) * u;
      y = sy + (ty - sy) * u;
      z = sz + (tz - sz) * u;
    }
    const k = k0 * f.big;
    if (f.star) {
      st.pool.draw('star', starMesh, facingCamera(x, y, z, k, M)).setParams(1, 0, 0, TOKEN);
      continue;
    }
    if (f.card) {
      const pic = f.card;
      st.pool.draw(`card:${pic}`, (): MeshData => cardMesh(pic), facingCamera(x, y - 0.25 * k, z, k * 1.2 * COIN_SIZE, M)).setParams(1, 0, 0, TOKEN);
      continue;
    }
    const turn = rough() ? 1 : Math.cos(f.age * 6 + f.seed);
    const kc = k * COIN_SIZE;
    const m = facingCamera(x, y, z, kc, M) as number[];
    const w = Math.max(0.12, Math.abs(turn));
    m[0]! *= w;
    m[1]! *= w;
    m[2]! *= w;
    st.pool.draw('coin', markerMesh, m).setParams(1, 0, 0, TOKEN);
    if (!rough() && turn > 0.92) st.pool.draw('glint', glintMesh, facingCamera(x + 0.12 * kc, y + 0.12 * kc, z, kc * 0.9, M2)).setParams(1, 0, 0, TOKEN);
  }
  st.flying.length = kept;
  st.pool.end();
  // (The Blocks count rises as each card lands: the interface hears it here.)
  if (cards > 0) {
    const now = blockCardsNow(st.stage);
    for (const fn of listeners.get(st.stage) ?? []) fn({ landed: cards, ...now });
  }
  if (stars > 0) for (const fn of starListeners.get(st.stage) ?? []) fn(stars);
}

const starListeners = new WeakMap<LifeStage, Set<(n: number) => void>>();
/** Hears a discovery's stars land at the logbook's button (how many this frame): it bumps. */
export function onStarsLanded(stage: LifeStage, fn: (n: number) => void): () => void {
  let s = starListeners.get(stage);
  if (!s) starListeners.set(stage, (s = new Set()));
  s.add(fn);
  return () => s.delete(fn);
}

// ── the Blocks count's cards (Derek, 2026-12-09: the count must rise as the cards land) ──

const expected = new WeakMap<LifeStage, Map<string, number>>();
const listeners = new WeakMap<LifeStage, Set<(p: { landed: number; flying: number; expected: number }) => void>>();

/**
 * A system that will fly block cards later for blocks the rules have already counted says how many are still
 * to come (the trader's crates not yet carried ashore: two cards a crate); 0 when none. By its own name.
 */
export function expectBlockCards(stage: LifeStage, from: string, cards: number): void {
  let m = expected.get(stage);
  if (!m) expected.set(stage, (m = new Map()));
  if (cards > 0) m.set(from, cards);
  else m.delete(from);
}

/** Block cards flying to the count now, and those still to come. */
export function blockCardsNow(stage: LifeStage): { flying: number; expected: number } {
  const st = states.get(stage);
  let n = 0;
  for (const v of expected.get(stage)?.values() ?? []) n += v;
  return { flying: st ? st.flying.filter((f) => f.to === 'blocks').length : 0, expected: n };
}

/** Hears block cards land at the Blocks count (how many this frame, and what is still flying or to come). */
export function onBlockCards(stage: LifeStage, fn: (p: { landed: number; flying: number; expected: number }) => void): () => void {
  let s = listeners.get(stage);
  if (!s) listeners.set(stage, (s = new Set()));
  s.add(fn);
  return () => s.delete(fn);
}

function attach(st: State, e: TownEmpire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  st.empire = e;
  st.waiting = [];
  st.owed = [];
  st.firstSold = false;
  if (!e) return;
  st.offs.push(
    e.on('earned', (p) => {
      // (Home 10b) What the town gathers by itself (a barn, the taught gatherer) comes in quietly: no coin.
      if (p.why === 'auto') return;
      if (!steady(p as { at: CellKey; why?: string }, () => e.producers())) {
        // (Home 10) Its coin rose at the click: no second one.
        const i = st.owed.indexOf(p.at);
        if (i >= 0) return void st.owed.splice(i, 1);
        return void earned(st, p.at, p.gold);
      }
      // (Home 06a) The first sale: the town had no gold before this pay, and has never bought with any.
      if (st.firstSold) return;
      st.firstSold = true;
      if (firstSale(e as TownEmpire & { knows?(idea: 'buying'): boolean }, p.gold)) earned(st, p.at, p.gold);
    }),
    e.on('away', (p) => shower(st, p.by)),
  );
}

/**
 * (Home 06a) Whether a steady pay of `gold` just counted is the town's first sale: it had no gold before it,
 * has bought no Blocks with gold and is not past the chapters a town may still be without a sale in.
 *
 * (Fighting 26) Chapter 3 counts: a Stall that earns ends chapter 2 (049026db), so by its first sale it is chapter 3
 * already; asking for chapter 2, no town ever saw its first sale. From chapter 4 a save has sold (home/ideas.ts).
 */
export function firstSale(e: { gold: number; chapter?: number; knows?(idea: 'buying'): boolean }, gold: number): boolean {
  // (An Empire that keeps no ideas, an older one or a test's, has no first sale to mark.)
  return e.knows !== undefined && e.gold <= gold + 1e-9 && (e.chapter ?? 2) <= 3 && !e.knows('buying');
}

const states = new WeakMap<LifeStage, State>();

/** The coins as the town draws them (tests, the pictures). */
export function goldOn(stage: LifeStage): { waiting: number; flying: number; launched: number; arrived: number } | null {
  const st = states.get(stage);
  return st ? { waiting: st.waiting.length, flying: st.flying.length, launched: st.launched, arrived: st.arrived } : null;
}

/**
 * Things rise from a world point and fly to a count now, outside the fountain's queue: `n` coins (or gold
 * stars) to the gold count, or (card) `n` cards to the Blocks count. `big` draws them bigger (a
 * discovery's prize); `delay` seconds before they go; `up` how far they rise first.
 */
export function riseTo(stage: LifeStage, x: number, y: number, z: number, n: number, opts: { card?: CardPicture; star?: boolean; big?: number; delay?: number; up?: number; spread?: number } = {}): void {
  const st = states.get(stage);
  if (!st) return;
  for (let i = 0; i < n; i++) {
    const a = (i / Math.max(1, n)) * Math.PI * 2 + 0.6;
    const r = n > 1 ? (opts.spread ?? 0.35) * (opts.big ?? 1) : 0;
    st.flying.push({ x, y, z, age: -(opts.delay ?? 0) - i * 0.12, seed: ++st.seq, ox: Math.cos(a) * r, oz: Math.sin(a) * r, card: opts.card ?? null, star: !!opts.star, to: opts.card ? 'blocks' : opts.star ? 'logbook' : 'gold', up: opts.up ?? 1.7, big: opts.big ?? 1 });
    st.launched++;
  }
}

/**
 * (Home 10) The one-time pay the rules count at `at` (counted just now, or still to come) has its coin from
 * somewhere else (`coinFrom`): the `earned` there raises none.
 */
export function coinTaken(stage: LifeStage, at: CellKey): void {
  const st = states.get(stage);
  if (!st) return;
  const i = st.waiting.findIndex((w) => w.at === at);
  if (i >= 0) return void st.waiting.splice(i, 1);
  st.owed.push(at);
  // (A pay that never came is forgotten: never a long list.)
  if (st.owed.length > 24) st.owed.shift();
}

/**
 * (Home 10) The coin of a click that pays gold: the one coin there is (the fountain's: one, its size, its
 * puff, its rise and its flight to the count), from where the click was, now, outside the queue. `at`: the
 * cell the rules count this pay at (now or later): that `earned` raises no second coin.
 */
export function coinFrom(stage: LifeStage, x: number, y: number, z: number, at?: CellKey): void {
  const st = states.get(stage);
  if (!st) return;
  if (at !== undefined) coinTaken(stage, at);
  launch(st, { x, y, z });
}

/** The click's coin (`coinFrom`) up from before a cell `from` now (a trader's load going aboard at the shore); `at` as `coinFrom`'s. */
export function coinUpAt(stage: LifeStage, from: CellKey, at?: CellKey): void {
  const st = states.get(stage);
  if (!st) return;
  const p = fromCell(st.shape, from);
  coinFrom(stage, p.x, p.y, p.z, at);
}

export default defineSystem<State>({
  id: 'lights.gold',
  order: 40,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, offs: [], shape: null, waiting: [], flying: [], tokens: 1, pool: new MeshPool(ctx.stage), seq: 0, arrived: 0, launched: 0, firstSold: false, owed: [] };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, _signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) attach(st, empire);
    if (!empire) {
      if (st.pool.live > 0) {
        st.pool.begin();
        st.pool.end();
      }
      return;
    }
    // The fountain: one coin a second at most (six in ten on a phone), the building that waited longest first.
    const rate = phoneSized() ? COIN_RATE.phone : COIN_RATE.desktop;
    st.tokens = Math.min(1, st.tokens + dt * rate);
    if (st.tokens >= 1 && st.waiting.length > 0) {
      st.tokens -= 1;
      launch(st, st.waiting.shift()!);
    }
    draw(st, dt);
  },
  dispose(st) {
    attach(st, null);
    st.pool.release();
    states.delete(st.stage);
  },
});
