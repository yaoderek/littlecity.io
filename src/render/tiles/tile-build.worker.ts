// (Tiles 2) A tile builder off the page's thread (docs/performance/05-quadtree-tiles.md §4.8, Sodium's chunk-builder
// threads): it holds a copy of the chart's heights and grounds (patched by rectangle on edits) and of the style values,
// builds the tiles it is sent (./tile-build.ts runJob, the same functions as the main thread) and sends each back
// packed in a transferred buffer. Buffers given back after their upload are reused.

import { Rest } from '@/core/rest';
import { createTileHost, type ToWorker } from './tile-build';

const host = createTileHost();
const post = (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage.bind(self);
// (Platform 33) Each builder sat on some 30 MB of what its last tiles were made from (src/core/rest.ts).
// (Platform 35) Asked again from 8 s after the last time: a minute apart, what it dropped after the opening's film (its first
// burst is under the loader) stayed: 490 MB in Safari. And every so many tiles while it builds, or they pile up to the same.
const rest = new Rest(3000, undefined, 8000);
const GLANCE = 8;
let built = 0;
let watching = false;
const watch = (): void => {
  watching = rest.rest(performance.now());
  if (watching) setTimeout(watch, 1000);
};
self.onmessage = (e: MessageEvent<ToWorker>) => {
  rest.worked(performance.now());
  if (!watching) {
    watching = true;
    setTimeout(watch, 1000);
  }
  try {
    const r = host.handle(e.data);
    if (e.data.t === 'job' && ++built % GLANCE === 0) rest.glance();
    if (r) post(r, [r.buffer]);
  } catch (err) {
    // A job that failed answers with no parts: the main thread builds that tile itself.
    if (e.data.t === 'job') post({ id: e.data.job.id, buffer: new ArrayBuffer(0), parts: [], error: NaN, ms: 0, failed: String(err) });
  }
};
