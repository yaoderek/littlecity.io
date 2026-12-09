// Empire's jobs, put together (design 9.6, 10; CONTRACTS 3.5): the frame, fishing and harvest registered
// with it, and the hand buttons over residents whose work the player can take over. The session (or the
// interface) makes one when an empire is being played; Free build never does.
//
//   const jobs = createEmpireJobs({ view, session, parent: ui.el, hud });
//   jobs.frame.register(cannonJob);                 // the pieces owner's
//   jobs.startFishingAt(seaPos, heading);           // the voyage owner's: from a ship's deck at a shoal

import { SEA_Y } from '@/core/grid';
import type { SeaPos } from '../api';
import { cannonTarget, createCannonJob } from './cannon';
import { onCannonTap } from '@/life/empire/cannon-guns';
import type { Job } from '../api';
import { createFishing } from './fishing';
import { createHarvest } from './harvest';
import { createJobFrame, type FrameSession, type JobFrame, type JobFrameHost } from './frame';
import { createHandButtons } from './hand';
import { empireOf } from '../stage';

export type { JobFrame, JobFrameHost } from './frame';
export type { FishingTarget } from './fishing';
export type { HarvestTarget } from './harvest';

export interface EmpireJobsHost extends JobFrameHost {
  session: FrameSession & { toRender?(p: SeaPos): [number, number] };
  hud?: { hide(on: boolean): void; readonly hidden?: boolean };
}

export interface EmpireJobs {
  readonly frame: JobFrame;
  /** For tests and pictures: what the running jobs are doing. */
  debug(): unknown;
  /**
   * Fishing from a ship's deck at a shoal at sea (design 8.3): the eye at `sea` (a sea position), `deck`
   * units above the water, looking `heading` (degrees, CameraPose.yaw's convention). False if a job runs.
   */
  startFishingAt(sea: SeaPos, heading?: number, deck?: number): boolean;
  dispose(): void;
}

/** The canvas's size in CSS pixels. */
const sizeOf = (canvas: HTMLCanvasElement): { w: number; h: number } => {
  const r = canvas.getBoundingClientRect();
  return { w: Math.max(1, r.width || canvas.clientWidth || window.innerWidth), h: Math.max(1, r.height || canvas.clientHeight || window.innerHeight) };
};
const phone = (): boolean => Math.min(window.innerWidth, window.innerHeight) < 600;

export function createEmpireJobs(host: EmpireJobsHost): EmpireJobs {
  const frame = createJobFrame(host);
  const size = (): { w: number; h: number } => sizeOf(host.view.canvas);
  const fishing = createFishing({ stage: host.view.stage, size, phone, openSea: () => (host.view as { sea?: unknown }).sea !== undefined });
  // (The session opens view.sea whenever an empire is played on a view that has one: CONTRACTS 3.2.)
  frame.register(fishing);
  const rough = (): boolean => {
    const q = host.view.quality?.();
    return q !== undefined && q.levels[q.level]?.rough === true;
  };
  const harvest = createHarvest({ stage: host.view.stage, size, phone, rough });
  frame.register(harvest);
  // The pieces owner's cannon (design 10): tapping a gun during a raid puts the player behind it; so does
  // the hand over a gunner. The helm is registered by the sea.
  frame.register(createCannonJob() as Job<never>);
  const offCannon = onCannonTap(host.view.stage, (cell) => {
    const target = cannonTarget(host.view.stage, cell);
    if (target && !frame.active) frame.start('cannon', target);
  });
  const hands = createHandButtons({
    view: host.view,
    frame,
    parent: host.parent,
    empire: () => host.empire ?? empireOf(host.view.stage),
    hidden: () => host.hud?.hidden === true,
  });
  const offFrame = host.session.onFrame(() => hands.frame());
  return {
    frame,
    debug: () => ({ fishing: fishing.debug(), harvest: harvest.debug(), eye: host.view.getEyeCamera() }),
    startFishingAt(sea, heading = 0, deck = 0.3) {
      const [x, z] = host.session.toRender?.(sea) ?? [sea.sx, sea.sz];
      // CameraPose.yaw looks along (−sin, −cos); a person's heading along (sin, cos).
      const h = ((heading + 180) * Math.PI) / 180;
      return frame.start('fishing', { at: 'deck', x, y: SEA_Y + deck, z, heading: h, shoal: true });
    },
    dispose() {
      offCannon();
      offFrame();
      hands.dispose();
      frame.dispose();
    },
  };
}
