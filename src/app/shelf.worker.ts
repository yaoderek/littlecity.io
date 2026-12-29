// (Platform 39) The older copy of an Empire, made off the page (./shelf.ts `copy`). Owner: Engine.
// A browser copies a record only by reading it back whole and writing it again: 40 to 60 ms of a long town's page, every time
// it was saved. Here nobody waits for it. One copy, and the worker is done with (what it read goes with it).

import { copyRecord, openShelfDb } from './shelf-db';

const self_ = globalThis as unknown as { onmessage: ((e: MessageEvent<{ from: string; to: string }>) => void) | null; postMessage(m: unknown): void };

self_.onmessage = (e) => {
  void (async () => {
    try {
      const db = await openShelfDb(globalThis.indexedDB);
      await copyRecord(db, e.data.from, e.data.to);
      db.close();
      self_.postMessage(true);
    } catch {
      self_.postMessage(false);
    }
  })();
};
