// The islands' one thing each, as they are seen (Sea 51; which and where: ./ashore.rules.ts). Owner: Sea.
//
//   from the water   a sign of life on each: smoke from a hermit's chimney, a village's or a camp's fire, a flag, white bones, someone
//                    waving as she comes by; a glint on a chest that is still shut
//   she is near      what E does there is said at the foot of the screen (../../ask), and gone as she sails on; no words else
//   E                the lid flies open, or they wave; what they give comes over the water to her as a wreck's does (../wrecks)
//   after            it all stays: the chest open and empty, the smoke, the people. A sight only ever is one
//
// Where a player has built on the place, nothing of it is drawn or asked. Caps: the nearest few within NEAR; people within CLOSE only.

import { CELL_H, key, SEA_Y } from '@/core/grid';
import { hash } from '@/core/rand';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { lifeReach } from '@/life/focus';
import { ask, asking, unask } from '@/life/lights/ask/ask';
import { empireOf } from '@/life/lights/empire';
import { groundY, isLand } from '@/life/lights/paths';
import { soundAt } from '@/life/lights/sound/hooks';
import { capFor, facingCamera } from '@/life/lights/view';
import { Walker } from '@/life/lights/walker';
import { clamp01, pop } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { smokePuffMesh } from '@/parts/lights/landfall';
import { onPage } from '@/life/page';
import type { PoseName } from '@/parts/people/pose';
import type { ShapePlan } from '@/resolve/plan';
import { Fx } from '../acts/gun.show';
import { seaOf } from '../show';
import { glintMesh } from '../treasure/haul';
import { CHEST, chestBodyMesh, chestLidMesh } from '../treasure/meshes';
import lines from './ashore.lines';
import { emptyMesh, flameMesh, SMOKE, stopMesh } from './ashore.meshes';
import rules, { givesOf, type Stop, type StopWhat } from './ashore.rules';

/** Columns from the view's middle at which one is drawn, and its people; how near she is waved to; seconds between two puffs, two glints. */
const NEAR = 135, CLOSE = 60, GREET = 34, PUFF = 1.1, GLINT = 2.8;
/** The chest's size. */
const BIG = 1.05;
/** Who is about, in the drawing's own frame: where, which way each faces (0: the water), what they do when nobody comes. */
const FOLK: Partial<Readonly<Record<StopWhat, readonly (readonly [number, number, number, PoseName, boolean?])[]>>> = {
  hermit: [[0.25, 0.75, 0, 'look']],
  village: [[0.1, 1.15, 0.2, 'chat'], [0.75, 1.05, -0.9, 'stand'], [-0.2, 0.55, 0.4, 'hop', true]],
  camp: [[0.82, -0.3, 0.1, 'sit']],
};
const ASK = 'ashore';

interface Drawn {
  q: Stop;
  y: number;
  m: Mat4;
  still: InstanceHandle;
  /** A chest: its body and its lid, what lies in it once it is emptied; how long ago it was opened (seconds; −1: shut). */
  body: InstanceHandle | null;
  lid: InstanceHandle | null;
  empty: InstanceHandle | null;
  open: number;
  flame: InstanceHandle | null;
  folk: Walker[];
  puff: number;
  glint: number;
}

interface State {
  stage: LifeStage;
  fx: Fx;
  shape: ShapePlan | null;
  /** The stops built over (looked at again as the world changes). */
  built: Set<string>;
  drawn: Drawn[];
  /** Come into view and not drawn yet, the nearest first: one a frame (an archipelago's, all in one, were a frame of 83 ms). */
  due: Stop[];
  asked: string | null;
  look: number;
  n: number;
}

const M: Mat4 = new Array<number>(16).fill(0), M2: Mat4 = new Array<number>(16).fill(0);
const FOCUS = { x: 0, z: 0, reach: 0 };
/** A point of a drawing's own frame in the world. */
const world = (d: Drawn, x: number, z: number): { x: number; z: number } => {
  const c = Math.cos(d.q.face), s = Math.sin(d.q.face);
  return { x: d.q.x + x * c + z * s, z: d.q.z - x * s + z * c };
};
/** Seldom the same twice: a flag's colour, a village's side. */
const lookOf = (q: Stop): number => (hash(0x51a, q.id) >>> 0) % 6;

