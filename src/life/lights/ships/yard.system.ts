// The shipyards of pieces (Sea order 06; Sea 24: grown tier by tier from a slip of four Docks), drawn and worked. Owner: Sea. Reads ./show.ts (`pieceYards`, the
// director); nothing at all without a show (Free build, every scenario).
//
//   the yard     ways down the slip, a crane on the quay, a stack of timber, a sail drying by the loft, and its
//                board: it goes up when the four pieces first stand together, and two shipwrights come out of
//                the shed to the slip
//   the hull     what the rules have on the slip, seen in four stages (Sea 22): the keel laid, the ribs going up
//                one by one, the planking strake by strake, the mast stepped; a puff of warm sawdust at each new
//                stage (the card says the stage in words: src/ui/lights/shipyard.ts)
//   the launch   on the rules' word the wrights stand clear, she slides down the ways stern first, splashes in (a
//                spout and a wave), comes to rest off the slip's end and is handed to the fleet (./director.ts
//                `afloat`), sails, drawing and all. Her name plate and the line that offers her helm are the
//                shell's (./launch-plate.ts), told by `launchesOf`
//
//   iron         (Sea 40) once its iron works stands: two smoking stacks over the works' roof, a forge glowing against
//                its wall, armour plates and an iron crane on the quay. The ironclad's launch is the ladder's top: she goes
//                in dressed in signal flags, throws up a wall of water and a great wave, and as she comes to rest blows her
//                steam and fires a salute from both sides, one gun after another
//
// The base game's yard (a three-wide dock and a warehouse) is drawn by its own chain as before.

