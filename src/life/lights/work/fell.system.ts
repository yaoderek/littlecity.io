// Felling, seen (Platform 29: felling made direct; Home 17: chopped with the axe, no stumps). Owner: Work.
//
// A left-click on a tree she may fell, nothing in hand (or Auto), starts a chop (`chopTree`, asked by
// src/ui/lights/fell.ts): the axe (drawn by the interface over the trunk, reading `choppingOn`) swings into the trunk
// BLOWS times, little chips flying at each blow; at the last the rules fell it (`fell(cell)`), its Block's card rises
// from its crown to the count, and it tips over away from the houses. It lies a moment, then is gone in a puff of dust
// and the ground is bare: no stump, no sapling (Derek, 2026-12-18: "Remove tree stumps from the game, no reason for
// them to be left behind"). The rules still count it back (`stumps()`); when they say it is a tree again it grows up
// out of the bare ground over a couple of seconds. A tree the rules hold felled that nobody felled here (a save, a
// scene) is simply not there. Nobody walks out to it and nothing is carried.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import { compose, scaling, translation, type Mat4 } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { mixColor } from '@/parts/ground/kit';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { PALETTE } from '@/style/palette';
import { fxOf } from '../../fx/fx';
import { clamp01, easeIn, easeOut } from '../../motion/ease';
import { place } from '../../motion/pose';
import { empireOf, type TownEmpire } from '../empire';
import { riseTo } from '../gold.system';
import type { P2 } from '../paths';
import { appView, MeshPool } from '../view';
import { workSwitch } from './hooks';
import { NOTCH_Y, tipToward, treeAt, treeHeight, trunkRadius, type TreeAt } from './trees';

/** What felling reads of the empire (a test's fake may leave it out: then nothing is felled). */
type FellEmpire = TownEmpire & Partial<Pick<Empire, 'fell' | 'fellable' | 'stumps'>>;

/** The axe's blows, and the seconds each takes (raised, then swung into the trunk). */
export const BLOWS = 3;
export const BLOW = 0.34;
/** Where in a blow the axe bites (0..1 of BLOW): raised before it, resting in the cut after. */
const BITE = 0.8;
/** Seconds from the click to the last blow's bite: the rules fell the tree then, and it starts to tip. */
export const HIT = (BLOWS - 1 + BITE) * BLOW;
/** Seconds the axe stays (in the cut, then fading) after the last bite. */
export const AXE_AFTER = 0.3;
/** Seconds the tree takes to fall, and lies before it is gone. */
export const FALL = 1.4;
const LIE = 1.2;
/** Seconds a tree takes to grow back up out of the bare ground once the rules say it is a tree again. */
export const GROW = 2.6;
/** A chip's life, seconds, and how many fly at a blow. */
const CHIP_LIFE = 0.55;
const CHIPS = 4;

/**
 * How raised the axe is `c` seconds into the chop: 1 up behind (wound back), 0 in the cut. Each blow is wound back
 * (eased out), swung (eased in) and bites at BITE; after the last bite it rests in the cut.
 */
export function axeLift(c: number): number {
  if (c >= HIT) return 0;
  const i = Math.floor(Math.max(0, c) / BLOW);
  const p = Math.max(0, c) / BLOW - i;
  const RAISE = 0.55;
  if (p < RAISE) {
    // (The first blow's wind-up starts from raised: the axe came down from over the crown already lifted.)
    return i === 0 ? 1 : easeOut(p / RAISE);
  }
  if (p < BITE) return 1 - easeIn((p - RAISE) / (BITE - RAISE));
  return 0;
}

/** The blows that bit in (a, b] seconds of the chop. */
export function bitesBetween(a: number, b: number): number {
  let n = 0;
  for (let i = 0; i < BLOWS; i++) {
    const at = (i + BITE) * BLOW;
    if (at > a && at <= b) n++;
  }
  return n;
}

interface Fall {
  tree: TreeAt;
  lift: InstanceHandle | null;
  /** Seconds since the axe began: chopping until HIT, then falling, lying, gone. */
  t: number;
  /** The way it falls (unit, level). */
  dx: number;
  dz: number;
  /** The axe's side (unit, level): the chips fly out of the cut this way. */
  sx: number;
  sz: number;
  /** The rules have felled it (its Block paid). */
  felled: boolean;
  /** Gone from where it lay: bare ground. */
  taken: boolean;
  /** Seconds into growing back once the rules say it is a tree again (-1: not yet). */
  grow: number;
}

interface Chip {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  spin: number;
  /** The ground under it (it stops there). */
  floor: number;
}

