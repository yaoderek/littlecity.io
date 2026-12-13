// Show them once (discovery round A, proposal 11), as it is seen. Owner: Work.
//
// A job done well by hand teaches the settler who stood watching (the rules' `taught { trade, home }`);
// she keeps the trade, and from then on somebody is always at it:
//
//   woodcutter  out of her door in time to be at the nearest standing tree to her home, chopping, when
//               the rules' next tree comes down (every 120 s: the `blocks` event with why `woodcutter`).
//               As it does, a puff of leaves at the tree and the Blocks card flies from it to the count;
//               she shoulders the timber, carries it to the log pile by the landing's fire (it grows to
//               six), and walks home
//   rock fisher out to the landing's rocks (beside the settler who fishes there), fishing; every forty
//               seconds she carries her catch up to the stall it feeds, and back
//   gatherer    when a bubble ripens within 12 columns of her home she walks over with her basket and
//               stands by it; the rules gather it themselves once it is plump (it pops, ripe.system.ts; it
//               is paid quietly, `earned` why 'auto', no coin: Home 10b), and she carries the basket home
//
// Already-taught settlers (a game reloaded) are read from `apprentices()` at the start. Each is one
// walker (./walker.ts), seen going out at her door and back in at it; nothing appears in the open.

import { CELL_H, key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Trade } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { axeMesh, logPileMesh } from '@/parts/lights/work';
import { stumpAt, stumpMesh, tipToward, treeAt, type TreeAt } from './trees';
import { compose, rotationX, scaling, translation } from '@/core/mat4';
import type { InstanceHandle } from '@/life/api';
import { easeIn } from '../../motion/ease';
import { onTwos } from '../../motion/twos';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { fxOf } from '../../fx/fx';
import { place } from '../../motion/pose';
import type { Load } from '../../people/errand';
import { empireOf, landingOf, type TownEmpire } from '../empire';
import { riseTo } from '../gold.system';
import { groundY, type P2, type Paths } from '../paths';
import { pathsOf, syncPaths } from './paths';
import { GROWN } from '../ripe.system';
import { MeshPool, rough } from '../view';
import { PACE, Walker } from '../walker';
import { bubbleNear, FISHING, fisherStall, nearestTree, setOffAfter } from './apprentice';
import { reads } from './reads';
import { workSwitch } from './hooks';

type Phase = 'in' | 'out' | 'chop' | 'fell' | 'carry' | 'drop' | 'back' | 'fish' | 'sell' | 'pick';

interface Hand {
  trade: Trade;
  home: CellKey;
  w: Walker;
  phase: Phase;
  /** Seconds in this phase. */
  t: number;
  /** Seconds since her last tree came down (woodcutter). */
  since: number;
  /** Where she is going or working: a tree, a stall, a bubble's grower. */
  target: CellKey | null;
  /** The bubble she is going to pick (gatherer). */
  key: string | null;
}

interface Fall {
  tree: TreeAt;
  lift: InstanceHandle | null;
  /** Seconds since it began to fall; the way it falls (away from her). */
  t: number;
  dx: number;
  dz: number;
  /** Taken up as timber (hidden: a stump and, later, a sapling). */
  taken: boolean;
}

/** Seconds the tree takes to fall; seconds it lies before she shoulders the timber. */
const FALL = 1.4, LIE = 2.2;
/** Seconds of play a felled tree takes to grow back (the rules': six minutes), the stump bare for the first. */
const REGROW = 360, BARE = 60;

interface State {
  stage: LifeStage;
  seed: number;
  empire: TownEmpire | null;
  offs: (() => void)[];
  shape: ShapePlan | null;
  paths: Paths;
  hands: Hand[];
  logs: number;
  /** Trees the woodcutter felled: falling, lying, a stump, a sapling growing back. */
  falls: Map<CellKey, Fall>;
  pool: MeshPool;
  again: number;
  /** Trees felled and timbers carried (tests). */
  felled: number;
  carried: number;
  picked: number;
  sold: number;
}