import { CELL_H, keyX, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import type { Mat4, Mat4Like } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import { rand } from '@/core/rand';
import { isBoatyardKey } from '@/empire/lights/sea/boatyard';
import { buildStageOf, type BuildStage } from '@/empire/lights/sea/tuning';
import { pushWave } from '@/life/boats/afloat';
import { wakeRing } from '@/life/lights/sea/wake.show';
import type { ShipKind } from '@/empire/lights-api';
import { hullOf, hullsWithin, type HullBox } from '@/empire/voyage/sailing';
import { fleetOf } from './fleet.system';
import { fxOf } from '@/life/fx/fx';
import { easeIn, easeOut } from '@/life/motion/ease';
import { soundAt } from '@/life/lights/sound/hooks';
import { craneMesh as ironCraneMesh, stackMesh } from '@/life/lights/fighting/iron-city/iron-works.meshes';
import { IRON_LOOK, ironFunnels, rigOf } from '@/parts/actors/ships/rig';
import { flagsMesh, forgeMesh, platesMesh } from '@/parts/lights/yard-iron';
import { gunPuff, smokePuff, smokeSeen } from './funnel-smoke';
import { dropsOf, type Stood } from '@/life/mischief/drops';
import { spoutMesh } from '@/life/mischief/meshes';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { fly, place } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { hullOnSlip, onSlip, slipPose } from '@/life/town/chains/shipyard';
import { buildSteps, stageMesh, type YardKind } from '@/parts/actors/ships/build-stages';
import { craneMesh, sailMesh, signMesh, timberMesh, waysMesh } from '@/parts/lights/shipyard-pieces';
import { SHIPS } from '@/style/ships';
import { Walker } from '../walker';
import { drawingOf, lookOf } from './director';
import type { PieceYardDrawn } from './piece-geo';
import { WORKS_TIER, type YardPiece } from '@/empire/lights/sea/yard';
import { shipsOf, type ShipsShow } from './show';
import { keptBy, shapeParts } from '@/resolve/parts';
import type { ShapePlan } from '@/resolve/plan';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Seconds the board takes to go up. */
const RAISE = 1.2;
/** Seconds the wrights stand clear before the wedges are out; the slide's pull (cells / s²); rest past the end. */
const CLEAR = 1.4;
const PULL = 1.1;
const AFLOAT = 3;
/** (Sea 40) The ironclad's launch: seconds she lies there for her salute, its guns a side, from when and how far apart. */
export const GRAND = { afloat: 6.5, guns: 4, from: 0.9, apart: 0.42, pull: 0.5 } as const;
/** (Fighting 48) Those that go down the ways so: the carrier too, with her steam but no guns to salute with. */
const isGrand = (hull: YardKind): boolean => hull === 'ironclad' || hull === 'carrier';
/** (Sea 40) The iron works' stacks: seconds between puffs, and while a ship is on the slip; a puff's biggest, its climb, its life. */
const STACK = { every: 1.1, busy: 0.6, size: 0.7, rise: 3.4, life: 4.6 } as const;

/**
 * (Sea 22) The four stages the hull is seen in, by the rules' progress (a quarter each, `buildStageOf`): the keel
 * laid; the ribs going up one by one; the planking strake by strake to her deck and paint; the mast stepped.
 */
export function stageOf(hull: YardKind, progress: number): { name: BuildStage; step: number } {
  const steps = buildSteps(hull);
  const names = steps.map((s) => s.name as string);
  const first = (name: string): number => names.indexOf(name);
  const last = (name: string): number => names.lastIndexOf(name);
  const { stage, within } = buildStageOf(progress);
  const along = (a: number, b: number): number => a + Math.min(b - a, Math.floor(within * (b - a + 1)));
  if (stage === 'keel') return { name: stage, step: first('keel') };
  if (stage === 'ribs') return { name: stage, step: along(first('ribs'), last('ribs')) };
  if (stage === 'planks') return { name: stage, step: along(first('planks'), names.length - 2) };
  return { name: stage, step: steps.length - 1 };
}

/** (Sea 22) A puff of warm sawdust over the hull, `size` across: the wrights at a new stage. */
const DUSTS = [0, 1, 2, 3].map((look) => ({ actor: 'puff' as const, variant: 'dust' as const, params: { look } }));
function sawdust(stage: LifeStage, seed: number, x: number, y: number, z: number, size: number): void {
  const fx = fxOf(stage);
  for (let i = 0; i < 7; i++) {
    const r = (what: string): number => rand(seed, 'yard-dust', i, what);
    const a = ((i + r('a')) / 7) * Math.PI * 2;
    const far = size * (0.25 + 0.35 * r('r')), big = 0.28 + 0.22 * r('s'), up = 0.35 + 0.6 * r('u');
    const cos = Math.cos(a), sin = Math.sin(a);
    fx.play(DUSTS[i % DUSTS.length]!, 1.1 + 0.6 * r('t'), (t, m) => {
      const d = far * easeOut(t);
      const k = big * (t < 0.2 ? 0.5 + 2.5 * t : 1 - 0.85 * easeIn((t - 0.2) / 0.8));
      place(x + cos * d, y + up * easeOut(t), z + sin * d, a, k, k, k, m);
    }, { smooth: true, delay: 0.05 * i });
  }
}

/** (Sea 22) A ship down the ways now, for the shell's name plate: where she is and whether she has splashed in. */
export interface Launching {
  ship: number;
  x: number;
  z: number;
  phase: 'clear' | 'slide' | 'afloat';
  splashed: boolean;
}

/** (Sea 22) The ships going down the ways on this stage now. */
export function launchesOf(stage: LifeStage): Launching[] {
  const st = states.get(stage);
  if (!st) return [];
  const out: Launching[] = [];
  for (const d of st.yards.values()) {
    const l = d.launch;
    if (!l) continue;
    const p = onSlip(d.y.geo, 0, l.u);
    out.push({ ship: l.ship, x: p.x, z: p.z, phase: l.phase, splashed: l.splashed });
  }
  return out;
}

/** Seconds a splash's spout stands; how tall it rises (× its width). */
const SPOUT = { keep: 0.95, rise: 1.5 } as const;

interface Launch {
  ship: number;
  hull: YardKind;
  scale: number;
  look: number;
  body: ShipBody | null;
  /** Where she comes to rest along it. */
  rest: number;
  /** Along the slip (the hull's origin), its speed; seconds in this phase. */
  u: number;
  v: number;
  t: number;
  phase: 'clear' | 'slide' | 'afloat';
  /** (Sea 22) Her stern has gone in (the splash played). */
  splashed: boolean;
  /** (Sea 40) The ironclad's: her signal flags, and how much of her salute is fired. */
  flags: InstanceHandle | null;
  fired: number;
}

interface Drawn {
  y: PieceYardDrawn;
  fixed: Stood[];
  sign: InstanceHandle;
  raise: number;
  wrights: Walker[];
  /** The hull on the slip: its ship, its step, its handle. */
  hull: { ship: number; step: number; name: string; h: InstanceHandle } | null;
  launch: Launch | null;
  work: number;
  /** (Sea 40) Its iron works' stack tops (none: no works), seconds to the next puff, how many so far. */
  stacks: { x: number; y: number; z: number }[];
  smoke: number;
  puffs: number;
}

interface State {
  stage: LifeStage;
  show: ShipsShow | null;
  yards: Map<string, Drawn>;
  m: Mat4;
  /** (Sea 06b) The columns the world's own harbour cranes stand on (J23's dock-crane, on a quay of 8+ cells). */
  cranes: Set<string>;
  /** (Sea 22) Splashes standing up out of the water and falling back. */
  spouts: { h: InstanceHandle; age: number; w: number; m: Mat4 }[];
  /** Life time (seconds), for the wave. */
  now: number;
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
  const sign = st.stage.spawnMesh(signMesh(), HIDDEN);
  // (Sea 43) A Boatyard has its sign over its own door: no board goes up beside its slip.
  return { y, fixed: fixedOf(st, y), sign, raise: isBoatyardKey(y.key) ? 1 : 0, wrights: [], hull: null, launch: null, work: 0, stacks: stacksOf(y), smoke: 0, puffs: 0 };
}

/** (Sea 40) The iron crane on the quay, the Iron City's at this size. */
const IRON_CRANE = 0.42;
/** (Sea 40) The iron works' two stacks through its roof, set corner to corner: their feet, their heights, where they smoke. */
const STACKS = [{ x: 0.5, z: 1.5, h: 6.6, s: 0.52 }, { x: 1.5, z: 0.5, h: 5.6, s: 0.48 }] as const;
/**
 * Where they stand: set into the works' roof; (Home 30) an iron works built in a shape of her own, through the roofs of
 * its two tallest columns; [] without one.
 */
export function stackFeet(yard: { tier: number; pieces: readonly YardPiece[] }): { x: number; y: number; z: number; h: number; s: number }[] {
  const w = yard.pieces.find((p) => p.kind === 'works');
  if (w) return STACKS.map((k) => ({ x: w.x + k.x, y: (w.y + 2.3) * CELL_H, z: w.z + k.z, h: k.h, s: k.s }));
  if (yard.tier < WORKS_TIER) return [];
  const own = yard.pieces.filter((p) => p.kind === 'more' && p.y > 0).at(-1);
  if (!own) return [];
  const cols = own.cols.map((c, i) => ({ ...c, top: own.tops?.[i] ?? own.y + own.n })).sort((a, b) => b.top - a.top);
  return STACKS.slice(0, cols.length).map((k, i) => ({ x: cols[i]!.x + 0.5, y: (cols[i]!.top - 0.7) * CELL_H, z: cols[i]!.z + 0.5, h: k.h, s: k.s }));
}
const stacksOf = (y: PieceYardDrawn): Drawn['stacks'] => stackFeet(y.yard).map((k) => ({ x: k.x, y: k.y + k.h * k.s, z: k.z }));

/** (Sea 40) Where the forge stands: against the works' wall that has the most of the yard's own docks before it, or null (a works up a bank). */
function forgeAt(y: PieceYardDrawn, w: YardPiece): { x: number; z: number; yaw: number } | null {
  if (w.y !== 1) return null;
  const docks = new Set<string>();
  for (const p of y.yard.pieces) if (p.kind === 'quay' || p.kind === 'slip') for (const c of p.cols) docks.add(`${c.x},${c.z}`);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const before = w.cols.filter((c) => docks.has(`${c.x + dx},${c.z + dz}`));
    if (before.length === 2) return { x: w.x + 1 + dx * 1.02, z: w.z + 1 + dz * 1.02, yaw: Math.atan2(dx, dz) };
  }
  return null;
}

