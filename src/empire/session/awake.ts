// Awake and asleep (design 9.5). Owner: Session.
//
// The focus region is awake: main.ts's own life runs it. When the focus moves on, the region it left
// keeps a life of its own on the stage the view draws it with (`view.sea.stageFor(id)`), so the people
// there do not vanish as the view crosses a channel. Its people are carried from one life to the next
// (src/life/people/carry.ts), both ways, so nobody watching sees them jump:
//
//   - on a desktop it stays awake until another region is left or the player comes back to it; its
//     life runs without mischief, raids, the garrison, sounds or the game's notes (nothing there burns
//     or is raided, and only the focus is heard);
//   - on a phone its people go home: each walks, hurrying, to their own door and goes in (the crowd's
//     `homeward`), with the clock left alone, and once nobody is out of doors it sleeps. Most are in
//     within ten seconds; the far ones of a big town take longer, and nobody vanishes in the open (a
//     safety limit of a minute ends it whatever happens).
//
// Each awake region has its own signals, started from the empire's calendar, so its sun and wind are
// the focus region's.

import type { LifeStage, System } from '@/life/api';
import { allSystems } from '@/life/discover';
import { createLife, type Life } from '@/life/runtime';
import { createSignals, type TownSignals } from '@/life/signals';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { crowdOf } from '@/life/doors/table';
import { carryPeople } from '@/life/people/carry';
import type { Crowd } from '@/life/people/crowd';
import type { RegionId } from '../api';

/** Seconds a phone keeps a region left behind awake at least (its people turning for home), and at most. */
export const INDOORS_S = 10;
export const INDOORS_MAX_S = 60;

/** Systems that run only where the player is: mischief, raids, the garrison, sound, the notes. */
const FOCUS_ONLY = /^(mischief|raid|garrison|sound|feedback|launched-news|empire)/;

/** The systems an awake region other than the focus runs. */
export function awakeSystems(all: readonly System[] = allSystems()): System[] {
  return all.filter((s) => !FOCUS_ONLY.test(s.id));
}

export interface Awake {
  /** The focus left this region: keep it awake on its stage (null: the view is not drawing it, so it sleeps). */
  left(id: RegionId, stage: LifeStage | null, plans: { shape: ShapePlan; dressing: DressingPlan } | null, seed: number, calendar: number, people?: Crowd | null): void;
  /** The crowd of an awake region (to carry its people back to the focus), or null. */
  crowd(id: RegionId): Crowd | null;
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
  stage: LifeStage;
  /** Seconds it has been going home (phones), or -1 (a desktop: awake). */
  home: number;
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

  /** A phone's region left behind has nobody out of doors any more (or has waited as long as it may). */
  const allIn = (r: Running): boolean => {
    if (r.home < 0) return false;
    if (r.home >= INDOORS_MAX_S) return true;
    const crowd = crowdOf(r.stage);
    return crowd ? r.home >= 1 && crowd.outdoors() === 0 : r.home >= INDOORS_S;
  };

  return {
    left(id, stage, plans, seed, calendar, people = null) {
      // One region awake besides the focus: the one left last.
      for (const r of running) sleep(r);
      running = [];
      if (!stage || !plans) return;
      const signals = createSignals(seed, { at: calendar });
      // Its people carried over from the life that ran it as the focus: nobody jumps.
      carryPeople(stage, people);
      const life = createLife(stage, signals, { systems });
      life.sync({ shape: plans.shape, dressing: plans.dressing });
      running.push({ id, life, signals, stage, home: opts.desktop ? -1 : 0 });
      // A phone: they go home from the first moment (before anybody waiting out of sight steps out).
      if (!opts.desktop) {
        const crowd = crowdOf(stage);
        if (crowd) crowd.homeward = true;
      }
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
        // (A crowd made only at the life's first frames goes home from then on, before it steps.)
        const crowd = r.home >= 0 ? crowdOf(r.stage) : null;
        if (crowd && !crowd.homeward) crowd.homeward = true;
        const step = r.signals.advance(dt);
        r.life.update(step);
        if (r.home < 0) continue;
        r.home += step;
        if (allIn(r)) gone = true;
      }
      if (gone) {
        const asleep = running.filter(allIn);
        for (const r of asleep) sleep(r);
        running = running.filter((r) => !asleep.includes(r));
      }
    },
    crowd(id) {
      const r = running.find((x) => x.id === id);
      return r ? crowdOf(r.stage) : null;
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
