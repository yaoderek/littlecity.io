// The ruins worth mending as they are seen (Home 35): each as the years left it; mended before her eyes in two seconds; and
// standing, with the part of it that moves. Owner: Home.
//
// Mended: what is left of the old walls goes down in its dust while the building's own stones (./pieces.ts) spring from the
// grass round it and set course on course, from the ground up; its crown (the Observatory's dome) comes down last, with a
// bell, a ring of dust and stars, and a gust goes out through the trees round it. Then it is drawn whole, one mesh.
// Drawn from the finds the player has seen; nothing of it is in the town's blocks (src/world/big/ruins.ts).

import { CELL_H, columnIndex, inColumnBounds, key as keyOf, keyX, keyZ } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { rand } from '@/core/rand';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals, type SignalsDriver } from '@/life/api';
import { fxOf } from '@/life/fx/fx';
import { arc, easeIn, easeOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { RUIN_ART, type RuinArt } from '@/parts/lights/ruins';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { workTill } from '@/render/frame-work';
import { RUIN_FOOT } from '@/world/big/ruins';
import { empireOf } from '../empire';
import { BY_RUIN, findsOf, near, tellFinds, type Find } from '../finds/finds';
import { coinsFrom } from '../gold.system';
import { momentOf, soundAt } from '../sound/hooks';
import { capFor } from '../view';
import { cutting, type Stone } from './pieces';
import { giftLine } from './names';
import { ruinsOf } from './ruins.rules';
import { canWait } from '../late';

/** The mending, seconds: the old walls down; the first stone up and the last (the lowest first); one stone's flight; the crown's fall, and the whole (src/app/lights.ts RUIN_UP_MS). */
export const MEND = { down: 0.5, from: 0.1, to: 1.45, flight: 0.4, crown: 0.42, whole: 2.1 } as const;
/** The gust after: how fast it goes out (columns a second), how far, how far a tree leans (radians), and how long it rocks. */
const GUST = { pace: 15, reach: 13, lean: 0.17, rocks: 1.1 } as const;

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
const DUST = [0, 1, 2, 3].map((look) => ({ actor: 'puff' as const, variant: 'dust' as const, params: { look } }));
const STARS = [0, 1].map((look) => ({ actor: 'sparkle' as const, params: { look } }));

interface Tree {
  h: InstanceHandle;
  x: number;
  y: number;
  z: number;
  /** The way the gust goes by it, and how far off it stands. */
  a: number;
  d: number;
}

interface Drawn {
  find: Find;
  art: RuinArt;
  x: number;
  y: number;
  z: number;
  yaw: number;
  old: InstanceHandle | null;
  whole: InstanceHandle | null;
  mover: InstanceHandle | null;
  stones: { s: Stone; h: InstanceHandle }[];
  /** Its stones being cut, a little each frame. */
  cut: Generator<unknown, void> | null;
  /** Seconds since it was mended (before the eye); null: it is not going up. */
  t: number | null;
  landed: boolean;
  trees: Tree[];
  /** The mover's turn. */
  turn: number;
}

interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  drawn: Map<string, Drawn>;
  again: number;
  /** The Sundial's turn of the day: seconds into it, and the phase it began at. */
  day: { t: number; from: number } | null;
  /** The quarter of the day the Carillon last played, and seconds to the Bathhouse's next steam. */
  quarter: number | null;
  steam: number;
  /** How dark it is, 0 to 1. */
  dark: number;
}
const states = new WeakMap<LifeStage, State>();

/** The ground a ruin stands on (its highest column: its terrace takes up a step). */
export function footOf(shape: ShapePlan, f: { x: number; z: number }): number {
  let h = 0;
  for (let dz = -RUIN_FOOT; dz <= RUIN_FOOT; dz++) for (let dx = -RUIN_FOOT; dx <= RUIN_FOOT; dx++) if (inColumnBounds(f.x + dx, f.z + dz)) h = Math.max(h, shape.terrain.height[columnIndex(f.x + dx, f.z + dz)] ?? 0);
  return h * CELL_H;
}