/** (Sea 28) What a yard's pieces show: its ways, and by its quay the sail, the timber and the crane. */
function fixedOf(st: State, y: PieceYardDrawn): Stood[] {
  const g = y.geo;
  const fixed: Stood[] = [];
  // (Fighting 39: each on the block under it; that gone, it falls.)
  const drops = dropsOf(st.stage);
  const put = (mesh: MeshData, at: Mat4Like, lengths = 0, halves = false, on: readonly CellKey[] = drops.foot(at[12]!, at[13]!, at[14]!)): void => {
    const s = drops.stand({ mesh: () => mesh, at, on, lengths, halves });
    s.look(drops.sound(on));
    fixed.push(s);
  };
  put(waysMesh(g.n), place(g.ox, 0, g.oz, g.yaw), 0, false, (y.yard.pieces.find((p) => p.kind === 'slip')?.cols ?? []).flatMap((c) => drops.foot(c.x + 0.5, CELL_H, c.z + 0.5)));
  const q = quayFrame(y);
  const loft = y.yard.pieces.find((p) => p.kind === 'loft');
  // (Sea 40) The iron works: its stacks, and its forge against the wall by the quay.
  const works = y.yard.pieces.find((p) => p.kind === 'works');
  const stacks = stackFeet(y.yard);
  for (const k of stacks) put(stackMesh(k.h), place(k.x, k.y, k.z, 0, k.s, k.s, k.s), 1.6, true);
  if (works) {
    const f = forgeAt(y, works);
    if (f) put(forgeMesh(), place(f.x, CELL_H, f.z, f.yaw));
  }
  if (q) {
    const at = (i: number, k: number) => ({ x: q.x + q.ax * i + q.ox * k, z: q.z + q.az * i + q.oz * k });
    const out = Math.atan2(q.ox, q.oz), run = Math.atan2(q.ax, q.az);
    // The timber by the loft and the shed; the sail drying at the quay's far end, clear of the houses; the crane
    // beside it over the water.
    const n = q.n;
    const lc = loft ? { x: loft.x + 1, z: loft.z + 1 } : at(0, 0);
    const near = Math.hypot(at(0, 0).x - lc.x, at(0, 0).z - lc.z) <= Math.hypot(at(n - 1, 0).x - lc.x, at(n - 1, 0).z - lc.z);
    const i = (k: number): number => (near ? k : n - 1 - k);
    // (Sea 40) With the works up, armour plates at the water's side there, clear of its forge, in the drying sail's place.
    const s = at(i(n - 0.7), stacks.length ? 0.95 : 0);
    put(stacks.length ? platesMesh() : sailMesh(), place(s.x, CELL_H, s.z, run));
    const t = at(i(1.2), 0);
    put(timberMesh(), place(t.x, CELL_H, t.z, run));
    // (Sea 06b) One crane on a quay, never two: where the world's dock dressing has its harbour crane on the yard's
    // quay already, the yard's own is left off (the dressing is the Free build's, drawn into the ground).
    const quay = y.yard.pieces.find((p) => p.kind === 'quay');
    if (!quay?.cols.some((col) => st.cranes.has(`${col.x},${col.z}`))) {
      const c = at(i(n - 1.9), 1.05);
      if (stacks.length) put(ironCraneMesh(5), place(c.x, CELL_H, c.z, out, IRON_CRANE, IRON_CRANE, IRON_CRANE), 2.4);
      else put(craneMesh(), place(c.x, CELL_H, c.z, out), 1.2);
    }
  }
  return fixed;
}

