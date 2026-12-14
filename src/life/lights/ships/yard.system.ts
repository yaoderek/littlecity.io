// The shipyards of four pieces (Sea order 06), drawn and worked. Owner: Sea. Reads ./show.ts (`pieceYards`, the
// director); nothing at all without a show (Free build, every scenario).
//
//   the yard     ways down the slip, a crane on the quay, a stack of timber, a sail drying by the loft, and its
//                board: it goes up when the four pieces first stand together, and two shipwrights come out of
//                the shed to the slip
//   the hull     what the rules have on the slip, seen in three stages: keel and ribs, planked, masted
//   the launch   on the rules' word the wrights stand clear, she slides down the ways stern first, comes to rest
//                off the slip's end and is handed to the fleet (./director.ts `afloat`), sails, drawing and all
//
// The base game's yard (a three-wide dock and a warehouse) is drawn by its own chain as before.

import { CELL_H, keyX, keyZ, SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { fly, place } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { hullOnSlip, onSlip, slipPose } from '@/life/town/chains/shipyard';
import { buildSteps, stageMesh, type YardKind } from '@/parts/actors/ships/build-stages';
import { craneMesh, sailMesh, signMesh, timberMesh, waysMesh } from '@/parts/lights/shipyard-pieces';
import { SHIPS } from '@/style/ships';
import { Walker } from '../walker';
import { drawingOf, lookOf } from './director';
import type { PieceYardDrawn } from './piece-geo';
import { shipsOf, type ShipsShow } from './show';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Seconds the board takes to go up. */
const RAISE = 1.2;
/** Seconds the wrights stand clear before the wedges are out; the slide's pull (cells / s²); rest past the end. */
const CLEAR = 1.4;
const PULL = 1.1;
const AFLOAT = 3;

/** The three stages the hull is seen in, by the rules' progress: keel and ribs, planked, masted. */
export function stageOf(hull: YardKind, progress: number): { name: 'ribs' | 'planked' | 'masted'; step: number } {
  const steps = buildSteps(hull);
  const last = (name: string): number => steps.map((s) => s.name).lastIndexOf(name as never);
  if (progress < 1 / 3) return { name: 'ribs', step: last('ribs') };
  if (progress < 2 / 3) return { name: 'planked', step: last('deck') };
  return { name: 'masted', step: steps.length - 1 };
}

interface Launch {
  ship: number;
  hull: YardKind;
  scale: number;
  look: number;
  body: ShipBody | null;
  /** Along the slip (the hull's origin), its speed; seconds in this phase. */
  u: number;
  v: number;
  t: number;
  phase: 'clear' | 'slide' | 'afloat';
}

interface Drawn {
  y: PieceYardDrawn;
  fixed: InstanceHandle[];
  sign: InstanceHandle;
  raise: number;
  wrights: Walker[];
  /** The hull on the slip: its ship, its step, its handle. */
  hull: { ship: number; step: number; name: string; h: InstanceHandle } | null;
  launch: Launch | null;
  work: number;
}

interface State {
  stage: LifeStage;
  show: ShipsShow | null;
  yards: Map<string, Drawn>;
  m: Mat4;
  /** (Sea 06b) The columns the world's own harbour cranes stand on (J23's dock-crane, on a quay of 8+ cells). */
  cranes: Set<string>;
}

const states = new WeakMap<LifeStage, State>();

/** A yard's hull stage now (tests, the pictures): 'ribs', 'planked', 'masted', 'sliding', or null. */
export function pieceHullOf(stage: LifeStage, key: string): string | null {
  const d = states.get(stage)?.yards.get(key);
  if (!d) return null;
  if (d.launch) return 'sliding';
  return d.hull?.name ?? null;
}

/** The quay's frame: its first column's middle, along its run, out to the water. */
function quayFrame(y: PieceYardDrawn): { x: number; z: number; ax: number; az: number; ox: number; oz: number; n: number } | null {
  const q = y.yard.pieces.find((p) => p.kind === 'quay');
  if (!q || q.cols.length < 3) return null;
  return { x: q.x + 0.5, z: q.z + 0.5, ax: q.cols[2]!.x - q.cols[0]!.x, az: q.cols[2]!.z - q.cols[0]!.z, ox: q.dx, oz: q.dz, n: q.n };
}

function makeYard(st: State, y: PieceYardDrawn): Drawn {
  const g = y.geo;
  const fixed: InstanceHandle[] = [];
  fixed.push(st.stage.spawnMesh(waysMesh(g.n), place(g.ox, 0, g.oz, g.yaw)));
  const q = quayFrame(y);
  const loft = y.yard.pieces.find((p) => p.kind === 'loft');
  if (q) {
    const at = (i: number, k: number) => ({ x: q.x + q.ax * i + q.ox * k, z: q.z + q.az * i + q.oz * k });
    const out = Math.atan2(q.ox, q.oz), run = Math.atan2(q.ax, q.az);
    // The timber by the loft and the shed; the sail drying at the quay's far end, clear of the houses; the crane
    // beside it over the water.
    const n = q.n;
    const lc = loft ? { x: loft.x + 1, z: loft.z + 1 } : at(0, 0);
    const near = Math.hypot(at(0, 0).x - lc.x, at(0, 0).z - lc.z) <= Math.hypot(at(n - 1, 0).x - lc.x, at(n - 1, 0).z - lc.z);
    const i = (k: number): number => (near ? k : n - 1 - k);
    const s = at(i(n - 0.7), 0);
    fixed.push(st.stage.spawnMesh(sailMesh(), place(s.x, CELL_H, s.z, run)));
    const t = at(i(1.2), 0);
    fixed.push(st.stage.spawnMesh(timberMesh(), place(t.x, CELL_H, t.z, run)));
    // (Sea 06b) One crane on a quay, never two: where the world's dock dressing has its harbour crane on the yard's
    // quay already, the yard's own is left off (the dressing is the Free build's, drawn into the ground).
    const quay = y.yard.pieces.find((p) => p.kind === 'quay');
    if (!quay?.cols.some((col) => st.cranes.has(`${col.x},${col.z}`))) {
      const c = at(i(n - 1.9), 1.05);
      fixed.push(st.stage.spawnMesh(craneMesh(), place(c.x, CELL_H, c.z, out)));
    }
  }
  const sign = st.stage.spawnMesh(signMesh(), HIDDEN);
  return { y, fixed, sign, raise: 0, wrights: [], hull: null, launch: null, work: 0 };
}

function release(d: Drawn): void {
  for (const h of d.fixed) h.release();
  d.sign.release();
  for (const w of d.wrights) w.release();
  d.hull?.h.release();
  d.launch?.body?.release();
}

/** The board's place: at the slip's head, beside it on the side away from the quay. */
function signAt(d: Drawn): { x: number; y: number; z: number; yaw: number } {
  const g = d.y.geo;
  const q = quayFrame(d.y);
  const p0 = onSlip(g, 1.35, 0.35), p1 = onSlip(g, -1.35, 0.35);
  const away = q && Math.hypot(p0.x - q.x, p0.z - q.z) < Math.hypot(p1.x - q.x, p1.z - q.z) ? p1 : p0;
  return { x: away.x, y: CELL_H, z: away.z, yaw: g.yaw + Math.PI };
}

function stepYard(st: State, d: Drawn, dt: number): void {
  const show = st.show!;
  const g = d.y.geo;
  const director = show.director;
  // ── the board goes up ──
  if (d.raise < 1) {
    d.raise = Math.min(1, d.raise + dt / RAISE);
    const s = signAt(d);
    const k = 1 - (1 - d.raise) ** 3;
    place(s.x, s.y, s.z, s.yaw, 1, Math.max(0.02, k), 1, st.m);
    d.sign.setMatrix(st.m);
  }
  // ── two shipwrights come out of the shed to the slip ──
  if (d.wrights.length < 2 && d.raise >= 1) {
    const shed = d.y.yard.pieces.find((p) => p.kind === 'shed');
    const w = new Walker(st.stage, 0x5a1b + (d.y.yard.at % 997), d.wrights.length + 31);
    const from = shed ? { x: shed.x + 1, y: d.y.ground, z: shed.z + 1 } : { ...onSlip(g, 0, 0.3), y: CELL_H };
    w.at(from, g.yaw);
    const side = d.wrights.length ? 1 : -1;
    const to = onSlip(g, side * 0.82, 1.2 + d.wrights.length * 1.6);
    w.walk([{ x: to.x, y: CELL_H, z: to.z }]);
    d.wrights.push(w);
  }
  d.work += dt;
  d.wrights.forEach((w, i) => {
    w.update(dt);
    if (!w.arrived) return;
    // At the hull: they work along it, a few steps at a time; clear of the ways once she is to slide.
    const side = i ? 1 : -1;
    if (d.launch) {
        const off = onSlip(g, side * 0.9, -0.4);
      if (Math.hypot(w.x - off.x, w.z - off.z) > 0.2) w.walk([{ x: off.x, y: CELL_H, z: off.z }]);
      else w.face(onSlip(g, 0, g.n).x, onSlip(g, 0, g.n).z);
      return;
    }
    const slot = Math.floor(d.work / 6 + i * 0.5) % 3;
    const to = onSlip(g, side * 0.82, 1 + slot * Math.min(1.8, g.n / 4));
    if (Math.hypot(w.x - to.x, w.z - to.z) > 0.3) w.walk([{ x: to.x, y: CELL_H, z: to.z }]);
    else {
      const mid = onSlip(g, 0, 1 + slot * Math.min(1.8, g.n / 4));
      w.face(mid.x, mid.z);
    }
  });

  // ── the rules' word: she goes down the ways ──
  const pending = director.pending.get(d.y.key);
  if (pending && !d.launch) {
    const dr = drawingOf(pending.kind);
    d.hull?.h.release();
    d.hull = null;
    d.launch = { ship: pending.ship, hull: dr.hull, scale: dr.scale, look: lookOf(pending.ship), body: null, u: hullOnSlip(dr.hull, dr.scale).u0, v: 0, t: 0, phase: 'clear' };
    d.launch.body = new ShipBody(st.stage, dr.hull, d.launch.look, slipPose(g, dr.hull, d.launch.u, st.m, dr.scale), 0);
    d.launch.body.setAll(0);
    d.launch.body.pose(st.m, 0, dr.scale);
  }
  if (d.launch) {
    stepLaunch(st, d, d.launch, dt);
    return;
  }
  // ── the hull on the slip, at the stage the rules have reached ──
  const on = director.ships.find((s) => s.yard === d.y.key && s.state === 'building');
  if (!on) {
    d.hull?.h.release();
    d.hull = null;
    return;
  }
  const dr = drawingOf(on.kind);
  const { step, name } = stageOf(dr.hull, on.progress);
  if (!d.hull || d.hull.ship !== on.id || d.hull.step !== step) {
    d.hull?.h.release();
    const m = slipPose(g, dr.hull, hullOnSlip(dr.hull, dr.scale).u0, st.m, dr.scale);
    d.hull = { ship: on.id, step, name, h: st.stage.spawnMesh(stageMesh(dr.hull, lookOf(on.id), step), m) };
  }
}

function stepLaunch(st: State, d: Drawn, l: Launch, dt: number): void {
  const g = d.y.geo;
  const director = st.show!.director;
  const body = l.body!;
  l.t += dt;
  const h = hullOnSlip(l.hull, l.scale);
  // Past the slip's end by her length: afloat.
  const rest = g.n + h.aft + 1.6;
  if (l.phase === 'clear') {
    if (l.t >= CLEAR) {
      l.phase = 'slide';
      l.t = 0;
      director.hooks.sliding?.(d.y.yard.at, l.ship);
    }
    return;
  }
  if (l.phase === 'slide') {
    l.v += PULL * dt;
    l.u = Math.min(rest, l.u + l.v * dt);
    slipPose(g, l.hull, l.u, st.m, l.scale);
    // Never below the water: once in, she floats.
    if (st.m[13]! < SEA_Y - 0.02) st.m[13] = SEA_Y - 0.02;
    body.pose(st.m, 0, l.scale);
    if (l.u >= rest - 1e-3) {
      l.phase = 'afloat';
      l.t = 0;
    }
    return;
  }
  // Afloat: she rights herself and comes to rest, then she is the fleet's.
  const p = onSlip(g, 0, l.u);
  const k = Math.min(1, l.t / AFLOAT);
  const pitch = 0.12 * Math.exp(-2 * l.t) * Math.cos(3 * l.t);
  fly(p.x, SEA_Y - 0.04 * (1 - k), p.z, g.yaw + Math.PI, pitch, 0, l.scale, st.m);
  body.trim(dt, { lee: 0, along: 0, strength: 0.45 }, SHIPS.sailTime);
  body.pose(st.m, 0, l.scale);
  if (k >= 1 && director.hooks.afloat({ ship: l.ship, yard: d.y.yard.at, x: p.x, z: p.z, yaw: g.yaw + Math.PI, body, m: [...st.m] })) {
    l.body = null;
    d.launch = null;
  }
}

export default defineSystem<State>({
  id: 'lights.piece-yards',
  order: 44,
  create(ctx) {
    const st: State = { stage: ctx.stage, show: null, yards: new Map(), m: new Array<number>(16).fill(0), cranes: new Set() };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    const cranes = new Set<string>();
    for (const f of next.shape.features) if (f.type === 'dock-crane' && f.cell !== undefined) cranes.add(`${keyX(f.cell)},${keyZ(f.cell)}`);
    if ([...cranes].join() === [...st.cranes].join()) return;
    st.cranes = cranes;
    // (Drawn again with or without their own crane.)
    for (const d of st.yards.values()) release(d);
    st.yards.clear();
  },
  update(st, dt, _signals, ctx) {
    const show = shipsOf(ctx.stage);
    if (show !== st.show) {
      for (const d of st.yards.values()) release(d);
      st.yards.clear();
      st.show = show;
    }
    if (!show) return;
    const list = show.pieceYards();
    const seen = new Set<string>();
    for (const y of list) {
      seen.add(y.key);
      let d = st.yards.get(y.key);
      if (d && d.y !== y && (d.y.geo.n !== y.geo.n || d.y.yard.at !== y.yard.at)) {
        release(d);
        st.yards.delete(y.key);
        d = undefined;
      }
      if (!d) st.yards.set(y.key, (d = makeYard(st, y)));
      d.y = y;
      stepYard(st, d, dt);
    }
    for (const [k, d] of st.yards) {
      if (seen.has(k)) continue;
      release(d);
      st.yards.delete(k);
    }
  },
  dispose(st) {
    for (const d of st.yards.values()) release(d);
    st.yards.clear();
    states.delete(st.stage);
  },
});
