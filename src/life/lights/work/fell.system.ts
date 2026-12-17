// Felling, seen (Platform 29: felling made direct; it was Home 02b's lent hand). Owner: Work.
//
// A right-click on a tree she may fell (src/ui/lights/spar-hand.ts `fellAt`) asks the rules (`fell(cell)`): the tree
// comes down where she clicked, at once, away from the houses; its Block's card rises from it to the count; it lies a
// moment, then is gone in a puff of dust, and a stump stands there with a sapling growing on it until the rules say it
// is a tree again (`stumps()`). Nobody walks out to it and nothing is carried. A stump of the rules nobody felled here
// (a save, a scene) is drawn so too.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import { compose, scaling, translation } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { fxOf } from '../../fx/fx';
import { easeIn } from '../../motion/ease';
import { place } from '../../motion/pose';
import { empireOf, type TownEmpire } from '../empire';
import { riseTo } from '../gold.system';
import type { P2 } from '../paths';
import { appView, MeshPool } from '../view';
import { workSwitch } from './hooks';
import { stumpAt, stumpMesh, tipToward, treeAt, treeHeight, type TreeAt } from './trees';

/** What felling reads of the empire (a test's fake may leave it out: then nothing is felled). */
type FellEmpire = TownEmpire & Partial<Pick<Empire, 'fell' | 'fellable' | 'stumps'>>;

interface Fall {
  tree: TreeAt;
  lift: InstanceHandle | null;
  /** Seconds since it began to fall, and the way it falls. */
  t: number;
  dx: number;
  dz: number;
  /** Gone from where it lay: a stump, and a sapling growing on it. */
  taken: boolean;
  /** The most seconds of growing back seen (the sapling's size is how far it has come). */
  whole: number;
}

/** Seconds the tree takes to fall, and lies before it is gone. */
export const FALL = 1.4;
const LIE = 1.2;
/** The sapling's size the moment the tree is gone. */
const SPROUT = 0.16;

interface State {
  stage: LifeStage;
  empire: FellEmpire | null;
  shape: ShapePlan | null;
  pool: MeshPool;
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

/** The trees falling, lying, and felled (a stump with a sapling growing back as the rules count it). */
function drawFalls(st: State, dt: number): void {
  const stumps = st.empire?.stumps?.() ?? [];
  const left = new Map(stumps.map((s) => [s.at, s.back] as const));
  if (st.shape)
    for (const s of stumps) {
      if (st.falls.has(s.at)) continue;
      const tree = treeAt(st.shape, s.at);
      if (!tree) continue;
      const lift = st.stage.liftStructure(tree.id);
      lift?.setVisible(false);
      st.falls.set(s.at, { tree, lift, t: FALL + LIE, dx: 1, dz: 0, taken: true, whole: 0 });
    }
  for (const [cell, f] of st.falls) {
    f.t += dt;
    const back = left.get(cell);
    // Grown back: the tree as it was.
    if (back === undefined && (f.taken || f.t > FALL + LIE)) {
      f.lift?.release();
      st.falls.delete(cell);
      continue;
    }
    const foot: [number, number, number] = [f.tree.x, f.tree.y, f.tree.z];
    if (!f.taken && f.t >= FALL + LIE) {
      // It lay its moment: gone in a puff, the stump left.
      f.taken = true;
      f.lift?.setVisible(false);
      fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.5, (t, m) => place(f.tree.x + f.dx * 0.6, f.tree.y + 0.08 + t * 0.15, f.tree.z + f.dz * 0.6, 0, 0.5 + t * 0.6, 0.5 + t * 0.6, 0.5 + t * 0.6, m));
    }
    if (!f.taken) f.lift?.setMatrix(tipToward(foot, f.dx, f.dz, easeIn(Math.min(1, f.t / FALL)) * Math.PI * 0.47));
    else {
      if (back !== undefined) {
        f.whole = Math.max(f.whole, back);
        const k = SPROUT + (1 - SPROUT) * (1 - back / Math.max(1, f.whole));
        f.lift?.setVisible(true);
        f.lift?.setMatrix(compose(translation(foot[0], foot[1], foot[2]), scaling(k), translation(-foot[0], -foot[1], -foot[2])));
      }
      st.pool.draw('stump', stumpMesh, stumpAt(f.tree));
    }
  }
}

