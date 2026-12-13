// The first day and the first night run on by her play (Home 06a4). Owner: Shore.
//
// The sky runs by itself in every chapter (src/life/signals.ts), eight minutes a loop, and the rules are only
// told where it is. On the first day that left her nearly five minutes of afternoon with her one roof up and
// nothing asked of her, and at the end of the first night more than a minute with every spar on the fire.
// So, twice and never again, the hour is called by what she has done:
//
//   the first dusk   once the first roof is up and her first Discovery is found, the afternoon runs on: the
//                    sky moves smoothly ahead so that the dusk begins DAY_RUN seconds later, and the run
//                    eases out DUSK_IN of the way into the dusk. By day the picture is the same at every
//                    hour, so what is seen of it is the last of it: the light leaning warm, then gold, over
//                    about a quarter of a minute as the run eases out into the dusk's own pace. If dusk is nearer than that already, nothing is done: the dusk falls
//                    where it falls and no sooner.
//   the first dawn   when the last spar is on the fire, the fire is not down to embers and the lantern's note
//                    has been read (the guide says: `holdDawn`), NIGHT_WAIT seconds later the night runs on
//                    and is DAWN_IN into the dawn NIGHT_RUN seconds after that. The rules' night is held where
//                    it was while it runs (`night`): the fire burns down by the hours of the night, and a
//                    fire she has just fed must not fall to embers because the hours were hurried.
//
// Nothing is kept with the save: a town opened again in its first day or night is called again from where
// its sky stands (the run begins gently again); an older save plays on the same way; any later day or night
// is never touched. This file works out where the sky should be (pure, `stepRunOn`); the system beside it
// gathers what it reads each frame (./runon.system.ts); the shell moves the sky, in the one place it tells
// the Empire the hour (src/app/main.ts `followSky`).

import type { LifeStage } from '@/life/api';
import { partPhases } from '@/life/signals';
import { TIME } from '@/style/time';

/** Seconds from the call (the first roof up, the first Discovery found) to the dusk's beginning; the run eases out a little after it. */
export const DAY_RUN = 45;
/** How far into the dusk the first day's run ends (0 to 1): what is left of the dusk is its own pace. */
export const DUSK_IN = 0.4;
/** Seconds the fire is watched with its last spar on before the night runs on, and seconds the run takes. */
export const NIGHT_WAIT = 4;
export const NIGHT_RUN = 14;
/** How far into the dawn the first night's run ends (0 to 1). */
export const DAWN_IN = 0.08;

/** What the run reads of the town, gathered each frame. */
export interface RunFacts {
  /** Where the town stands with its first night: the day before it, in it, or past it (or never: a later chapter). */
  first: 'day' | 'night' | 'done';
  /** The first roof is up; the first Discovery is found. */
  roof: boolean;
  found: boolean;
  /** Spars still lying on the sand; how far through the first night the rules are (0 to 1). */
  spars: number;
  night: number;
  /** The fire has been let go down to embers. */
  embers: boolean;
  /** The lantern's note is not read yet (the guide's word; false with no guide). */
  reading: boolean;
}

interface Run {
  from: number;
  by: number;
  lasts: number;
  t: number;
  /** The rules' night held while the first night runs on (null: the day's run). */
  night: number | null;
}

/** What is remembered between frames (this sitting only). */
export interface RunOnState {
  run: Run | null;
  /** Seconds the last spar has been on the fire with its note read. */
  waited: number;
}

export const newRunOn = (): RunOnState => ({ run: null, waited: 0 });

/** Where the shell is to put the sky this frame, and the night's progress the rules are told while it runs (null: the sky's own). */
export interface RunOn {
  phase: number;
  night: number | null;
}

const loop = (): number => TIME.day + TIME.dusk + TIME.night + TIME.dawn;
const wrap = (p: number): number => ((p % 1) + 1) % 1;
const smooth = (u: number): number => u * u * (3 - 2 * u);
/** How far through a run (0 to 1) it has covered `part` of its way (0 to 1): `smooth` turned round. */
function eased(part: number): number {
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (smooth(mid) < part) lo = mid;
    else hi = mid;
  }
  return Math.max(0.5, (lo + hi) / 2);
}

/**
 * One frame of the run, `dt` seconds after the last, with the sky at `phase` (0 to 1 of its loop). Answers
 * where the sky is to be now, or null where it is left to itself. `st` is written in place.
 */
export function stepRunOn(st: RunOnState, f: RunFacts, phase: number, dt: number): RunOn | null {
  const p = partPhases();
  if (!st.run) {
    const inDay = phase < p.day.end || phase >= p.dawn.start;
    const inNight = phase >= p.night.start && phase < p.night.end;
    if (f.first === 'day' && f.roof && f.found && inDay) {
      st.waited = 0;
      const to = p.dusk.start + DUSK_IN * (p.dusk.end - p.dusk.start);
      const by = wrap(to - phase);
      // Dusk nearer than the run would bring it (the slow player): it falls where it falls today.
      const toDusk = wrap(p.dusk.start - phase);
      if (toDusk * loop() > DAY_RUN) st.run = { from: phase, by, lasts: DAY_RUN / eased(toDusk / by), t: 0, night: null };
    } else if (f.first === 'night' && inNight && f.spars <= 0 && !f.embers && !f.reading) {
      st.waited += dt;
      const to = p.dawn.start + DAWN_IN * (1 - p.dawn.start);
      const by = wrap(to - phase);
      if (st.waited >= NIGHT_WAIT && by * loop() > NIGHT_RUN * 1.2) st.run = { from: phase, by, lasts: NIGHT_RUN, t: 0, night: f.night };
    } else st.waited = 0;
    if (!st.run) return null;
  }
  const r = st.run;
  r.t += Math.max(0, dt);
  const u = Math.min(1, r.t / r.lasts);
  const out: RunOn = { phase: wrap(r.from + r.by * smooth(u)), night: r.night };
  if (u >= 1) {
    st.run = null;
    st.waited = 0;
  }
  return out;
}

// ── the stage's slots: what the system worked out, for the shell; what the guide says, for the system ──

const outs = new WeakMap<LifeStage, RunOn>();
const holds = new WeakMap<LifeStage, boolean>();

export function setRunOn(stage: LifeStage, on: RunOn | null): void {
  if (on) outs.set(stage, on);
  else outs.delete(stage);
}

/** Where the first day's or the first night's run puts the sky this frame (null: the sky is left to itself, as at every other hour). */
export function runOnOf(stage: LifeStage): RunOn | null {
  return outs.get(stage) ?? null;
}

/** The guide's word: the lantern's note is up and not read yet, so the dawn waits for it. */
export function holdDawn(stage: LifeStage, hold: boolean): void {
  if (hold) holds.set(stage, true);
  else holds.delete(stage);
}

export function dawnHeld(stage: LifeStage): boolean {
  return holds.get(stage) === true;
}
