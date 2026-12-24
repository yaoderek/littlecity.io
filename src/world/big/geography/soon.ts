// (Platform 17) The chart's geography (./geography.ts) is the same on every seed and took 180 ms of the page's start.
// `geographySoon` makes it in a worker while the page makes the near sea, and keeps it (`keepGeography`), so the
// chart laid next finds it made. Where there is no worker, or it fails or is slow, the page makes it itself as before.

import { keepGeography, type Geography, type Land } from './geography';

/**
 * Longest the page waits for the worker (ms) before making the geography itself: a guard against a stalled worker only.
 * A worker that is merely slow is waited for, because the page making it again from the start is slower still: at 4 s,
 * a slow machine gave up on a worker a second from done and spent six seconds of its own on the same geography.
 */
const WAIT_MS = 20000;

const asked = new Map<Land, Promise<void>>();

/** Starts the worker (once a page for a land); settles when its geography is kept, or the page is to make its own. */
export function geographySoon(land: Land): Promise<void> {
  const was = asked.get(land);
  if (was) return was;
  const soon = new Promise<void>((resolve) => {
    if (typeof Worker !== 'function') return resolve();
    let w: Worker;
    try {
      w = new Worker(new URL('./geography.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      return resolve();
    }
    const done = (): void => {
      clearTimeout(late);
      w.terminate();
      resolve();
    };
    const late = setTimeout(done, WAIT_MS);
    w.onmessage = (e: MessageEvent<Geography>) => {
      const g = e.data;
      if (g && g.height instanceof Uint8Array && g.material instanceof Uint8Array && g.shelf instanceof Uint8Array && g.trees instanceof Int32Array) keepGeography(g, land);
      done();
    };
    w.onerror = done;
    w.postMessage({ land });
  });
  asked.set(land, soon);
  return soon;
}