function attach(st: State, e: FellEmpire | null): void {
  for (const f of st.falls.values()) f.lift?.release();
  st.falls.clear();
  st.empire = e;
}

const states = new WeakMap<LifeStage, State>();

/**
 * A tree right-clicked (the interface, src/ui/lights/spar-hand.ts): the rules fell it and its Block comes; it falls
 * here, away from the houses. False when it is not one she may fell (the click erases as before).
 */
export function fellTree(stage: LifeStage, cell: CellKey): boolean {
  const st = states.get(stage);
  const e = st?.empire;
  if (!st || !e?.fell || !st.shape) return false;
  const tree = treeAt(st.shape, cell);
  if (!tree || st.falls.has(cell)) return false;
  const paid = e.fell(cell);
  if (!paid) return false;
  // Down it comes, away from the houses and from the camera (so it is seen falling, not hidden by its crown).
  const yaw = (appView()?.getCamera?.()?.yaw ?? 45) * (Math.PI / 180);
  const way = fallWay(st.shape, tree, { x: tree.x - Math.sin(yaw) * 4, z: tree.z - Math.cos(yaw) * 4 });
  st.falls.set(cell, { tree, lift: st.stage.liftStructure(tree.id), t: 0, dx: way.dx, dz: way.dz, taken: false, whole: 0 });
  st.felled++;
  fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.4, (t, m) => place(tree.x, tree.y + 0.14 + t * 0.12, tree.z, 0, 0.25 + t * 0.35, 0.25 + t * 0.35, 0.25 + t * 0.35, m));
  if (paid.blocks > 0) riseTo(st.stage, tree.x, tree.y + treeHeight(tree), tree.z, Math.min(4, paid.blocks), { card: 'blocks', up: 1.1 });
  return true;
}

/**
 * The trees she may fell now (the rules' `fellable`), nearest the fire first, each with the point over its crown
 * (world units). At most `max`. The interface asks this now and then, not each frame.
 */
export function fellableTrees(stage: LifeStage, max: number, fire: P2 | null): { cell: CellKey; x: number; y: number; z: number }[] {
  const st = states.get(stage);
  const e = st?.empire;
  if (!st || !st.shape || !e?.fellable) return [];
  const out: { cell: CellKey; x: number; y: number; z: number; d: number }[] = [];
  for (const c of e.fellable()) {
    if (st.falls.has(c)) continue;
    const t = treeAt(st.shape, c);
    if (!t) continue;
    out.push({ cell: c, x: t.x, y: t.y + treeHeight(t) + 0.08, z: t.z, d: fire ? Math.hypot(t.x - fire.x, t.z - fire.z) : 0 });
  }
  out.sort((a, b) => a.d - b.d || a.cell - b.cell);
  return out.slice(0, max).map(({ cell, x, y, z }) => ({ cell, x, y, z }));
}

/** The trees falling and felled here (tests, the pictures, the guide). */
export function fellingOn(stage: LifeStage): { falls: number; felled: number } | null {
  const st = states.get(stage);
  return st ? { falls: st.falls.size, felled: st.felled } : null;
}

export default defineSystem<State>({
  id: 'lights.work.fell',
  order: 46,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, shape: null, pool: new MeshPool(ctx.stage), falls: new Map(), felled: 0 };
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
    if (empire) drawFalls(st, dt);
    st.pool.end();
  },
  dispose(st) {
    attach(st, null);
    st.pool.release();
    states.delete(st.stage);
  },
});
