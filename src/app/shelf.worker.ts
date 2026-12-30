// (Platform 39) What is written of an Empire while it is played, made off the page (./shelf.ts). Owner: Engine.
// `from`, `to`: the older copy. A browser copies a record only by reading it back whole and writing it again: 40 to 60 ms of a long
// town's page, every time it was saved. (Home 43) `rec`: the record itself, handed over as numbers (src/world/big/save.ts), and the
// older copy with it. Here nobody waits for it. One job, and the worker is done with (what it read goes with it).

import { unpackRecord, type PackedRecord } from '@/world/big/save';
import { copyRecord, keepRecord, openShelfDb } from './shelf-db';

export type ToShelf = { from: string; to: string } | { rec: PackedRecord; before: string };
const self_ = globalThis as unknown as { onmessage: ((e: MessageEvent<ToShelf>) => void) | null; postMessage(m: unknown): void };

self_.onmessage = (e) => {
  void (async () => {
    try {
      const m = e.data, rec = 'rec' in m ? unpackRecord(m.rec) : null;
      const db = await openShelfDb(globalThis.indexedDB);
      if ('rec' in m) await keepRecord(db, rec!, m.before);
      else await copyRecord(db, m.from, m.to);
      db.close();
      self_.postMessage(true);
    } catch {
      self_.postMessage(false);
    }
  })();
};