/** Her boat lies by it. */
export const besideRuin = (stage: LifeStage, f: { x: number; z: number }): boolean => {
  const b = findsOf(stage)?.boat();
  return !!b && near(b, f, BY_RUIN);
};

/** A click on it, or E from her ship: mended if it can be, and what it gave told. */
export function mendRuin(stage: LifeStage, f: Find): boolean {
  if (f.what === 'sundial' && turnDay(stage, f)) return true;
  const got = ruinsOf(empireOf(stage) as unknown as Empire)?.mend(f.id, besideRuin(stage, f)) ?? null;
  if (!got) return false;
  const st = states.get(stage), d = st?.drawn.get(f.id);
  if (st && d) {
    ready(st, d);
    d.t = 0;
    const at = { x: d.x, z: d.z, y: d.y };
    soundAt(stage, 'crumble', at, { gain: 0.6 });
    for (let i = 0; i < 5; i++) soundAt(stage, i % 2 ? 'hammer' : 'hit-stone', at, { gain: 0.35, rate: 1 + i * 0.09, wait: 0.35 + i * 0.27 });
    coinsFrom(stage, keyOf(f.x, 0, f.z), d.x, d.y + 1.2, d.z);
  }
  tellFinds(stage, { type: 'mended', find: f, line: giftLine(got.what, got.gold) });
  return true;
}

/** The Sundial's click, mended: a quarter of the day goes by. */
const DAY_TURN = 1.6;
function turnDay(stage: LifeStage, f: Find): boolean {
  const st = states.get(stage), d = st?.drawn.get(f.id);
  if (!st || !d?.landed || !findsOf(stage)?.rules.status(f.id).done) return false;
  if (!st.day) {
    st.day = { t: 0, from: -1 };
    soundAt(stage, 'bell', { x: d.x, z: d.z, y: d.y }, { gain: 0.5, rate: 1.26 });
  }
  return true;
}

/** The Carillon's tune: semitones over its great bell, and the beat each is struck on. */
const TUNE = [[7, 0], [4, 1], [5, 2], [0, 3], [2, 4.5], [7, 5.5], [9, 6.5], [7, 7.5], [4, 9], [2, 10], [0, 11.5]] as const;
function play(st: State, d: Drawn): void {
  const at = { x: d.x, z: d.z, y: d.y + 5 };
  for (const [n, beat] of TUNE) soundAt(st.stage, 'bell', at, { gain: 0.34, rate: 1.1 * 2 ** (n / 12), wait: beat * 0.36 });
  for (let i = 0; i < capFor(11, 6, 0); i++) {
    const a = rand(st.seed, 'ruin-note', i) * Math.PI * 2;
    fxOf(st.stage).play(STARS[i % 2]!, 1.5, (t, m) => {
      const k = 0.42 * Math.sin(Math.min(1, t * 1.05) * Math.PI), r = 1.1 + 0.9 * t;
      place(d.x + Math.sin(a) * r, d.y + 5.2 + 1.3 * t, d.z + Math.cos(a) * r, a + t, k, k, k, m);
    }, { smooth: true, delay: TUNE[i % TUNE.length]![1] * 0.36 });
  }
}
/** Steam off the Bathhouse's pool. */
function steam(st: State, d: Drawn, i: number): void {
  const c = Math.cos(d.yaw), s = Math.sin(d.yaw), x = (rand(st.seed, 'ruin-steam', i) - 0.5) * 3, z = 1.2 + 0.8 * rand(st.seed, 'ruin-steam-z', i), big = 0.4 + 0.35 * rand(st.seed, 'ruin-steam-k', i);
  fxOf(st.stage).play({ actor: 'puff', variant: 'smoke' }, 2.6, (t, m) => {
    const k = big * Math.sin(Math.PI * Math.min(1, t * 1.02)) * (0.7 + 0.6 * t), w = 0.25 * Math.sin(t * 4 + i);
    place(d.x + (x + w) * c + z * s, d.y + 0.35 + 1.7 * t, d.z - (x + w) * s + z * c, i, k, k, k, m);
  }, { smooth: true });
}
/** What the mended ones do as time goes by. */
function alive(st: State, dt: number, signals: Signals): void {
  const phase = signals.time.phase;
  if (st.day) {
    if (st.day.from < 0) st.day.from = phase;
    st.day.t = Math.min(DAY_TURN, st.day.t + dt);
    const u = st.day.t / DAY_TURN;
    (signals as Partial<SignalsDriver>).setPhase?.((st.day.from + 0.25 * u * u * (3 - 2 * u)) % 1);
    if (u >= 1) st.day = null;
  }
  const quarter = Math.floor(phase * 4), struck = st.quarter !== null && quarter !== st.quarter;
  st.quarter = quarter;
  st.steam -= dt;
  for (const d of st.drawn.values()) {
    if (!d.landed || d.t !== null) continue;
    if (struck && d.find.what === 'carillon') play(st, d);
    if (st.steam <= 0 && d.find.what === 'bathhouse') steam(st, d, Math.floor(signals.time.seconds * 7) % 97);
  }
  if (st.steam <= 0) st.steam = capFor(0.45, 0.8, 2);
}

