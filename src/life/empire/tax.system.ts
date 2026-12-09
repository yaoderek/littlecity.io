// The tax collector (design 6.2: "from Town rank, in a town with a town hall: a resident with a satchel
// walks the earners in turn and collects for you while you play"). One grown-up from the town hall's
// quarter, held by his own (unlisted) chain: he goes to the fullest purse worth the walk (at least
// EMPIRE_LOOK.taxMin), stands at it a moment, and its coins fly up to the count; then the next. With
// nothing worth collecting he goes home and comes out again later. While a raid is on he stays indoors
// (the raiders go for the purses themselves). Free build, and below Town rank: nothing.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import { hash } from '@/core/rand';
import type { EmpireStage } from '@/empire/api';
import { empireOf } from '@/empire/stage';
import { defineSystem, type LifeStage } from '@/life/api';
import { glintMesh } from '@/parts/empire/art';
import type { ShapePlan } from '@/resolve/plan';
import { EMPIRE_LOOK as E } from '@/style/empire';
import { arc } from '../motion/ease';
import { onTwos } from '../motion/twos';
import type { Person } from '../people/crowd';
import { raidsOf } from '../raid/raids';
import type { Board, Chain } from '../town/board';
import { reaches } from '../town/hands';
import { flightsOf } from './flights';
import { capFor, facingCamera, MeshPool, rough, zoomScale } from './view';

/** The rank from which a town with a town hall has a tax collector (design 6.4: Town). */
export const TAX_RANK = 3;
const M = new Array<number>(16).fill(0);

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  chain: Chain;
  who: Person | null;
  /** The purse he is on his way to, and life seconds before he comes out again. */
  going: string | null;
  rest: number;
  now: number;
  pool: MeshPool;
  /** A raider has taken his satchel. */
  robbed: boolean;
}

const collectors = new WeakMap<LifeStage, State>();

/** The tax collector out on his round with his satchel, or null (a raider looks for him). */
export function taxCollectorOn(stage: LifeStage): Person | null {
  const st = collectors.get(stage);
  return st?.who && st.who.load === 'gold' && st.who.visible && st.who.mode !== 'gone' ? st.who : null;
}

/** A raider has taken the tax collector's satchel (gold.ts): he runs home. */
export function robTaxCollector(stage: LifeStage): void {
  const st = collectors.get(stage);
  if (st?.who) {
    st.who.load = null;
    st.robbed = true;
  }
}

function hallOf(shape: ShapePlan): number | null {
  for (const [sid, r] of shape.roles) if (r.role === 'town-hall') return sid;
  return null;
}

/** A walkable cell at or beside a purse's cell. */
function standFor(board: Board, at: CellKey): CellKey | null {
  const nav = board.nav;
  if (!nav) return null;
  if (nav.nodeAt.has(at) && !board.shape?.kinds.has(at)) return at;
  const x = keyX(at), z = keyZ(at), y = at >> 12;
  for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
    const nx = x + dx, nz = z + dz;
    if (nx < 0 || nz < 0 || nx >= 48 || nz >= 48) continue;
    const c = (nx | (nz << 6) | (y << 12)) as CellKey;
    if (nav.nodeAt.has(c) && !board.shape?.kinds.has(c)) return c;
  }
  return null;
}

/** The next purse worth his walk: the fullest at or over the minimum that he can reach. */
function nextPurse(board: Board, e: EmpireStage, p: Person): { key: string; cell: CellKey } | null {
  const list = e.purses().filter((q) => q.amount >= E.taxMin).sort((a, b) => b.amount - a.amount || (a.key < b.key ? -1 : 1));
  for (const q of list.slice(0, 6)) {
    const cell = standFor(board, q.at);
    if (cell !== null && reaches(board, p, cell)) return { key: q.key, cell };
  }
  return null;
}

function release(st: State, board: Board | null): void {
  const p = st.who;
  st.who = null;
  st.going = null;
  if (!p || !board) return;
  if (board.plans.get(p)?.chain === st.chain) board.drop(p);
  board.unclaim(p);
  if (p.load === 'gold') p.load = null;
}

