// Felling, seen (Platform 29: felling made direct; Home 17: chopped with the axe, no stumps). Owner: Work.
//
// A left-click on a tree she may fell, nothing in hand (or Auto), starts a chop (`chopTree`, asked by
// src/ui/lights/fell.ts): the axe (drawn by the interface by the trunk, reading `choppingOn`, its chips thrown at each
// bite, `bitesBetween`) swings into the trunk BLOWS times; at the last the rules fell it (`fell(cell)`), its Block's
// card rises from its crown to the count, and it tips over away from the houses. It lies a moment, then is gone in a puff of dust
// and the ground is bare: no stump, no sapling (Derek, 2026-12-18: "Remove tree stumps from the game, no reason for
// them to be left behind"). The rules still count it back (`stumps()`); when they say it is a tree again it grows up
// out of the bare ground over a couple of seconds. A tree the rules hold felled that nobody felled here (a save, a
// scene) is simply not there. Nobody walks out to it and nothing is carried.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import { compose, scaling, translation } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { fxOf } from '../../fx/fx';
import { clamp01, easeIn, easeOut } from '../../motion/ease';
import { place } from '../../motion/pose';
import { empireOf, type TownEmpire } from '../empire';
import { riseTo } from '../gold.system';
import type { P2 } from '../paths';
import { workSwitch } from './hooks';
import { soonAt, soundAt } from '../sound/hooks';
import { NOTCH_Y, tipToward, treeAt, treeHeight, type TreeAt } from './trees';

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
  /** The rules have felled it (its Block paid). */
  felled: boolean;
  /** Gone from where it lay: bare ground. */
  taken: boolean;
  /** Seconds into growing back once the rules say it is a tree again (-1: not yet). */
  grow: number;
}

interface State {
  stage: LifeStage;
  empire: FellEmpire | null;
  shape: ShapePlan | null;
  falls: Map<CellKey, Fall>;
  /** Trees felled here (tests, the guide). */
  felled: number;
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

const hide = (f: Fall): void => {
  f.taken = true;
  f.lift?.setVisible(false);
};

/** The trees chopped, falling, lying, gone, and growing back. */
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
      const f: Fall = { tree, lift: st.stage.liftStructure(tree.id), t: HIT + FALL + LIE, dx: 1, dz: 0, felled: true, taken: true, grow: -1 };
      hide(f);
      st.falls.set(s.at, f);
    }
  for (const [cell, f] of st.falls) {
    if (bitesBetween(f.t, f.t + dt)) soundAt(st.stage, 'chop', f.tree);
    f.t += dt;
    const foot: [number, number, number] = [f.tree.x, f.tree.y, f.tree.z];
    if (!f.felled) {
      // The axe at work; at its last bite the rules fell it (or it stands, if they say no now).
      if (f.t < HIT) continue;
      const paid = st.empire?.fell?.(cell);
      if (!paid) {
        f.lift?.release();
        st.falls.delete(cell);
        continue;
      }
      f.felled = true;
      st.felled++;
      soundAt(st.stage, 'tree', f.tree);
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
  st.empire = e;
}

const states = new WeakMap<LifeStage, State>();

/** The view's level ways at a tree (unit): the screen's left of it (the axe's side), and toward the camera. */
export interface ChopView {
  left: P2;
  near: P2;
}

/**
 * (Home 17) A tree left-clicked with nothing in hand (src/ui/lights/fell.ts): the axe starts on it; at its last blow
 * the rules fell it and its Block comes, and it falls away from the houses, and from the axe and the camera when the
 * houses leave it the choice (so it is seen falling, not hidden by its crown). False when it is not one she may fell
 * now (the click goes on as before).
 */
export function chopTree(stage: LifeStage, cell: CellKey, view?: ChopView): boolean {
  const st = states.get(stage);
  const e = st?.empire;
  if (!st || !e?.fell || !st.shape || workSwitch.off) return false;
  const tree = treeAt(st.shape, cell);
  if (!tree || st.falls.has(cell)) return false;
  if (e.fellable && !e.fellable().includes(cell)) return false;
  const l = view?.left ?? { x: -1, z: 0 }, n = view?.near ?? { x: 0, z: 1 };
  const way = fallWay(st.shape, tree, { x: tree.x + l.x * 3 + n.x * 2, z: tree.z + l.z * 3 + n.z * 2 });
  soonAt(stage, 'work');
  st.falls.set(cell, { tree, lift: st.stage.liftStructure(tree.id), t: 0, dx: way.dx, dz: way.dz, felled: false, taken: false, grow: -1 });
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
  /** The foot of its trunk, and the point over its crown where the hover's axe stood (world units). */
  foot: number;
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
    out.push({ cell, x: f.tree.x, y: f.tree.y + biteHeight(f.tree), z: f.tree.z, foot: f.tree.y, top: f.tree.y + treeHeight(f.tree) + 0.08, t: f.t });
  }
  return out;
}

/** The trees chopped, falling and felled here (tests, the pictures, the guide). */
export function fellingOn(stage: LifeStage): { falls: number; felled: number; chops: number; bare: number; growing: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  let chops = 0, bare = 0, growing = 0;
  for (const f of st.falls.values()) {
    if (!f.felled) chops++;
    else if (f.taken && f.grow < 0) bare++;
    else if (f.taken) growing++;
  }
  return { falls: st.falls.size, felled: st.felled, chops, bare, growing };
}

export default defineSystem<State>({
  id: 'lights.work.fell',
  order: 46,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, shape: null, falls: new Map(), felled: 0 };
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
    if (empire) drawFalls(st, dt);
  },
  dispose(st) {
    attach(st, null);
    states.delete(st.stage);
  },
});