const set = (h: InstanceHandle | null, m: Mat4Like): void => void h?.setMatrix(m);

function draw(st: State, f: Find, done: boolean): Drawn {
  const art = RUIN_ART[f.what!], y = footOf(st.shape!, f);
  const d: Drawn = { find: f, art, x: f.x + 0.5, y, z: f.z + 0.5, yaw: f.face ?? 0, old: null, whole: null, mover: null, stones: [], cut: null, t: null, landed: done, trees: [], turn: 0 };
  if (done) stand(st, d);
  else d.old = st.stage.spawnMesh(art.ruin(), place(d.x, d.y, d.z, d.yaw, 1, 1, 1, M));
  return d;
}

/** Its stones cut and laid by, unseen, before they are wanted: a click never waits for them. */
function* layBy(st: State, d: Drawn): Generator<unknown, void> {
  const spawn = (mesh: Stone['mesh']): InstanceHandle => {
    const h = st.stage.spawnMesh(mesh, HIDDEN);
    h.setParams(1);
    return h;
  };
  const whole = d.art.whole();
  yield;
  for (const s of cutting(whole, d.art.top, 9, capFor(7, 5, 4))) {
    if (s) d.stones.push({ s, h: spawn(s.mesh) });
    yield;
  }
  d.whole = spawn(whole);
  if (d.art.mover) d.mover = spawn(d.art.mover.mesh());
}
const begin = (st: State, d: Drawn): void => {
  if (!d.cut && !d.whole) d.cut = layBy(st, d);
};
/** On with it till then (Infinity: all of it, now). */
function cutTill(d: Drawn, till: number): void {
  while (d.cut && performance.now() < till) if (d.cut.next().done) d.cut = null;
}
/** Wanted now: what is not yet cut of it is, at once. */
function ready(st: State, d: Drawn): void {
  begin(st, d);
  cutTill(d, Infinity);
}

/** Whole, as it stands from now on. */
function stand(st: State, d: Drawn): void {
  d.cut = null;
  if (!d.whole) {
    d.whole = st.stage.spawnMesh(d.art.whole(), HIDDEN);
    d.whole.setParams(1);
    if (d.art.mover) (d.mover = st.stage.spawnMesh(d.art.mover.mesh(), HIDDEN)).setParams(1);
  }
  set(d.whole, place(d.x, d.y, d.z, d.yaw, 1, 1, 1, M));
  for (const { h } of d.stones) h.release();
  d.stones = [];
  d.old?.release();
  d.old = null;
  turnMover(d);
}

function turnMover(d: Drawn): void {
  const m = d.art.mover;
  if (!m) return;
  const c = Math.cos(d.yaw), s = Math.sin(d.yaw), x = d.x + m.at[0] * c + m.at[2] * s, z = d.z - m.at[0] * s + m.at[2] * c;
  set(d.mover, m.about === 'y' ? place(x, d.y + m.at[1], z, d.yaw + d.turn, 1, 1, 1, M) : fly(x, d.y + m.at[1], z, d.yaw, -d.turn, 0, 1, M));
}