interface State {
  stage: LifeStage;
  empire: FellEmpire | null;
  shape: ShapePlan | null;
  pool: MeshPool;
  falls: Map<CellKey, Fall>;
  chips: Chip[];
  /** Trees felled here (tests, the guide). */
  felled: number;
  /** Chips thrown (tests, the pictures). */
  thrown: number;
  seq: number;
}

/**
 * The way a tree falls: of eight ways round, the one whose length (three units) lies farthest from any
 * building, away from `from` (the camera's side) when that ties. Unit (dx, dz).
 */
export function fallWay(shape: ShapePlan | null, tree: { x: number; z: number; cell: CellKey }, from: P2): { dx: number; dz: number } {
  const ax = tree.x - from.x, az = tree.z - from.z, al = Math.hypot(ax, az) || 1;
  if (!shape) return { dx: ax / al, dz: az / al };
  // The building columns near the tree (not trees, not ground).
  const near: P2[] = [];
  const tx = keyX(tree.cell), tz = keyZ(tree.cell);
  for (const s of shape.structures.values()) {
    if (s.kind === 'tree') continue;
    for (const c of s.cells) {
      const x = keyX(c), z = keyZ(c);
      if (Math.abs(x - tx) <= 5 && Math.abs(z - tz) <= 5) near.push({ x: x + 0.5, z: z + 0.5 });
    }
  }
  let best = { dx: ax / al, dz: az / al }, score = -Infinity;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const dx = Math.sin(a), dz = Math.cos(a);
    let clear = 4;
    for (const s of [0.8, 1.6, 2.4, 3.2]) {
      const px = tree.x + dx * s, pz = tree.z + dz * s;
      for (const b of near) clear = Math.min(clear, Math.hypot(b.x - px, b.z - pz));
    }
    // Clear of houses first (a column's half-width and a little), then away from the camera.
    const sc = Math.min(clear, 1.4) * 10 + (dx * ax + dz * az) / al;
    if (sc > score) {
      score = sc;
      best = { dx, dz };
    }
  }
  return best;
}

/** Where the axe bites the trunk, above its foot (world units): a little up the trunk, never under the notch. */
export function biteHeight(t: Pick<TreeAt, 'scale' | 'species'>): number {
  return Math.max(NOTCH_Y, treeHeight(t) * 0.2);
}

/** A wood chip: a small pale sliver of sapwood with a bark edge. Made once. */
let chip: MeshData | null = null;
function chipMesh(): MeshData {
  if (chip) return chip;
  const b = new MeshBuilder({ ink: 'job-chip' });
  b.setInk('wood').setColor(mixColor(PALETTE.wood, PALETTE.white, 0.35)).setPattern(PATTERN.none);
  b.boxAt([0, 0, 0], [1, 0.35, 0.6]);
  b.setInk('bark').setColor(PALETTE.trunk).setPattern(PATTERN.none);
  b.boxAt([0, 0, -0.36], [1, 0.36, 0.14]);
  return (chip = b.build());
}
/** A chip's size, world units. */
const CHIP = 0.075;

/** A blow bites: a few chips fly out of the cut on the axe's side, up and away, and drop. */
function throwChips(st: State, f: Fall): void {
  const y = f.tree.y + biteHeight(f.tree);
  const r = trunkRadius(f.tree);
  for (let i = 0; i < CHIPS; i++) {
    const s = ++st.seq;
    // (A spread of ways about the axe's side, worked from the count: no chance in the drawing.)
    const a = ((s * 0.618) % 1) * 1.6 - 0.8;
    const c = Math.cos(a), sn = Math.sin(a);
    const wx = f.sx * c - f.sz * sn, wz = f.sx * sn + f.sz * c;
    const speed = 0.9 + ((s * 0.371) % 1) * 0.7;
    st.chips.push({ x: f.tree.x + wx * r, y, z: f.tree.z + wz * r, vx: wx * speed, vy: 1.1 + ((s * 0.233) % 1) * 0.9, vz: wz * speed, age: 0, spin: s * 1.3, floor: f.tree.y });
    st.thrown++;
  }
}

const scratch: Mat4 = new Array<number>(16).fill(0);

function drawChips(st: State, dt: number): void {
  let w = 0;
  for (const c of st.chips) {
    c.age += dt;
    if (c.age >= CHIP_LIFE) continue;
    if (c.y > c.floor + 0.01) {
      c.vy -= 6.5 * dt;
      c.x += c.vx * dt;
      c.y = Math.max(c.floor + 0.01, c.y + c.vy * dt);
      c.z += c.vz * dt;
      c.spin += dt * 9;
    }
    // (Small and gone by shrinking in its last moment: nothing pops.)
    const k = CHIP * (1 - easeIn(clamp01((c.age - CHIP_LIFE * 0.6) / (CHIP_LIFE * 0.4))));
    st.pool.draw('chip', chipMesh, place(c.x, c.y, c.z, c.spin, k, k, k, scratch));
    st.chips[w++] = c;
  }
  st.chips.length = w;
}

