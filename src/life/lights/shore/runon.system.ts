// The first day and the first night run on by her play (Home 06a4): what ./runon.ts reads, gathered each
// frame from the Empire being played, and its answer left for the shell (`runOnOf`). Owner: Shore.

import { defineSystem, type LifeStage } from '@/life/api';
import type { Empire } from '@/empire/lights-api';
import { FIRE_NIGHT } from '@/empire/lights/home/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import firstShape from '../home/first-shape/first-shape.rules';
import { empireOf } from '../empire';
import { dawnHeld, newRunOn, setRunOn, stepRunOn, type RunFacts, type RunOnState } from './runon';

type RunEmpire = Pick<Empire, 'chapter' | 'night' | 'homes'> & Partial<Pick<Empire, 'glow' | 'spars' | 'knows'>>;

interface State {
  stage: LifeStage;
  on: RunOnState;
}

/** What the run reads of an Empire (pure but for the content's own bag). `reading`: the guide's word. */
export function runFacts(e: RunEmpire, reading: boolean): RunFacts {
  let found = e.knows?.('shape') ?? false;
  try {
    found ||= (contentOf(e, firstShape)?.found().length ?? 0) > 0;
  } catch {
    // A fake's, or rules not loaded: no Discovery is known of.
  }
  return {
    first: e.chapter > 1 || e.night >= 1 ? 'done' : e.night > 0 ? 'night' : 'day',
    roof: e.homes >= 1 || (e.knows?.('roof') ?? false),
    found,
    spars: e.spars ?? 0,
    night: e.night,
    embers: (e.glow ?? 1) <= FIRE_NIGHT.glow[2],
    reading,
  };
}

export default defineSystem<State>({
  id: 'lights.shore.runon',
  order: 37,
  create(ctx) {
    return { stage: ctx.stage, on: newRunOn() };
  },
  update(st, dt, signals, ctx) {
    const e = empireOf(ctx.stage) as (RunEmpire & object) | null;
    // Past the first night (every town but a new one, all its life) nothing is read and the sky is its own.
    if (!e || e.chapter > 1 || e.night >= 1) {
      if (st.on.run) st.on = newRunOn();
      setRunOn(st.stage, null);
      return;
    }
    setRunOn(st.stage, stepRunOn(st.on, runFacts(e, dawnHeld(st.stage)), signals.time.phase, dt));
  },
  dispose(st) {
    setRunOn(st.stage, null);
  },
});
