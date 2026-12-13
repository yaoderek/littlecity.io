// Lend a hand, seen (Home 02b): a tree's hand tapped, a person of the town walks over and fells it in the
// town's view. Owner: Work.
//
// The rules say who goes and from where (`lend(key)`: the nearest free person by the walk, from a home's
// door or the fire); this draws them: out of the door with the axe on the shoulder, three strokes, the tree
// falling away from the houses, the log carried to the pile by the fire, and `lent(key)` as it is set down
// (the Block card flies to the count). Where a tree was felled by hand a stump stands, and a sapling grows
// on it until the rules say it is a tree again (every stump of the rules the taught woodcutter is not
// already drawing: ./apprentice.system.ts).
//
// The spars of the first night are carried by the landing's settlers (../landfall.system.ts); the ripe
// crops by the gatherers (../ripe.system.ts). Three trees felled by hand teach the woodcutter (the rules'
// `learn`), who then keeps the axe (./apprentice.system.ts).

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { compose, rotationX, scaling, translation } from '@/core/mat4';
import type { Empire, Lend } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { axeMesh } from '@/parts/lights/work';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { fxOf } from '../../fx/fx';
import { easeIn } from '../../motion/ease';
import { place } from '../../motion/pose';
import { empireOf, landingOf, type TownEmpire } from '../empire';
import { riseTo } from '../gold.system';
import { groundY, type P2, type Paths } from '../paths';
import { appView, MeshPool } from '../view';
import { PACE, Walker } from '../walker';
import { fallsOf, logSetDown } from './apprentice.system';
import { workSwitch } from './hooks';
import { pathsOf, syncPaths } from './paths';
import { stumpAt, stumpMesh, tipToward, treeAt, treeHeight, type TreeAt } from './trees';

/** What lending reads of the empire (a test's fake may leave it out: then nothing is lent). */
type LendEmpire = TownEmpire & Partial<Pick<Empire, 'lend' | 'lent' | 'unlend' | 'stumps'>>;

type Phase = 'out' | 'chop' | 'fall' | 'carry' | 'drop' | 'back';

interface Feller {
  key: string;
  cell: CellKey;
  tree: TreeAt | null;
  /** Where they came from and go back to (a door, or the fire). */
  home: P2 & { y: number };
  w: Walker;
  phase: Phase;
  t: number;
  /** Strokes struck (three fell it). */
  strokes: number;
}

interface Fall {
  tree: TreeAt;
  lift: InstanceHandle | null;
  /** Seconds since it began to fall, and the way it falls. */
  t: number;
  dx: number;
  dz: number;
  /** Taken up as a log: a stump, and a sapling growing on it. */
  taken: boolean;
  /** The most seconds of growing back seen (the sapling's size is how far it has come). */
  whole: number;
}

/** Seconds a stroke takes; strokes to fell; seconds the tree falls; seconds it lies before the log is shouldered. */
export const STROKE = 0.8;
export const STROKES = 3;
const FALL = 1.4, LIE = 1.2;
/** Seconds the log takes to set down. */
const DROP = 0.7;
/** Walking out and home: a little brisk. */
const BRISK = PACE * 1.35;
/** Give up a walk that never arrives (a town rebuilt under them): the hand is let go unpaid. */
const LOST = 60;
/** The sapling's size the moment the log is taken up. */
const SPROUT = 0.16;

interface State {
  stage: LifeStage;
  seed: number;
  empire: LendEmpire | null;
  shape: ShapePlan | null;
  paths: Paths;
  pool: MeshPool;
  fellers: Feller[];
  falls: Map<CellKey, Fall>;
  next: number;
  /** Trees felled and logs set down by lent hands (tests). */
  felled: number;
  carried: number;
}

const centre = (c: CellKey): { x: number; y: number; z: number } => ({ x: keyX(c) + 0.5, y: keyY(c) * CELL_H, z: keyZ(c) + 0.5 });

/** The log pile: beside the landing's fire on the far side from the sea (the woodcutter's pile, drawn by ./apprentice.system.ts). */
function pileAt(st: State, f: Feller): P2 & { y: number } {
  const lf = landingOf(st.stage);
  if (lf) {
    const dx = lf.fire.x - lf.cove.x, dz = lf.fire.z - lf.cove.z, l = Math.hypot(dx, dz) || 1;
    const x = lf.fire.x + 0.5 + (dx / l) * 1.3 + (dz / l) * 0.6, z = lf.fire.z + 0.5 + (dz / l) * 1.3 - (dx / l) * 0.6;
    return { x, z, y: groundY(st.shape, x, z) };
  }
  return { x: f.home.x + 0.7, z: f.home.z + 0.7, y: f.home.y };
}