const M = new Array<number>(16).fill(0);
const centre = (c: CellKey): { x: number; y: number; z: number } => ({ x: keyX(c) + 0.5, y: keyY(c) * CELL_H, z: keyZ(c) + 0.5 });

/** Where the log pile stands: beside the landing's fire, on the far side from the sea; else by the woodcutter's door. */
function pileAt(st: State, h: Hand | null): P2 & { y: number } {
  const lf = landingOf(st.stage);
  if (lf) {
    const dx = lf.fire.x - lf.cove.x, dz = lf.fire.z - lf.cove.z, l = Math.hypot(dx, dz) || 1;
    const x = lf.fire.x + 0.5 + (dx / l) * 1.3 + (dz / l) * 0.6, z = lf.fire.z + 0.5 + (dz / l) * 1.3 - (dx / l) * 0.6;
    return { x, z, y: groundY(st.shape, x, z) };
  }
  const c = centre(h?.home ?? 0);
  return { x: c.x + 0.7, z: c.z + 0.7, y: c.y };
}

/** Where the rock fisher stands: beside the landing's own fisher, along the rocks. */
function rockSpot(st: State): (P2 & { y: number; heading: number }) | null {
  const r = landingOf(st.stage)?.rock;
  if (!r) return null;
  const x = r.x + 0.5 + Math.cos(r.heading) * 0.75, z = r.z + 0.5 - Math.sin(r.heading) * 0.75;
  return { x, z, y: groundY(st.shape, x, z), heading: r.heading };
}

function walkTo(st: State, h: Hand, to: P2): void {
  h.w.walk(st.paths.way({ x: h.w.x, z: h.w.z }, to));
}

/** She comes out of her door (shown from now on) and sets off. */
function goOut(st: State, h: Hand, to: P2, phase: Phase): void {
  if (!h.w.shown) h.w.at(centre(h.home), 0);
  h.phase = phase;
  h.t = 0;
  walkTo(st, h, to);
}

function goHome(st: State, h: Hand, load: Load | null): void {
  h.w.load = load;
  h.w.still = 'stand';
  h.phase = 'back';
  h.t = 0;
  walkTo(st, h, centre(h.home));
}

/** Somebody taught: she keeps the trade (one of each). */
function teach(st: State, trade: Trade, home: CellKey): void {
  if (st.hands.some((h) => h.trade === trade)) return;
  const w = new Walker(st.stage, st.seed + 6151 * (st.hands.length + 1), 0);
  // The woodcutter's first tree comes a round after she is taught (the rules' clock starts then).
  st.hands.push({ trade, home, w, phase: 'in', t: 0, since: 0, target: null, key: null });
}

/** A tree came down for the woodcutter (`blocks`, why `woodcutter`): the card flies; she carries the timber. */
function felled(st: State, at: CellKey | null, n: number): void {
  st.felled++;
  const h = st.hands.find((q) => q.trade === 'woodcutter');
  const p = at !== null ? centre(at) : h?.w.shown ? { x: h.w.x, y: h.w.y, z: h.w.z } : null;
  if (p) {
    if (!rough()) fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.6, (t, m) => place(p.x, p.y + 0.3 + t * 0.5, p.z, 0, 0.5 + t * 0.8, 0.5 + t * 0.8, 0.5 + t * 0.8, m));
    riseTo(st.stage, p.x, p.y + 0.9, p.z, Math.max(1, Math.min(4, n)), { card: 'blocks', up: 1.2 });
  }
  if (!h) return;
  h.since = 0;
  // The tree comes down, away from her (a woodcutter-felled tree is drawn here; the hand's are the jobs').
  const tree = at !== null && st.shape ? treeAt(st.shape, at) : null;
  if (tree && !st.falls.has(tree.cell)) {
    const dx = h?.w.shown ? tree.x - h.w.x : 1, dz = h?.w.shown ? tree.z - h.w.z : 0;
    const l = Math.hypot(dx, dz) || 1;
    st.falls.set(tree.cell, { tree, lift: st.stage.liftStructure(tree.id), t: 0, dx: dx / l, dz: dz / l, taken: false });
  }
  if (h.phase === 'chop' || h.phase === 'out') {
    // She waits for it to lie, then shoulders the timber (the tree is taken up as she does).
    h.phase = 'fell';
    h.t = 0;
    h.w.still = 'stand';
    h.target = tree?.cell ?? h.target;
  }
}

