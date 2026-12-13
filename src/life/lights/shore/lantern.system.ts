// The lantern far out on the water (Home 05: the night asks for something throughout). Owner: Shore.
//
// After the third spar of the first night a lantern shows out past the cove: a boat is coming (the rules send
// boats to a town with empty homes; this is the first sign of one). A small steady light, lit in about a second
// and a half, kept until the dawn; the fire stays the brightest thing on the page. It is laid on the page with
// the firelight (src/ui/lights/firelight.ts), which asks `lanternOn` each frame.
//
// Where: out from the fire through the cove's mouth, LANTERN_OUT columns from the fire, on open water (nothing
// but water two columns round); if the cove bends or the far bank is near, round to one side. No open water
// found: no lantern.

import { defineSystem, type LifeStage } from '@/life/api';
import type { ShapePlan } from '@/resolve/plan';
import type { Empire } from '@/empire/lights-api';
import { empireOf, landingOf } from '../empire';
import { isLand } from '../paths';
import { firstNight } from './fire';
import { darkOn, sparsBurnt } from './firepool.system';

/** Spars burnt before the lantern shows, and how far from the fire it rides, columns. */
export const LANTERN_AFTER = 3, LANTERN_OUT = 15;

type LanternEmpire = Pick<Empire, 'chapter' | 'night'> & Partial<Pick<Empire, 'glow' | 'spars'>>;

/** True once the lantern is to show: the first night, three spars burnt (pure). */
export function lanternWanted(e: LanternEmpire): boolean {
  return firstNight(e) && sparsBurnt(e) >= LANTERN_AFTER;
}

/** Open water out from the fire through the cove, nearest LANTERN_OUT columns (null: none). `land` says where land is. */
export function lanternPlace(fire: { x: number; z: number }, cove: { x: number; z: number }, land: (x: number, z: number) => boolean): { x: number; z: number } | null {
  const a0 = Math.atan2(cove.x - fire.x, cove.z - fire.z);
  // Straight out through the cove first; where the cove bends or the far bank is close, round to either side
  // until there is open sea (as far as straight behind the fire: the landing is a headland on some shores).
  for (let i = 0; i <= 24; i++) {
    const turn = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26;
    for (const out of [LANTERN_OUT, LANTERN_OUT + 3, LANTERN_OUT - 3, LANTERN_OUT + 6]) {
      const x = fire.x + Math.sin(a0 + turn) * out, z = fire.z + Math.cos(a0 + turn) * out;
      let open = true;
      for (let dx = -2; dx <= 2 && open; dx++) for (let dz = -2; dz <= 2 && open; dz++) open = !land(Math.floor(x) + dx, Math.floor(z) + dz);
      if (open) return { x, z };
    }
  }
  return null;
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  /** Where it rides (found once per town drawn), and how bright it is, 0 to 1. */
  at: { x: number; z: number } | null;
  looked: boolean;
  strength: number;
}

const states = new WeakMap<LifeStage, State>();

/** The lantern as it is now: where it rides and how bright, 0 to 1 (null: none). */
export function lanternOn(stage: LifeStage): { x: number; y: number; z: number; strength: number } | null {
  const st = states.get(stage);
  return st && st.at && st.strength > 0.01 ? { x: st.at.x, y: 0.7, z: st.at.z, strength: st.strength } : null;
}

export default defineSystem<State>({
  id: 'lights.shore.lantern',
  order: 39,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, at: null, looked: false, strength: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.looked = false;
  },
  update(st, dt, _signals, ctx) {
    const e = empireOf(ctx.stage) as (LanternEmpire & object) | null;
    const want = !!e && lanternWanted(e) && darkOn(ctx.stage) > 0.3;
    if (want && !st.looked && st.shape) {
      st.looked = true;
      const l = landingOf(ctx.stage);
      const shape = st.shape;
      st.at = l ? lanternPlace(l.fire, l.cove, (x, z) => isLand(shape, x, z)) : null;
    }
    // Lit in about a second and a half; out with the dawn a little slower. Steady in between.
    st.strength = Math.max(0, Math.min(1, st.strength + (want && st.at ? dt / 1.5 : -dt / 2.5)));
  },
  dispose(st) {
    states.delete(st.stage);
  },
});
