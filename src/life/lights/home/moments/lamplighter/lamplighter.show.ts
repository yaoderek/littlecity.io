// The lamplighter as she is seen (Home 08e): her rules are lamplighter.rules.ts.
//
// As dusk begins, with the deck's leave (`moments.system.ts`: one moment on the paths at a time), she comes
// out of her door with a long pole over her shoulder and walks the town's paths from lamp to lamp, the nearest
// next. At each she stops, raises the pole to the lamp's head, and it catches as she touches it; the lamps
// she has not reached yet stay dark (the lamps are hers: src/life/dusk/lamps.system.ts `byHand`, an Empire
// only). A town without lamps has a lantern on a little post by each door instead, and she lights those.
// When the last is lit she goes in. Late in the night she comes out again, walks the same round and puts each
// out by the end of dawn, then goes in for the day. Opened in the night, the lamps are already lit. It pays nothing and answers no tap.

import { rand } from '@/core/rand';
import { translation } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type LifeStage, type Signals } from '@/life/api';
import { nightProgress } from '@/life/dusk/evening';
import { byHand, catching, lampsOf, lightLamp, putOutLamp } from '@/life/dusk/lamps.system';
import { glowOf, litParam } from '@/life/dusk/glow';
import { homeDoors } from '@/life/lights/doorlight.system';
import { empireOf } from '@/life/lights/empire';
import { landfallOn } from '@/life/lights/landfall.system';
import { groundY, isLand } from '@/life/lights/paths';
import { MeshPool } from '@/life/lights/view';
import { Walker } from '@/life/lights/walker';
import { pathsOf, syncPaths } from '@/life/lights/work/paths';
import { fly, place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { lantern } from '@/parts/props/kit';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { PALETTE } from '@/style/palette';
import { momentsOf } from '../moments.system';
import lamplighter, { LAMPLIGHTER } from './lamplighter.rules';

const M = new Array<number>(16).fill(0);
const TAU = Math.PI * 2;
/** Her hand above her feet, and to her side (world units, at her scale). */
const HAND = { up: 0.16, side: 0.06 };
/** Where a lamp's head is, as a share of its height (lamp.part.ts: the lantern under the top). */
const HEAD = 0.74;

/** Her pole: along +z from the hand, a brass hook and wick at its end. */
function poleMesh(): MeshData {
  return cached('lamplighter-pole', () => {
    const b = new MeshBuilder({ ink: 'lamplighter-pole' });
    const L = LAMPLIGHTER.pole;
    b.with({ color: PALETTE.wood, pattern: PATTERN.bark, ink: 'pole' }, () => b.box([-0.011, -0.011, -0.08], [0.011, 0.011, L - 0.04]));
    b.with({ color: '#b08a3c', pattern: PATTERN.metal, ink: 'pole-hook' }, () => {
      b.box([-0.014, -0.014, L - 0.05], [0.014, 0.014, L]);
      b.box([-0.004, 0, L - 0.01], [0.004, 0.035, L + 0.006]);
    });
    return b.build();
  });
}

/** A door's lantern: a little post with a lantern on it (its glass glows: the lamps' own glow). */
function doorLantern(): MeshData {
  return cached('lamplighter-door-lantern', () => {
    const b = new MeshBuilder({ ink: 'lamplighter-door-lantern' });
    const h = LAMPLIGHTER.post;
    b.with({ color: PALETTE.wood, pattern: PATTERN.bark, ink: 'post' }, () => b.boxAt([0, 0, 0], [0.05, h, 0.05], { skip: ['bottom'] }));
    b.at(translation(0, h, 0), () => lantern(b, 0.085, 'door-lantern'));
    return b.build();
  });
}

/** One place on her round: a lamp (by its prop id) or a door's lantern, where it stands and where its head is. */
export interface Stop {
  lamp: string | null;
  x: number;
  y: number;
  z: number;
  head: { x: number; y: number; z: number };
}

interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  dressing: DressingPlan | null;
  pool: MeshPool;
  /** Her round (lamps, or door lanterns when there are none), in the order she walks it, and her door. */
  stops: Stop[];
  door: { x: number; y: number; z: number } | null;
  stopsFor: string;
  /** The doors' lanterns lit (by stop), and when (life time), when the town has no lamps. */
  lanterns: Map<number, number>;
  w: Walker | null;
  /** 'light' at dusk, 'out' at dawn. */
  round: 'light' | 'out' | null;
  /** The stop she is going to or at; at it: seconds since she stopped. */
  at: number;
  phase: 'walk' | 'pole' | 'home' | 'in';
  t: number;
  /** Tonight's lighting has been held (not again until the day). */
  held: boolean;
  /** This dawn's round has been walked. */
  outDone: boolean;
  time: number;
}

