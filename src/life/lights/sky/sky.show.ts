// Her planes as they are seen and heard (Fighting 48). Owner: Fighting.
//
//   standing   the one she chose on the strip, another in the hangar; one being fetched or built anew is not there
//   flying     the same drawing, her propellers turning, the bombs she has left hung under her, the ring where one would fall
//   a cloud    one that lifts closes round her with a sigh of air and two bells
//   a bomb     the small blast, as the mortar's shell (./bombs.ts)
//   a gun's line   from its muzzle through where its shot will pass: thin, then broad and bright
//   hit            a hit that does not bring her down costs a piece (LOSES): it tears off and falls, and she flies on without
//   coming apart   shot down, a wing goes and the rest spins down in smoke and fire; where she meets something, a fireball and all
//                  she still has, part by part (@/parts/lights/planes), thrown and tumbling till it lies
//
// All of it is made a piece a frame while she stands on the strip, so nothing is made as she leaves the ground or as she breaks.

import { CELL_H, SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { cannonBallMesh } from '@/life/cannon/art';
import { empireOf } from '@/life/lights/empire';
import { blastsFrom } from '@/life/lights/fighting/blast/blast.show';
import { wentOff } from '@/life/lights/fighting/blast/last-hit';
import { blowAt } from '@/life/lights/lighthouses/fall/falls';
import { hitAt, splashAt, thudAt, warmHits } from '@/life/lights/fighting/blast/hit';
import { readySmall, smallBlast, trailPuff } from '@/life/lights/fighting/blast/small/small.show';
import { loopAt, soonAt, soundAt } from '@/life/lights/sound/hooks';
import { smokeMesh } from '@/life/mischief/meshes';
import { fly, mulInto, place } from '@/life/motion/pose';
import { setOwnMarks } from '@/render/mapmarks';
import type { ShapePlan } from '@/resolve/plan';
import { partMesh, planeBombMesh, planeMesh, PLANES, propMesh, type PlaneKind } from '@/parts/lights/planes/planes';
import { RUNWAY_FLOOR } from '@/parts/lights/planes/runway';
import { Fx } from '../sea/acts/gun.show';
import { MORTAR } from '../sea/mortar/mortar.rules';
import { smallNuke } from '../sea/mortar/mortar.show';
import { takeBombed, type Bombed } from './bombs';
import { CARRY, FLYING } from './fly';
import { flameMesh, lineMesh, markMesh, raftMesh } from './marks';
import { AIM, fallingOn, flyingOn, type Aloft } from './pilot';
import planesRules, { PLANE_LIST } from './planes.rules';
import lines from './sky.lines';
import { deckNow } from './hook';
import { DeckSlides } from './slides';
import { MOORED, onStrip, parkedOn, STRIP, stripsOf, type Strip } from './strip';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** What each loses, in turn, to a hit; and as she is shot down. (The part's place in her drawing.) */
const partOf = (k: PlaneKind, id: string): number => PLANES[k].parts.findIndex((p) => p.id === id);
const LOSES: Readonly<Record<PlaneKind, readonly string[]>> = { glider: ['tail'], biplane: ['tail', 'wing-l'], blimp: ['fin1', 'fin3', 'fin0', 'fin2'] };
const FALLS: Readonly<Record<PlaneKind, readonly string[]>> = { glider: ['wing-l'], biplane: ['wing-l', 'wing-r'], blimp: ['bag-aft', 'fin0', 'fin1', 'fin2', 'fin3'] };
/** A hit on canvas: the burst and the smoke, none of a ship's planks. */
const CLOTH = { flesh: true, ship: false } as const;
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
  /** Her parts that are off her (null: still on), and how many she has lost. */
  bits: (Bit | null)[];
  lines: InstanceHandle[];
  raft: InstanceHandle | null;
  raftDown: number;
  bombs: number;
  hurt: number;
  fired: number;
  struck: number;
  lifts: number;
  blasts: { x: number; y: number; z: number; power: number; drawn: boolean; till: number }[];
  shotAt: number;
  spin: number;
  clock: number;
  /** Her planes sliding off a carrier that goes down. */
  slides: DeckSlides;
  m: number[];
  q: number[];
}
const landed = new WeakMap<LifeStage, readonly { x: number; y: number; z: number; power: number }[]>();
blastsFrom((stage) => landed.get(stage) ?? [], null);

function bursts(st: State, b: Bombed): void {
  const f = b.fall, dry = b.struck !== 'sea' || f.y !== undefined, at = { x: f.x, y: b.y, z: f.z };
  // (On a hull it is fire, though it is the sea that lies there.)
  smallNuke(st, { ...f, dir: b.dir, ...(dry ? { y: b.y } : {}) }, (empireOf(st.stage) ?? {}) as Partial<Pick<Empire, 'foes'>>);
  soundAt(st.stage, dry ? 'blast' : 'splash-big', at, { gain: 1.2, rate: dry ? 1.08 : 0.9 });
  if (f.stone) blowAt(st.stage, { ...at, dir: b.dir, near: 2, reach: 4, above: true });
  else if (b.struck === 'block' || b.struck === 'land') st.blasts.push({ ...at, power: MORTAR.power, drawn: true, till: st.clock + MORTAR.kept });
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
    for (let i = 0; i < AIM.most; i++) st.todo.push(() => st.lines.push(spawn(st, lineMesh)));
    st.todo.push(() => void (st.raft = spawn(st, raftMesh)));
    st.todo.push(() => void (st.ring = spawn(st, markMesh)));
    st.todo.push(() => st.fx.warm('sky-flame', flameMesh));
    st.todo.push(() => st.fx.warm('sky-smoke-dark', () => smokeMesh(false, 0, 1)));
    st.todo.push(() => st.fx.warm('sky-smoke', () => smokeMesh(true, 0)));
    st.todo.push(() => readySmall(st.stage), () => warmHits(st.fx));
    for (const g of ['ship', 'hits', 'wreck', 'dread', 'guns'] as const) soonAt(st.stage, g);
  }
}
/** The whole plane at a pose, her propellers turned. */
function draws(st: State, k: PlaneKind, x: number, y: number, z: number, yaw: number, pitch: number, bank: number, turns: number): number[] {
  return drawsAt(st, k, fly(x, y, z, yaw, pitch, bank, 1, st.m), turns);
}
function drawsAt(st: State, k: PlaneKind, body: number[], turns: number): number[] {
  const d = drawnOf(st, k);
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

/** A part leaves her: where it is on her now, thrown a little out from her middle, turning. */
function tears(st: State, o: Aloft, i: number, hard: number): void {
  const p = o.p, part = PLANES[o.kind].parts[i];
  if (!part || st.bits[i]) return;
  const body = fly(p.x, p.y, p.z, p.heading * DEG + Math.PI, p.pitch * DEG, p.bank, 1, st.m), [mx, my, mz] = part.mid, r = (n: number): number => rand(o.fired + i * 7 + o.hurt * 31, 'sky-bit', n) * 2 - 1;
  const ox = body[0]! * mx + body[4]! * my + body[8]! * mz, oy = body[1]! * mx + body[5]! * my + body[9]! * mz, oz = body[2]! * mx + body[6]! * my + body[10]! * mz;
  // (In the air it keeps most of her way; against a wall or the ground it is thrown back off it, and up.)
  const h = p.heading * DEG, on = o.met === null ? 0.7 : -0.25, vx = -Math.sin(h) * p.speed * on, vz = -Math.cos(h) * p.speed * on;
  st.bits[i] = { x: p.x + ox, y: p.y + oy, z: p.z + oz, vx: vx + (ox * 3.2 + r(0) * 1.6) * hard, vy: (o.met === null ? 1.5 : 4.2) * hard + oy * 2 + r(1) * 1.8, vz: vz + (oz * 3.2 + r(2) * 1.6) * hard, a: [h + Math.PI, p.pitch * DEG, p.bank], w: [r(3) * 4 * hard, r(4) * 5 * hard, r(5) * 6 * hard], rests: false };
}
const tearsAll = (st: State, o: Aloft, ids: readonly string[], hard: number): void => ids.forEach((id) => tears(st, o, partOf(o.kind, id), hard));

/** She meets the ground, the water or a wall: the fireball, and all that was left of her. */
function breaks(st: State, o: Aloft): void {
  const p = o.p;
  PLANES[o.kind].parts.forEach((_, i) => tears(st, o, i, 1.25));
  hides(st.drawn[o.kind]);
  smallBlast(st.stage, { x: p.x, y: o.met === 'sea' ? null : p.y, z: p.z, big: o.kind === 'blimp' ? 1.15 : o.kind === 'biplane' ? 0.85 : 0.7 });
  soundAt(st.stage, 'blast', { x: p.x, y: p.y, z: p.z }, { gain: 1.1, rate: 1.1 });
  soundAt(st.stage, 'ship-break', { x: p.x, y: p.y, z: p.z }, { gain: 0.8, rate: 1.4 });
}
/** Her parts: those on her where she is, those off her as they fall, bounce and lie. */
function partsGo(st: State, o: Aloft, dt: number, body: readonly number[] | null): void {
  const d = drawnOf(st, o.kind), ground = st.shape?.terrain;
  PLANES[o.kind].parts.forEach((part, i) => {
    const b = st.bits[i], h = d.parts[i];
    if (!b) return h?.setMatrix(body ? mulInto(st.q, body, place(part.mid[0], part.mid[1], part.mid[2])) : HIDDEN);
    if (!b.rests) {
      // (Canvas falls slower than an engine, and sails a little.)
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
        if (land <= 0) {
          splashAt(st.fx, st.stage, b.x, b.z, 0.5);
          Object.assign(b, { rests: true, y: -60 });
        } else if (b.vy < -4) {
          b.vy *= -0.3;
          b.y = floor;
          thudAt(st.fx, b.x, floor, b.z);
          b.w = [b.w[0] * 0.4, b.w[1] * 0.4, b.w[2] * 0.4];
        } else b.rests = true;
      }
      if (part.size > 0.8 && Math.floor(st.clock * 14 + i * 0.37) !== Math.floor((st.clock - dt) * 14 + i * 0.37)) puff(st, b.x, b.y, b.z, 0.55, 1.1, 1);
    }
    // (It is drawn about its own middle.)
    h?.setMatrix(fly(b.x, b.y, b.z, b.a[0], b.a[1], b.a[2], 1, st.q));
  });
}
/** The guns' lines, each a ribbon turned to her: thin while it is only aimed, then swelling and bright. */
function aimLines(st: State, o: Aloft): void {
  st.lines.forEach((h, i) => {
    const a = o.aims[i];
    if (!a) return h.setMatrix(HIDDEN);
    const dx = a.tx - a.x, dy = a.ty - a.y, dz = a.tz - a.z, l = Math.hypot(dx, dy, dz) || 1, long = l + AIM.past, z = [dx / l, dy / l, dz / l] as const;
    // Its face to the eye (she is where the eye is, near enough): up is what is square to the line and to her side.
    const ex = o.p.x - a.x, ey = o.p.y + 1.6 - a.y, ez = o.p.z - a.z;
    let x = [ey * z[2] - ez * z[1], ez * z[0] - ex * z[2], ex * z[1] - ey * z[0]];
    let n = Math.hypot(x[0]!, x[1]!, x[2]!);
    // (Straight at the eye there is no such side: any will do.)
    if (n < 0.05) [x, n] = [[z[2], 0, -z[0]], Math.hypot(z[0], z[2]) || 1];
    const late = Math.max(0, 1 - (AIM.shown - a.t) / AIM.bright), wide = (0.07 + 0.05 * Math.min(1, a.t / 0.25) + (late > 0 ? 0.2 + 0.14 * late + 0.06 * Math.sin(st.clock * 40) : 0)) / n, y = [z[1] * x[2]! - z[2] * x[1]!, z[2] * x[0]! - z[0] * x[2]!, z[0] * x[1]! - z[1] * x[0]!];
    const m = st.m;
    for (let k = 0; k < 3; k++) {
      m[k] = x[k]! * wide;
      m[4 + k] = y[k]! / n;
      m[8 + k] = z[k]! * long;
    }
    m[3] = m[7] = m[11] = 0;
    m[12] = a.x;
    m[13] = a.y;
    m[14] = a.z;
    m[15] = 1;
    h.setMatrix(m);
  });
}
/** Her first flight's raft: it bobs till one comes down on it, then goes under. */
function raft(st: State, o: Aloft, dt: number): void {
  const l = o.lesson, at = l?.raft;
  if (!at || (at.hit && st.raftDown > 2)) return void st.raft?.setMatrix(HIDDEN);
  st.raftDown = at.hit ? st.raftDown + dt : 0;
  const s = 1.5, sinks = st.raftDown * 0.9;
  st.raft?.setMatrix(fly(at.x, SEA_Y + 0.05 + 0.05 * Math.sin(st.clock * 1.7) - sinks, at.z, 0.4, 0.05 * Math.sin(st.clock * 1.3) + sinks * 0.5, 0.04 * Math.sin(st.clock * 1.9), s, st.m));
}
const heightAt = (t: { height: ArrayLike<number> } | undefined, x: number, z: number): number => (t ? (t.height[Math.floor(x) + Math.floor(z) * Math.round(Math.sqrt(t.height.length))] ?? 0) : 0);

