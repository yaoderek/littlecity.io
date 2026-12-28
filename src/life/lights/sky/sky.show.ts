// Her planes as they are seen and heard (Fighting 48). Owner: Fighting.
//
//   standing   the one she chose on the strip, another in the hangar; one being fetched or built anew is not there
//   flying     the same drawing, her propellers turning, the bombs she has left hung under her, the ring where one would fall
//   a bomb     the mortar's own burst (../sea/glider/told.ts, drawn by ../sea/mortar)
//   coming apart   she is drawn in her own parts (@/parts/lights/planes): each flies off by itself, turning, the canvas smoking
//
// All of it is made a piece a frame while she stands on the strip, so nothing is made as she leaves the ground or as she breaks.

import { CELL_H, SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import { contentOf } from '@/empire/lights/shared/content';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { cannonBallMesh } from '@/life/cannon/art';
import { empireOf } from '@/life/lights/empire';
import { hitAt, splashAt, thudAt, warmHits } from '@/life/lights/fighting/blast/hit';
import { readySmall, smallBlast } from '@/life/lights/fighting/blast/small/small.show';
import { loopAt, soonAt, soundAt } from '@/life/lights/sound/hooks';
import { smokeMesh } from '@/life/mischief/meshes';
import { fly, mulInto, place } from '@/life/motion/pose';
import type { ShapePlan } from '@/resolve/plan';
import { partMesh, planeBombMesh, planeMesh, PLANES, propMesh, type PlaneKind } from '@/parts/lights/planes/planes';
import { RUNWAY_FLOOR } from '@/parts/lights/planes/runway';
import { Fx } from '../sea/acts/gun.show';
import { markMesh } from '../sea/glider/art';
import { FLYING } from './fly';
import { fallingOn, flyingOn, type Aloft } from './pilot';
import planesRules, { PLANE_LIST } from './planes.rules';
import { onStrip, STRIP, stripsOf, type Strip } from './strip';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const RING = 2.1, DEG = Math.PI / 180;

interface Drawn {
  whole: InstanceHandle | null;
  props: InstanceHandle[];
  parts: InstanceHandle[];
}
interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  a: [number, number, number];
  w: [number, number, number];
  rests: boolean;
}
interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  fx: Fx;
  drawn: Partial<Record<PlaneKind, Drawn>>;
  hung: InstanceHandle[];
  falling: InstanceHandle[];
  balls: InstanceHandle[];
  tracers: InstanceHandle[];
  ring: InstanceHandle | null;
  todo: (() => void)[];
  readied: Set<PlaneKind>;
  world: unknown;
  strips: Strip[];
  of: Aloft | null;
  phase: Aloft['phase'] | null;
  bits: Bit[];
  bombs: number;
  hurt: number;
  fired: number;
  struck: number;
  shotAt: number;
  spin: number;
  clock: number;
  m: number[];
  q: number[];
}
const drawnOf = (st: State, k: PlaneKind): Drawn => (st.drawn[k] ??= { whole: null, props: [], parts: [] });
const spawn = (st: State, mesh: () => MeshData): InstanceHandle => st.stage.spawnMesh(mesh(), HIDDEN);

