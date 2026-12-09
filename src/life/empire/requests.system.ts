// Requests in the town (design 6.3): each open request of the focus region is a resident standing
// where it makes sense, with a picture bubble over their head (what the town wants: a house to build,
// fish, a sheaf, coins from a stall). Tapping them, or the bubble, tells the interface (`onTownTap(stage,
// 'request', fn)`, taps.ts), which opens "The town asks".
//
// A request done: the resident cheers, and the reward flies out of the bubble to the count (coins) and
// the tray (pictures of the pieces); then requestSeen(n). Where it stands:
//
//   build, homes, stall, buy   on the square
//   fishing, the pier lesson   at the pier head (or the shore)
//   harvest                    by a wheat field
//   collect from a kind        beside an earner of that kind
//   the purse lesson           beside the first stall
//
// Who: the nearest free grown-up, held by the request's own (unlisted) chain and sent there; in a town
// with nobody yet (Landing) a settler off the ship stands there instead. Caps: three requests at most
// are open (the ledger's rule); the bubbles go at the rough levels, the resident and the tap stay.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import { hash } from '@/core/rand';
import type { EmpireStage, OpenRequest, StockId } from '@/empire/api';
import { empireOf } from '@/empire/stage';
import { defineSystem, type LifeStage } from '@/life/api';
import { cardMesh, stockPicture, type CardPicture } from '@/parts/empire/art';
import { DESIGN_HEIGHT, lookOf } from '@/parts/people/person';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { EMPIRE_LOOK as E } from '@/style/empire';
import { onTwos } from '../motion/twos';
import type { Person } from '../people/crowd';
import { raidsOf } from '../raid/raids';
import type { Board, Chain } from '../town/board';
import { reaches } from '../town/hands';
import { flightsOf } from './flights';
import { squareOf, walkBetween } from './gift.system';
import { findBerth } from './harbour';
import { Porter, type Pt } from './porter';
import { addTapTargets, emitTownTap, hitSphere, type TapTarget } from './taps';
import { facingCamera, MeshPool, rough, standAt, zoomScale } from './view';

/** The picture a request is asked with. */
export function askPicture(r: OpenRequest): CardPicture {
  const w = r.want;
  switch (w.type) {
    case 'build':
      return 'build';
    case 'job':
      return w.job === 'fishing' ? 'fish' : w.job === 'harvest' ? 'sheaf' : 'star';
    case 'collect':
      return 'coins';
    case 'lesson':
      return w.id === 'homes' ? 'build' : w.id === 'stall' ? 'stall' : w.id === 'purse' ? 'purse' : w.id === 'buy' ? 'blocks' : 'fish';
  }
}

interface Asker {
  n: number;
  pic: CardPicture;
  cell: CellKey;
  spot: Pt;
  person: Person | null;
  settler: Porter | null;
  /** Seconds since it was seen done (the cheer), and whether requestSeen was called. */
  done: number;
  seen: boolean;
  /** Where the bubble was last drawn (for taps). */
  bx: number;
  by: number;
  bz: number;
  bk: number;
}

interface State {
  stage: LifeStage;
  empire: EmpireStage | null;
  offs: (() => void)[];
  shape: ShapePlan | null;
  dressing: DressingPlan | null;
  askers: Map<number, Asker>;
  dirty: boolean;
  pool: MeshPool;
  chain: Chain;
  untap: () => void;
  /** Settlers walking back to the shore (let go when they get there). */
  leaving: Porter[];
}

/** Where a request's resident stands (a walkable cell), or null when the town has nowhere yet. */
/** Columns between two askers at the least, so their bubbles stand clear of each other. */
const BUBBLE_APART = 2.5;

/**
 * How far apart two cells look from the town's own view (yaw 45, pitch 35): across the screen a column is a
 * column, but along the line of sight cells crowd into each other (two askers 2.8 columns apart on that line
 * had their bubbles one over the other, and over the Flag's banner).
 */
export function lookApart(a: CellKey, b: CellKey): number {
  const dx = keyX(a) - keyX(b), dz = keyZ(a) - keyZ(b);
  return Math.hypot((dx - dz) * Math.SQRT1_2, (dx + dz) * Math.SQRT1_2 * Math.sin((35 * Math.PI) / 180));
}

