// Where Empires are kept: their own IndexedDB database (never Free build's). Owner: Engine.
//
// What it promises (Platform 37), for a save is never lost:
//   - a read that failed is told apart from nothing being there (UNREAD), so that a new Empire is never begun over one
//     the browser could not read just then;
//   - a write is done only once the browser has it (the transaction complete, not the request alone: a full disk is
//     said at the end); the record it replaces is kept beside it in the same transaction, all of it or nothing;
//   - (Platform 39) in play the older copy is made first, by a worker and in a transaction of its own (`copy`), and only then
//     is the new record written: wherever that is cut short, what stood there stands whole under one name or both;
//   - a write as the page closes is handed over whole at once: nothing of it waits for a page that is gone;
//   - a connection the browser dropped (a phone's page left for a while) is opened again.

import type { EmpireRecord } from '@/world/big/save';
import { complete, openShelfDb, request, STORE } from './shelf-db';

/** The record could not be read (it may well be there): never to be taken for an empty shelf. */
export const UNREAD = Symbol('unread');

/** Where records are kept. Every call resolves; nothing here throws. */
export interface Shelf {
  /** The record, null when there is none, UNREAD when the browser could not say. */
  get(id: string): Promise<unknown>;
  /** Whether there is one, without reading it (true when the browser could not say). */
  has?(id: string): Promise<boolean>;
  /**
   * What stands under `from` is put under `to` as well, off the page (./shelf.worker.ts). False when that could not be done
   * (no worker, no room, too slow): nothing is changed then, and `put` with `before` does it on the page.
   */
  copy?(from: string, to: string): Promise<boolean>;
  /** `before`: the id what stood there is kept under. Without it the write is handed over at once (the page may be closing). */
  put(rec: EmpireRecord | (Record<string, unknown> & { id: string }), before?: string): Promise<boolean>;
}

/** Longest a copy is waited for (ms) before the page makes it itself. */
const COPY_MS = 8000;

function copyAway(from: string, to: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof Worker !== 'function') return resolve(false);
    let w: Worker;
    try {
      w = new Worker(new URL('./shelf.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      return resolve(false);
    }
    const done = (ok: boolean): void => {
      clearTimeout(late);
      w.terminate();
      resolve(ok);
    };
    const late = setTimeout(() => done(false), COPY_MS);
    w.onmessage = (e: MessageEvent<unknown>) => done(e.data === true);
    w.onerror = () => done(false);
    w.postMessage({ from, to });
  });
}

/** The empire's own database, or null where the browser will not keep one (storage blocked). */
export async function openShelf(idb: IDBFactory | null | undefined = globalThis.indexedDB): Promise<Shelf | null> {
  if (!idb) return null;
  const connect = (): Promise<IDBDatabase> => openShelfDb(idb);
  let db: IDBDatabase | null;
  try {
    db = await connect();
  } catch {
    return null;
  }
  /** Asked again once on a new connection, should this one have been dropped. */
  const twice = async <T>(run: (d: IDBDatabase) => Promise<T>): Promise<T> => {
    // (The first go is made before anything is waited for: the page may be closing.)
    const used = db;
    if (used) {
      try {
        return await run(used);
      } catch {
        used.close();
        if (db === used) db = null;
      }
    }
    return run((db ??= await connect()));
  };
  return {
    async get(id) {
      try {
        return await twice(async (d) => (await request(d.transaction(STORE, 'readonly').objectStore(STORE).get(id))) ?? null);
      } catch {
        return UNREAD;
      }
    },
    async has(id) {
      try {
        return (await twice(async (d) => request(d.transaction(STORE, 'readonly').objectStore(STORE).count(id)))) > 0;
      } catch {
        return true;
      }
    },
    copy: copyAway,
    async put(rec, before) {
      // (Asked again, it goes alone: a disk with room for one more record and not for two still keeps the newest.)
      let beside = before;
      try {
        await twice((d) => {
          const tx = d.transaction(STORE, 'readwrite');
          const store = tx.objectStore(STORE);
          const under = beside;
          beside = undefined;
          if (under !== undefined) {
            const was = store.get(rec.id);
            was.onsuccess = () => {
              if (was.result) store.put({ ...(was.result as Record<string, unknown>), id: under });
            };
          }
          store.put(rec);
          const done = complete(tx);
          if (under === undefined) tx.commit?.();
          return done;
        });
        return true;
      } catch {
        return false;
      }
    },
  };
}