/** (Sea 28) The pieces of a yard as drawn: a piece added or the slip run out redraws them, the yard itself kept. */
const piecesKey = (y: PieceYardDrawn): string => `${y.geo.n}|${y.yard.pieces.map((p) => `${p.kind}${p.x},${p.z},${p.n}${p.tops ? `,${p.tops.join()}` : ''}`).join(';')}|${y.yard.tier >= WORKS_TIER ? 1 : 0}`;

function release(d: Drawn): void {
  for (const h of d.fixed) h.release();
  d.sign.release();
  for (const w of d.wrights) w.release();
  d.hull?.h.release();
  d.launch?.body?.release();
  d.launch?.flags?.release();
}

/** The board's place: at the slip's head, beside it on the side away from the quay. */
function signAt(d: Drawn): { x: number; y: number; z: number; yaw: number } {
  const g = d.y.geo;
  const q = quayFrame(d.y);
  const p0 = onSlip(g, 1.35, 0.35), p1 = onSlip(g, -1.35, 0.35);
  const away = q && Math.hypot(p0.x - q.x, p0.z - q.z) < Math.hypot(p1.x - q.x, p1.z - q.z) ? p1 : p0;
  return { x: away.x, y: CELL_H, z: away.z, yaw: g.yaw + Math.PI };
}

