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