export function placeFor(shape: ShapePlan, dressing: DressingPlan | null, e: EmpireStage, r: OpenRequest, others: readonly CellKey[] = []): CellKey | null {
  const nav = dressing?.nav;
  const walkable = (c: CellKey): boolean => Boolean(nav?.nodeAt.has(c)) && !shape.kinds.has(c);
  // The Flag's banner is kept clear as another asker's bubble is.
  const clear = [...others, ...[...shape.kinds].filter(([, k]) => (k as string) === 'flag').map(([c]) => c)];
  const near = (x: number, z: number, avoid: number): CellKey | null => {
    let best: CellKey | null = null, bd = Infinity;
    for (const n of nav?.nodes ?? []) {
      if (!walkable(n.cell)) continue;
      // Far enough from the other askers that their bubbles do not lie over each other (three settlers on
      // the pier's next cells had three bubbles in one heap).
      const crowd = clear.some((o) => lookApart(o, n.cell) < BUBBLE_APART) ? 50 : 0;
      const d = Math.hypot(keyX(n.cell) + 0.5 - x, keyZ(n.cell) + 0.5 - z) + (hash(avoid, n.cell) % 100) * 0.004 + crowd;
      if (d < bd) {
        bd = d;
        best = n.cell;
      }
    }
    return best;
  };
  const w = r.want;
  const earnerOf = (kind: string): CellKey | null => e.earners().find((x) => x.kind === kind)?.at ?? null;
  let at: CellKey | null = null;
  if (w.type === 'collect') at = earnerOf(w.from);
  else if (w.type === 'lesson' && w.id === 'purse') at = earnerOf('stall');
  else if ((w.type === 'job' && w.job === 'fishing') || (w.type === 'lesson' && w.id === 'pier')) {
    const b = findBerth(shape);
    at = earnerOf('pier') ?? b?.shoreCell ?? null;
  } else if (w.type === 'job' && w.job === 'harvest') at = earnerOf('wheat-field');
  if (at === null) at = squareOf(shape, dressing);
  if (at === null) return null;
  // A free cell near it, one each request (they do not stand on one another).
  return near(keyX(at) + 0.5, keyZ(at) + 0.5, r.n) ?? at;
}

function requestChain(): Chain {
  return { id: 'empire-request', sync() {}, offer: () => null, keeps: () => true };
}

function headOf(p: Person): number {
  return p.y + DESIGN_HEIGHT * lookOf(p.look, p.child).scale + 0.08;
}

/** Sends a free grown-up who can walk there to stand there (held by the request's chain), or null. */
function callResident(board: Board, chain: Chain, cell: CellKey, taken: ReadonlySet<Person>): Person | null {
  const c = board.centre(cell);
  const pool = board.crowd.people.filter((p) => !p.child && !p.shutIn && !p.leaving && p.mode !== 'gone' && !p.raider && !board.busy(p) && !p.scuffle && !p.load && !taken.has(p));
  pool.sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z) || a.index - b.index);
  const p = pool.slice(0, 8).find((q) => reaches(board, q, cell));
  if (!p) return null;
  const step = board.stepAt(cell, { pose: 'look', linger: 1e6, tag: 'empire:request' });
  // A step after the long wait, so the plan lives through it (and letting go sends them on home).
  const home = board.homeStep(p, { tag: 'empire:request-home', linger: 0.4 }) ?? board.stepAt(cell, { linger: 0.5, tag: 'empire:request-done' });
  board.claim(p, chain);
  board.assign(p, { chain, at: 0, steps: [step, home] });
  return p;
}

function letGo(st: State, a: Asker): void {
  const board = raidsOf(st.stage).board;
  if (a.person && board) {
    const plan = board.plans.get(a.person);
    // Lingering at the request: on to the step after it (home) now; still on the way: the errand ends.
    if (plan?.chain === st.chain) {
      if (plan.at >= 1) board.crowd.rethink(a.person);
      else board.drop(a.person);
    }
    board.unclaim(a.person);
  }
  a.person = null;
  if (a.settler) {
    // Back the way he came, to the shore, and aboard (let go there).
    const berth = st.shape ? findBerth(st.shape) : null;
    a.settler.still = 'stand';
    if (berth) {
      a.settler.walk(walkBetween(st.dressing, a.cell, berth.shoreCell, a.spot, berth.shore).slice(1));
      st.leaving.push(a.settler);
    } else a.settler.release();
    a.settler = null;
  }
}

