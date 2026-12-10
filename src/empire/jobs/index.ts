// Empire's jobs on one world, put together (design 9; docs/lights/CONTRACTS.md, Stage 1): the frame,
// fishing and felling registered with it, the hand buttons, and the felled trees drawn in the town.
// The shell makes one when an empire is played (src/app/lights.ts, startLightsJobs) and calls `step`
// once a frame; Free build never does.
//
// Harvest, shearing, herbs, honey, the wreck dive, the cannon and the helm still compile here but are
// not registered: later stages re-point them.

import { SEA_Y, type CellKey } from '@/core/grid';
import type { TownView } from '@/render/api';
import type { ShapePlan } from '@/resolve/plan';
import { felledOf, type Felled } from './felled';
import { createFelling } from './felling';
import { createFishing } from './fishing';
import { createJobFrame, type JobFrame } from './frame';
import { createHandButtons, type Offer } from './hand';
import type { ShoreRock } from './rocks';
import type { Job, JobsEmpire } from './types';
import { createWoods } from './woods';

export type { JobFrame, JobFrameHost } from './frame';
export type { FishingTarget } from './fishing';
export type { FellingTarget } from './felling';
export type { JobsEmpire } from './types';
export type { Offer } from './hand';

export interface EmpireJobsHost {
  view: TownView;
  /** Where the layers go: the interface's root. */
  parent: HTMLElement;
  /** Puts the tray and the rest of the interface away while a job runs. */
  hud?: { hide(on: boolean): void; readonly hidden?: boolean };
  /** The empire being played (its `jobPaid`, and its place for the jobs' state). */
  empire(): JobsEmpire | null;
  /** The town's plans now. */
  shape(): ShapePlan | null;
  /** The world's seed. */
  seed(): number;
  /** The player's light: work is offered only on clear columns. */
  clear?(x: number, z: number): boolean;
  /** The rocks at the landing to fish from (./rocks.ts shoreRock), or null. */
  rock?(): ShoreRock | null;
  /** Clock ms (the felled trees grow back on it); Date.now by default. */
  now?(): number;
  track?(event: string, props: Record<string, string | number>): void;
}

export interface EmpireJobs {
  readonly frame: JobFrame;
  /** Once a frame, from the shell: the town's step and the real time that passed (seconds). */
  step(dt: number, real: number): void;
  /** The felled trees (for tests and pictures). */
  felled(): Felled | null;
  /** For tests and the dev page: the work on offer now (on screen or not), and starting one as its hand would. */
  offers(): Offer[];
  take(o: Offer): void;
  /** For tests and pictures: what the running jobs are doing. */
  debug(): unknown;
  /**
   * Fishing from a boat's deck at a shoal (design 9): the eye at (sx, sz) on the water, `deck` units above
   * it, looking `heading` (degrees, CameraPose.yaw's convention). False if a job runs.
   */
  startFishingAt(sea: { sx: number; sz: number }, heading?: number, deck?: number): boolean;
  dispose(): void;
}

/** The canvas's size in CSS pixels. */
const sizeOf = (canvas: HTMLCanvasElement): { w: number; h: number } => {
  const r = canvas.getBoundingClientRect();
  return { w: Math.max(1, r.width || canvas.clientWidth || window.innerWidth), h: Math.max(1, r.height || canvas.clientHeight || window.innerHeight) };
};
const phone = (): boolean => Math.min(window.innerWidth, window.innerHeight) < 600;

/** The jobs' state kept for an empire without a place of its own in its snapshot (lost on reload). */
const mine = new WeakMap<JobsEmpire, Record<string, unknown>>();

export function createEmpireJobs(host: EmpireJobsHost): EmpireJobs {
  const now = host.now ?? (() => Date.now());
  const frame = createJobFrame({ view: host.view, parent: host.parent, empire: host.empire, ...(host.hud ? { hud: host.hud } : {}), ...(host.track ? { track: host.track } : {}) });
  const size = (): { w: number; h: number } => sizeOf(host.view.canvas);
  const stage = host.view.stage;

  // The felled trees, kept in the empire's snapshot (or here, for one without a place for them).
  let felledFor: JobsEmpire | null = null;
  let felled: Felled | null = null;
  const felledNow = (): Felled | null => {
    const e = host.empire();
    if (!e) return null;
    if (e !== felledFor) {
      felledFor = e;
      let store = e.kept?.('jobs');
      if (!store) {
        store = mine.get(e) ?? {};
        mine.set(e, store);
      }
      felled = felledOf(store);
    }
    return felled;
  };
  let holding: CellKey | null = null;
  const woods = createWoods({ stage, shape: host.shape, felled: felledNow, now, busy: () => holding });

  const fishing = createFishing({ stage, size, phone, seed: host.seed, openSea: () => true });
  const felling = createFelling({
    stage,
    shape: host.shape,
    size,
    phone,
    now,
    seed: host.seed,
    felled: (cell) => felledNow()?.fell(cell, now()),
    hold(cell) {
      holding = cell;
      // Let go: the woods take the felled tree over in the same frame (no tree standing for a moment).
      if (cell === null) woods.refresh();
    },
  });
  // The worker's eye drawn once ahead of time (its shaders built while the page is idle), so the glide
  // down to it does not open on a stalled or blank frame.
  const prep = window.setTimeout(() => void host.view.prepareEye?.(), 4000);
  frame.register(fishing as Job<never>);
  frame.register(felling as Job<never>);
  const hands = createHandButtons({
    view: host.view,
    frame,
    parent: host.parent,
    empire: host.empire,
    hidden: () => host.hud?.hidden === true,
    shape: host.shape,
    ...(host.clear ? { clear: host.clear } : {}),
    ...(host.rock ? { rock: host.rock } : {}),
    felled: felledNow,
  });
  return {
    frame,
    step(dt, real) {
      frame.step(dt, real);
      woods.frame();
      hands.frame();
    },
    felled: felledNow,
    offers: () => hands.offers(),
    take: (o) => hands.take(o),
    debug: () => ({ fishing: fishing.debug(), felling: felling.debug(), eye: host.view.getEyeCamera(), felled: felledNow()?.cells() ?? [] }),
    startFishingAt(sea, heading = 0, deck = 0.3) {
      // CameraPose.yaw looks along (−sin, −cos); a person's heading along (sin, cos).
      const h = ((heading + 180) * Math.PI) / 180;
      return frame.start('fishing', { at: 'deck', x: sea.sx, y: SEA_Y + deck, z: sea.sz, heading: h, shoal: true });
    },
    dispose() {
      window.clearTimeout(prep);
      hands.dispose();
      frame.dispose();
      woods.dispose();
    },
  };
}
