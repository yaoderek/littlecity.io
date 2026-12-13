// Empire's jobs on one world (design 9; docs/lights/CONTRACTS.md, Stage 1): the frame that runs one job
// from a person's own eyes at a time: the helm, the cannon and the flagship register with it where they
// start (src/life/lights/sea, battle; the gun in src/app/lights.ts). The shell makes one when an empire is
// played (src/app/lights.ts, startLightsJobs) and calls `step` once a frame; Free build never does.
//
// The first-person fishing, felling and harvest were deleted (order Home 02b, "third person everything"):
// a tree is felled, a spar carried and a crop picked by a person of the town the player lends a hand
// (src/life/lights/work/lend.system.ts).

import type { TownView } from '@/render/api';
import { createJobFrame, type JobFrame } from './frame';
import type { JobsEmpire } from './types';

export type { JobFrame, JobFrameHost } from './frame';
export type { JobsEmpire } from './types';

export interface EmpireJobsHost {
  view: TownView;
  /** Where the layers go: the interface's root. */
  parent: HTMLElement;
  /** Puts the tray and the rest of the interface away while a job runs. */
  hud?: { hide(on: boolean): void; readonly hidden?: boolean };
  /** The empire being played. */
  empire(): JobsEmpire | null;
  track?(event: string, props: Record<string, string | number>): void;
}

export interface EmpireJobs {
  readonly frame: JobFrame;
  /** Once a frame, from the shell: the town's step and the real time that passed (seconds). */
  step(dt: number, real: number): void;
  /** For tests and pictures: the running job. */
  debug(): unknown;
  dispose(): void;
}

export function createEmpireJobs(host: EmpireJobsHost): EmpireJobs {
  const frame = createJobFrame({ view: host.view, parent: host.parent, empire: host.empire, ...(host.hud ? { hud: host.hud } : {}), ...(host.track ? { track: host.track } : {}) });
  // The worker's eye drawn once ahead of time (its shaders built while the page is idle), so the glide
  // down to it does not open on a stalled or blank frame.
  const prep = window.setTimeout(() => void host.view.prepareEye?.(), 4000);
  return {
    frame,
    step(dt, real) {
      frame.step(dt, real);
    },
    debug: () => ({ active: frame.active, eye: host.view.getEyeCamera() }),
    dispose() {
      window.clearTimeout(prep);
      frame.dispose();
    },
  };
}