function stepWoodcutter(st: State, h: Hand, dt: number, stumps: readonly CellKey[]): void {
  h.since += dt;
  switch (h.phase) {
    case 'in': {
      const tree = st.shape ? nearestTree(st.shape, h.home, stumps) : null;
      if (tree === null) break;
      const walk = Math.hypot(keyX(tree) - keyX(h.home), keyZ(tree) - keyZ(h.home)) * 1.3 / PACE;
      if (h.since < setOffAfter(walk)) break;
      h.target = tree;
      const c = centre(tree);
      const a = Math.atan2(c.x - (keyX(h.home) + 0.5), c.z - (keyZ(h.home) + 0.5));
      goOut(st, h, { x: c.x - Math.sin(a) * 0.55, z: c.z - Math.cos(a) * 0.55 }, 'out');
      break;
    }
    case 'out':
      if (h.w.arrived) {
        h.phase = 'chop';
        h.t = 0;
        h.w.still = 'hammer';
        if (h.target !== null) h.w.face(centre(h.target).x, centre(h.target).z);
      }
      break;
    case 'chop':
      // The tree never came down (the rules chose another moment): home, to try again next round.
      if (h.t > 60) goHome(st, h, null);
      break;
    case 'fell': {
      if (h.t < FALL + LIE) break;
      const f = h.target !== null ? st.falls.get(h.target) : undefined;
      if (f && !f.taken) {
        f.taken = true;
        f.lift?.setVisible(false);
        fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.5, (t, m) => place(f.tree.x + f.dx * 0.6, f.tree.y + 0.08 + t * 0.15, f.tree.z + f.dz * 0.6, 0, 0.5 + t * 0.6, 0.5 + t * 0.6, 0.5 + t * 0.6, m));
      }
      h.phase = 'carry';
      h.t = 0;
      h.w.load = 'plank';
      const pile = pileAt(st, h);
      walkTo(st, h, { x: pile.x - 0.45, z: pile.z });
      break;
    }
    case 'carry':
      if (h.w.arrived) {
        h.phase = 'drop';
        h.t = 0;
        h.w.still = 'tend';
        const pile = pileAt(st, h);
        h.w.face(pile.x, pile.z);
      }
      break;
    case 'drop':
      if (h.t > 0.8) {
        st.logs = Math.min(6, st.logs + 1);
        st.carried++;
        const pile = pileAt(st, h);
        fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.45, (t, m) => place(pile.x, pile.y + 0.05 + t * 0.12, pile.z, 0, 0.35 + t * 0.5, 0.35 + t * 0.5, 0.35 + t * 0.5, m));
        goHome(st, h, null);
      }
      break;
    case 'back':
      if (h.w.arrived) {
        h.phase = 'in';
        h.w.hide();
      }
      break;
    default:
      break;
  }
}

function stepFisher(st: State, h: Hand): void {
  const e = reads(st.empire!);
  const rock = rockSpot(st);
  switch (h.phase) {
    case 'in':
      if (rock) goOut(st, h, rock, 'out');
      break;
    case 'out':
    case 'back':
      if (!h.w.arrived) break;
      if (!rock) {
        h.phase = 'in';
        h.w.hide();
        break;
      }
      h.phase = 'fish';
      h.t = 0;
      h.w.load = null;
      h.w.still = 'fish';
      h.w.heading = rock.heading;
      break;
    case 'fish': {
      if (h.t < FISHING || !rock) break;
      const to = fisherStall(e.producers(), e.links?.() ?? [], key(Math.floor(rock.x), 1, Math.floor(rock.z)));
      if (to === null) {
        h.t = 0;
        break;
      }
      h.target = to;
      h.phase = 'carry';
      h.t = 0;
      h.w.still = 'stand';
      h.w.load = 'fishes';
      walkTo(st, h, centre(to));
      break;
    }
    case 'carry':
      if (h.w.arrived) {
        h.phase = 'sell';
        h.t = 0;
        h.w.still = 'tend';
      }
      break;
    case 'sell':
      if (h.t > 1.5) {
        st.sold++;
        h.w.load = null;
        h.w.still = 'stand';
        h.phase = 'back';
        h.t = 0;
        if (rock) walkTo(st, h, rock);
      }
      break;
    default:
      break;
  }
}