function overBuilt(shape: ShapePlan, q: Stop): boolean {
  if (q.afloat) return false;
  for (let b = -1; b <= 1; b++)
    for (let a = -1; a <= 1; a++) {
      const x = Math.floor(q.x) + a, z = Math.floor(q.z) + b, h = Math.round(groundY(shape, x, z) / CELL_H);
      if (!isLand(shape, x, z) || shape.structureAt.has(key(x, h, z)) || shape.floorAt.has(key(x, h, z))) return true;
    }
  return false;
}

function draw(st: State, q: Stop, done: boolean): Drawn {
  const y = q.afloat ? SEA_Y : groundY(st.shape, q.x, q.z), m = place(q.x, y, q.z, q.face), chest = q.what === 'chest';
  const put = (mesh: Parameters<LifeStage['spawnMesh']>[0]): InstanceHandle => st.stage.spawnMesh(mesh, m);
  return {
    q, y, m,
    still: put(stopMesh(q.what, q.afloat, lookOf(q))),
    body: chest ? put(chestBodyMesh()) : null,
    lid: chest ? put(chestLidMesh()) : null,
    empty: null,
    open: chest && done ? 9 : -1,
    flame: q.what === 'camp' ? put(flameMesh()) : null,
    folk: [],
    puff: (hash(1, q.id) % 10) / 10,
    glint: 0.6,
  };
}

function away(d: Drawn): void {
  for (const h of [d.still, d.body, d.lid, d.empty, d.flame]) h?.release();
  for (const w of d.folk) w.release();
}

function step(st: State, d: Drawn, done: boolean, her: { x: number; z: number } | null, off: number, dt: number, s: number, wind: { dirX: number; dirZ: number; strength: number }): void {
  const { q } = d;
  let m = d.m;
  if (q.afloat) {
    m = fly(q.x, d.y + 0.05 + 0.05 * Math.sin(s * 1.3 + q.x), q.z, q.face + 0.08 * Math.sin(s * 0.35), 0.04 * Math.sin(s * 1.1 + q.z), 0.05 * Math.sin(s * 0.9), 1, d.m);
    d.still.setMatrix(m);
  }
  if (d.body && d.lid) {
    if (done && d.open < 0) {
      d.open = 0;
      soundAt(st.stage, 'creak', q, { gain: 1.6 });
    }
    if (d.open >= 0) d.open += dt;
    // (The lid flies back past its stop and settles.)
    const up = d.open < 0 ? 0 : 1.9 * pop(clamp01(d.open / 0.5), 1.3), low = q.afloat ? 0.1 : 0.06, yaw = q.afloat ? 0.5 : 0.35;
    if (q.afloat || d.open < 1 || d.open - dt < 1 || d.open > 8) {
      const body = mulInto(M, m, fly(0, low, 0, yaw, 0, 0.05, BIG, M2)).slice();
      d.body.setMatrix(body);
      d.lid.setMatrix(mulInto(M, body, fly(0, CHEST.rim, -CHEST.deep / 2, 0, -up, 0, 1, M2)));
      if (d.open > 0.6) (d.empty ??= st.stage.spawnMesh(emptyMesh(), m)).setMatrix(mulInto(M, body, place(0, CHEST.rim * 0.86, 0, 0, CHEST.long * 0.86, 1, CHEST.deep * 0.8, M2)));
    }
    if (!done && (d.glint -= dt) <= 0) {
      d.glint = GLINT;
      st.fx.play('treasure-glint', glintMesh, 1, (t, out) => void facingCamera(q.x, d.y + 1.25 + 0.4 * t, q.z, Math.max(0.001, (0.9 + Math.min(3, off * 0.03)) * Math.sin(t * Math.PI)), out));
    }
  }
  if (d.flame) {
    const k = 1.05 + 0.13 * Math.sin(s * 9 + q.x) + 0.07 * Math.sin(s * 15.7), at = world(d, 0.72, 0.4);
    d.flame.setMatrix(place(at.x, d.y + 0.08, at.z, s * 0.7, 1.05, k, 1.05, M));
  }
  const smokes = SMOKE[q.what];
  if (smokes && (d.puff -= dt) <= 0) {
    d.puff = PUFF;
    for (const [x, y, z] of smokes) {
      const at = world(d, x, z);
      const n = st.n++ % 3, carry = 1.4 + wind.strength;
      // (A soft cloud without an outline, leaning downwind, swelling and thinning away.)
      st.fx.play(`ashore-smoke-${n}`, () => smokePuffMesh(n), 4.4, (t, out) => {
        const k = Math.max(0.001, 0.95 * (0.3 + 0.9 * t) * Math.min(1, (1 - t) / 0.45));
        place(at.x + wind.dirX * carry * t * t, d.y + y + 2.5 * (1 - (1 - t) ** 2), at.z + wind.dirZ * carry * t * t, n * 2.3 + t, k, k * 0.9, k, out);
      });
    }
  }
  const folk = off < CLOSE ? FOLK[q.what] : undefined;
  if (!folk && d.folk.length) for (const w of d.folk.splice(0)) w.release();
  if (folk && !d.folk.length)
    d.folk = folk.map(([x, z, turn, , child], i) => {
      const w = new Walker(st.stage, hash(0x51, q.id) >>> 0, i, child), at = world(d, x, z);
      w.at({ x: at.x, y: groundY(st.shape, at.x, at.z), z: at.z }, q.face + turn);
      return w;
    });
  d.folk.forEach((w, i) => {
    // The first of them sees her and waves till she is past.
    const near = her && Math.hypot(her.x - w.x, her.z - w.z) < GREET, [, , turn, does] = folk![i]!;
    const greets = near && q.what !== 'camp' && (i === 0 || (i === 2 && Math.sin(s * 0.7) > 0));
    w.still = greets ? 'wave' : does;
    if (greets) w.face(her.x, her.z);
    else w.heading = q.face + turn;
    w.update(dt);
  });
}

