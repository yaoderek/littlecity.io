// A small warm pool of light at each home's door at night (art-1 fix 5), as it is seen. Owner: Town.
//
// In an empire every home is lit from nightfall (src/life/dusk/window-light.behaviour.ts, empireLight);
// here each one also throws a little lamplight on the ground before its door, rising and falling with its
// windows (the house's glow, occupancy.ts). These are the small lights that hold the mist back.
//
// Caps: 40 doors (20 on a phone, none at the rough levels).

import { CELL_H, keyY } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import type { DressingPlan, ShapePlan, StructureId } from '@/resolve/plan';
import { walksOf } from '@/resolve/walks';
import { houseGlowOf } from '../dusk/occupancy';
import { firelightMesh } from '../mischief/meshes';
import { place } from '../motion/pose';
import { nodeCentre } from '../people/walk';
import { empireOf } from './empire';
import { capFor, MeshPool, rough } from './view';
import { structuresOf } from '@/resolve/parts';

interface Door {
  house: StructureId;
  x: number;
  y: number;
  z: number;
}

interface State {
  stage: LifeStage;
  doors: Door[];
  /** The town as last synced, its doors still to be found (only ever in an empire). */
  next: { shape: ShapePlan; dressing: DressingPlan } | null;
  pool: MeshPool;
  /** The light spilt before each lit door (doorPoolsOn). */
  spill: { x: number; y: number; z: number; reach: number; strength: number }[];
}

const M = new Array<number>(16).fill(0);

/** Each home's door: the ground just outside its first door (pure). */
export function homeDoors(shape: ShapePlan, dressing: DressingPlan | null): Door[] {
  const nav = dressing ? walksOf(dressing) : null;
  if (!nav) return [];
  const out: Door[] = [];
  for (const s of structuresOf(shape, 'house')) {
    for (const door of nav.doorsOf(s.id)) {
      if (door.node < 0 || door.hatch) continue;
      const o = nodeCentre(nav, door.node);
      out.push({ house: s.id, x: o.x, y: keyY(nav.node(door.node).cell) * CELL_H + 0.02, z: o.z });
      break;
    }
  }
  return out;
}

/** How far a home's light spills on the ground before its door, columns (Home 05: lit windows spill amber on the grass). */
export const DOOR_REACH = 1.5;

/**
 * The homes' light on the ground as it is now, for the page's firelight (src/ui/lights/firelight.ts): where,
 * how far and how strong (0 to 1). Empty by day and outside an empire.
 */
export function doorPoolsOn(stage: LifeStage): readonly { x: number; y: number; z: number; reach: number; strength: number }[] {
  return states.get(stage)?.spill ?? NONE;
}
const NONE: readonly { x: number; y: number; z: number; reach: number; strength: number }[] = [];

/** The door pools as drawn (tests). */
export function doorLightOn(stage: LifeStage): number {
  return states.get(stage)?.pool.live ?? 0;
}

const states = new WeakMap<LifeStage, State>();

export default defineSystem<State>({
  id: 'lights.doorlight',
  order: 39,
  create(ctx) {
    const st: State = { stage: ctx.stage, doors: [], next: null, pool: new MeshPool(ctx.stage), spill: [] };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    if (next.dressing) st.next = { shape: next.shape, dressing: next.dressing };
  },
  update(st, _dt, signals, ctx) {
    const e = empireOf(ctx.stage);
    const dark = 1 - signals.time.light;
    if (!e || rough() || dark < 0.25) {
      st.spill.length = 0;
      if (st.pool.live > 0) {
        st.pool.begin();
        st.pool.end();
      }
      return;
    }
    if (st.next) {
      st.doors = homeDoors(st.next.shape, st.next.dressing);
      st.next = null;
    }
    st.pool.begin();
    st.spill.length = 0;
    const cap = capFor(40, 20, 0);
    const k = Math.min(1, (dark - 0.25) / 0.5);
    for (let i = 0; i < st.doors.length && i < cap; i++) {
      const d = st.doors[i]!;
      const lit = houseGlowOf(ctx.stage, d.house);
      if (lit < 0.05) continue;
      st.pool.draw('pool', firelightMesh, place(d.x, d.y - 0.1, d.z, 0, 0.75, 0.5, 0.75, M)).setParams(0.12 * k * lit);
      st.spill.push({ x: d.x, y: d.y, z: d.z, reach: DOOR_REACH, strength: 0.6 * k * lit });
    }
    st.pool.end();
  },
  dispose(st) {
    st.pool.release();
    states.delete(st.stage);
  },
});
