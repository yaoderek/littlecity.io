// Pencil on the ground (discovery-a proposal 8), as the town draws it (./pencil.ts). Owner: Shore.

import { columnIndex, inColumnBounds, key, keyX, keyZ, CELL_H } from '@/core/grid';
import { MAT } from '@/core/world';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import type { Empire } from '@/empire/lights-api';
import { pencilMesh } from '@/parts/lights/shore';
import type { ShapePlan } from '@/resolve/plan';
import { place } from '../../motion/pose';
import { addTapKeeps, type V3 } from '../taps';
import { empireOf, landingOf, type TownEmpire } from '../empire';
import { isLand } from '../paths';
import { clearLandOf } from './clear';
import { footprintOf, goodGround, ladderRoll, orchardWouldBe, PENCIL_FOR, pencilStrength, placeBeside, plotHiddenOf, plotTrees, setPencilSource, type Pencil } from './pencil';

/** The rules' seam asked for (docs/lights/requests/shore.md): the outline, so a building made inside it in time pays more. */
type PencilEmpire = TownEmpire & Partial<Pick<Empire, 'suggestions'>> & { pencil?(p: (Pencil & { until: number }) | null): void };

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  empire: TownEmpire | null;
  off: () => void;
  now: (Pencil & { age: number; h: InstanceHandle }) | null;
}

const M = new Array<number>(16).fill(0);

/** (Home 06a2) Columns a plot keeps clear of the wreck's middle and of the fire's. */
const WRECK_CLEAR = 4.5;
const FIRE_CLEAR = 3;

function drop(st: State): void {
  st.now?.h.release();
  st.now = null;
}

/** (Home 06a4) How far out a plot is looked for when the ground near the house will not do (columns). */
const FURTHER = 14;

/**
 * Where `entry`'s plot goes beside the cell `at`, or null where it fits nowhere near. (Home 06a2) On good
 * ground: open grass all on one level, never the strand, never on or touching the wreck, the
 * fire, a tree or a building (the plot fell between the wreck and the fire on seed 7). `clear`: the columns a
 * light reaches (null: anywhere); `landing`: the fire and the wreck of this shore. (Home 06a4) Never touching
 * a building; an Orchard's only where its six marked trees would make an Orchard (`orchardWouldBe`: the rules
 * are asked first); further out when the ground near will not do; and, where the screen is known (`hidden`:
 * that point of the world is under the bar), not behind the bar while there is ground in sight that will do.
 */
