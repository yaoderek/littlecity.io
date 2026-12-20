// (Tiles 2) A tile builder off the page's thread (docs/performance/05-quadtree-tiles.md §4.8, Sodium's chunk-builder
// threads): it holds a copy of the chart's heights and grounds (patched by rectangle on edits) and of the style values,
// builds the tiles it is sent (./tile-build.ts runJob, the same functions as the main thread) and sends each back
// packed in a transferred buffer. Buffers given back after their upload are reused.

import { createTileHost, type ToWorker } from './tile-build';

const host = createTileHost();
const post = (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage.bind(self);
self.onmessage = (e: MessageEvent<ToWorker>) => {
  try {
    const r = host.handle(e.data);
    if (r) post(r, [r.buffer]);
  } catch (err) {
    // A job that failed answers with no parts: the main thread builds that tile itself.
    if (e.data.t === 'job') post({ id: e.data.job.id, buffer: new ArrayBuffer(0), parts: [], error: NaN, ms: 0, failed: String(err) });
  }
};