function heard(st: State, o: Aloft): void {
  const p = o.p, at = { x: p.x, y: p.y, z: p.z };
  if (o.phase !== st.phase) {
    if (o.phase === 'run') soundAt(st.stage, 'rope', null, { gain: 1.2, rate: 1.2 });
    if (o.phase === 'flight') soundAt(st.stage, 'sail', null, { gain: 1.3, rate: 1.2 });
    if (o.phase === 'fall') {
      tearsAll(st, o, FALLS[o.kind], 1);
      hitAt(st.fx, st.stage, p.x, p.y, p.z, CLOTH);
      soundAt(st.stage, 'ship-break', at, { gain: 0.7, rate: 1.5 });
    }
    if (o.phase === 'lost') breaks(st, o);
    if (o.phase === 'stand') st.bits = [];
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
    hitAt(st.fx, st.stage, p.x, p.y, p.z, CLOTH);
    soundAt(st.stage, 'snap', null, { gain: 0.9, rate: 1.1 });
    const gone = LOSES[o.kind][o.hurt - 1];
    if (gone !== undefined && o.whole > 0) tearsAll(st, o, [gone], 1);
  }
  st.hurt = o.hurt;
  if (o.fired > st.fired && o.fired % 2 === 0) soundAt(st.stage, 'swivel', null, { gain: 0.35, rate: 1.7 });
  st.fired = o.fired;
  if (o.struck && o.struck.n > st.struck) puff(st, o.struck.x, o.struck.y, o.struck.z, 0.35, 0.5);
  st.struck = o.struck?.n ?? 0;
  if (o.lifts > st.lifts) {
    soundAt(st.stage, 'sail', null, { gain: 1.5, rate: 0.7 });
    soundAt(st.stage, 'bell', null, { gain: 0.5, rate: 1.5 });
    soundAt(st.stage, 'bell', null, { gain: 0.4, rate: 1.9, wait: 0.16 });
  }
  st.lifts = o.lifts;
  const flies = o.phase === 'flight' || o.phase === 'run', v = p.speed / p.how.pace + 1.2 * (p.carried / CARRY.for), engine = o.kind !== 'glider' && flies && p.left > 0;
  loopAt(st.stage, 'rush', flies ? Math.min(0.6, 0.07 + 0.1 * v * v) : 0, 0.25, { rate: 0.6 + 0.2 * v });
  // (Her engine: it coughs in its last seconds, and stops with her time.)
  const cough = p.left < 3 && p.left > 0 ? (Math.sin(st.clock * 23) > 0.1 ? 1 : 0.25) : 1;
  loopAt(st.stage, 'rumble', engine ? 0.2 * cough : 0, 0.08, { rate: (o.kind === 'blimp' ? 1.1 : 1.7) + 0.25 * v });
}