export function plotFor(
  shape: ShapePlan,
  at: number,
  entry: string,
  clear: ((x: number, z: number) => boolean) | null,
  landing: { fire: { x: number; z: number }; wreck?: { x: number; z: number } | null } | null,
  hidden: ((x: number, y: number, z: number) => boolean) | null = null,
): { x0: number; z0: number; x1: number; z1: number } | null {
  const foot = footprintOf(entry);
  if (!foot) return null;
  const taken = new Set<number>(), built = new Set<number>();
  for (const c of shape.kinds.keys()) taken.add(keyX(c) * 4096 + keyZ(c));
  for (const c of shape.world.floors.keys()) taken.add(keyX(c) * 4096 + keyZ(c));
  for (const [c, b] of shape.world.blocks) {
    taken.add(keyX(c) * 4096 + keyZ(c));
    if (b.kind !== 'tree') built.add(keyX(c) * 4096 + keyZ(c));
  }
  const height = (x: number, z: number): number => (inColumnBounds(x, z) ? (shape.facts.terrain.height[columnIndex(x, z)] ?? 0) : -99);
  const keep = [
    ...(landing?.wreck ? [{ x: landing.wreck.x, z: landing.wreck.z, r: WRECK_CLEAR }] : []),
    ...(landing ? [{ x: landing.fire.x + 0.5, z: landing.fire.z + 0.5, r: FIRE_CLEAR }] : []),
  ];
  const material = shape.facts.terrain.material;
  const ground = {
    taken: (x: number, z: number): boolean => taken.has(x * 4096 + z),
    sand: (x: number, z: number): boolean => inColumnBounds(x, z) && material[columnIndex(x, z)] === MAT.sand,
    keep,
  };
  const open = (x: number, z: number): boolean => inColumnBounds(x, z) && !taken.has(x * 4096 + z) && isLand(shape, x + 0.5, z + 0.5) && (!clear || clear(x, z));
  const free = (x: number, z: number): boolean => open(x, z) && goodGround(x, z, ground);
  const fair = (x: number, z: number): boolean => open(x, z) && goodGround(x, z, ground, true);
  /** Touching a tree will do; touching a building never. */
  const off = (x: number, z: number): boolean => {
    if (!fair(x, z)) return false;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (built.has((x + dx) * 4096 + z + dz)) return false;
    return true;
  };
  type Rect = { x0: number; z0: number; x1: number; z1: number };
  const orchard = entry === 'orchard';
  const makes = (r: Rect): boolean =>
    !orchard ||
    orchardWouldBe(r, {
      height,
      grass: (x, z) => inColumnBounds(x, z) && material[columnIndex(x, z)] === MAT.grass,
      taken: ground.taken,
      tree: (x, z, level) => shape.kinds.get(key(x, level, z)) === 'tree',
      // (Home 06a6) The ladder that proves it (orchardWouldBe).
      ladder: (x, z, level) => ladderRoll(shape.world.seed, key(x, level, z)),
    });
  const inSight = (r: Rect): boolean => {
    if (!hidden) return true;
    const y = height(r.x0, r.z0) * CELL_H;
    for (const [x, z] of [[r.x0, r.z0], [r.x1 + 1, r.z0], [r.x1 + 1, r.z1 + 1], [r.x0, r.z1 + 1], [(r.x0 + r.x1 + 1) / 2, (r.z0 + r.z1 + 1) / 2]] as const) if (hidden(x, y, z)) return false;
    return true;
  };
  const cx = keyX(at), cz = keyZ(at);
  // (Home 06a4) An Orchard's plot may be drawn at the size of its six marked squares (five columns by three):
  // the almanac's recipe is a bigger grove than the six trees asked for, and on a narrow shore (seeds 1 and 12)
  // its outline fits nowhere level and clear of the houses that her people can walk to.
  const tight = orchard ? { w: 5, d: 3 } : null;
  const look = (fits: (r: Rect) => boolean): Rect | null => {
    const beside = (f: { w: number; d: number } | null, ok: (x: number, z: number) => boolean, step: number, reach: number): Rect | null =>
      f ? placeBeside(cx, cz, f.w, f.d, ok, height, step, { fits, reach }) : null;
    // The best ground within reach: all on one level and touching nothing; then touching a tree (the lit land
    // of the first morning is small); the same for the six squares' own size; then a step in it; then further out.
    const good =
      beside(foot, free, 0, 8) ??
      beside(foot, off, 0, 8) ??
      beside(tight, free, 0, 8) ??
      beside(tight, off, 0, 8) ??
      beside(foot, off, 1, 8) ??
      beside(foot, free, 0, FURTHER) ??
      beside(foot, off, 0, FURTHER) ??
      beside(tight, free, 0, FURTHER) ??
      beside(tight, off, 0, FURTHER) ??
      beside(foot, off, 1, FURTHER);
    // An Orchard's plot is laid only where it will be an Orchard, clear of every building. Any other, where
    // none of those lies near: touching, or free land as before.
    return good ?? (orchard ? null : (beside(foot, fair, 0, 8) ?? beside(foot, fair, 1, 8) ?? beside(foot, open, 1, 8)));
  };
  return (hidden ? look((r) => makes(r) && inSight(r)) : null) ?? look(makes);
}

/** (Slice 04b) A piece stands inside the plot now (any level from its ground up two): she has begun building it. */
export function startedIn(shape: Pick<ShapePlan, 'world'>, p: { x0: number; z0: number; x1: number; z1: number; y: number }): boolean {
  const level = Math.round(p.y / CELL_H);
  for (let x = p.x0; x <= p.x1; x++) for (let z = p.z0; z <= p.z1; z++) for (let y = level; y <= level + 1; y++) if (shape.world.blocks.has(key(x, y, z))) return true;
  return false;
}