const hide = (f: Fall): void => {
  f.taken = true;
  f.lift?.setVisible(false);
};

/** The trees chopped, falling, lying, gone, and growing back; and their chips. */
function drawFalls(st: State, dt: number): void {
  const stumps = st.empire?.stumps?.() ?? [];
  const held = new Set<CellKey>();
  for (const s of stumps) held.add(s.at);
  // A tree the rules hold felled that nobody felled here (a save, a scene): bare ground, nothing drawn.
  if (st.shape)
    for (const s of stumps) {
      if (st.falls.has(s.at)) continue;
      const tree = treeAt(st.shape, s.at);
      if (!tree) continue;
      const f: Fall = { tree, lift: st.stage.liftStructure(tree.id), t: HIT + FALL + LIE, dx: 1, dz: 0, sx: 1, sz: 0, felled: true, taken: true, grow: -1 };
      hide(f);
      st.falls.set(s.at, f);
    }
  for (const [cell, f] of st.falls) {
    const was = f.t;
    f.t += dt;
    const foot: [number, number, number] = [f.tree.x, f.tree.y, f.tree.z];
    if (!f.felled) {
      // The axe at work: chips at each bite; at the last the rules fell it (or it stands, if they say no now).
      for (let n = bitesBetween(was, f.t); n > 0; n--) throwChips(st, f);
      if (f.t < HIT) continue;
      const paid = st.empire?.fell?.(cell);
      if (!paid) {
        f.lift?.release();
        st.falls.delete(cell);
        continue;
      }
      f.felled = true;
      st.felled++;
      const h = treeHeight(f.tree);
      fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.4, (t, m) => place(f.tree.x, f.tree.y + 0.14 + t * 0.12, f.tree.z, 0, 0.25 + t * 0.35, 0.25 + t * 0.35, 0.25 + t * 0.35, m));
      if (paid.blocks > 0) riseTo(st.stage, f.tree.x, f.tree.y + h, f.tree.z, Math.min(4, paid.blocks), { card: 'blocks', up: 1.1 });
    }
    if (f.taken) {
      if (held.has(cell)) continue;
      // The rules say it is a tree again: it grows up out of the bare ground, then is the town's own tree.
      f.grow = Math.max(0, f.grow) + dt;
      const k = easeOut(clamp01(f.grow / GROW));
      if (k >= 1) {
        f.lift?.release();
        st.falls.delete(cell);
        continue;
      }
      f.lift?.setVisible(true);
      f.lift?.setMatrix(compose(translation(foot[0], foot[1], foot[2]), scaling(0.04 + 0.96 * k), translation(-foot[0], -foot[1], -foot[2])));
      continue;
    }
    const ft = f.t - HIT;
    if (ft >= FALL + LIE) {
      // It lay its moment: gone in a puff, and the ground bare.
      hide(f);
      fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.5, (t, m) => place(f.tree.x + f.dx * 0.6, f.tree.y + 0.08 + t * 0.15, f.tree.z + f.dz * 0.6, 0, 0.5 + t * 0.6, 0.5 + t * 0.6, 0.5 + t * 0.6, m));
      continue;
    }
    f.lift?.setMatrix(tipToward(foot, f.dx, f.dz, easeIn(Math.min(1, ft / FALL)) * Math.PI * 0.47));
  }
}

function attach(st: State, e: FellEmpire | null): void {
  for (const f of st.falls.values()) f.lift?.release();
  st.falls.clear();
  st.chips.length = 0;
  st.empire = e;
}

const states = new WeakMap<LifeStage, State>();

/**
 * (Home 17) A tree left-clicked with nothing in hand (src/ui/lights/fell.ts): the axe starts on it; at its last blow
 * the rules fell it and its Block comes, and it falls away from the houses and the axe. False when it is not one she
 * may fell now (the click goes on as before).
 */