/**
 * The way a tree falls: of eight ways round, the one whose length (three units) lies farthest from any
 * building, away from the feller when that ties. Unit (dx, dz).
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
    // Clear of houses first (a column's half-width and a little), then away from the feller.
    const sc = Math.min(clear, 1.4) * 10 + (dx * ax + dz * az) / al;
    if (sc > score) {
      score = sc;
      best = { dx, dz };
    }
  }
  return best;
}

function walkTo(st: State, f: Feller, to: P2): void {
  f.w.walk(st.paths.way({ x: f.w.x, z: f.w.z }, to));
}

/** Somebody sent for a tree: out of the door (or up from the fire), the axe on the shoulder. */
function send(st: State, l: Lend): boolean {
  const tree = st.shape ? treeAt(st.shape, l.key.startsWith('fell:') ? Number(l.key.slice(5)) : -1) : null;
  if (!tree) return false;
  const from = l.from;
  const home = { x: keyX(from) + 0.5, z: keyZ(from) + 0.5, y: groundY(st.shape, keyX(from) + 0.5, keyZ(from) + 0.5) };
  const w = new Walker(st.stage, st.seed + 7919 * (st.next++ + 1), 0);
  w.at(home, Math.atan2(tree.x - home.x, tree.z - home.z));
  w.pace = BRISK;
  const f: Feller = { key: l.key, cell: tree.cell, tree, home, w, phase: 'out', t: 0, strokes: 0 };
  // Beside the trunk on the camera's side (the crown hides anyone behind it), turned an eighth of a circle
  // toward where they come from so the strokes are seen side-on.
  const yaw = (appView()?.getCamera?.()?.yaw ?? 45) * (Math.PI / 180);
  const toHome = Math.atan2(home.x - tree.x, home.z - tree.z);
  const turn = Math.sin(toHome - yaw) >= 0 ? Math.PI / 4 : -Math.PI / 4;
  walkTo(st, f, { x: tree.x + Math.sin(yaw + turn) * 0.5, z: tree.z + Math.cos(yaw + turn) * 0.5 });
  st.fellers.push(f);
  return true;
}

function goHome(st: State, f: Feller): void {
  f.w.load = null;
  f.w.still = 'stand';
  f.w.pace = BRISK;
  f.phase = 'back';
  f.t = 0;
  walkTo(st, f, f.home);
}

/** Lets a hand go unpaid (the tree is gone, the walk never got there): home again. */
function giveUp(st: State, f: Feller): void {
  st.empire?.unlend?.(f.key);
  goHome(st, f);
}