/** Everything one kind needs in the air, a piece at a time. */
function readies(st: State, k: PlaneKind): void {
  if (st.readied.has(k)) return;
  st.readied.add(k);
  const d = drawnOf(st, k);
  PLANES[k].parts.forEach((_, i) => st.todo.push(() => d.parts.push(spawn(st, () => partMesh(k, i)))));
  if (!st.hung.length) {
    for (let i = 0; i < 8; i++) st.todo.push(() => st.hung.push(spawn(st, planeBombMesh)));
    for (let i = 0; i < 8; i++) st.todo.push(() => st.falling.push(spawn(st, planeBombMesh)));
    for (let i = 0; i < 8; i++) st.todo.push(() => st.balls.push(spawn(st, cannonBallMesh)));
    for (let i = 0; i < 10; i++) st.todo.push(() => st.tracers.push(spawn(st, cannonBallMesh)));
    st.todo.push(() => void (st.ring = spawn(st, markMesh)));
    st.todo.push(() => st.fx.warm('sky-smoke', () => smokeMesh(true, 0)));
    st.todo.push(() => readySmall(st.stage), () => warmHits(st.fx));
    for (const g of ['ship', 'hits', 'wreck', 'dread', 'guns'] as const) soonAt(st.stage, g);
  }
}
/** The whole plane at a pose, her propellers turned. */
function draws(st: State, k: PlaneKind, x: number, y: number, z: number, yaw: number, pitch: number, bank: number, turns: number): number[] {
  const d = drawnOf(st, k), body = fly(x, y, z, yaw, pitch, bank, 1, st.m);
  d.whole?.setMatrix(body);
  d.props.forEach((h, i) => {
    const at = PLANES[k].props[i]!.at;
    h.setMatrix(mulInto(st.q, body, fly(at[0], at[1], at[2], 0, 0, turns * (i % 2 ? -1 : 1), 1)));
  });
  return body;
}
const hides = (d: Drawn | undefined): void => {
  d?.whole?.setMatrix(HIDDEN);
  d?.props.forEach((h) => h.setMatrix(HIDDEN));
};
function puff(st: State, x: number, y: number, z: number, size: number, life = 1.2, shade = 0): void {
  st.fx.play(shade ? 'sky-smoke-dark' : 'sky-smoke', () => smokeMesh(!shade, 0, shade), life, (t, m) => {
    const s = size * Math.sqrt(t) * (1 - t * t);
    place(x, y + t * 0.9, z, x, s, s, s, m);
  });
}

function breaks(st: State, o: Aloft): void {
  const p = o.p, parts = PLANES[o.kind].parts, body = fly(p.x, p.y, p.z, p.heading * DEG + Math.PI, p.pitch * DEG, p.bank, 1, st.m);
  const h = p.heading * DEG, on = o.met === null ? 0.7 : -0.25, vx = -Math.sin(h) * p.speed * on, vz = -Math.cos(h) * p.speed * on;
  st.bits = parts.map((q, i) => {
    const [mx, my, mz] = q.mid, r = (n: number): number => rand(o.fired + i * 7, 'sky-bit', n) * 2 - 1;
    const ox = body[0]! * mx + body[4]! * my + body[8]! * mz, oy = body[1]! * mx + body[5]! * my + body[9]! * mz, oz = body[2]! * mx + body[6]! * my + body[10]! * mz;
    return { x: p.x, y: p.y, z: p.z, vx: vx + ox * 3.2 + r(0) * 1.6, vy: 3.4 + oy * 2 + r(1) * 1.8, vz: vz + oz * 3.2 + r(2) * 1.6, a: [h + Math.PI, p.pitch * DEG, p.bank], w: [r(3) * 5, r(4) * 6, r(5) * 7], rests: false };
  });
  hides(st.drawn[o.kind]);
  smallBlast(st.stage, { x: p.x, y: o.met === 'sea' ? null : p.y, z: p.z, big: o.kind === 'blimp' ? 0.75 : 0.5 });
  soundAt(st.stage, 'blast', { x: p.x, y: p.y, z: p.z }, { gain: 1, rate: 1.2 });
  soundAt(st.stage, 'ship-break', { x: p.x, y: p.y, z: p.z }, { gain: 0.7, rate: 1.4 });
}
function bitsFall(st: State, o: Aloft, dt: number): void {
  const d = drawnOf(st, o.kind), ground = st.shape?.terrain;
  st.bits.forEach((b, i) => {
    const part = PLANES[o.kind].parts[i]!;
    if (!b.rests) {
      // (Canvas falls slower than an engine.)
      const light = part.size > 1.2 ? 0.55 : 1;
      b.vy -= 13 * light * dt;
      const drag = Math.exp(-dt * (light < 1 ? 1.2 : 0.4));
      b.vx *= drag;
      b.vz *= drag;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      for (let k = 0; k < 3; k++) b.a[k as 0]! += b.w[k as 0]! * dt;
      const land = heightAt(ground, b.x, b.z), floor = land > 0 ? land * CELL_H + 0.12 : SEA_Y - 0.1;
      if (b.y < floor) {
        if (land > 0) {
          if (b.vy < -4) {
            b.vy *= -0.3;
            b.y = floor;
            thudAt(st.fx, b.x, floor, b.z);
            b.w = [b.w[0] * 0.4, b.w[1] * 0.4, b.w[2] * 0.4];
          } else b.rests = true;
        } else {
          splashAt(st.fx, st.stage, b.x, b.z, 0.5);
          b.rests = true;
          b.y = -60;
        }
      }
      if (part.size > 0.8 && Math.floor(st.clock * 14 + i * 0.37) !== Math.floor((st.clock - dt) * 14 + i * 0.37)) puff(st, b.x, b.y, b.z, 0.55, 1.1, 1);
    }
    const [mx, my, mz] = part.mid;
    // Turned about its own middle.
    const m = fly(b.x, b.y, b.z, b.a[0], b.a[1], b.a[2], 1, st.m);
    const at = mulInto(st.q, m, place(-mx, -my, -mz));
    d.parts[i]?.setMatrix(at);
  });
}
const heightAt = (t: { height: ArrayLike<number> } | undefined, x: number, z: number): number => (t ? (t.height[Math.floor(x) + Math.floor(z) * Math.round(Math.sqrt(t.height.length))] ?? 0) : 0);