export function chopTree(stage: LifeStage, cell: CellKey): boolean {
  const st = states.get(stage);
  const e = st?.empire;
  if (!st || !e?.fell || !st.shape || workSwitch.off) return false;
  const tree = treeAt(st.shape, cell);
  if (!tree || st.falls.has(cell)) return false;
  if (e.fellable && !e.fellable().includes(cell)) return false;
  // The view's level ways: f toward the view's target, r to the screen's right. The axe comes from the screen's left;
  // the tree falls away from it and from the camera when the houses leave it the choice (so it is seen falling).
  const yaw = (appView()?.getCamera?.()?.yaw ?? 45) * (Math.PI / 180);
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const rx = -fz, rz = fx;
  const way = fallWay(st.shape, tree, { x: tree.x - rx * 3 - fx * 2, z: tree.z - rz * 3 - fz * 2 });
  st.falls.set(cell, { tree, lift: st.stage.liftStructure(tree.id), t: 0, dx: way.dx, dz: way.dz, sx: -rx, sz: -rz, felled: false, taken: false, grow: -1 });
  return true;
}

/**
 * The trees she may fell now (the rules' `fellable`), nearest the fire first, each with the point over its crown
 * (world units) and its size. At most `max`. The interface asks this now and then, not each frame.
 */
export function fellableTrees(stage: LifeStage, max: number, fire: P2 | null): { cell: CellKey; x: number; y: number; z: number; foot: number; scale: number }[] {
  const st = states.get(stage);
  const e = st?.empire;
  if (!st || !st.shape || !e?.fellable) return [];
  const out: { cell: CellKey; x: number; y: number; z: number; foot: number; scale: number; d: number }[] = [];
  for (const c of e.fellable()) {
    if (st.falls.has(c)) continue;
    const t = treeAt(st.shape, c);
    if (!t) continue;
    out.push({ cell: c, x: t.x, y: t.y + treeHeight(t) + 0.08, z: t.z, foot: t.y, scale: treeHeight(t), d: fire ? Math.hypot(t.x - fire.x, t.z - fire.z) : 0 });
  }
  out.sort((a, b) => a.d - b.d || a.cell - b.cell);
  return out.slice(0, max).map(({ cell, x, y, z, foot, scale }) => ({ cell, x, y, z, foot, scale }));
}

/** A tree the axe is at (or just left): where it bites (world units), and seconds since it began. */
export interface Chop {
  cell: CellKey;
  x: number;
  y: number;
  z: number;
  /** The point over its crown, where the hover's axe stood (world units). */
  top: number;
  t: number;
}

/** The trees the axe is at now, for the interface to draw the axe on (each frame). */
export function choppingOn(stage: LifeStage): Chop[] {
  const st = states.get(stage);
  if (!st) return [];
  const out: Chop[] = [];
  for (const [cell, f] of st.falls) {
    if (f.t >= HIT + AXE_AFTER) continue;
    out.push({ cell, x: f.tree.x, y: f.tree.y + biteHeight(f.tree), z: f.tree.z, top: f.tree.y + treeHeight(f.tree) + 0.08, t: f.t });
  }
  return out;
}

/** The trees chopped, falling and felled here (tests, the pictures, the guide). */
export function fellingOn(stage: LifeStage): { falls: number; felled: number; chops: number; chips: number; thrown: number; bare: number; growing: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  let chops = 0, bare = 0, growing = 0;
  for (const f of st.falls.values()) {
    if (!f.felled) chops++;
    else if (f.taken && f.grow < 0) bare++;
    else if (f.taken) growing++;
  }
  return { falls: st.falls.size, felled: st.felled, chops, chips: st.chips.length, thrown: st.thrown, bare, growing };
}

export default defineSystem<State>({
  id: 'lights.work.fell',
  order: 46,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, shape: null, pool: new MeshPool(ctx.stage), falls: new Map(), chips: [], felled: 0, thrown: 0, seq: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next: { shape: ShapePlan; dressing: DressingPlan | null }) {
    st.shape = next.shape;
    // A rebuilt town bakes its trees afresh: each felled one is lifted again (or let go if it is gone).
    for (const [cell, f] of st.falls) {
      f.lift?.release();
      const tree = treeAt(next.shape, cell);
      if (!tree) {
        st.falls.delete(cell);
        continue;
      }
      f.tree = tree;
      f.lift = st.stage.liftStructure(tree.id);
      if (f.taken) f.lift?.setVisible(false);
    }
  },
  update(st, dt, _signals, ctx) {
    if (workSwitch.off) return;
    const empire = empireOf(ctx.stage) as FellEmpire | null;
    if (empire !== st.empire) attach(st, empire);
    st.pool.begin();
    if (empire) {
      drawFalls(st, dt);
      drawChips(st, dt);
    }
    st.pool.end();
  },
  dispose(st) {
    attach(st, null);
    st.pool.release();
    states.delete(st.stage);
  },
});