function stepGatherer(st: State, h: Hand): void {
  const e = st.empire!;
  const here = (): boolean => e.ripe().some((r) => r.key === h.key);
  switch (h.phase) {
    case 'in': {
      if (st.again > 0) break;
      const r = bubbleNear(e.ripe(), h.home);
      if (!r) break;
      h.key = r.key;
      h.target = r.at;
      const c = centre(r.at);
      goOut(st, h, { x: c.x + 0.45, z: c.z + 0.45 }, 'out');
      h.w.load = GROWN[r.kind]?.tool ?? 'basket';
      break;
    }
    case 'out':
      // Gathered before she got there (tapped by the player, a barn): home again.
      if (!here()) {
        goHome(st, h, null);
        break;
      }
      if (h.w.arrived) {
        h.phase = 'pick';
        h.t = 0;
        h.w.still = 'tend';
        if (h.target !== null) h.w.face(centre(h.target).x, centre(h.target).z);
      }
      break;
    case 'pick': {
      // She tends it until the rules gather it (plump); then home with the basket full.
      if (here() && h.t < 150) break;
      const kind = e.producers().find((p) => p.key === h.key)?.kind;
      if (!here()) st.picked++;
      goHome(st, h, kind ? (GROWN[kind]?.load ?? 'basket') : 'basket');
      break;
    }
    case 'back':
      if (h.w.arrived) {
        h.phase = 'in';
        h.w.load = null;
        h.w.hide();
      }
      break;
    default:
      break;
  }
}

/** The woodcutter's axe: swung on twos while she chops, on her shoulder while she walks out and home. */
function drawAxe(st: State, h: Hand, seconds: number): void {
  const w = h.w;
  if (h.phase !== 'chop' && h.phase !== 'out' && h.phase !== 'back' && h.phase !== 'fell') return;
  const fx = Math.sin(w.heading), fz = Math.cos(w.heading);
  let m;
  if (h.phase === 'chop') {
    // Up behind the head, then through to the trunk: a stroke about every 0.8 s.
    const u = (onTwos(seconds, 0.3) % 0.8) / 0.8;
    const swing = u < 0.6 ? -1.5 + u * 0.5 : -1.2 + ((u - 0.6) / 0.4) * 2.1;
    // In her right hand, out to her side so it is seen past her from behind too.
    m = compose(place(w.x + fx * 0.08 - fz * 0.09, w.y + 0.3, w.z + fz * 0.08 + fx * 0.09, w.heading), rotationX(swing));
  } else m = compose(place(w.x - fx * 0.02, w.y + 0.36, w.z - fz * 0.02, w.heading), rotationX(-2.3));
  st.pool.draw('axe', axeMesh, m);
}

/** The trees she felled: falling away from her, lying, taken up (a stump), a sapling growing back as the rules count it. */
function drawFalls(st: State, dt: number, stumps: readonly { at: CellKey; back: number }[]): void {
  const back = new Map(stumps.map((s) => [s.at, s.back] as const));
  for (const [cell, f] of st.falls) {
    f.t += dt;
    const left = back.get(cell);
    if (f.taken && left === undefined) {
      // Grown back: the tree as it was.
      f.lift?.release();
      st.falls.delete(cell);
      continue;
    }
    const foot: [number, number, number] = [f.tree.x, f.tree.y, f.tree.z];
    if (!f.taken) f.lift?.setMatrix(tipToward(foot, f.dx, f.dz, easeIn(Math.min(1, f.t / FALL)) * Math.PI * 0.47));
    else if (left !== undefined && left < REGROW - BARE) {
      const k = 0.14 + 0.86 * (1 - left / (REGROW - BARE));
      f.lift?.setVisible(true);
      f.lift?.setMatrix(compose(translation(foot[0], foot[1], foot[2]), scaling(k), translation(-foot[0], -foot[1], -foot[2])));
    }
    if (f.taken) st.pool.draw('stump', stumpMesh, stumpAt(f.tree));
  }
}