const states = new WeakMap<LifeStage, State>();

/** What she is doing now (tests, the pictures). */
export function lamplighterOn(stage: LifeStage): { round: State['round']; phase: State['phase']; at: number; stops: number; lamps: boolean; lit: number; x: number; z: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  const lamps = st.stops.some((s) => s.lamp);
  const lit = lamps ? lampsOf(stage).filter((l) => l.lit && st.stops.some((s) => s.lamp === l.id)).length : st.lanterns.size;
  return { round: st.round, phase: st.phase, at: st.at, stops: st.stops.length, lamps, lit, x: st.w?.x ?? 0, z: st.w?.z ?? 0 };
}

/**
 * Her round (pure): the lamps of the town round `home` (the landing's fire; the world's other towns have lamps
 * and doors too), else a lantern by each of its doors; from her door, the nearest next.
 */
export function roundOf(shape: ShapePlan, dressing: DressingPlan, lamps: readonly { id: string; x: number; y: number; z: number; tall: number }[], seed: number, home: { x: number; z: number }): { door: { x: number; y: number; z: number }; stops: Stop[] } | null {
  const ours = <T extends { x: number; z: number }>(list: readonly T[]): T[] => list.filter((p) => Math.hypot(p.x - home.x, p.z - home.z) <= LAMPLIGHTER.reach);
  const doors = ours(homeDoors(shape, dressing));
  if (doors.length === 0) return null;
  const stops: Stop[] = ours(lamps).map((l) => ({ lamp: l.id, x: l.x, y: l.y, z: l.z, head: { x: l.x, y: l.y + l.tall * HEAD, z: l.z } }));
  if (stops.length === 0) {
    // No lamps: a lantern on a post beside each door, on the door's own level of land.
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i]!;
      const a0 = rand(seed, 'lamplighter', 'post', d.house) * TAU;
      const level = groundY(shape, d.x, d.z);
      for (let k = 0; k < 8; k++) {
        const a = a0 + (k * TAU) / 8;
        const x = d.x + Math.sin(a) * LAMPLIGHTER.aside, z = d.z + Math.cos(a) * LAMPLIGHTER.aside;
        if (!isLand(shape, x, z) || Math.abs(groundY(shape, x, z) - level) > 0.01) continue;
        stops.push({ lamp: null, x, y: level, z, head: { x, y: level + LAMPLIGHTER.post + 0.05, z } });
        break;
      }
    }
  }
  if (stops.length === 0) return null;
  // Her door: the home nearest the middle of her round.
  const mx = stops.reduce((a, s) => a + s.x, 0) / stops.length, mz = stops.reduce((a, s) => a + s.z, 0) / stops.length;
  const door = [...doors].sort((a, b) => Math.hypot(a.x - mx, a.z - mz) - Math.hypot(b.x - mx, b.z - mz))[0]!;
  // From her door, the nearest next.
  const out: Stop[] = [];
  let here = { x: door.x, z: door.z };
  while (stops.length && out.length < LAMPLIGHTER.most) {
    let best = 0;
    for (let i = 1; i < stops.length; i++) if (Math.hypot(stops[i]!.x - here.x, stops[i]!.z - here.z) < Math.hypot(stops[best]!.x - here.x, stops[best]!.z - here.z)) best = i;
    const s = stops.splice(best, 1)[0]!;
    out.push(s);
    here = s;
  }
  return { door: { x: door.x, y: door.y, z: door.z }, stops: out };
}

/**
 * Where she stands to reach a stop's head with her pole, coming from (fx, fz): on land, on its level, beside
 * it as the camera sees the town (the default view looks from +x+z), so her raised pole reads against the sky.
 */
