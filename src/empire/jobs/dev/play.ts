// The jobs' debug address (dev server only): the game with a stand-in empire, dropped straight into a job.
//
//   /src/empire/jobs/dev/play.html?scenario=grown-harbour&job=fishing
//   /src/empire/jobs/dev/play.html?scenario=grown-farming&season=autumn&job=harvest
//
// &bounty=shoals fishes off a Rich shoals island; &time=night holds the time of day; &job=none plays the
// town with the hand buttons and no job begun. window.__jobs is the running jobs (frame, debug()).

import { attachEmpire, empireOf } from '@/empire/stage';
import type { Bounty } from '@/empire/api';
import type { TimeHold, SignalsDriver } from '@/life/api';
import { crowdOf } from '@/life/doors/table';
import type { TownView } from '@/render/api';
import { createEmpireJobs } from '../index';
import { isFishing } from '../fishing';
import { harvestHandOf } from '../harvest';
import { livingTownOf } from '@/life/people/reach';
import { fakeEmpire } from '../testing';
import type { FrameSession } from '../frame';

interface Lc {
  view: TownView;
  ui: { el: HTMLElement } | null;
  signals: SignalsDriver;
}

const params = new URLSearchParams(location.search);
const lc = await new Promise<Lc>((done) => {
  const look = (): void => {
    const x = (window as { __lc?: Lc }).__lc;
    if (x?.view && x.ui) done(x);
    else setTimeout(look, 100);
  };
  look();
});
const { view } = lc;
if (!empireOf(view.stage)) attachEmpire(view.stage, fakeEmpire(7, (params.get('bounty') as Bounty | null) ?? 'island'));
const time = params.get('time');
if (time) lc.signals.hold(time as TimeHold);

// A stand-in session: a frame loop of its own, and a camera nobody else takes meanwhile.
const frames = new Set<(dt: number, real: number) => void>();
let last = performance.now();
const loop = (now: number): void => {
  const real = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  for (const fn of frames) fn(real, real);
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
const session: FrameSession = {
  onFrame(fn) {
    frames.add(fn);
    return () => frames.delete(fn);
  },
  holdCamera: () => undefined,
};
const jobs = createEmpireJobs({ view, session, parent: lc.ui!.el });
(window as { __jobs?: unknown }).__jobs = jobs;

const job = params.get('job') ?? 'fishing';
const begin = (): void => {
  const crowd = crowdOf(view.stage);
  if (job === 'fishing') {
    const fisher = crowd?.people.find(isFishing);
    if (fisher && jobs.frame.start('fishing', { at: 'pier', person: fisher })) return;
  }
  if (job === 'harvest') {
    const board = livingTownOf(view.stage)?.town.board;
    const hand = board && crowd?.people.find((p) => harvestHandOf(board, p) !== null);
    if (hand && jobs.frame.start('harvest', { person: hand })) return;
  }
  if (job !== 'none') setTimeout(begin, 400);
};
if (job !== 'none') setTimeout(begin, 1500);