function puffs(st: State, d: Drawn, n: number, r0: number, r1: number, y: number, big: number, wait = 0): void {
  for (let i = 0; i < n; i++) {
    const a = ((i + rand(st.seed, 'ruin-puff', i, y)) / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), k0 = big * (0.7 + 0.6 * rand(st.seed, 'ruin-big', i, y));
    fxOf(st.stage).play(DUST[i % 4]!, 0.8 + 0.4 * rand(st.seed, 'ruin-life', i, y), (t, m) => {
      const r = r0 + (r1 - r0) * easeOut(t), k = k0 * (t < 0.2 ? 0.4 + 3 * t : 1 - easeIn((t - 0.2) / 0.8));
      place(d.x + s * r, d.y + y + 0.45 * easeOut(t), d.z + c * r, a, k, k, k, m);
    }, { smooth: true, delay: wait + 0.015 * i });
  }
}

/** The last piece is in place: the bell, dust and stars, and the gust through the trees. */
function land(st: State, d: Drawn): void {
  const { stage } = st, at = { x: d.x, z: d.z, y: d.y };
  soundAt(stage, 'bell', at, { gain: 0.7 });
  soundAt(stage, 'hit-stone', at, { gain: 0.5 });
  momentOf(stage, 'mission');
  puffs(st, d, capFor(18, 10, 5), 2.2, 4.4, 0.15, 0.75);
  const n = capFor(16, 9, 0), top = d.art.top;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5 * rand(st.seed, 'ruin-star', i)) / n) * Math.PI * 2, high = i % 3 === 0, spin = (rand(st.seed, 'ruin-spin', i) - 0.5) * 7;
    const far = high ? 1.5 : 2.7, big = high ? 0.5 : 0.68;
    fxOf(stage).play(STARS[i % 2]!, 0.9 + 0.3 * rand(st.seed, 'ruin-star-life', i), (t, m) => {
      const k = big * (t < 0.18 ? easeOut(t / 0.18) : t > 0.65 ? 1 - easeIn((t - 0.65) / 0.35) : 1), r = far * easeOut(t);
      place(d.x + Math.sin(a) * r, d.y + top * 0.72 + (high ? 1.7 : 0.8) * easeOut(Math.min(1, t * 1.5)) - 0.5 * t * t, d.z + Math.cos(a) * r, a + spin * t, k, k, k, m);
    }, { smooth: true, delay: (i % 5) * 0.02 });
  }
  fxOf(stage).play({ actor: 'dust-ring' }, 0.45, (t, m) => {
    const k = 2.6 + 4.2 * easeOut(t);
    place(d.x, d.y + 0.08, d.z, 0, k, 1, k, m);
  }, { smooth: true });
  // The trees round it, each taken out of its ground's drawing while it rocks.
  const shape = st.shape!, seen = new Set<StructureId>(), near: { id: StructureId; cx: number; cz: number; y: number; r: number }[] = [];
  const reach = GUST.reach;
  for (let dz = -reach; dz <= reach; dz++)
    for (let dx = -reach; dx <= reach; dx++) {
      const x = d.find.x + dx, z = d.find.z + dz, r = Math.hypot(dx, dz);
      if (r > reach || !inColumnBounds(x, z)) continue;
      const y = shape.terrain.height[columnIndex(x, z)] ?? 0, c = keyOf(x, y, z);
      if (shape.world.blocks.get(c)?.kind !== 'tree') continue;
      const id = shape.structureAt.get(c), s = id === undefined ? undefined : shape.structures.get(id);
      if (!s || seen.has(s.id)) continue;
      seen.add(s.id);
      near.push({ id: s.id, cx: s.cells.reduce((q, k) => q + keyX(k), 0) / s.cells.length + 0.5, cz: s.cells.reduce((q, k) => q + keyZ(k), 0) / s.cells.length + 0.5, y: y * CELL_H, r });
    }
  near.sort((a, b) => a.r - b.r);
  for (const q of near.slice(0, capFor(24, 12, 0))) {
    const h = stage.liftStructure(q.id);
    if (h) d.trees.push({ h, x: q.cx, y: q.y, z: q.cz, a: Math.atan2(q.cx - d.x, q.cz - d.z), d: q.r });
  }
}

