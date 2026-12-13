// Pencil on the ground (discovery-a proposal 8), as the town draws it (./pencil.ts). Owner: Shore.

import { columnIndex, inColumnBounds, keyX, keyZ, CELL_H } from '@/core/grid';
import { MAT } from '@/core/world';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import type { Empire } from '@/empire/lights-api';
import { pencilMesh } from '@/parts/lights/shore';
import type { ShapePlan } from '@/resolve/plan';
import { place } from '../../motion/pose';
import { empireOf, landingOf, type TownEmpire } from '../empire';
import { isLand } from '../paths';
import { clearLandOf } from './clear';
import { footprintOf, goodGround, PENCIL_FOR, pencilStrength, placeBeside, setPencilSource, type Pencil } from './pencil';

/** The rules' seam asked for (docs/lights/requests/shore.md): the outline, so a building made inside it in time pays more. */
type PencilEmpire = TownEmpire & Partial<Pick<Empire, 'suggestions'>> & { pencil?(p: (Pencil & { until: number }) | null): void };

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  empire: TownEmpire | null;
  off: () => void;
  now: (Pencil & { age: number; h: InstanceHandle }) | null;
  /** The next plot, marked once the Discovery just made has been shown (its line and name have the ground to themselves). */
  later: { at: number; entry: string; wait: number } | null;
}

const M = new Array<number>(16).fill(0);

/** Seconds from a Discovery to the next plot's pencil: the Discovery's own line and name are shown first (../discovery.system.ts). */
export const AFTER_DISCOVERY = 4.8;
/** (Home 06a2) Columns a plot keeps clear of the wreck's middle and of the fire's. */
const WRECK_CLEAR = 4.5;
const FIRE_CLEAR = 3;

function drop(st: State): void {
  st.now?.h.release();
  st.now = null;
}

function mark(st: State, at: number, discovered: string): void {
  const next = (st.empire as PencilEmpire | null)?.suggestions?.().find((s) => s.entry !== discovered)?.entry;
  if (next) markEntry(st, at, next);
}

/**
 * Where `entry`'s plot goes beside the cell `at`, or null where it fits nowhere near. (Home 06a2) On good
 * ground: open grass all on one level, never the strand, never on or touching the wreck, the
 * fire, a tree or a building (the plot fell between the wreck and the fire on seed 7). `clear`: the columns a
 * light reaches (null: anywhere); `landing`: the fire and the wreck of this shore.
 */
export function plotFor(
  shape: ShapePlan,
  at: number,
  entry: string,
  clear: ((x: number, z: number) => boolean) | null,
  landing: { fire: { x: number; z: number }; wreck?: { x: number; z: number } | null } | null,
): { x0: number; z0: number; x1: number; z1: number } | null {
  const foot = footprintOf(entry);
  if (!foot) return null;
  const taken = new Set<number>();
  for (const c of shape.kinds.keys()) taken.add(keyX(c) * 4096 + keyZ(c));
  for (const c of shape.world.floors.keys()) taken.add(keyX(c) * 4096 + keyZ(c));
  for (const c of shape.world.blocks.keys()) taken.add(keyX(c) * 4096 + keyZ(c));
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
  const cx = keyX(at), cz = keyZ(at);
  // The best ground within reach: all on one level and touching nothing; then touching (the lit land of the
  // first morning is small); then a step in it; and where none of those lies near, free land as before.
  return (
    placeBeside(cx, cz, foot.w, foot.d, free, height, 0) ??
    placeBeside(cx, cz, foot.w, foot.d, fair, height, 0) ??
    placeBeside(cx, cz, foot.w, foot.d, fair, height) ??
    placeBeside(cx, cz, foot.w, foot.d, open, height)
  );
}

/** Pencil `next`'s outline where it fits beside the cell `at` (true: drawn). */
function markEntry(st: State, at: number, next: string): boolean {
  const e = st.empire as PencilEmpire | null, shape = st.shape;
  if (!e || !shape) return false;
  const height = (x: number, z: number): number => (inColumnBounds(x, z) ? (shape.facts.terrain.height[columnIndex(x, z)] ?? 0) : -99);
  const r = plotFor(shape, at, next, clearLandOf(st.stage), landingOf(st.stage));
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

/**
 * Pencil an entry's plot on the ground where it fits, beside the player's newest house (Home 05: a tap on a
 * drawing in the Empire's almanac). It takes the place of the outline that was there. True: drawn.
 */
export function pencilEntry(stage: LifeStage, entry: string): boolean {
  const st = states.get(stage);
  const shape = st?.shape;
  if (!st || !shape) return false;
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
    const st: State = { stage: ctx.stage, shape: null, empire: null, off: () => {}, now: null, later: null };
    states.set(ctx.stage, st);
    setPencilSource(ctx.stage, () => (st.now ? { entry: st.now.entry, x0: st.now.x0, z0: st.now.z0, x1: st.now.x1, z1: st.now.z1, y: st.now.y, strength: pencilStrength(st.now.age) } : null));
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, _signals, ctx) {
    const e = empireOf(ctx.stage);
    if (e !== st.empire) {
      st.off();
      st.off = () => {};
      drop(st);
      st.later = null;
      st.empire = e;
      if (e)
        st.off = e.on('discovered', (d) => {
          // That building made: its outline goes (fading); then the next is marked beside it.
          if (st.now && st.now.entry === d.entry) st.now.age = Math.max(st.now.age, PENCIL_FOR - 10);
          if (!st.now || st.now.age >= PENCIL_FOR - 10) st.later = { at: d.at, entry: d.entry, wait: AFTER_DISCOVERY };
        });
    }
    if (st.later && (st.later.wait -= dt) <= 0) {
      const l = st.later;
      st.later = null;
      if (!st.now || st.now.age >= PENCIL_FOR - 10) mark(st, l.at, l.entry);
    }
    const p = st.now;
    if (!p) return;
    p.age += dt;
    if (p.age >= PENCIL_FOR) {
      drop(st);
      (st.empire as PencilEmpire | null)?.pencil?.(null);
      return;
    }
    p.h.setParams(0.85 * pencilStrength(p.age));
  },
  dispose(st) {
    st.off();
    drop(st);
    setPencilSource(st.stage, null);
    states.delete(st.stage);
  },
});