function standFor(shape: ShapePlan, s: Stop, fx: number, fz: number): { x: number; y: number; z: number } {
  const h = Math.max(0, s.head.y - s.y - HAND.up);
  const d = Math.min(0.5, Math.sqrt(Math.max(0.22 * 0.22, LAMPLIGHTER.pole * LAMPLIGHTER.pole - h * h)));
  // The side (screen left or right) nearer the way she comes, then round from it.
  const come = Math.atan2(fx - s.x, fz - s.z);
  const right = Math.PI * 0.75, left = -Math.PI / 4;
  const off = (a: number) => Math.abs(Math.atan2(Math.sin(a - come), Math.cos(a - come)));
  const a0 = off(right) < off(left) ? right : left;
  for (let k = 0; k < 8; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (TAU / 8);
    const x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d;
    if (isLand(shape, x, z) && Math.abs(groundY(shape, x, z) - s.y) < 0.3) return { x, y: groundY(shape, x, z), z };
  }
  return { x: s.x, y: s.y, z: s.z };
}

function walkTo(st: State, i: number): void {
  const w = st.w!;
  const s = st.stops[i]!;
  const to = standFor(st.shape!, s, w.x, w.z);
  w.walk(pathsOf(st.stage).way({ x: w.x, z: w.z }, to));
  st.at = i;
  st.phase = 'walk';
}

function setOut(st: State, round: 'light' | 'out'): void {
  if (!st.door || !st.stops.length) return;
  if (!st.w) st.w = new Walker(st.stage, st.seed, 431, false);
  st.w.at(st.door, 0);
  st.w.pace = round === 'light' ? LAMPLIGHTER.pace : LAMPLIGHTER.outPace;
  st.w.still = 'stand';
  st.round = round;
  walkTo(st, 0);
}

/** She touches a stop with her pole: it lights (dusk) or goes out (dawn). */
function touch(st: State, i: number): void {
  const s = st.stops[i]!;
  if (st.round === 'light') {
    if (s.lamp) lightLamp(st.stage, s.lamp);
    else st.lanterns.set(i, st.time);
  } else {
    if (s.lamp) putOutLamp(st.stage, s.lamp);
    else st.lanterns.delete(i);
  }
}

function end(st: State): void {
  st.w?.release();
  st.w = null;
  st.round = null;
  byHand(st.stage, null);
  momentsOf(st.stage).release('lamplighter');
}

function step(st: State, dt: number): void {
  const w = st.w;
  if (!w || !st.round) return;
  const all = LAMPLIGHTER.up + LAMPLIGHTER.touch + LAMPLIGHTER.down;
  if (st.phase === 'walk' && w.arrived) {
    const s = st.stops[st.at]!;
    w.face(s.head.x, s.head.z);
    st.phase = 'pole';
    st.t = 0;
  } else if (st.phase === 'pole') {
    const was = st.t;
    st.t += dt;
    if (was < LAMPLIGHTER.up && st.t >= LAMPLIGHTER.up) touch(st, st.at);
    if (st.t >= all) {
      if (st.at + 1 < st.stops.length) walkTo(st, st.at + 1);
      else {
        w.walk(pathsOf(st.stage).way({ x: w.x, z: w.z }, st.door!));
        st.phase = 'home';
      }
    }
  } else if (st.phase === 'home' && w.arrived) {
    w.hide();
    st.phase = 'in';
  }
  if (st.phase !== 'in') w.update(dt);
}

/** Her pole: over her shoulder as she walks, raised to the stop's head when she is at it. */
function drawPole(st: State): void {
  const w = st.w;
  if (!w || !w.shown || st.phase === 'in') return;
  const sc = w.look.scale;
  const h = w.heading;
  const hx = w.x + Math.cos(h) * HAND.side * sc, hy = w.y + HAND.up * sc, hz = w.z - Math.sin(h) * HAND.side * sc;
  // At rest: up and a little forward, swaying with her walk.
  let yaw = h, pitch = 1.15 + Math.sin(st.time * 5) * 0.04;
  if (st.phase === 'pole') {
    const s = st.stops[st.at]!;
    const dx = s.head.x - hx, dy = s.head.y - hy, dz = s.head.z - hz;
    const ty = Math.atan2(dx, dz), tp = Math.atan2(dy, Math.hypot(dx, dz));
    const u = st.t < LAMPLIGHTER.up ? st.t / LAMPLIGHTER.up : st.t < LAMPLIGHTER.up + LAMPLIGHTER.touch ? 1 : 1 - (st.t - LAMPLIGHTER.up - LAMPLIGHTER.touch) / LAMPLIGHTER.down;
    const k = u * u * (3 - 2 * u);
    let dyaw = ty - yaw;
    while (dyaw > Math.PI) dyaw -= TAU;
    while (dyaw < -Math.PI) dyaw += TAU;
    yaw += dyaw * k;
    pitch += (tp - pitch) * k;
  }
  st.pool.draw('pole', poleMesh, fly(hx, hy, hz, yaw, pitch, 0, sc, M));
}

