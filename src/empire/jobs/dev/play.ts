// The jobs' debug address (dev server only): a throwaway empire on one world, dropped straight into a job.
//
//   /src/empire/jobs/dev/play.html?empire=new&seed=3&job=felling     the tree nearest the landing's fire
//   /src/empire/jobs/dev/play.html?empire=new&seed=3&job=fishing     from the rocks at the landing
//
// &time=night holds the time of day; &job=none plays the town with the hand buttons and no job begun.
// window.__jobs is the running jobs (frame, offers(), take(), felled(), debug()).

import type { TimeHold, SignalsDriver } from '@/life/api';
import type { EmpireJobs } from '../index';

interface Lc {
  signals: SignalsDriver;
  jobs: EmpireJobs | null;
}

const params = new URLSearchParams(location.search);
const lc = await new Promise<Lc>((done) => {
  const look = (): void => {
    const x = (window as { __lc?: Lc }).__lc;
    if (x?.jobs) done(x);
    else setTimeout(look, 100);
  };
  look();
});
const jobs = lc.jobs!;
(window as { __jobs?: unknown }).__jobs = jobs;
const time = params.get('time');
if (time) lc.signals.hold(time as TimeHold);

const job = params.get('job') ?? 'felling';
const begin = (): void => {
  const offers = jobs.offers().filter((o) => o.job === job);
  // Fishing: the rocks (or whoever fishes there); felling: the first tree offered.
  const o = offers.find((x) => x.rock) ?? offers[0];
  if (o) {
    jobs.take(o);
    if (jobs.frame.active) return;
  }
  setTimeout(begin, 400);
};
if (job !== 'none') setTimeout(begin, 1500);