function step(st: State, f: Feller, dt: number): void {
  f.t += dt;
  const tree = f.tree;
  switch (f.phase) {
    case 'out':
      if (!tree) return giveUp(st, f);
      if (f.w.arrived) {
        f.phase = 'chop';
        f.t = 0;
        f.w.still = 'hammer';
        f.w.face(tree.x, tree.z);
      } else if (f.t > LOST) giveUp(st, f);
      break;
    case 'chop': {
      if (!tree) return giveUp(st, f);
      // A stroke lands at the bottom of each swing: chips fly.
      const struck = Math.floor(f.t / STROKE + 0.25);
      if (struck > f.strokes) {
        f.strokes = struck;
        const fx = Math.sin(f.w.heading), fz = Math.cos(f.w.heading);
        const p = { x: tree.x - fx * 0.12, y: tree.y + 0.14, z: tree.z - fz * 0.12 };
        fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.4, (t, m) => place(p.x, p.y + t * 0.12, p.z, 0, 0.25 + t * 0.35, 0.25 + t * 0.35, 0.25 + t * 0.35, m));
      }
      if (f.t < STROKES * STROKE + 0.2) break;
      // Down it comes, away from the houses.
      const way = fallWay(st.shape, tree, { x: f.w.x, z: f.w.z });
      const old = st.falls.get(tree.cell);
      old?.lift?.release();
      st.falls.set(tree.cell, { tree, lift: st.stage.liftStructure(tree.id), t: 0, dx: way.dx, dz: way.dz, taken: false, whole: 0 });
      st.felled++;
      f.phase = 'fall';
      f.t = 0;
      f.w.still = 'stand';
      break;
    }
    case 'fall': {
      if (f.t < FALL + LIE) break;
      const fl = st.falls.get(f.cell);
      if (fl && !fl.taken && tree) {
        fl.taken = true;
        fl.lift?.setVisible(false);
        fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.5, (t, m) => place(tree.x + fl.dx * 0.6, tree.y + 0.08 + t * 0.15, tree.z + fl.dz * 0.6, 0, 0.5 + t * 0.6, 0.5 + t * 0.6, 0.5 + t * 0.6, m));
      }
      f.phase = 'carry';
      f.t = 0;
      f.w.load = 'plank';
      f.w.pace = PACE;
      const pile = pileAt(st, f);
      walkTo(st, f, { x: pile.x - 0.45, z: pile.z });
      break;
    }
    case 'carry':
      if (f.w.arrived) {
        f.phase = 'drop';
        f.t = 0;
        f.w.still = 'tend';
        const pile = pileAt(st, f);
        f.w.face(pile.x, pile.z);
      } else if (f.t > LOST) giveUp(st, f);
      break;
    case 'drop':
      if (f.t > DROP) {
        const pile = pileAt(st, f);
        // Set down: the rules pay (a Block), and its card flies up to the count.
        const paid = st.empire?.lent?.(f.key) ?? null;
        logSetDown(st.stage);
        st.carried++;
        fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.45, (t, m) => place(pile.x, pile.y + 0.05 + t * 0.12, pile.z, 0, 0.35 + t * 0.5, 0.35 + t * 0.5, 0.35 + t * 0.5, m));
        if (paid && paid.blocks > 0) riseTo(st.stage, pile.x, pile.y + 0.5, pile.z, Math.min(4, paid.blocks), { card: 'blocks', up: 1.1 });
        goHome(st, f);
      }
      break;
    case 'back':
      if (f.w.arrived || f.t > LOST) {
        f.w.release();
        st.fellers = st.fellers.filter((q) => q !== f);
      }
      break;
  }
}

/** The axe: swung while they chop, on the shoulder walking out and home. */
function drawAxe(st: State, f: Feller): void {
  const w = f.w;
  if (!w.shown || f.phase === 'carry' || f.phase === 'drop') return;
  const fx = Math.sin(w.heading), fz = Math.cos(w.heading);
  let m;
  if (f.phase === 'chop') {
    // Up behind the head, then through to the trunk: one stroke each STROKE seconds.
    const u = (f.t % STROKE) / STROKE;
    const swing = u < 0.6 ? -1.5 + u * 0.5 : -1.2 + ((u - 0.6) / 0.4) * 2.1;
    m = compose(place(w.x + fx * 0.08 - fz * 0.09, w.y + 0.3, w.z + fz * 0.08 + fx * 0.09, w.heading), rotationX(swing));
  } else m = compose(place(w.x - fx * 0.02, w.y + 0.36, w.z - fz * 0.02, w.heading), rotationX(-2.3));
  st.pool.draw('axe', axeMesh, m);
}

/**
 * The trees felled by hand: falling, lying, taken up (a stump with a sapling on it growing back as the rules
 * count it). A stump of the rules nobody here felled (a save, a scene) is drawn so too.
 */
