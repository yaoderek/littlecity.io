// (Platform 31, Derek's notes M2) The near sea (the home island, the survivor towns grown by the town maker: 0.7 to 1 s,
// one task that froze the page) is made in a worker while the page fetches the Empire's content, as the chart's
// geography already is (src/world/big/geography/soon.ts). `nearSoon` settles with the world the worker made, or null when there is
// no worker, it failed or it is slow: the page then makes it itself, as before. A copy kept from an earlier visit
// (src/world/big/empire-world.ts `generateEmpireWorldSoon`) is taken before this is waited for.

import type { Shape } from '@/world/big/empire-world';

/** Longest the page waits for the worker (ms) before making the near sea itself. */
const WAIT_MS = 6000;

export function nearSoon(seed: number, opts: { nations?: boolean; landing?: Shape }): Promise<unknown> {
  return new Promise((resolve) => {
    if (typeof Worker !== 'function') return resolve(null);
    let w: Worker;
    try {
      w = new Worker(new URL('./near.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      return resolve(null);
    }
    const done = (v: unknown): void => {
      clearTimeout(late);
      w.terminate();
      resolve(v);
    };
    const late = setTimeout(() => done(null), WAIT_MS);
    w.onmessage = (e: MessageEvent<unknown>) => done(e.data);
    w.onerror = () => done(null);
    w.postMessage({ seed, nations: opts.nations, landing: opts.landing });
  });
}
