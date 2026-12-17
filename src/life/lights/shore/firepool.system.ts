// The pool of firelight round the landing's fire, and the Empire's own night (Home 05). Owner: Shore.
//
// The landing draws its fire and a small wash at the flames (../landfall.system.ts). Here is the light that
// fire throws: a pool of amber eight columns wide over the ground, the faces and the walls about it, so the
// first night is spent in a warm place and not on a navy page. This file says how far it reaches and how
// strong it is; it is laid on the finished page by the interface (src/ui/lights/firelight.ts), because the
// renderer grades every wash drawn in the town with the night (an amber wash comes out plum).
//
//   its reach       POOL_R columns from the fire, the same every night (Platform 29: the first night's spars,
//                   which widened it, are cut).
//   the night       while an Empire's town is on the page the grade's night and dawn are the Empire's own
//                   (src/render/grade.ts, `useEmpireNight`): indigo and plum, peach at dawn. Free build never
//                   loads an Empire, so its night is as it was.

import { defineSystem, type LifeStage, type TimeSignal } from '@/life/api';
import { partPhases } from '@/life/signals';
import { useEmpireNight } from '@/render/grade';
import { useWarmLight } from '@/render/warmlight';
import type { Empire } from '@/empire/lights-api';
import { empireOf, landingOf } from '../empire';
import { landfallOn } from '../landfall.system';
import { firePoint } from './fire';

/** The pool's reach from the fire, columns (eight wide). */
export const POOL_R = 4;

type PoolEmpire = Pick<Empire, 'chapter' | 'night'>;

/** How far through the dawn the pool is gone (Home 05b: it pales as the sky lightens, before the ground is in colour). */
export const POOL_GONE = 0.4;

/**
 * How strong the pool is, 0 to 1: nothing by day, full in the dark; `dawn` is how far through the dawn the hour is
 * (0 at any other hour): the pool pales from its first grey and is gone at POOL_GONE of it (pure).
 */
export function poolStrength(dark: number, dawn = 0): number {
  const k = Math.max(0, Math.min(1, (dark - 0.2) / 0.6));
  const d = Math.max(0, Math.min(1, dawn / POOL_GONE));
  return k * k * (3 - 2 * k) * (1 - d * d * (3 - 2 * d));
}

/** How far through the dawn the hour is, 0 to 1 (0 at any other hour). */
export function dawnOf(time: TimeSignal): number {
  if (!time.isDawn) return 0;
  const span = partPhases().dawn;
  return Math.max(0, Math.min(1, (time.phase - span.start) / (span.end - span.start)));
}

/** The light is hung this far above the fire's foot (so level ground takes it), and reaches this much past the pool's rule. */
const LIGHT_UP = 1.5;
const LIGHT_REACH = 2.3;
/** The pool's strength (0 to 1) as the light's: over 1 by the flame, where everything is fully in its light. */
const LIGHT_GAIN = 1.7;

interface State {
  stage: LifeStage;
  /** The reach and strength as drawn (eased toward the rules'), and where the fire's foot is. */
  reach: number;
  strength: number;
  at: { x: number; y: number; z: number } | null;
  night: boolean;
  /** How dark the hour is, 0 (day) to 1 (deep night). */
  dark: number;
  /** The sky's dusk is on in this Empire's town. */
  dusk: boolean;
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

/** The sky's dusk is on in this Empire's town (Home 05d: the guide's note for the first evening). False with no Empire. */
export function duskOn(stage: LifeStage): boolean {
  return states.get(stage)?.dusk ?? false;
}

/** How much of a flame's light is left on the page as the dawn comes: 1 through the night, 0 from POOL_GONE of the dawn. */
export function paleOn(stage: LifeStage): number {
  return states.get(stage)?.pale ?? 1;
}

export default defineSystem<State>({
  id: 'lights.shore.firepool',
  order: 38,
  create(ctx) {
    const st: State = { stage: ctx.stage, reach: POOL_R, strength: 0, at: null, night: false, dark: 0, dusk: false, pale: 1 };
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
    st.dusk = !!e && signals.time.isDusk;
    const d = Math.max(0, Math.min(1, dawnOf(signals.time) / POOL_GONE));
    st.pale = 1 - d * d * (3 - 2 * d);
    const fire = e ? landingOf(ctx.stage)?.fire : null;
    const top = e ? firePoint(ctx.stage) : null;
    st.at = fire && top ? { x: fire.x, y: top.y - 1, z: fire.z } : null;
    // Home 05e: the pool and its light follow the landing's fire: none until it is lit (in the storm, before
    // anybody is ashore), up over half a second as it catches. (No landing drawn: the rules' fire is all there is.)
    const lit = landfallOn(ctx.stage)?.lit ?? true;
    const want = e && st.at && lit ? poolStrength(1 - signals.time.light, dawnOf(signals.time)) : 0;
    // Up in about half a second as it catches; down slowly (and no slower than the dawn comes).
    st.strength += (want - st.strength) * Math.min(1, dt * (want > st.strength ? 4 : signals.time.isDawn ? 3 : 1.2));
    // (Unlit is unlit at once: it is only so under the opening's veil or as the storm begins, never before the eye.)
    if (!lit) st.strength = 0;
    // Home 05b: the fire is a light in the picture itself (the renderer's, on only in an Empire).
    // It comes on with the dark: by day and in the dusk's first gold it would only bleach the grass round the fire.
    if (st.night) useWarmLight(0, st.at && st.strength > 0.01 ? { x: st.at.x, y: st.at.y + LIGHT_UP, z: st.at.z, reach: st.reach * LIGHT_REACH, strength: st.strength * LIGHT_GAIN * Math.min(1, st.dark * 1.6) } : null);
  },
  dispose(st) {
    if (st.night) useEmpireNight(false);
    if (st.night) useWarmLight(0, null);
    states.delete(st.stage);
  },
});
