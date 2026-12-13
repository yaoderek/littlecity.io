// The pool of firelight round the landing's fire, and the Empire's own night (Home 05). Owner: Shore.
//
// The landing draws its fire and a small wash at the flames (../landfall.system.ts). Here is the light that
// fire throws: a pool of amber eight columns wide over the ground, the faces and the walls about it, so the
// first night is spent in a warm place and not on a navy page. This file says how far it reaches and how
// strong it is; it is laid on the finished page by the interface (src/ui/lights/firelight.ts), because the
// renderer grades every wash drawn in the town with the night (an amber wash comes out plum).
//
//   wider at once   each spar thrown on through the first night makes the pool wider by POOL_STEP columns
//                   and stronger, eased over about half a second; as the fire burns low between spars the
//                   pool draws in with it (the rules' `glow`), so feeding it is seen on the ground.
//   the night       while an Empire's town is on the page the grade's night and dawn are the Empire's own
//                   (src/render/grade.ts, `useEmpireNight`): indigo and plum, peach at dawn. Free build never
//                   loads an Empire, so its night is as it was.

import { defineSystem, type LifeStage, type TimeSignal } from '@/life/api';
import { partPhases } from '@/life/signals';
import { useEmpireNight } from '@/render/grade';
import type { Empire } from '@/empire/lights-api';
import { empireOf, landingOf } from '../empire';
import { firePoint, firstNight } from './fire';

/** The pool's reach from the fire with no spar burnt, columns (eight wide), and what each spar adds. */
export const POOL_R = 4, POOL_STEP = 0.4;
/** Spars the wreck leaves (the rules' count at landfall). */
const SPARS = 5;

type PoolEmpire = Pick<Empire, 'chapter' | 'night'> & Partial<Pick<Empire, 'glow' | 'spars'>>;

/** Spars burnt so far this first night (0 outside it). */
export function sparsBurnt(e: PoolEmpire): number {
  if (!firstNight(e)) return 0;
  return Math.max(0, Math.min(SPARS, SPARS - (e.spars ?? SPARS)));
}

/**
 * How far the pool reaches, columns: eight wide for a fire just lit, wider by each spar burnt, drawn in to
 * three quarters as the fire burns down to embers (pure).
 */
export function poolReach(e: PoolEmpire): number {
  const glow = firstNight(e) ? Math.max(0.2, Math.min(1, e.glow ?? 1)) : 1;
  return (POOL_R + POOL_STEP * sparsBurnt(e)) * (0.75 + 0.25 * glow);
}

/** How far through the dawn the pool is gone (Home 05b: it pales as the sky lightens, before the ground is in colour). */
export const POOL_GONE = 0.4;

/**
 * How strong the pool is, 0 to 1: nothing by day, full in the dark, lower over embers; `dawn` is how far
 * through the dawn the hour is (0 at any other hour): the pool pales from its first grey and is gone at
 * POOL_GONE of it (pure).
 */
export function poolStrength(e: PoolEmpire, dark: number, dawn = 0): number {
  const glow = firstNight(e) ? Math.max(0.2, Math.min(1, e.glow ?? 1)) : 1;
  const k = Math.max(0, Math.min(1, (dark - 0.2) / 0.6));
  const d = Math.max(0, Math.min(1, dawn / POOL_GONE));
  return k * k * (3 - 2 * k) * (0.7 + 0.3 * glow) * (1 - d * d * (3 - 2 * d));
}

/** How far through the dawn the hour is, 0 to 1 (0 at any other hour). */
export function dawnOf(time: TimeSignal): number {
  if (!time.isDawn) return 0;
  const span = partPhases().dawn;
  return Math.max(0, Math.min(1, (time.phase - span.start) / (span.end - span.start)));
}

interface State {
  stage: LifeStage;
  /** The reach and strength as drawn (eased toward the rules'), and where the fire's foot is. */
  reach: number;
  strength: number;
  at: { x: number; y: number; z: number } | null;
  night: boolean;
  /** How dark the hour is, 0 (day) to 1 (deep night). */
  dark: number;
  /** 1 through the night, down to 0 at POOL_GONE of the dawn: every flame's light on the page pales by it. */
  pale: number;
}

const states = new WeakMap<LifeStage, State>();

/** The pool as it is now: the fire's foot, its reach in columns and its strength 0 to 1 (null: none). */
export function firePoolOn(stage: LifeStage): { x: number; y: number; z: number; reach: number; strength: number } | null {
  const st = states.get(stage);
  return st && st.at && st.strength > 0.01 ? { ...st.at, reach: st.reach, strength: st.strength } : null;
}

/** How dark the hour is in this Empire's town, 0 (day, or no Empire) to 1: what is on the page dims by it. */
export function darkOn(stage: LifeStage): number {
  return states.get(stage)?.dark ?? 0;
}

/** How much of a flame's light is left on the page as the dawn comes: 1 through the night, 0 from POOL_GONE of the dawn. */
export function paleOn(stage: LifeStage): number {
  return states.get(stage)?.pale ?? 1;
}

export default defineSystem<State>({
  id: 'lights.shore.firepool',
  order: 38,
  create(ctx) {
    const st: State = { stage: ctx.stage, reach: POOL_R, strength: 0, at: null, night: false, dark: 0, pale: 1 };
    states.set(ctx.stage, st);
    return st;
  },
  update(st, dt, signals, ctx) {
    const e = empireOf(ctx.stage) as (PoolEmpire & object) | null;
    if (!!e !== st.night) {
      st.night = !!e;
      useEmpireNight(st.night);
    }
    st.dark = e ? Math.max(0, Math.min(1, (1 - signals.time.light - 0.2) / 0.6)) : 0;
    const d = Math.max(0, Math.min(1, dawnOf(signals.time) / POOL_GONE));
    st.pale = 1 - d * d * (3 - 2 * d);
    const fire = e ? landingOf(ctx.stage)?.fire : null;
    const top = e ? firePoint(ctx.stage) : null;
    st.at = fire && top ? { x: fire.x, y: top.y - 1, z: fire.z } : null;
    const want = e && st.at ? poolStrength(e, 1 - signals.time.light, dawnOf(signals.time)) : 0;
    // Up in about half a second when a spar goes on; down slowly as it burns (and no slower than the dawn comes).
    st.strength += (want - st.strength) * Math.min(1, dt * (want > st.strength ? 4 : signals.time.isDawn ? 3 : 1.2));
    if (e) st.reach += (poolReach(e) - st.reach) * Math.min(1, dt * (poolReach(e) > st.reach ? 4 : 0.8));
  },
  dispose(st) {
    if (st.night) useEmpireNight(false);
    states.delete(st.stage);
  },
});