export default defineSystem<State>({
  id: 'lights.sea.ashore',
  order: -5,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), shape: null, built: new Set(), drawn: [], due: [], asked: null, look: 0, n: 0 }),
  sync(st, next) {
    st.shape = next.shape;
    st.look = 0;
  },
  update(st, dt, signals) {
    const empire = empireOf(st.stage), sea = seaOf(st.stage), api = empire ? contentOf(empire, rules) : null, shape = st.shape;
    if (!api || !sea?.isles || !shape) return;
    api.begin(sea.isles.list, sea.isles.home, (x, z) => (isLand(shape, x, z) ? groundY(shape, x, z) : SEA_Y));
    const v = sea.voyage, her = v.helm ? v.boat : null;
    lifeReach(FOCUS);
    const far = (q: Stop): number => Math.hypot(q.x - FOCUS.x, q.z - FOCUS.z);
    if ((st.look -= dt) <= 0) {
      st.look = 0.5;
      const near = api.stops.filter((q) => far(q) < NEAR && (sea.seen?.(Math.floor(q.x), Math.floor(q.z)) ?? true) && !(q.what === 'wreck' && q.afloat && api.done(q.id)));
      st.built = new Set(near.filter((q) => overBuilt(shape, q)).map((q) => q.id));
      const list = near.filter((q) => !st.built.has(q.id)).sort((a, b) => far(a) - far(b)).slice(0, capFor(9, 7, 5));
      st.drawn = st.drawn.filter((d) => list.includes(d.q) || void away(d));
      st.due = list.filter((q) => !st.drawn.some((d) => d.q === q));
    }
    const next = st.due.shift();
    if (next) st.drawn.push(draw(st, next, api.done(next.id)));
    const wind = st.drawn.length ? signals.wind(FOCUS.x, FOCUS.z) : null;
    for (const d of st.drawn) step(st, d, api.done(d.q.id), her, far(d.q), dt, signals.time.seconds, wind!);
    // What E does here, while she is by it.
    const q = api.at, on = q && her && !v.launching && !sea.underFire && !sea.discovering && !onPage('lc-filming') && !st.built.has(q.id) && givesOf(q.what) && q.what !== 'wreck' && (st.asked === q.id || !asking()) ? q : null;
    if ((on?.id ?? null) !== st.asked) {
      if (st.asked) unask(ASK);
      st.asked = on?.id ?? null;
      if (on) ask(ASK, { words: lines.line(`ashore.${on.what}` as 'ashore.chest'), act: () => void api.visit() });
    }
    st.fx.step(dt);
  },
  dispose(st) {
    if (st.asked) unask(ASK);
    for (const d of st.drawn) away(d);
    st.fx.release();
  },
});