function attach(st: State, e: TownEmpire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  for (const h of st.hands) h.w.release();
  st.hands = [];
  st.logs = 0;
  for (const f of st.falls.values()) f.lift?.release();
  st.falls.clear();
  st.empire = e;
  if (!e) return;
  for (const a of reads(e).apprentices?.() ?? []) if (a.taught && a.home !== null) teach(st, a.trade, a.home);
  st.offs.push(
    e.on('taught', (p) => teach(st, p.trade, p.home)),
    e.on('blocks', (p) => void (p.why === 'woodcutter' && felled(st, p.at, p.n))),
  );
}

const states = new WeakMap<LifeStage, State>();

/** The trees the woodcutter is drawing (falling, lying, a stump, a sapling): ./lend.system.ts leaves these to her. */
export function fallsOf(stage: LifeStage): { has(cell: CellKey): boolean } | null {
  return states.get(stage)?.falls ?? null;
}

/** A log set down on the pile by the fire by somebody lent a hand (./lend.system.ts): the pile grows. */
export function logSetDown(stage: LifeStage): void {
  const st = states.get(stage);
  if (st) st.logs = Math.min(6, st.logs + 1);
}

/** The taught settlers as the town shows them (tests, the pictures). */
export function apprenticesOn(stage: LifeStage): { hands: readonly { trade: Trade; phase: string; x: number; z: number; shown: boolean }[]; falls: number; logs: number; felled: number; carried: number; picked: number; sold: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  return { hands: st.hands.map((h) => ({ trade: h.trade, phase: h.phase, x: h.w.x, z: h.w.z, shown: h.w.shown })), falls: st.falls.size, logs: st.logs, felled: st.felled, carried: st.carried, picked: st.picked, sold: st.sold };
}

export default defineSystem<State>({
  id: 'lights.work.apprentices',
  order: 45,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, empire: null, offs: [], shape: null, paths: pathsOf(ctx.stage), hands: [], logs: 0, falls: new Map(), pool: new MeshPool(ctx.stage), again: 0, felled: 0, carried: 0, picked: 0, sold: 0 };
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
  },
  update(st, dt, _signals, ctx) {
    if (workSwitch.off) return;
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) attach(st, empire);
    if (!empire) {
      if (st.pool.live > 0) {
        st.pool.begin();
        st.pool.end();
      }
      return;
    }
    st.again -= dt;
    const felled = reads(empire).stumps?.() ?? [];
    const stumps = felled.map((s) => s.at);
    for (const h of st.hands) {
      h.t += dt;
      if (h.trade === 'woodcutter') stepWoodcutter(st, h, dt, stumps);
      else if (h.trade === 'fisher') stepFisher(st, h);
      else stepGatherer(st, h);
      h.w.update(dt);
    }
    if (st.again <= 0) st.again = 2;
    st.pool.begin();
    drawFalls(st, dt, felled);
    const wc = st.hands.find((h) => h.trade === 'woodcutter');
    if (wc?.w.shown) drawAxe(st, wc, _signals.time.seconds);
    if (st.logs > 0) {
      const p = pileAt(st, st.hands.find((h) => h.trade === 'woodcutter') ?? null);
      st.pool.draw(`logs:${st.logs}`, () => logPileMesh(st.logs), place(p.x, p.y, p.z, 0.4, 1, 1, 1, M));
    }
    st.pool.end();
  },
  dispose(st) {
    attach(st, null);
    st.pool.release();
    states.delete(st.stage);
  },
});