function stepYard(st: State, d: Drawn, dt: number, signals: Signals): void {
  const show = st.show!;
  const g = d.y.geo;
  const director = show.director;
  stepStacks(st, d, dt, signals);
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
    // (Sea 24) On the slip however short it is: never past its end, over the water.
    const to = onSlip(g, side * 0.82, Math.min(g.n - 0.35, 1.2 + d.wrights.length * 1.6));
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
    const along = Math.min(g.n - 0.35, 1 + slot * Math.min(1.8, g.n / 4));
    const to = onSlip(g, side * 0.82, along);
    if (Math.hypot(w.x - to.x, w.z - to.z) > 0.3) w.walk([{ x: to.x, y: CELL_H, z: to.z }]);
    else {
      const mid = onSlip(g, 0, along);
      w.face(mid.x, mid.z);
    }
  });

  // ── the rules' word: she goes down the ways ──
  const pending = director.pending.get(d.y.key);
  if (pending && !d.launch) {
    const dr = drawingOf(pending.kind);
    d.hull?.h.release();
    d.hull = null;
    d.launch = { ship: pending.ship, hull: dr.hull, scale: dr.scale, look: lookOf(pending.ship), body: null, rest: restOf(st, d, pending.kind, dr), u: hullOnSlip(dr.hull, dr.scale).u0, v: 0, t: 0, phase: 'clear', splashed: false, flags: dr.hull === 'ironclad' ? st.stage.spawnMesh(flagsMesh(rigOf(dr.hull, 0)), HIDDEN) : null, fired: 0 };
    d.launch.body = new ShipBody(st.stage, dr.hull, d.launch.look, slipPose(g, dr.hull, d.launch.u, st.m, dr.scale), 0, { style: EMPIRE_STYLE.hers });
    d.launch.body.setAll(0);
    d.launch.body.pose(st.m, 0, dr.scale);
    d.launch.flags?.setMatrix(st.m);
  }
  if (d.launch) {
    stepLaunch(st, d, d.launch, dt, signals);
    return;
  }
  // ── the hull on the slip, at the stage the rules have reached ──
  const on = director.ships.find((s) => s.yard === d.y.key && s.state === 'building' && s.id !== director.inDock);
  if (!on) {
    d.hull?.h.release();
    d.hull = null;
    return;
  }
  const dr = drawingOf(on.kind);
  const { step, name } = stageOf(dr.hull, on.progress);
  if (!d.hull || d.hull.ship !== on.id || d.hull.step !== step) {
    // (Sea 22) A new stage begun on this hull: a puff of sawdust over her middle (not when she is first seen).
    if (d.hull && d.hull.ship === on.id && d.hull.name !== name) {
      const mid = onSlip(g, 0, hullOnSlip(dr.hull, dr.scale).u0);
      sawdust(st.stage, on.id * 7 + step, mid.x, CELL_H + 0.6, mid.z, name === 'mast' ? 1.4 : 1.1);
    }
    d.hull?.h.release();
    const m = slipPose(g, dr.hull, hullOnSlip(dr.hull, dr.scale).u0, st.m, dr.scale);
    d.hull = { ship: on.id, step, name, h: st.stage.spawnMesh(stageMesh(dr.hull, lookOf(on.id), step, EMPIRE_STYLE.hers), m) };
  }
}