function refresh(st: State, e: EmpireStage): void {
  const shape = st.shape;
  if (!shape) return;
  const open = e.requests().filter((r) => r.region === e.region.id);
  const want = new Set(open.map((r) => r.n));
  for (const [n, a] of st.askers) {
    if (want.has(n) || (a.done > 0 && !a.seen)) continue;
    letGo(st, a);
    st.askers.delete(n);
  }
  for (const r of open) {
    if (st.askers.has(r.n)) continue;
    const cell = placeFor(shape, st.dressing, e, r, [...st.askers.values()].map((a) => a.cell));
    if (cell === null) continue;
    const spot = standAt(shape, cell);
    st.askers.set(r.n, { n: r.n, pic: askPicture(r), cell, spot, person: null, settler: null, done: 0, seen: false, bx: spot.x, by: spot.y + 0.7, bz: spot.z, bk: 1 });
  }
}

function targets(st: State): TapTarget[] {
  const out: TapTarget[] = [];
  for (const a of st.askers.values()) {
    if (a.seen) continue;
    const at = a.person ?? a.settler;
    out.push({
      hit: (o, d) => {
        const bubble = hitSphere(o, d, { x: a.bx, y: a.by + 0.25 * a.bk, z: a.bz }, 0.3 * a.bk);
        const body = at ? hitSphere(o, d, { x: at.x, y: at.y + 0.2, z: at.z }, E.tapRadius) : null;
        return bubble === null ? body : body === null ? bubble : Math.min(bubble, body);
      },
      act: () => emitTownTap(st.stage, 'request', { n: a.n }),
    });
  }
  return out;
}

const M = new Array<number>(16).fill(0);

function step(st: State, e: EmpireStage, dt: number, seconds: number): void {
  const board = raidsOf(st.stage).board;
  const taken = new Set<Person>();
  for (const a of st.askers.values()) if (a.person) taken.add(a.person);
  const k = zoomScale(E.askNear, E.askFar);
  const flights = flightsOf(st.stage);
  st.pool.begin();
  for (const a of st.askers.values()) {
    const req = e.requests().find((r) => r.n === a.n);
    // Somebody to stand there: a resident if the town has one free, else a settler off the ship.
    if (a.person && (a.person.mode === 'gone' || a.person.leaving || (board && board.plans.get(a.person)?.chain !== st.chain))) {
      board?.unclaim(a.person);
      a.person = null;
    }
    if (!a.person && !a.settler && board && !a.seen) {
      a.person = callResident(board, st.chain, a.cell, taken);
      if (a.person) {
        taken.add(a.person);
      }
    }
    if (!a.person && !a.settler && !a.seen) {
      // Nobody in the town yet: a settler comes up from the shore to stand there.
      a.settler = new Porter(st.stage, hash(a.n, 'settler'), a.n % 3);
      const berth = st.shape ? findBerth(st.shape) : null;
      a.settler.at(berth?.shore ?? a.spot, 0);
      // Along the island's ways where it has them.
      a.settler.walk(berth ? walkBetween(st.dressing, berth.shoreCell, a.cell, berth.shore, a.spot).slice(1) : [a.spot]);
      a.settler.still = 'look';
    }
    a.settler?.update(dt);
    const who = a.person ?? a.settler;
    const there = a.person ? a.person.mode === 'linger' && Math.hypot(a.person.x - a.spot.x, a.person.z - a.spot.z) < 1.2 : Boolean(a.settler?.arrived);
    // Done: the cheer, the reward out of the bubble, then seen.
    if (req?.done && a.done === 0 && there) {
      a.done = 1e-6;
      const x = a.bx, y = a.by + 0.25 * a.bk, z = a.bz;
      if (req.reward.coins) flights.coins(x, y, z, Math.min(10, 3 + Math.round(req.reward.coins / 20)), hash(a.n, 'reward'), 0.3);
      let i = 0;
      for (const [s, n] of Object.entries(req.reward.stock ?? {}) as [StockId, number][]) if (n > 0) flights.card(stockPicture(s), x, y, z, hash(a.n, 'card', i), 0.45 + 0.25 * i++);
    }
    if (a.done > 0) {
      a.done += dt;
      if (a.person && a.person.mode === 'linger') {
        a.person.pose = 'cheer';
        a.person.poseTime = 0;
      }
      if (a.settler) a.settler.still = 'cheer';
      if (!a.seen && a.done >= E.cheer) {
        a.seen = true;
        e.requestSeen(a.n);
      }
      if (a.done > E.cheer + 1.5) {
        letGo(st, a);
        st.askers.delete(a.n);
      }
    }
    if (!who || !there) continue;
    // The bubble: over the head, bobbing on twos; gone (into the flying reward) once done.
    const p = who;
    const head = a.person ? headOf(a.person) : p.y + DESIGN_HEIGHT + 0.08;
    a.bx = p.x;
    a.by = head;
    a.bz = p.z;
    a.bk = k;
    if (a.done > 0 || rough()) continue;
    const bob = Math.sin(onTwos(seconds, (a.n % 12) / 12) * 2.4) * 0.03;
    st.pool.draw(a.pic, () => cardMesh(a.pic), facingCamera(p.x, head + bob, p.z, k, M));
  }
  st.pool.end();
  for (let i = st.leaving.length - 1; i >= 0; i--) {
    const s = st.leaving[i]!;
    s.update(dt);
    if (s.arrived) {
      s.release();
      st.leaving.splice(i, 1);
    }
  }
}