/** The trees rock away from it as the gust goes by; at rest they are the ground's again. */
function rock(d: Drawn, since: number): void {
  d.trees = d.trees.filter((q) => {
    const t = (since - q.d / GUST.pace) / GUST.rocks;
    if (t >= 1) {
      q.h.release();
      return false;
    }
    const lean = t <= 0 ? 0 : GUST.lean * (1 - 0.55 * (q.d / GUST.reach)) * Math.sin(t * Math.PI * 4) * (1 - t) * (1 - t);
    // (Lean about its own foot, outward: the matrix that leaves the foot where it is.)
    const ax = Math.cos(q.a) * lean, az = -Math.sin(q.a) * lean;
    const m = M;
    m[0] = 1; m[1] = az; m[2] = 0; m[3] = 0;
    m[4] = -az; m[5] = 1; m[6] = ax; m[7] = 0;
    m[8] = 0; m[9] = -ax; m[10] = 1; m[11] = 0;
    m[12] = q.x - (q.x - az * q.y); m[13] = q.y - (az * q.x + q.y - ax * q.z); m[14] = q.z - (ax * q.y + q.z); m[15] = 1;
    q.h.setMatrix(m);
    return true;
  });
}

function goUp(st: State, d: Drawn, dt: number): void {
  const was = d.t!, t = (d.t = was + dt), c = Math.cos(d.yaw), s = Math.sin(d.yaw), top = d.art.top;
  if (was === 0) {
    puffs(st, d, capFor(16, 9, 4), 1.2, 3, 0.2, 1);
    puffs(st, d, capFor(10, 6, 0), 0.6, 2.2, 1.6, 0.9, 0.12);
  }
  // The old walls, down into their own dust.
  if (d.old) {
    const k = Math.min(1, t / MEND.down);
    if (k < 1) set(d.old, place(d.x, d.y, d.z, d.yaw, 1 + 0.03 * k, 1 - easeIn(k), 1 + 0.03 * k, M));
    else {
      d.old.release();
      d.old = null;
    }
  }
  d.stones.forEach(({ s: q, h }, i) => {
    const r = (what: string): number => rand(st.seed, 'ruin-stone', i, what);
    const at = MEND.from + (MEND.to - MEND.from) * Math.pow(Math.max(0, Math.min(1, q.y / top)), 0.8) + 0.1 * r('t');
    const k = (t - at) / MEND.flight;
    if (k <= 0) return set(h, HIDDEN);
    const x1 = d.x + q.x * c + q.z * s, z1 = d.z - q.x * s + q.z * c, y1 = d.y + q.y;
    if (k >= 1) {
      // Set: a small knock as it sits.
      const u = Math.min(1, (k - 1) / 0.45), n = 1 + 0.07 * Math.sin(u * Math.PI) * (1 - u);
      return set(h, place(x1, y1, z1, d.yaw, n, 2 - n, n, M));
    }
    const a = Math.atan2(x1 - d.x, z1 - d.z) + (r('a') - 0.5) * 1.3, out = 2.7 + 1.1 * r('o'), e = easeOut(k);
    const x0 = d.x + Math.sin(a) * out, z0 = d.z + Math.cos(a) * out, y0 = d.y + 0.1;
    const up = arc(k) * (0.7 + 0.5 * r('u'));
    set(h, fly(x0 + (x1 - x0) * e, y0 + (y1 - y0) * easeOut(Math.min(1, k * 1.15)) + up, z0 + (z1 - z0) * e, d.yaw + (1 - e) * (r('y') - 0.5) * 5, (1 - e) * (r('p') - 0.5) * 3, (1 - e) * (r('r') - 0.5) * 3, Math.min(1, 0.25 + k * 2.2), M));
  });
  // The crown last: down onto the walls, turning, with a squash as it lands.
  const mover = d.art.mover, k = (t - (MEND.whole - MEND.crown)) / MEND.crown;
  if (mover && d.mover) {
    if (k <= 0) set(d.mover, HIDDEN);
    else {
      const drop = 3 * (1 - easeIn(Math.min(1, k))), z = Math.min(1, 0.3 + k * 2.4), n = z * (k > 1 ? 1 + 0.06 * Math.sin(Math.min(1, (t - MEND.whole) / 0.3) * Math.PI) : 1);
      set(d.mover, place(d.x + mover.at[0] * c + mover.at[2] * s, d.y + mover.at[1] + drop, d.z - mover.at[0] * s + mover.at[2] * c, d.yaw - (mover.about === 'y' ? 1.6 : 0) * (1 - Math.min(1, k)), n, k > 1 ? 2 - n : z, n, M));
    }
  }
  if (!d.landed && t >= MEND.whole) {
    d.landed = true;
    land(st, d);
  }
  const since = t - MEND.whole;
  if (since > 0) rock(d, since);
  if (since >= 0.32 && d.stones.length) stand(st, d);
  if (since > 0.4 && !d.trees.length) {
    d.t = null;
    if (d.find.what === 'carillon') play(st, d);
  }
}