/** (Sea 40) The iron works' stacks smoke while they are in view: more while a ship is on the slip. */
function stepStacks(st: State, d: Drawn, dt: number, signals: Signals): void {
  if (!d.stacks.length) return;
  d.smoke -= dt;
  if (d.smoke > 0) return;
  d.smoke = d.hull || d.launch ? STACK.busy : STACK.every;
  const s = d.stacks[d.puffs % d.stacks.length]!;
  if (smokeSeen(s.x, s.z)) smokePuff(st.stage, s.x, s.y, s.z, signals.wind(s.x, s.z), d.puffs, STACK.size, STACK.rise, STACK.life);
  d.puffs++;
}

/** (Sea 40) A point of a hull's frame posed by `m`. */
const onto = (m: Mat4, x: number, y: number, z: number): { x: number; y: number; z: number } => ({
  x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!,
  y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!,
  z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]!,
});

/** (Sea 40) The ironclad come to rest off her slip: her steam blown, then her guns, one after another, a side in turn. */
function stepGrand(st: State, l: Launch, signals: Signals): void {
  const m = st.m;
  if (l.fired === 0 && l.t > 0.25) {
    l.fired = 1;
    const own = l.hull === 'ironclad' ? null : rigOf(l.hull, 0).funnel;
    for (const [x, y, z] of own ? [own] : ironFunnels(IRON_LOOK.ironclad, 'ironclad')) for (let i = 0; i < 3; i++) {
      const p = onto(m, x, y + i * 0.15, z);
      smokePuff(st.stage, p.x, p.y, p.z, signals.wind(p.x, p.z), i + z, 1.3 - i * 0.2, 2.2 + i * 0.6, 2.6 + i * 0.5);
    }
  }
  if (l.hull !== 'ironclad') return;
  const shots = GRAND.guns * 2;
  while (l.fired >= 1 && l.fired <= shots && l.t >= GRAND.from + (l.fired - 1) * GRAND.apart) {
    const k = l.fired - 1, side = k % 2 ? -1 : 1, h = rigOf('ironclad', 0).hull;
    const t = 0.68 - (Math.floor(k / 2) / (GRAND.guns - 1)) * 0.34, y = 0.75;
    const p = onto(m, side * (h.outer(t, 0.6) + 0.1), y, h.z(t, y)), a = m[0]! * side, c = m[2]! * side, n = Math.hypot(a, c) || 1;
    gunPuff(st.stage, p.x, p.y, p.z, a / n, c / n, 1.3, 0);
    soundAt(st.stage, 'cannon', { x: p.x, z: p.z }, { gain: 0.55, rate: 0.95 + (k % 3) * 0.04 });
    l.fired++;
  }
}

function splash(st: State, x: number, z: number, w: number, wait = 0): void {
  const m: Mat4 = [w, 0, 0, 0, 0, 0.001, 0, 0, 0, 0, w, 0, x, SEA_Y - 0.02, z, 1];
  st.spouts.push({ h: st.stage.spawnMesh(spoutMesh(), m), age: -wait, w, m: [...m] });
}