function heard(st: State, o: Aloft): void {
  const p = o.p, at = { x: p.x, y: p.y, z: p.z };
  if (o.phase !== st.phase) {
    if (o.phase === 'run') soundAt(st.stage, 'rope', null, { gain: 1.2, rate: 1.2 });
    if (o.phase === 'flight') soundAt(st.stage, 'sail', null, { gain: 1.3, rate: 1.2 });
    if (o.phase === 'lost') breaks(st, o);
    if (o.phase === 'down') {
      if (o.met === 'sea') {
        splashAt(st.fx, st.stage, p.x, p.z, 1.1);
        soundAt(st.stage, 'splash', at, { gain: 1.2 });
      } else {
        thudAt(st.fx, p.x, p.y, p.z);
        soundAt(st.stage, 'hit-wood', at, { gain: 0.5, rate: 0.9 });
      }
    }
    if (o.phase === 'stand' && st.phase === 'land') soundAt(st.stage, 'hit-wood', at, { gain: 0.3, rate: 0.8 });
    st.phase = o.phase;
  }
  if (o.bombs < st.bombs) soundAt(st.stage, 'rope', null, { gain: 1.3, rate: 1.3 });
  st.bombs = o.bombs;
  if (o.hurt > st.hurt) {
    hitAt(st.fx, st.stage, p.x, p.y, p.z);
    soundAt(st.stage, 'snap', null, { gain: 0.9, rate: 1.1 });
  }
  st.hurt = o.hurt;
  if (o.fired > st.fired && o.fired % 2 === 0) soundAt(st.stage, 'swivel', null, { gain: 0.35, rate: 1.7 });
  st.fired = o.fired;
  if (o.struck && o.struck.n > st.struck) puff(st, o.struck.x, o.struck.y, o.struck.z, 0.35, 0.5);
  st.struck = o.struck?.n ?? 0;
  const flies = o.phase === 'flight' || o.phase === 'run', v = p.speed / p.how.pace, engine = o.kind !== 'glider' && flies && p.left > 0;
  loopAt(st.stage, 'rush', flies ? Math.min(0.6, 0.07 + 0.1 * v * v) : 0, 0.25, { rate: 0.6 + 0.2 * v });
  // (Her engine: it coughs in its last seconds, and stops with her time.)
  const cough = p.left < 3 && p.left > 0 ? (Math.sin(st.clock * 23) > 0.1 ? 1 : 0.25) : 1;
  loopAt(st.stage, 'rumble', engine ? 0.2 * cough : 0, 0.08, { rate: (o.kind === 'blimp' ? 1.1 : 1.7) + 0.25 * v });
}