function attach(st: State, e: EmpireStage | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  for (const a of st.askers.values()) letGo(st, a);
  st.askers.clear();
  st.empire = e;
  st.dirty = true;
  if (!e) return;
  st.offs.push(
    e.on('requests', () => void (st.dirty = true)),
    e.on('focus', () => {
      for (const a of st.askers.values()) letGo(st, a);
      st.askers.clear();
      st.dirty = true;
    }),
  );
}

/** The residents standing with requests now (tests). */
export function askersOn(stage: LifeStage): { n: number; pic: CardPicture; resident: boolean; seen: boolean; x: number; z: number; cell: [number, number] }[] {
  const st = states.get(stage);
  return st ? [...st.askers.values()].map((a) => ({ n: a.n, pic: a.pic, resident: a.person !== null, seen: a.seen, x: a.bx, z: a.bz, cell: [keyX(a.cell), keyZ(a.cell)] })) : [];
}
const states = new WeakMap<LifeStage, State>();

/**
 * Where the request bubbles are now (world): the middle of each bubble and its radius as drawn, for
 * anything that must keep clear of them on the screen (the voyage's wheel button). Empty in Free build.
 */
export function requestSpots(stage: LifeStage): { n: number; x: number; y: number; z: number; r: number }[] {
  const st = states.get(stage);
  if (!st?.empire) return [];
  return [...st.askers.values()].filter((a) => !a.seen).map((a) => ({ n: a.n, x: a.bx, y: a.by + 0.25 * a.bk, z: a.bz, r: 0.2 * a.bk }));
}

export default defineSystem<State>({
  id: 'empire.requests',
  order: 42,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, offs: [], shape: null, dressing: null, askers: new Map(), dirty: true, pool: new MeshPool(ctx.stage), chain: requestChain(), untap: () => {}, leaving: [] };
    st.untap = addTapTargets(ctx.stage, () => targets(st));
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    if (next.dressing) {
      st.dressing = next.dressing;
      st.dirty = true;
    }
  },
  update(st, dt, signals, ctx) {
    const e = empireOf(ctx.stage);
    if (e !== st.empire) attach(st, e);
    if (!e) return;
    if (st.dirty) {
      refresh(st, e);
      st.dirty = false;
    }
    step(st, e, dt, signals.time.seconds);
  },
  dispose(st) {
    attach(st, null);
    st.untap();
    st.pool.release();
    for (const s of st.leaving) s.release();
    st.leaving = [];
  },
});