function stepSpouts(st: State, dt: number): void {
  for (let i = st.spouts.length - 1; i >= 0; i--) {
    const s = st.spouts[i]!;
    s.age += dt;
    if (s.age < 0) continue;
    const k = Math.min(1, s.age / SPOUT.keep);
    s.m[5] = Math.sin(k * Math.PI) * SPOUT.rise * s.w + 0.001;
    s.h.setMatrix(s.m);
    if (k >= 1) {
      s.h.release();
      st.spouts.splice(i, 1);
    }
  }
}

/**
 * (Sea 40) Where a ship comes to rest off her slip: past its end by her length, or short of that where another of hers lies
 * in the way (a long ship launched toward one at anchor came to rest in it). The fleet takes her to her berth from there.
 */
function restOf(st: State, d: Drawn, kind: ShipKind, dr: { hull: YardKind; scale: number }): number {
  const g = d.y.geo, h = hullOnSlip(dr.hull, dr.scale), far = g.n + h.aft + 1.6;
  const [long, beam] = hullOf(kind), heading = ((((g.yaw + Math.PI) * 180) / Math.PI + 180) % 360 + 360) % 360;
  const boxOf = (s: { x: number; z: number; yaw: number; kind: ShipKind }): HullBox => {
    const [l, b] = hullOf(s.kind);
    return { x: s.x, z: s.z, heading: (((s.yaw * 180) / Math.PI + 180) % 360 + 360) % 360, long: l, beam: b };
  };
  const others = fleetOf(st.stage).map(boxOf);
  const least = hullOnSlip(dr.hull, dr.scale).u0 + 2;
  for (let u = far; u > least; u -= 0.5) {
    const p = onSlip(g, 0, u);
    if (!others.some((o) => hullsWithin({ x: p.x, z: p.z, heading, long, beam }, o, 1))) return u;
  }
  return far;
}

function stepLaunch(st: State, d: Drawn, l: Launch, dt: number, signals: Signals): void {
  const g = d.y.geo;
  const director = st.show!.director;
  const body = l.body!;
  l.t += dt;
  const h = hullOnSlip(l.hull, l.scale);
  const rest = l.rest;
  if (l.phase === 'clear') {
    if (l.t >= CLEAR) {
      l.phase = 'slide';
      l.t = 0;
      director.hooks.sliding?.(d.y.yard.at, l.ship);
    }
    return;
  }
  if (l.phase === 'slide') {
    l.v += (isGrand(l.hull) ? GRAND.pull : PULL) * dt;
    l.u = Math.min(rest, l.u + l.v * dt);
    slipPose(g, l.hull, l.u, st.m, l.scale);
    // Never below the water: once in, she floats.
    if (st.m[13]! < SEA_Y - 0.02) st.m[13] = SEA_Y - 0.02;
    // (Sea 22) Her stern goes in: a splash, spray along her and a wave.
    if (!l.splashed && l.u > g.n - 0.2) {
      l.splashed = true;
      const grand = isGrand(l.hull);
      const big = grand ? 3 : l.hull === 'frigate' || l.hull === 'galleon' ? 2.1 : 1.6;
      const at = onSlip(g, 0, g.n + 0.4);
      if (!grand) {
        splash(st, at.x, at.z, big * l.scale);
        const side = onSlip(g, 0.7, g.n - 0.6);
        splash(st, side.x, side.z, 0.8 * l.scale);
      }
      pushWave(st.stage, at.x, at.z, st.now, big > 2 ? 1 : 0.7);
      if (grand) {
        // (Sea 40) A wall of water down both her sides, thrown up from her stern forward, and a second wave after the first.
        for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
          const p = onSlip(g, s * (1.75 + (i % 2) * 0.45), l.u + h.aft - 0.5 - i * 0.62), w = 0.95 - i * 0.05 - (i % 2) * 0.25;
          splash(st, p.x, p.z, w, i * 0.11);
        }
        for (let i = 0; i < 3; i++) {
          const p = onSlip(g, 0, l.u + h.aft - i * 1.6);
          wakeRing(st.stage, p.x, p.z, 1.2, 5.5 - i, 2.6 + i * 0.4);
        }
        pushWave(st.stage, at.x, at.z, st.now + 0.9, 1);
        soundAt(st.stage, 'splash-big', { x: at.x, z: at.z }, { rate: 0.85 });
      }
    }
    body.pose(st.m, 0, l.scale);
    l.flags?.setMatrix(st.m);
    if (l.u >= rest - 1e-3) {
      l.phase = 'afloat';
      l.t = 0;
    }
    return;
  }
  // Afloat: she rights herself and comes to rest, then she is the fleet's.
  const p = onSlip(g, 0, l.u);
  const lies = isGrand(l.hull) ? GRAND.afloat : AFLOAT;
  const k = Math.min(1, l.t / lies);
  const pitch = 0.12 * Math.exp(-2 * l.t) * Math.cos(3 * l.t);
  fly(p.x, SEA_Y - 0.04 * (1 - k), p.z, g.yaw + Math.PI, pitch, 0, l.scale, st.m);
  body.trim(dt, { lee: 0, along: 0, strength: 0.45 }, SHIPS.sailTime);
  body.pose(st.m, 0, l.scale);
  l.flags?.setMatrix(st.m);
  if (isGrand(l.hull)) stepGrand(st, l, signals);
  if (k >= 1 && director.hooks.afloat({ ship: l.ship, yard: d.y.yard.at, x: p.x, z: p.z, yaw: g.yaw + Math.PI, body, m: [...st.m] })) {
    l.body = null;
    l.flags?.release();
    d.launch = null;
  }
}