export default defineSystem<State>({
  id: 'lights.sky',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, shape: null, fx: new Fx(ctx.stage), drawn: {}, hung: [], falling: [], balls: [], tracers: [], ring: null, todo: [], readied: new Set(), world: null, strips: [], of: null, phase: null, bits: [], bombs: 0, hurt: 0, fired: 0, struck: 0, shotAt: -9, spin: 0, clock: 0, m: [...HIDDEN], q: [...HIDDEN] }),
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt) {
    const e = empireOf(st.stage), rules = e ? contentOf(e, planesRules) : null;
    if (!rules) return;
    const world = st.shape?.world;
    if (!world) return;
    if (world !== st.world) {
      st.world = world;
      st.strips = stripsOf(world);
    }
    const o = flyingOn(st.stage), strip = o?.strip ?? st.strips[0];
    if (!strip && !o && !st.readied.size) return;
    st.clock += dt;
    st.fx.step(dt);
    if (o) readies(st, o.kind);
    st.todo.splice(0, o ? 3 : 1).forEach((f) => f());
    // Those that stand at home.
    let shed = false;
    for (const k of PLANE_LIST) {
      if (o?.kind === k) continue;
      const d = st.drawn[k], out = rules.out === k, here = !!strip && rules.has(k) && rules.waits(k) <= 0 && (out || (!shed && k !== 'blimp' && rules.out !== null));
      if (!here || (o && out)) {
        if (d) hides(d);
        continue;
      }
      if (!out) shed = true;
      if (!drawnOf(st, k).whole) {
        const q = drawnOf(st, k);
        q.whole = spawn(st, () => planeMesh(k));
        q.props = PLANES[k].props.map(() => spawn(st, () => propMesh(k)));
      }
      const at = onStrip(strip!, out ? STRIP.stand : 0.9), sways = k === 'blimp' ? 0.03 * Math.sin(st.clock * 0.9) : 0;
      draws(st, k, at.x, strip!.y + RUNWAY_FLOOR + PLANES[k].stands + (k === 'blimp' ? 0.06 + sways : 0), at.z, strip!.heading * DEG + Math.PI, 0, sways, 0.4);
    }
    st.falling.forEach((h, i) => {
      const f = fallingOn(st.stage)[i];
      if (!f) return h.setMatrix(HIDDEN);
      h.setMatrix(fly(f.b.x, f.b.y, f.b.z, Math.atan2(f.b.vx, f.b.vz), Math.atan2(f.b.vy, Math.hypot(f.b.vx, f.b.vz)), f.t * 2, 1, st.m));
    });
    if (!o) {
      if (!st.of) return;
      for (const l of [st.hung, st.balls, st.tracers, st.drawn[st.of.kind]?.parts ?? []]) for (const h of l) h.setMatrix(HIDDEN);
      st.ring?.setMatrix(HIDDEN);
      loopAt(st.stage, 'rush', 0, 0.2);
      loopAt(st.stage, 'rumble', 0, 0.2);
      st.of = st.phase = null;
      return;
    }
    if (o !== st.of) {
      st.of = o;
      st.bits = [];
      Object.assign(st, { bombs: o.bombs, hurt: 0, fired: 0, struck: 0, phase: null });
      const d = drawnOf(st, o.kind);
      if (!d.whole) {
        d.whole = spawn(st, () => planeMesh(o.kind));
        d.props = PLANES[o.kind].props.map(() => spawn(st, () => propMesh(o.kind)));
      }
    }
    heard(st, o);
    const p = o.p, plane = PLANES[o.kind];
    if (o.phase === 'lost') bitsFall(st, o, dt);
    else {
      const turns = o.phase === 'stand' ? (o.t < 0.5 ? 3 : 16) : o.phase === 'down' ? 6 * Math.exp(-o.t * 2) : p.left > 0 ? 34 : 5;
      st.spin += turns * dt;
      const body = draws(st, o.kind, p.x, p.y, p.z, p.heading * DEG + Math.PI, p.pitch * DEG + (o.phase === 'flight' ? 0.012 * Math.sin(st.clock * 7) : 0), p.bank, st.spin);
      const hung = plane.bombs.length, left = Math.min(hung, o.bombs);
      const spots = plane.bombs.map((b): [number, number, number] => [body[0]! * b[0] + body[4]! * b[1] + body[8]! * b[2] + body[12]!, body[1]! * b[0] + body[5]! * b[1] + body[9]! * b[2] + body[13]!, body[2]! * b[0] + body[6]! * b[1] + body[10]! * b[2] + body[14]!]);
      st.hung.forEach((h, i) => {
        const q = i < left ? spots[i] : null;
        h.setMatrix(q ? fly(q[0], q[1], q[2], p.heading * DEG + Math.PI, p.pitch * DEG, p.bank, plane.bombSize, st.m) : HIDDEN);
      });
      // Holed, she trails smoke, the darker the worse; out of time, her engine's last breath.
      const hurt = 1 - o.whole / FLYING[o.kind].hits, tick = (n: number): boolean => Math.floor(st.clock * n) !== Math.floor((st.clock - dt) * n);
      if (o.phase === 'flight' && hurt > 0 && tick(10 + 10 * hurt)) puff(st, p.x, p.y, p.z, 0.5 + 0.5 * hurt, 1.2, 1);
      if (o.phase === 'flight' && o.kind !== 'glider' && p.left < 3 && p.left > 0 && tick(5)) puff(st, p.x, p.y + 0.2, p.z, 0.5, 0.9);
      if ((o.phase === 'run' || (o.phase === 'land' && o.t > 1.6 && o.t < 2.4)) && tick(12)) puff(st, p.x, strip!.y + 0.15, p.z, 0.4, 0.8);
    }
    if (o.phase === 'lost') for (const h of st.hung) h.setMatrix(HIDDEN);
    const k = o.mark, s = RING * (1 + 0.03 * Math.sin(st.clock * 6));
    st.ring?.setMatrix(k ? place(k.x, k.y + 0.14, k.z, st.clock * 0.25, s, 1, s, st.m) : HIDDEN);
    st.balls.forEach((h, i) => {
      const q = o.shots[i];
      h.setMatrix(q ? place(q.x, q.y, q.z, 0, 1.1, 1.1, 1.1, st.m) : HIDDEN);
    });
    st.tracers.forEach((h, i) => {
      const q = o.bullets[i];
      if (!q) return h.setMatrix(HIDDEN);
      fly(q.x, q.y, q.z, Math.atan2(q.vx, q.vz), Math.atan2(q.vy, Math.hypot(q.vx, q.vz)), 0, 1, st.m);
      for (let c = 0; c < 3; c++) {
        st.m[c]! *= 0.3;
        st.m[4 + c]! *= 0.3;
        st.m[8 + c]! *= 4.5;
      }
      h.setMatrix(st.m);
    });
    const fresh = o.shots.at(-1);
    if (fresh && fresh.age < dt * 1.5 && st.clock - st.shotAt > 0.1) {
      st.shotAt = st.clock;
      puff(st, fresh.x, fresh.y, fresh.z, 0.75, 1.1);
      soundAt(st.stage, 'cannon', { x: fresh.x, y: fresh.y, z: fresh.z }, { gain: 0.8 });
    }
  },
  dispose(st) {
    loopAt(st.stage, 'rush', 0, 0.05);
    loopAt(st.stage, 'rumble', 0, 0.05);
    st.fx.release();
    for (const d of Object.values(st.drawn)) for (const h of [d.whole, ...d.props, ...d.parts]) h?.release();
    for (const h of [...st.hung, ...st.falling, ...st.balls, ...st.tracers, st.ring]) h?.release();
  },
});