/** Pencil `next`'s outline where it fits beside the cell `at` (true: drawn). */
function markEntry(st: State, at: number, next: string): boolean {
  const e = st.empire as PencilEmpire | null, shape = st.shape;
  if (!e || !shape) return false;
  const height = (x: number, z: number): number => (inColumnBounds(x, z) ? (shape.facts.terrain.height[columnIndex(x, z)] ?? 0) : -99);
  const r = plotFor(shape, at, next, clearLandOf(st.stage), landingOf(st.stage), plotHiddenOf(st.stage));
  if (!r) return false;
  drop(st);
  const y = height(r.x0, r.z0) * CELL_H;
  const h = st.stage.spawnMesh(pencilMesh(r.x1 - r.x0 + 1, r.z1 - r.z0 + 1), place(r.x0, y, r.z0, 0, 1, 1, 1, M));
  h.setParams(0);
  st.now = { entry: next, ...r, y, age: 0, h };
  e.pencil?.({ entry: next, ...r, y, until: PENCIL_FOR });
  return true;
}

const states = new WeakMap<LifeStage, State>();
const keeps = new WeakMap<State, () => void>();

/**
 * (Home 06a6) The ray (o, unit d) lands on one of the pencilled Orchard's marked squares that has no tree yet:
 * that tap is the builder's (../taps.ts `addTapKeeps`), never a find's hand drawn over it.
 */
export function onMarked(st: Pick<State, 'now' | 'shape'>, o: V3, d: V3): boolean {
  const p = st.now;
  if (!p || p.entry !== 'orchard' || d.y >= 0) return false;
  const t = (p.y - o.y) / d.y;
  if (t < 0) return false;
  const x = Math.floor(o.x + d.x * t), z = Math.floor(o.z + d.z * t);
  const level = Math.round(p.y / CELL_H);
  return plotTrees(p).some((q) => q.x === x && q.z === z && st.shape?.kinds.get(key(x, level, z)) !== 'tree');
}

/**
 * Pencil an entry's plot on the ground where it fits, beside the player's newest house (Home 05: a tap on a
 * drawing in the Empire's almanac), or (Slice 04b) beside the cell `near` (the stall an orchard is for). It takes
 * the place of the outline that was there. True: drawn.
 */
export function pencilEntry(stage: LifeStage, entry: string, near?: number): boolean {
  const st = states.get(stage);
  const shape = st?.shape;
  if (!st || !shape) return false;
  if (near !== undefined && markEntry(st, near, entry)) return true;
  let at: number | null = null, newest = -1;
  for (const [c, b] of shape.world.blocks) {
    if (b.kind !== 'house' || b.seq <= newest) continue;
    newest = b.seq;
    at = c;
  }
  return at !== null && markEntry(st, at, entry);
}

export default defineSystem<State>({
  id: 'lights.shore.pencil',
  order: 44,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, empire: null, off: () => {}, now: null };
    states.set(ctx.stage, st);
    const unkeep = addTapKeeps(ctx.stage, (o, d) => onMarked(st, o, d));
    keeps.set(st, unkeep);
    setPencilSource(ctx.stage, () => (st.now ? { entry: st.now.entry, x0: st.now.x0, z0: st.now.z0, x1: st.now.x1, z1: st.now.z1, y: st.now.y, strength: pencilStrength(st.now.age), ...(st.now.started ? { started: true } : {}) } : null));
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    // (Slice 04b) Her first piece inside the plot (it was clear when pencilled): the outline goes at once.
    const p = st.now;
    if (p && !p.started && next.shape && startedIn(next.shape, p)) {
      p.started = true;
      p.h.setParams(0);
    }
  },
  update(st, dt, _signals, ctx) {
    const e = empireOf(ctx.stage);
    if (e !== st.empire) {
      st.off();
      st.off = () => {};
      drop(st);
      st.empire = e;
      if (e)
        st.off = e.on('discovered', (d) => {
          // That building made: its outline goes (fading). (Slice 01b: nothing pencil-drawn appears unless she
          // asked for it, from the almanac or the logbook: no next plot is marked by itself.)
          if (st.now && st.now.entry === d.entry) st.now.age = Math.max(st.now.age, PENCIL_FOR - 10);
        });
    }
    const p = st.now;
    if (!p) return;
    p.age += dt;
    if (p.age >= PENCIL_FOR) {
      drop(st);
      (st.empire as PencilEmpire | null)?.pencil?.(null);
      return;
    }
    if (!p.started) p.h.setParams(0.85 * pencilStrength(p.age));
  },
  dispose(st) {
    keeps.get(st)?.();
    st.off();
    drop(st);
    setPencilSource(st.stage, null);
    states.delete(st.stage);
  },
});