export default defineSystem<State>({
  id: 'lights.lamplighter',
  order: 42,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, shape: null, dressing: null, pool: new MeshPool(ctx.stage), stops: [], door: null, stopsFor: '', lanterns: new Map(), w: null, round: null, at: 0, phase: 'in', t: 0, held: false, outDone: false, time: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.dressing = next.dressing ?? st.dressing;
    syncPaths(st.stage, next.shape, next.dressing ?? null);
    st.stopsFor = '';
  },
  update(st, dt, signals) {
    st.pool.begin();
    st.time += dt;
    const e = empireOf(st.stage);
    const m = e ? contentOf(e, lamplighter) : null;
    if (!m || !st.shape || !st.dressing || !m.ready()) {
      if (st.round || st.w) end(st);
      return st.pool.end();
    }
    // Her round, found again when the town changes (not while she walks it).
    const fire = landfallOn(st.stage)?.beach?.fire ?? null;
    const town = `${st.dressing.props.length}|${fire?.x},${fire?.z}`;
    if (!st.round && st.stopsFor !== town) {
      const lamps = lampsOf(st.stage);
      const r = fire ? roundOf(st.shape, st.dressing, lamps, st.seed, fire) : null;
      st.stops = r?.stops ?? [];
      st.door = r?.door ?? null;
      st.stopsFor = town;
      st.lanterns.clear();
    }
    const part = signals.time.part;
    if (part === 'day') {
      st.held = false;
      st.outDone = false;
      st.lanterns.clear();
      if (st.round && st.phase === 'in') end(st);
    }
    const deck = momentsOf(st.stage);
    // As dusk begins (or opened in the night), with the deck's leave: the lamps are hers, dark till she comes.
    if (!st.held && st.stops.length && (part === 'dusk' || part === 'night') && deck.claim('lamplighter', 'paths')) {
      st.held = true;
      byHand(st.stage, new Set(st.stops.flatMap((s) => (s.lamp ? [s.lamp] : []))));
      if (part === 'dusk') setOut(st, 'light');
      else {
        // Opened in the night: she has been round already.
        st.round = 'light';
        st.phase = 'in';
        for (let i = 0; i < st.stops.length; i++) touch(st, i);
      }
    }
    // Late in the night she goes round again and puts them out, done by the end of dawn.
    if (st.held && !st.outDone && (part === 'dawn' || (part === 'night' && nightProgress(signals.time) >= LAMPLIGHTER.outFrom)) && (st.round !== 'light' || st.phase === 'in')) {
      st.outDone = true;
      setOut(st, 'out');
    }
    step(st, dt);
    drawPole(st);
    drawLanterns(st, signals);
    st.pool.end();
  },
  dispose(st) {
    st.w?.release();
    byHand(st.stage, null);
    st.pool.release();
    momentsOf(st.stage).release('lamplighter');
    states.delete(st.stage);
  },
});

/** The doors' lanterns (a town without lamps): standing by day, lit from when she touches each. */
function drawLanterns(st: State, signals: Signals): void {
  if (!st.shape || st.stops.some((s) => s.lamp)) return;
  const glow = glowOf(signals.time);
  for (let i = 0; i < st.stops.length; i++) {
    const s = st.stops[i]!;
    const h = st.pool.draw('lantern', doorLantern, place(s.x, s.y, s.z, 0, 1, 1, 1, M));
    const at = st.lanterns.get(i);
    h.setParams(at === undefined ? 0 : litParam(catching(st.time - at), glow));
  }
}