function step(st: State, e: EmpireStage, dt: number, seconds: number): void {
  const board = raidsOf(st.stage).board;
  const shape = st.shape;
  st.now += dt;
  const hall = shape ? hallOf(shape) : null;
  collectors.set(st.stage, st);
  if (st.robbed) {
    // Robbed: his satchel gone, he runs home and stays in a while.
    st.robbed = false;
    const p = st.who;
    st.who = null;
    st.rest = st.now + 60;
    if (p && board) {
      p.load = null;
      const home = board.homeStep(p, { tag: 'empire:tax-robbed', linger: 0.4, brisk: true, load: null });
      if (home) board.assign(p, { chain: st.chain, at: 0, steps: [home] });
      board.unclaim(p);
    }
    return;
  }
  // (He keeps his round through a raid: the raiders can rob him, design 6.2.)
  if (!board || !shape || hall === null || e.state.rank < TAX_RANK) {
    if (st.who) {
      release(st, board);
      st.rest = st.now + 30;
    }
    return;
  }
  // Choose him: a grown-up who lives nearest the town hall and is free.
  if (!st.who) {
    if (st.now < st.rest) return;
    const hc = shape.structures.get(hall)?.cells[0];
    if (hc === undefined) return;
    const who = board.crowd.people
      .filter((p) => !p.child && !p.raider && !p.shutIn && !p.leaving && p.mode !== 'gone' && p.visible && !board.busy(p) && !p.scuffle && !p.load)
      .sort((a, b) => Math.hypot(a.x - keyX(hc), a.z - keyZ(hc)) - Math.hypot(b.x - keyX(hc), b.z - keyZ(hc)) || a.index - b.index)[0];
    if (!who) return;
    st.who = who;
    board.claim(who, st.chain);
    who.load = 'gold';
  }
  const p = st.who;
  if (p.mode === 'gone' || p.leaving || p.raider) {
    release(st, board);
    return;
  }
  // On his round: off to the next purse when he has none to go to.
  if (!board.plans.has(p) || board.plans.get(p)?.chain !== st.chain) {
    const next = nextPurse(board, e, p);
    if (!next) {
      // Nothing worth collecting: home, and out again later.
      const home = board.homeStep(p, { tag: 'empire:tax-home', linger: 0.4, load: null });
      if (home) board.assign(p, { chain: st.chain, at: 0, steps: [home] });
      board.unclaim(p);
      st.who = null;
      st.rest = st.now + 40;
      return;
    }
    st.going = next.key;
    const key = next.key;
    const at = board.stepAt(next.cell, { pose: 'tend', linger: E.taxWait, load: 'gold', tag: 'empire:tax', done: () => {
      const n = e.purse(key);
      if (n <= 0) return;
      const c = board.centre(next.cell);
      flightsOf(st.stage).coins(c.x, c.y + 0.3, c.z, capFor(5, 3, 2), hash(st.now * 1000, 'tax'));
      e.collect([key]);
    } });
    // A step after the wait, so the plan lives through it (the coins fly as he gets there).
    const after = board.stepAt(next.cell, { linger: 0.2, load: 'gold', tag: 'empire:tax-done' });
    board.assign(p, { chain: st.chain, at: 0, steps: [at, after] });
  }
  // His satchel glints now and then, so he reads as the man with the money.
  st.pool.begin();
  if (!rough() && p.visible) {
    const g = ((onTwos(seconds) + 0.4) % 1.4) / 0.3;
    if (g < 1) st.pool.draw('glint', glintMesh, facingCamera(p.x + Math.sin(p.heading) * 0.14, p.y + 0.42, p.z + Math.cos(p.heading) * 0.14, (0.45 + 0.7 * arc(g)) * zoomScale(1, 1.8), M));
  }
  st.pool.end();
}

export default defineSystem<State>({
  id: 'empire.tax',
  order: 44,
  create(ctx) {
    return { stage: ctx.stage, shape: null, chain: { id: 'empire-tax', sync() {}, offer: () => null, keeps: () => true }, who: null, going: null, rest: 5, now: 0, pool: new MeshPool(ctx.stage), robbed: false };
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals, ctx) {
    const e = empireOf(ctx.stage);
    if (!e) {
      if (st.who) release(st, raidsOf(ctx.stage).board);
      return;
    }
    step(st, e, dt, signals.time.seconds);
  },
  dispose(st) {
    release(st, raidsOf(st.stage).board);
    st.pool.release();
  },
});

/** The tax collector now (tests). */
export function taxCollectorOf(st: { who: Person | null }): Person | null {
  return st.who;
}