/** Where a district's docks have a crane of their own, read once and kept with it (Platform 33). */
const cranesIn = keptBy((part: ShapePlan): readonly string[] => part.features.flatMap((f) => (f.type === 'dock-crane' && f.cell !== undefined ? [`${keyX(f.cell)},${keyZ(f.cell)}`] : [])));

export default defineSystem<State>({
  id: 'lights.piece-yards',
  order: 44,
  create(ctx) {
    const st: State = { stage: ctx.stage, show: null, yards: new Map(), m: new Array<number>(16).fill(0), cranes: new Set(), spouts: [], now: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    const drops = dropsOf(st.stage);
    for (const d of st.yards.values()) for (const s of d.fixed) s.look(drops.sound(s.on));
    const cranes = new Set<string>();
    for (const part of shapeParts(next.shape)) for (const at of cranesIn(part)) cranes.add(at);
    if ([...cranes].join() === [...st.cranes].join()) return;
    st.cranes = cranes;
    // (Drawn again with or without their own crane.)
    for (const d of st.yards.values()) release(d);
    st.yards.clear();
  },
  update(st, dt, signals, ctx) {
    st.now = signals.time.seconds;
    if (st.spouts.length) stepSpouts(st, dt);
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
      if (d && d.y !== y && d.y.yard.at !== y.yard.at) {
        release(d);
        st.yards.delete(y.key);
        d = undefined;
      }
      // (Sea 28) The same yard grown (a part built onto it, the slip run out): its pieces drawn again, its board, its
      // wrights and the hull on its slip kept, never a new yard's board going up.
      if (d && d.y !== y && piecesKey(d.y) !== piecesKey(y)) {
        for (const h of d.fixed) h.release();
        d.fixed = fixedOf(st, y);
        d.stacks = stacksOf(y);
      }
      if (!d) st.yards.set(y.key, (d = makeYard(st, y)));
      d.y = y;
      stepYard(st, d, dt, signals);
    }
    for (const [k, d] of st.yards) {
      if (seen.has(k)) continue;
      release(d);
      st.yards.delete(k);
    }
  },
  dispose(st) {
    for (const s of st.spouts) s.h.release();
    st.spouts.length = 0;
    for (const d of st.yards.values()) release(d);
    st.yards.clear();
    states.delete(st.stage);
  },
});
