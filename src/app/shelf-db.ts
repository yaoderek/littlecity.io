// The Empires' database itself: what the page (./shelf.ts) and the worker that makes the older copy (./shelf.worker.ts) share.
// Owner: Engine.

const DB = 'little-city-lights';
export const STORE = 'empires';

export const request = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

export const complete = (tx: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
  });

/** The empire's own database, opened. */
export function openShelfDb(idb: IDBFactory): Promise<IDBDatabase> {
  const open = idb.open(DB, 1);
  open.onupgradeneeded = () => {
    if (!open.result.objectStoreNames.contains(STORE)) open.result.createObjectStore(STORE, { keyPath: 'id' });
  };
  return request(open);
}

/** The record under `from` is kept under `to` too: all of it or nothing. */
export function copyRecord(db: IDBDatabase, from: string, to: string): Promise<void> {
  const tx = db.transaction(STORE, 'readwrite'), store = tx.objectStore(STORE), was = store.get(from);
  was.onsuccess = () => {
    if (was.result) store.put({ ...(was.result as Record<string, unknown>), id: to });
  };
  return complete(tx);
}

/**
 * (Home 43) A record put in its place, what stood there kept under `before`: all of it or nothing. Never over a newer one, which the
 * page wrote as it was left (one from later than now is a clock put back, and no reason).
 */
export function keepRecord(db: IDBDatabase, rec: { id: string; saved: number }, before: string): Promise<void> {
  const tx = db.transaction(STORE, 'readwrite'), store = tx.objectStore(STORE), was = store.get(rec.id);
  was.onsuccess = () => {
    const at = (was.result as { saved?: unknown } | undefined)?.saved;
    if (typeof at === 'number' && at > rec.saved && at <= Date.now()) return;
    if (was.result) store.put({ ...(was.result as Record<string, unknown>), id: before });
    store.put(rec);
  };
  return complete(tx);
}