function drawFalls(st: State, dt: number): void {
  const stumps = st.empire?.stumps?.() ?? [];
  const left = new Map(stumps.map((s) => [s.at, s.back] as const));
  const theirs = fallsOf(st.stage);
  if (st.shape)
    for (const s of stumps) {
      if (st.falls.has(s.at) || theirs?.has(s.at)) continue;
      const tree = treeAt(st.shape, s.at);
      if (!tree) continue;
      const lift = st.stage.liftStructure(tree.id);
      lift?.setVisible(false);
      st.falls.set(s.at, { tree, lift, t: FALL, dx: 1, dz: 0, taken: true, whole: 0 });
    }
  // A tree whose log is still being carried: the rules learn of its stump only as the log is set down.
  const busy = new Set(st.fellers.filter((f) => f.phase !== 'back').map((f) => f.cell));
  for (const [cell, f] of st.falls) {
    f.t += dt;
    const back = left.get(cell);
    // Grown back (or the woodcutter is drawing it now): the tree as it was.
    if (f.taken && !busy.has(cell) && (back === undefined || theirs?.has(cell))) {
      f.lift?.release();
      st.falls.delete(cell);
      continue;
    }
    const foot: [number, number, number] = [f.tree.x, f.tree.y, f.tree.z];
    if (!f.taken) f.lift?.setMatrix(tipToward(foot, f.dx, f.dz, easeIn(Math.min(1, f.t / FALL)) * Math.PI * 0.47));
    else {
      // The sapling once the rules count its growing back (a bare stump while the log is still carried).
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

function attach(st: State, e: LendEmpire | null): void {
  for (const f of st.fellers) f.w.release();
  st.fellers = [];
  for (const f of st.falls.values()) f.lift?.release();
  st.falls.clear();
  st.empire = e;
}

const states = new WeakMap<LifeStage, State>();

/**
 * A tree's hand tapped (the interface's hand layer, src/ui/lights/spar-hand.ts): the rules lend the nearest
 * free person, and they set out. False when nobody can go (the hand stays).
 */
export function lendTree(stage: LifeStage, key: string): boolean {
  const st = states.get(stage);
  const e = st?.empire;
  if (!st || !e?.lend || !key.startsWith('fell:')) return false;
  const l = e.lend(key);
  if (!l) return false;
  if (send(st, l)) return true;
  e.unlend?.(key);
  return false;
}

/**
 * The trees the rules offer now (their hands), nearest the fire first, each with the point over its crown
 * where its hand sits (world units). At most `max`. The interface asks this now and then, not each frame.
 */
export function treeHands(stage: LifeStage, max: number, fire: P2 | null): { key: string; x: number; y: number; z: number }[] {
  const st = states.get(stage);
  const e = st?.empire as (LendEmpire & Partial<Pick<Empire, 'hands'>>) | null | undefined;
  if (!st || !st.shape || !e?.hands) return [];
  const working = new Set(st.fellers.map((f) => f.key));
  const out: { key: string; x: number; y: number; z: number; d: number }[] = [];
  const all = e.hands();
  // A crop's bubble wins its place: no tree's hand right beside one (the two would sit on each other).
  const ripe = all.filter((h) => h.kind === 'ripe').map((h) => centre(h.at));
  for (const h of all) {
    if (h.kind !== 'fell' || working.has(h.key) || st.falls.has(h.at)) continue;
    const t = treeAt(st.shape, h.at);
    if (!t || ripe.some((c) => Math.hypot(c.x - t.x, c.z - t.z) < 1.2)) continue;
    out.push({ key: h.key, x: t.x, y: t.y + treeHeight(t) + 0.08, z: t.z, d: fire ? Math.hypot(t.x - fire.x, t.z - fire.z) : 0 });
  }
  out.sort((a, b) => a.d - b.d || (a.key < b.key ? -1 : 1));
  return out.slice(0, max).map(({ key, x, y, z }) => ({ key, x, y, z }));
}

/** The hands lent and being worked (tests, the pictures). */
export function lendingOn(stage: LifeStage): { fellers: { key: string; phase: Phase; strokes: number; x: number; z: number }[]; falls: number; felled: number; carried: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  return { fellers: st.fellers.map((f) => ({ key: f.key, phase: f.phase, strokes: f.strokes, x: f.w.x, z: f.w.z })), falls: st.falls.size, felled: st.felled, carried: st.carried };
}

export default defineSystem<State>({
  id: 'lights.work.lend',
  order: 46,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, empire: null, shape: null, paths: pathsOf(ctx.stage), pool: new MeshPool(ctx.stage), fellers: [], falls: new Map(), next: 0, felled: 0, carried: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next: { shape: ShapePlan; dressing: DressingPlan | null }) {
    st.shape = next.shape;
    syncPaths(st.stage, next.shape, next.dressing);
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
    for (const f of st.fellers) if (f.phase === 'out' || f.phase === 'chop') f.tree = treeAt(next.shape, f.cell);
  },
  update(st, dt, _signals, ctx) {
    if (workSwitch.off) return;
    const empire = empireOf(ctx.stage) as LendEmpire | null;
    if (empire !== st.empire) attach(st, empire);
    if (!empire) {
      if (st.pool.live > 0) {
        st.pool.begin();
        st.pool.end();
      }
      return;
    }
    for (const f of [...st.fellers]) {
      step(st, f, dt);
      // Home and let go: their walker is gone.
      if (st.fellers.includes(f)) f.w.update(dt);
    }
    st.pool.begin();
    drawFalls(st, dt);
    for (const f of st.fellers) drawAxe(st, f);
    st.pool.end();
  },
  dispose(st) {
    attach(st, null);
    st.pool.release();
    states.delete(st.stage);
  },
});