export default defineSystem<State>({
  id: 'lights.sky',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, shape: null, fx: new Fx(ctx.stage), drawn: {}, hung: [], falling: [], balls: [], tracers: [], lines: [], raft: null, raftDown: 0, ring: null, todo: [], readied: new Set(), world: null, strips: [], of: null, phase: null, bits: [], bombs: 0, hurt: 0, fired: 0, struck: 0, lifts: 0, blasts: [], shotAt: -9, spin: 0, clock: 0, slides: new DeckSlides(), m: [...HIDDEN], q: [...HIDDEN] }),
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt) {
    const e = empireOf(st.stage), rules = e ? contentOf(e, planesRules) : null;
    if (!rules) return;
    for (const b of takeBombed(st.stage)) bursts(st, b);
    if (st.blasts.length && st.blasts[0]!.till < st.clock) st.blasts = st.blasts.filter((b) => b.till >= st.clock);
    landed.set(st.stage, st.blasts);
    if (fallingOn(st.stage).length) wentOff(st.stage);
    const world = st.shape?.world;
    if (!world) return;
    if (world !== st.world) {
      st.world = world;
      st.strips = stripsOf(world);
      setOwnMarks(st.strips.map((s, i) => ({ id: `runway:${i}`, ...onStrip(s, STRIP.long / 2), art: 'runway' as const, name: lines.line('sky.runway') })));
    }
    const slid = st.clock + dt;
    st.slides.step(st.stage, dt, slid, !!deckNow(st.stage), (k, m) => (m ? drawsAt(st, k, m, 0.4) : hides(st.drawn[k])), (x, z) => splashAt(st.fx, st.stage, x, z, 0.8));
    const o = flyingOn(st.stage), strip = o?.strip ?? deckNow(st.stage) ?? st.strips[0];
    if (!strip && !o && !st.readied.size && !st.slides.any(slid)) {
      // (Nowhere to stand any more: her carrier went down, and she has no runway.)
      for (const d of Object.values(st.drawn)) hides(d);
      return;
    }
    st.clock += dt;
    st.fx.step(dt);
    if (o) readies(st, o.kind);
    st.todo.splice(0, o ? 3 : 1).forEach((f) => f());
    // Those that stand at home.
    let shed = 0;
    for (const k of PLANE_LIST) {
      if (o?.kind === k) continue;
      if ((!strip?.deck || strip.y < -30) && st.slides.has(k, st.clock)) continue;
      const d = st.drawn[k], out = rules.out === k && !(strip?.deck && k === 'blimp'), room = strip?.deck ? k === 'blimp' || shed < 2 : !shed && k !== 'blimp', here = !!strip && rules.has(k) && rules.waits(k) <= 0 && (out || (room && rules.out !== null));
      // (On a deck there is room beside the one that flies; in the hangar's mouth there is not.)
      const aside = strip?.deck && o && out;
      if (!here || (o && out && !aside)) {
        if (d) hides(d);
        continue;
      }
      if (!drawnOf(st, k).whole) {
        const q = drawnOf(st, k);
        q.whole = spawn(st, () => planeMesh(k));
        q.props = PLANES[k].props.map(() => spawn(st, () => propMesh(k)));
      }
      const s = strip!, sways = k === 'blimp' ? 0.03 * Math.sin(st.clock * 0.9) : 0, floor = s.y + RUNWAY_FLOOR + PLANES[k].stands, yaw = s.heading * DEG + Math.PI;
      if (s.deck && k === 'blimp') {
        // (Her nose in the mast's cup, her tail aft.)
        const at = onStrip(s, MOORED.along - PLANES.blimp.nose - 0.05, MOORED.side);
        st.slides.stands(k, draws(st, k, at.x, s.y + RUNWAY_FLOOR + MOORED.up - 0.72, at.z, yaw + sways, 0, sways, 0.4), st.clock);
        continue;
      }
      const lot = s.deck && (!out || aside) ? parkedOn(shed ? 0 : 2) : null, at = onStrip(s, lot?.along ?? (out ? STRIP.stand : 0.9), lot?.side ?? 0);
      if (!out || aside) shed++;
      const body = draws(st, k, at.x, floor + (k === 'blimp' ? 0.06 + sways : 0), at.z, yaw + (lot?.turn ?? 0), 0, sways, 0.4);
      if (s.deck) st.slides.stands(k, body, st.clock);
    }
    st.falling.forEach((h, i) => {
      const f = fallingOn(st.stage)[i];
      if (!f) return h.setMatrix(HIDDEN);
      h.setMatrix(fly(f.b.x, f.b.y, f.b.z, Math.atan2(f.b.vx, f.b.vz), Math.atan2(f.b.vy, Math.hypot(f.b.vx, f.b.vz)), f.t * 2, 1, st.m));
    });
    if (!o) {
      if (!st.of) return;
      for (const l of [st.hung, st.balls, st.tracers, st.lines, st.drawn[st.of.kind]?.parts ?? []]) for (const h of l) h.setMatrix(HIDDEN);
      st.ring?.setMatrix(HIDDEN);
      st.raft?.setMatrix(HIDDEN);
      loopAt(st.stage, 'rush', 0, 0.2);
      loopAt(st.stage, 'rumble', 0, 0.2);
      st.of = st.phase = null;
      return;
    }
    if (o !== st.of) {
      st.of = o;
      st.bits = [];
      Object.assign(st, { bombs: o.bombs, hurt: 0, fired: 0, struck: 0, lifts: 0, phase: null });
      const d = drawnOf(st, o.kind);
      if (!d.whole) {
        d.whole = spawn(st, () => planeMesh(o.kind));
        d.props = PLANES[o.kind].props.map(() => spawn(st, () => propMesh(o.kind)));
      }
    }
    heard(st, o);
    const p = o.p, plane = PLANES[o.kind];
    aimLines(st, o);
    raft(st, o, dt);
    if (o.phase === 'lost') partsGo(st, o, dt, null);
    else {
      const turns = o.phase === 'stand' ? (o.t < 0.5 ? 3 : 16) : o.phase === 'down' ? 6 * Math.exp(-o.t * 2) : p.left > 0 ? 34 : 5;
      st.spin += turns * dt;
      const body = draws(st, o.kind, p.x, p.y, p.z, p.heading * DEG + Math.PI, p.pitch * DEG + (o.phase === 'flight' ? 0.012 * Math.sin(st.clock * 7) : 0), p.bank, st.spin);
      // (Something of her is gone: she is drawn part by part, her propellers with what they stand on.)
      if (st.bits.some(Boolean)) {
        const now = [...body];
        drawnOf(st, o.kind).whole?.setMatrix(HIDDEN);
        partsGo(st, o, dt, now);
        body.splice(0, 16, ...now);
      }
      const hung = plane.bombs.length, left = Math.min(hung, o.bombs);
      const spots = plane.bombs.map((b): [number, number, number] => [body[0]! * b[0] + body[4]! * b[1] + body[8]! * b[2] + body[12]!, body[1]! * b[0] + body[5]! * b[1] + body[9]! * b[2] + body[13]!, body[2]! * b[0] + body[6]! * b[1] + body[10]! * b[2] + body[14]!]);
      st.hung.forEach((h, i) => {
        const q = i < left ? spots[i] : null;
        h.setMatrix(q ? fly(q[0], q[1], q[2], p.heading * DEG + Math.PI, p.pitch * DEG, p.bank, plane.bombSize, st.m) : HIDDEN);
      });
      // Holed, she trails smoke, the darker the worse; out of time, her engine's last breath.
      const hurt = 1 - o.whole / FLYING[o.kind].hits, tick = (n: number): boolean => Math.floor(st.clock * n) !== Math.floor((st.clock - dt) * n);
      // (Shot down: fire at her, and a thick dark tail all the way.)
      if (o.phase === 'fall') for (let i = 0; i < 2; i++) if (tick(24 + i * 7)) {
        const at = rand(Math.floor(st.clock * 60), 'sky-fire', i) - 0.5;
        trailPuff(st.stage, p.x + at * 0.7, p.y + 0.3 + i * 0.25, p.z - at * 0.6, 0.7 + 0.25 * at, 0.9);
        st.fx.play('sky-flame', flameMesh, 0.4, (t, m) => {
          const s = (0.75 + at * 0.4) * (1 - t) * (0.5 + t);
          place(p.x + at, p.y + 0.15 + t * 0.7, p.z + at * 0.5, at * 9, s, s * 1.5, s, m);
        });
      }
      if (o.phase === 'flight' && hurt > 0 && tick(10 + 10 * hurt)) trailPuff(st.stage, p.x, p.y, p.z, 0.3 + 0.35 * hurt, 0.5 * hurt, 1.2);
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
    setOwnMarks([]);
    landed.delete(st.stage);
    loopAt(st.stage, 'rush', 0, 0.05);
    loopAt(st.stage, 'rumble', 0, 0.05);
    st.fx.release();
    for (const d of Object.values(st.drawn)) for (const h of [d.whole, ...d.props, ...d.parts]) h?.release();
    for (const h of [...st.hung, ...st.falling, ...st.balls, ...st.tracers, ...st.lines, st.raft, st.ring]) h?.release();
  },
});
