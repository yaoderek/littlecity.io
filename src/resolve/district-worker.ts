// (Platform 33) The page's side of the district worker (./district-work.ts).
import type { DistrictJob, DistrictResult, DistrictWorker } from './district-work';

/** Jobs out at once: one being worked out and one waiting, so it never idles until the page looks again. */
const DEPTH = 2;

/** A worker for districts, or null where there is none (the tests in Node, an old browser): the page works them out. */
export function createDistrictWorker(): DistrictWorker | null {
  if (typeof Worker !== 'function') return null;
  let worker: Worker;
  try {
    worker = new Worker(new URL('./district.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
  let out = 0;
  let broken = false;
  /** What came, not yet opened: a message's data is copied into the page only when it is read, so `take` pays, in its frame. */
  const came: MessageEvent<DistrictResult>[] = [];
  const giveUp = (why: string): void => {
    if (broken) return;
    broken = true;
    came.length = 0;
    worker.terminate();
    console.warn(`districts are worked out on the page: ${why}`);
  };
  worker.onmessage = (e: MessageEvent<DistrictResult>) => {
    out--;
    came.push(e);
  };
  worker.onerror = (e) => giveUp(e.message || 'the worker did not start');
  worker.onmessageerror = () => giveUp('a result could not be read');
  return {
    get broken() {
      return broken;
    },
    free: () => (broken ? 0 : DEPTH - out - came.length),
    post(job: DistrictJob) {
      out++;
      worker.postMessage(job);
    },
    take() {
      const r = came.shift()?.data ?? null;
      if (r?.failed === undefined) return r;
      giveUp(r.failed);
      return null;
    },
    giveUp,
  };
}