const release = (d: Drawn): void => {
  for (const h of [d.old, d.whole, d.mover, ...d.stones.map((q) => q.h), ...d.trees.map((q) => q.h)]) h?.release();
};
const clear = (st: State): void => {
  for (const d of st.drawn.values()) release(d);
  st.drawn.clear();
};

function look(st: State): void {
  const host = findsOf(st.stage)!, rules = ruinsOf(empireOf(st.stage) as unknown as Empire);
  for (const f of host.finds) {
    if (!f.what) continue;
    const s = host.rules.status(f.id), d = st.drawn.get(f.id);
    if (!d) {
<<<<<<< HEAD
      if (s.found || host.mist(f.x, f.z) >= 1) st.drawn.set(f.id, draw(st, f, s.done));
    } else if (!s.done && rules?.lack(f.id, besideRuin(st.stage, f)) === null) begin(st, d);
=======
      if ((s.found || host.mist(f.x, f.z) >= 1) && !canWait(f.x, f.z)) st.drawn.set(f.id, draw(st, f, s.done));
    } else if (!s.done && rules?.lack(f.id, besideRuin(st.stage, f)) === null) ready(st, d);
>>>>>>> b252e1cd1
    // (Mended by another hand than a click here, a scene's: it stands.)
    else if (s.done && d.t === null && d.old) stand(st, d);
  }
}

/** The light a mended one spills round its foot at night (0 to 1), as a home's at its door: for the page's firelight (src/ui/lights/firelight.ts). */
export function ruinPoolsOn(stage: LifeStage): readonly { x: number; y: number; z: number; reach: number; strength: number }[] {
  const st = states.get(stage);
  if (!st || st.dark < 0.25) return [];
  const strength = 0.6 * Math.min(1, (st.dark - 0.25) / 0.5);
  return [...st.drawn.values()].filter((d) => d.landed && d.t === null).map((d) => ({ x: d.x, y: d.y, z: d.z, reach: 5, strength }));
}

/** (Pictures) Seconds into its mending, or null. */
export const mendingOf = (stage: LifeStage, id: string): number | null => states.get(stage)?.drawn.get(id)?.t ?? null;

export default defineSystem<State>({
  id: 'lights.ruins',
  order: 44,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, shape: null, drawn: new Map(), again: 0, day: null, quarter: null, steam: 0, dark: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals) {
    if (!findsOf(st.stage) || !empireOf(st.stage) || !st.shape) {
      if (st.drawn.size) clear(st);
      return;
    }
    if ((st.again -= dt) <= 0) {
      st.again = 0.4;
      look(st);
    }
    for (const d of st.drawn.values())
      if (d.cut) {
        cutTill(d, workTill('ruin', 3, 1.5));
        break;
      }
    st.dark = 1 - signals.time.light;
    alive(st, dt, signals);
    for (const d of st.drawn.values()) {
      if (d.t !== null) goUp(st, d, dt);
      if (d.whole && d.landed && !d.stones.length && d.mover) {
        d.turn = (d.turn + (dt / d.art.mover!.turn) * Math.PI * 2) % (Math.PI * 2);
        turnMover(d);
      }
    }
  },
  dispose(st) {
    clear(st);
    states.delete(st.stage);
  },
});
