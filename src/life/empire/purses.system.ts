// Purses in the town (design 6.2): the money each earner has made, waiting where it was made.
//
//   nothing      under EMPIRE_LOOK.purseMin coins
//   a pouch      by the door or on the counter (the earner's `at` cell); it jingles when a sale is seen
//                there (the `sale` event: a shake and three coins that hop out and back in)
//   a fat sack   once full: it glints, and hops once in a while (on twos), so a full purse calls you
//   lying        an orphan purse (its earner is gone) lies tipped on its side on the ground
//   a sign       "hands wanted" beside every earner nobody works at (no worker for it yet)
//
// Tapping a purse (taps.ts) bursts it and every purse within EMPIRE_LOOK.reach squares into coins that
// fly to the coin count, and empties them into the treasury (`collect`). The purse is not shrunk away:
// it bursts with a puff into the coins that leave it.
//
// Drawn bigger from far off (they must read from the whole-island view). Caps per device, the fullest
// first; at the rough levels the cheaper form: no glints, no hop, no jingle coins, fewer coins in a burst.
// Nothing here runs in Free build: everything waits for `empireOf(stage)`.

import { CELL_H, key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { hash, rand } from '@/core/rand';
import { empireOf } from '@/empire/stage';
import type { EmpireStage } from '@/empire/api';
import { defineSystem, type LifeStage } from '@/life/api';
import { glintMesh, markerMesh, pouchMesh, sackMesh, signMesh } from '@/parts/empire/art';
import { coinMesh } from '@/parts/people/talk-art';
import type { ShapePlan } from '@/resolve/plan';
import { EMPIRE_LOOK as E } from '@/style/empire';
import { fxOf } from '../fx/fx';
import { phoneSized } from '../quality';
import { arc, clamp01 } from '../motion/ease';
import { fly, place } from '../motion/pose';
import { onTwos } from '../motion/twos';
import { flightsOf } from './flights';
import { addTapTargets, hitSphere, type TapTarget } from './taps';
import { capFor, facingCamera, inJob, MeshPool, rough, standAt, zoomScale } from './view';

const POP = { actor: 'puff', variant: 'pop' } as const;

/** One purse as drawn. */
export interface Drawn {
  key: string;
  at: CellKey;
  amount: number;
  full: boolean;
  orphan: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Seconds since its last sale's jingle (Infinity: none). */
  jingle: number;
  seed: number;
  /** Its scale as last drawn (for the tap's reach). */
  k: number;
  /** Its marker's scale and height as last drawn (0: none). */
  mk?: number;
  my?: number;
  mx?: number;
  mz?: number;
}

interface State {
  stage: LifeStage;
  empire: EmpireStage | null;
  offs: (() => void)[];
  shape: ShapePlan | null;
  drawn: Map<string, Drawn>;
  signs: { key: string; x: number; y: number; z: number }[];
  dirty: boolean;
  /** Seconds to the next look at the purses (amounts grow by the second). */
  again: number;
  pool: MeshPool;
  /** Purses burst this frame (taps): collected. */
  untap: () => void;
  /** Seconds left of the welcome back (design 6.5): the town opens with its full sacks hopping together. */
  welcome: number;
}

/** Where a purse stands in its cell: off to one side of the middle (the way in stays clear). */
function spotFor(shape: ShapePlan | null, key: string, at: CellKey, orphan: boolean): { x: number; y: number; z: number; yaw: number } {
  const p = standAt(shape, at);
  const s = hash(0, key, 'purse-spot');
  const onCounter = shape?.kinds.get(at) === 'stall';
  const a = (s % 4) * (Math.PI / 2) + Math.PI / 4;
  const r = onCounter ? 0.14 : orphan ? 0.15 : 0.3;
  return { x: p.x + Math.cos(a) * r, y: p.y, z: p.z + Math.sin(a) * r, yaw: rand(s, 'yaw') * Math.PI * 2 };
}

/** The purses to draw, fullest first, at most `cap`, none under the minimum. Pure (the tests read it). */
export function choosePurses<T extends { amount: number; key: string }>(all: readonly T[], cap: number, min: number): T[] {
  return all.filter((p) => p.amount >= min).sort((a, b) => b.amount - a.amount || (a.key < b.key ? -1 : 1)).slice(0, cap);
}

/** The purses within `reach` squares of a cell (the one tapped among them). Pure. */
export function purseNeighbours<T extends { at: CellKey }>(all: readonly T[], at: CellKey, reach: number): T[] {
  const x = keyX(at), z = keyZ(at);
  return all.filter((p) => Math.hypot(keyX(p.at) - x, keyZ(p.at) - z) <= reach + 1e-6);
}

const M = new Array<number>(16).fill(0);

function refresh(st: State, e: EmpireStage): void {
  const seen = new Set<string>();
  const orphans = new Set<string>();
  const region = e.state.regions[e.region.id];
  for (const p of region?.purses ?? []) if (p.orphanAt !== undefined) orphans.add(p.key);
  for (const p of e.purses()) {
    seen.add(p.key);
    let d = st.drawn.get(p.key);
    const orphan = orphans.has(p.key) || !e.earners().some((x) => x.key === p.key);
    if (!d || d.at !== p.at || d.orphan !== orphan) {
      const s = spotFor(st.shape, p.key, p.at, orphan);
      d = { key: p.key, at: p.at, amount: p.amount, full: p.full, orphan, ...s, jingle: d?.jingle ?? Infinity, seed: hash(0, p.key, 'purse'), k: 1 };
      st.drawn.set(p.key, d);
    }
    d.amount = p.amount;
    d.full = p.full;
  }
  for (const k of [...st.drawn.keys()]) if (!seen.has(k)) st.drawn.delete(k);
  st.signs = [];
  for (const er of e.earners()) {
    if (er.staffed || er.kind === 'chest') continue;
    const p = standAt(st.shape, er.at);
    // On the other side of the cell from the purse.
    const s = hash(0, er.key, 'purse-spot');
    const a = (s % 4) * (Math.PI / 2) + Math.PI / 4 + Math.PI;
    st.signs.push({ key: er.key, x: p.x + Math.cos(a) * 0.32, y: p.y, z: p.z + Math.sin(a) * 0.32 });
  }
}

/** Taps: every drawn purse. */
function targets(st: State): TapTarget[] {
  const e = st.empire;
  if (!e) return [];
  const out: TapTarget[] = [];
  for (const d of st.drawn.values()) {
    if (d.amount < E.purseMin) continue;
    out.push({
      hit: (o, dir) => {
        const sack = hitSphere(o, dir, { x: d.x, y: d.y + 0.14 * d.k, z: d.z }, E.tapRadius * Math.max(1, d.k));
        // Its marker is tapped as the purse.
        const mark = d.mk && d.my !== undefined ? hitSphere(o, dir, { x: d.mx ?? d.x, y: d.my, z: d.mz ?? d.z }, 0.2 * d.mk) : null;
        return sack === null ? mark : mark === null ? sack : Math.min(sack, mark);
      },
      act: () => collectAround(st, e, d.key),
    });
  }
  return out;
}

/** The burst: the tapped purse and its neighbours empty into the treasury, their coins flying to the count. */
export function collectAround(st: State, e: EmpireStage, key: string): number {
  const d = st.drawn.get(key);
  if (!d) return 0;
  const all = [...st.drawn.values()].filter((p) => p.amount >= E.purseMin);
  const near = purseNeighbours(all, d.at, E.reach);
  if (near.length === 0) return 0;
  const flights = flightsOf(st.stage);
  const per = capFor(E.burstCoins, E.burstCoinsPhone, E.burstCoinsLow);
  const fx = fxOf(st.stage);
  near.forEach((p, i) => {
    const n = Math.max(1, Math.min(per, Math.round(per * clamp01(p.amount / 60) + 1)));
    flights.coins(p.x, p.y + 0.15 * p.k, p.z, n, hash(p.seed, 'burst', Math.floor(e.now)), i * 0.05);
    const k = p.k;
    fx.play(POP, 0.35, (t, out) => place(p.x, p.y + 0.12 * k, p.z, 0, (0.3 + t * 0.6) * k, (0.3 + t * 0.6) * k, (0.3 + t * 0.6) * k, out), { smooth: true });
    st.drawn.delete(p.key);
  });
  return e.collect(near.map((p) => p.key));
}

/** Draws the purses and signs for this frame. */
function draw(st: State, seconds: number): void {
  const pool = st.pool;
  pool.begin();
  const cheap = rough();
  const k = zoomScale(E.near, E.far);
  const list = choosePurses([...st.drawn.values()], capFor(E.cap, E.capPhone, E.capLow), E.purseMin);
  for (const d of st.drawn.values()) d.mk = 0;
  for (const d of list) {
    d.k = k;
    if (d.orphan) {
      // Tipped on its side on the ground, its mouth spilling.
      pool.draw('sack-lying', sackMesh, fly(d.x, d.y + 0.13 * k * 0.9, d.z, d.yaw, Math.PI / 2 - 0.15, 0, k * 0.9, M));
      continue;
    }
    if (d.full) {
      // A fat sack: it hops once in a while (posed on twos), and glints between.
      const t = onTwos(seconds + (d.seed % 997) * 0.01, (d.seed % 12) / 12);
      // Back after time away: they all hop, quickly, in a ripple, for a few seconds.
      const every = st.welcome > 0 ? 0.75 : E.hopEvery;
      const ph = cheap ? 1 : ((t + (st.welcome > 0 ? (d.seed % 5) * 0.12 : 0)) % every) / 0.42;
      const up = ph < 1 ? arc(ph) * E.hop * k : 0;
      const sq = ph < 1 ? 1 - 0.12 * Math.sin(ph * Math.PI * 2) : 1;
      pool.draw('sack', sackMesh, place(d.x, d.y + up, d.z, d.yaw, k * (2 - sq) * 0.95, k * sq * 0.95, k * (2 - sq) * 0.95, M));
      if (!cheap) {
        const g = ((t + 0.6) % E.glintEvery) / 0.3;
        if (g < 1) {
          const s = k * (0.4 + 0.8 * arc(g));
          pool.draw('glint', glintMesh, facingCamera(d.x + 0.09 * k, d.y + up + 0.3 * k, d.z, s, M));
        }
      }
      continue;
    }
    // A pouch, a little rounder the more it holds; a shake and hopping coins when a sale is seen.
    const grow = 0.85 + 0.25 * clamp01(d.amount / 80);
    let tilt = 0;
    if (d.jingle < E.jingle) {
      const u = d.jingle / E.jingle;
      tilt = Math.sin(onTwos(d.jingle) * 40) * 0.25 * (1 - u);
      if (!cheap) {
        for (let i = 0; i < E.jingleCoins; i++) {
          const cu = clamp01((d.jingle - i * 0.07) / (E.jingle * 0.8));
          if (cu <= 0 || cu >= 1) continue;
          const a = d.seed + i * 2.1;
          const cx = d.x + Math.cos(a) * 0.08 * k * cu, cz = d.z + Math.sin(a) * 0.08 * k * cu;
          pool.draw('coin', coinMesh, place(cx, d.y + (0.16 + 0.22 * arc(cu)) * k, cz, a + cu * 9, k, k, k, M));
        }
      }
    }
    pool.draw('pouch', pouchMesh, fly(d.x, d.y, d.z, d.yaw, 0, tilt, k * grow, M));
  }
  drawMarkers(st, list, seconds, cheap);
  // Hands wanted, beside the earners nobody works at.
  const signs = st.signs.slice(0, capFor(E.signCap, E.signCapPhone, E.signCapLow));
  if (signs.length > 0) {
    const sk = zoomScale(1, 2.2);
    const yaw = cameraYawQuarter();
    for (const s of signs) pool.draw('sign', signMesh, place(s.x, s.y, s.z, yaw, sk, sk, sk, M));
  }
  pool.end();
}

/**
 * The earner kinds whose purses an open request asks to collect (the lesson "Collect the stall's first purse",
 * "Collect 40 coins from this: a market stall"): their pouches get a marker however little they hold, so the
 * player can find the one asked for (a stall's pouch sits on the path side, often behind its awning).
 */
export function askedPurses(e: EmpireStage): Set<string> {
  const out = new Set<string>();
  for (const r of e.requests()) {
    if (r.done || r.region !== e.state.at) continue;
    if (r.want.type === 'lesson' && r.want.id === 'purse') out.add('stall');
    else if (r.want.type === 'collect') out.add(r.want.from);
  }
  return out;
}

/** Is this purse worth a marker over it (a full one always; a pouch once it holds EMPIRE_LOOK.markMin)? */
export function marked(d: { full: boolean; amount: number }): boolean {
  return d.full || d.amount >= E.markMin;
}

/**
 * The markers: over every purse worth collecting, a gold coin above head height, bobbing, drawn like the
 * request bubbles (bigger as the camera draws back, so the whole island shows where the money is); a
 * pouch's is smaller than a full sack's. A glint goes round them in turn, by their bearing from the
 * middle of the town, so the eye is led from one to the next. Back after time away they all hop.
 */
function drawMarkers(st: State, list: readonly Drawn[], seconds: number, cheap: boolean): void {
  // In a job's eye the purses themselves are in view: no markers over them.
  if (inJob()) return;
  const asked = st.empire ? askedPurses(st.empire) : null;
  const ms = list.filter((d) => marked(d) || (!d.orphan && asked !== null && asked.has(d.key.split('@')[0]!)));
  if (ms.length === 0) return;
  let cx = 0, cz = 0;
  for (const d of ms) {
    cx += d.x;
    cz += d.z;
  }
  cx /= ms.length;
  cz /= ms.length;
  const order = ms.map((d) => ({ d, a: Math.atan2(d.z - cz, d.x - cx) })).sort((p, q) => p.a - q.a || (p.d.key < q.d.key ? -1 : 1));
  // A phone's whole island is small on its screen: the coins a size up there.
  const km = zoomScale(E.markNear, E.markFar) * (phoneSized() ? 1.4 : 1);
  const t = onTwos(seconds);
  const round = Math.max(E.markRound, order.length * 0.3);
  order.forEach(({ d }, i) => {
    const k = km * (d.full ? 1 : 0.62);
    d.mk = k;
    const phase = (d.seed % 97) / 97;
    // Just over its own building's door or counter: over the earner's own square next to where the purse sits
    // (a stall's counter, a shop's front wall), the coin's foot at its eaves, not stories up where it reads as
    // belonging to the house behind.
    const own = ownCell(st.shape, d);
    const mx = own ? (keyX(own) + 0.5) * 0.65 + d.x * 0.35 : d.x;
    const mz = own ? (keyZ(own) + 0.5) * 0.65 + d.z * 0.35 : d.z;
    let y = Math.max(d.y + 0.4, topOf(st.shape, own ?? d.at) + 0.1) + 0.5 * k + (cheap ? 0 : Math.sin((t + phase * 3) * 2.2) * 0.05 * k);
    if (st.welcome > 0 && !cheap) {
      // The welcome back: every marker hops, in a ripple round the town.
      const h = ((t * 1.4 + i / order.length) % 1) / 0.45;
      if (h < 1) y += arc(h) * 0.35 * k;
    }
    // The glint coming round: the coin turns to catch the light, and a sparkle on its edge.
    const g = cheap ? 1 : (((t / round - i / order.length) % 1) + 1) % 1 / 0.07;
    const turn = g < 1 ? Math.cos(g * Math.PI * 2) : 1;
    const m = facingCamera(mx, y, mz, k, M) as number[];
    m[0]! *= Math.max(0.15, Math.abs(turn));
    m[1]! *= Math.max(0.15, Math.abs(turn));
    m[2]! *= Math.max(0.15, Math.abs(turn));
    st.pool.draw('marker', markerMesh, m);
    if (g < 1) st.pool.draw('glint', glintMesh, facingCamera(mx + 0.1 * k, y + 0.12 * k, mz, k * (0.6 + 1.2 * arc(g)), M2));
    d.my = y;
    d.mx = mx;
    d.mz = mz;
  });
}
const M2 = new Array<number>(16).fill(0);

/** The earner's own square beside (or at) where its purse sits: of the structure its key's anchor belongs to. */
function ownCell(shape: ShapePlan | null, d: Drawn): CellKey | null {
  if (!shape) return null;
  const anchor = Number(d.key.split('@')[1]);
  const sid = Number.isFinite(anchor) ? shape.structureAt.get(anchor) : undefined;
  if (sid === undefined) return null;
  if (shape.structureAt.get(d.at) === sid) return d.at;
  for (const n of [d.at + 1, d.at - 1, d.at + 64, d.at - 64]) if (shape.structureAt.get(n) === sid) return n;
  return anchor;
}

/** The top of what is built in a cell's column, from the cell up (world units); the cell's floor if nothing is. */
function topOf(shape: ShapePlan | null, at: CellKey): number {
  const x = keyX(at), z = keyZ(at);
  let top = keyY(at) * CELL_H;
  if (!shape) return top;
  for (let y = keyY(at); y < keyY(at) + 12; y++) if (shape.kinds.has(key(x, y, z))) top = (y + 1) * CELL_H;
  return top;
}

/** The camera's heading to the nearest eighth of a turn: signs face the eye without turning as it creeps. */
function cameraYawQuarter(): number {
  const view = (globalThis as { __lc?: { view?: { getCamera?(): { yaw: number } } } }).__lc?.view;
  const yaw = view?.getCamera?.().yaw ?? 45;
  return (Math.round(yaw / 45) * 45 * Math.PI) / 180;
}

function attach(st: State, e: EmpireStage | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  st.empire = e;
  st.drawn.clear();
  st.signs = [];
  st.dirty = true;
  st.welcome = 0;
  if (!e) return;
  // The town opening (a load, a return): full sacks hop together a while (design 6.5).
  st.welcome = 4.5;
  st.offs.push(
    e.on('earners', () => {
      st.dirty = true;
    }),
    e.on('focus', () => {
      st.drawn.clear();
      st.dirty = true;
      st.welcome = 4.5;
    }),
    e.on('sale', (key) => {
      const d = st.drawn.get(key);
      if (d) d.jingle = 0;
    }),
  );
}

export default defineSystem<State>({
  id: 'empire.purses',
  order: 40,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, offs: [], shape: null, drawn: new Map(), signs: [], dirty: true, again: 0, pool: new MeshPool(ctx.stage), untap: () => {}, welcome: 0 };
    st.untap = addTapTargets(ctx.stage, () => targets(st));
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    // Spots depend on the shape (a stall's counter): placed again.
    for (const d of st.drawn.values()) Object.assign(d, spotFor(st.shape, d.key, d.at, d.orphan));
    st.dirty = true;
  },
  update(st, dt, signals, ctx) {
    const e = empireOf(ctx.stage);
    if (e !== st.empire) attach(st, e);
    if (!e) {
      if (st.pool.live > 0) {
        st.pool.begin();
        st.pool.end();
      }
      return;
    }
    st.again -= dt;
    if (st.dirty || st.again <= 0) {
      refresh(st, e);
      st.dirty = false;
      st.again = 0.5;
    }
    for (const d of st.drawn.values()) d.jingle += dt;
    st.welcome = Math.max(0, st.welcome - dt);
    draw(st, signals.time.seconds);
    flightsOf(ctx.stage).update(dt, signals.time.seconds);
  },
  dispose(st) {
    attach(st, null);
    st.untap();
    st.pool.release();
    flightsOf(st.stage).release();
  },
});

/** For tests: the purse system's state on a stage is not reachable from outside, so tests drive it through taps. */
export type PurseState = State;
