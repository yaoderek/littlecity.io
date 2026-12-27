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

/** Where made things are kept between visits (src/app/near-keep.ts). */
interface Keep {
  get(key: string): Promise<unknown>;
  put(key: string, made: unknown): void;
}

const asked = new Map<Land, Promise<void>>();

/** Starts the worker (once a page for a land); settles when its geography is kept, or the page is to make its own. */
export function geographySoon(land: Land, keep?: Keep | null): Promise<void> {
  const was = asked.get(land);
  if (was) return was;
  const key = `land:${land}`;
  const soon = (async (): Promise<void> => {
    // (Platform 36) As this build made it on an earlier visit, if the page kept it: the worker's seven tenths of a second.
    const g = await keep?.get(key).catch(() => null);
    if (whole(g)) return keepGeography(g, land);
    const made = await fromWorker(land);
    if (made) keep?.put(key, made);
  })();
  asked.set(land, soon);
  return soon;
}

const whole = (v: unknown): v is Geography => {
  const g = v as Partial<Geography> | null | undefined;
  return !!g && g.height instanceof Uint8Array && g.material instanceof Uint8Array && g.shelf instanceof Uint8Array && g.trees instanceof Int32Array;
};

/** Made in the worker and kept for the page (null: the page is to make its own). */
function fromWorker(land: Land): Promise<Geography | null> {
  return new Promise((resolve) => {
    if (typeof Worker !== 'function') return resolve(null);
    let w: Worker;
    try {
      w = new Worker(new URL('./geography.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      return resolve(null);
    }
    const done = (g: Geography | null): void => {
      clearTimeout(late);
      w.terminate();
      resolve(g);
    };
    const late = setTimeout(() => done(null), WAIT_MS);
    w.onmessage = (e: MessageEvent<Geography>) => {
      const g = whole(e.data) ? e.data : null;
      if (g) keepGeography(g, land);
      done(g);
    };
    w.onerror = () => done(null);
    w.postMessage({ land });
  });
}
