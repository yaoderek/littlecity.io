// Awake and asleep (design 9.5). Owner: Session.
//
// The focus region is awake: main.ts's own life runs it. When the focus moves on, the region it left
// keeps a life of its own on the stage the view draws it with (`view.sea.stageFor(id)`), so the people
// there do not vanish as the view crosses a channel:
//
//   - on a desktop it stays awake until another region is left or the player comes back to it; its
//     life runs without mischief, raids, the garrison, sounds or the game's notes (nothing there burns
//     or is raided, and only the focus is heard);
//   - on a phone its people get ten seconds to walk indoors (its own clock goes to night, when people
//     go home), and then it sleeps.
//
// Each awake region has its own signals, started from the empire's calendar, so its sun and wind are
// the focus region's.

import type { LifeStage, System } from '@/life/api';
import { allSystems } from '@/life/discover';
import { createLife, type Life } from '@/life/runtime';
import { createSignals, type TownSignals } from '@/life/signals';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import type { RegionId } from '../api';

/** Seconds a phone gives the people of a region left behind to go indoors. */
export const INDOORS_S = 10;

/** Systems that run only where the player is: mischief, raids, the garrison, sound, the notes. */
const FOCUS_ONLY = /^(mischief|raid|garrison|sound|feedback|launched-news|empire)/;

/** The systems an awake region other than the focus runs. */
export function awakeSystems(all: readonly System[] = allSystems()): System[] {
  return all.filter((s) => !FOCUS_ONLY.test(s.id));
}

export interface Awake {
  /** The focus left this region: keep it awake on its stage (null: the view is not drawing it, so it sleeps). */
  left(id: RegionId, stage: LifeStage | null, plans: { shape: ShapePlan; dressing: DressingPlan } | null, seed: number, calendar: number): void;
  /** The focus came to this region: main.ts's life runs it now. */
  focused(id: RegionId): void;
  /** Once a frame, with the town's clamped step. */
  frame(dt: number): void;
  /** The regions awake now besides the focus. */
  readonly regions: readonly RegionId[];
  dispose(): void;
}

interface Running {
  id: RegionId;
  life: Life;
  signals: TownSignals;
  /** Seconds left before it sleeps (phones), or Infinity. */
  left: number;
}

export function createAwake(opts: { desktop: boolean; systems?: readonly System[] }): Awake {
  const systems = opts.systems ?? awakeSystems();
  let running: Running[] = [];

  const sleep = (r: Running): void => {
    try {
      r.life.dispose();
    } catch (e) {
      console.error('empire: a region could not be put to sleep', e);
    }
  };

  return {
    left(id, stage, plans, seed, calendar) {
      // One region awake besides the focus: the one left last.
      for (const r of running) sleep(r);
      running = [];
      if (!stage || !plans) return;
      const signals = createSignals(seed, { at: calendar });
      if (!opts.desktop) signals.glideTime('night');
      const life = createLife(stage, signals, { systems });
      life.sync({ shape: plans.shape, dressing: plans.dressing });
      running.push({ id, life, signals, left: opts.desktop ? Infinity : INDOORS_S });
    },
    focused(id) {
      const keep: Running[] = [];
      for (const r of running) if (r.id === id) sleep(r);
      else keep.push(r);
      running = keep;
    },
    frame(dt) {
      if (running.length === 0) return;
      let gone = false;
      for (const r of running) {
        const step = r.signals.advance(dt);
        r.life.update(step);
        r.left -= step;
        if (r.left <= 0) gone = true;
      }
      if (gone) {
        for (const r of running) if (r.left <= 0) sleep(r);
        running = running.filter((r) => r.left > 0);
      }
    },
    get regions() {
      return running.map((r) => r.id);
    },
    dispose() {
      for (const r of running) sleep(r);
      running = [];
    },
  };
}
