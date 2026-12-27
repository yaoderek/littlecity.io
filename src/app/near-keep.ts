// (Platform 17b) The near sea kept between loads. Making it (src/world/big/empire-world.ts `nearWorld`: the home island,
// the survivor towns grown by the town maker) took 0.75 to 1 s of every Empire's start, a saved one's too, and it is the
// same for a seed every time. A copy (about 170 KB) is kept in its own database, under the build's own name: the page's
// entry script is named by a hash of everything it loads (a change anywhere in the generator, the town maker or what
// they import renames it), so a copy made by another build is never read. One copy is kept, and (Platform 36) one of the
// chart's geography, 3 MB, the same for every Empire (`land:`); a dev server keeps none.
//
// Every call resolves; nothing here throws. Storage blocked, full or wiped: the sea is made, as before.

import type { NearKeep } from '@/world/big/empire-world';

const DB = 'little-city-lights-made';
const STORE = 'near';

const isLand = (key: string): boolean => key.startsWith('land:');

const request = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

/** The build's name: the page's entry script (hashed) in a built page; null on a dev server or without one. */
export function buildName(doc: Document | undefined = globalThis.document, dev: boolean = import.meta.env.DEV): string | null {
  if (dev || !doc) return null;
  const src = doc.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src ?? '';
  // (Only a hashed name: `app-<hash>.js`.)
  return /-[\w-]{6,}\.js$/.test(src) ? src : null;
}

/** The keeper, or null where nothing can be kept (no build name, no storage). Opening starts at once. */
export function nearKeep(build: string | null = buildName(), idb: IDBFactory | null | undefined = globalThis.indexedDB): NearKeep | null {
  if (!build || !idb) return null;
  const db: Promise<IDBDatabase | null> = (async () => {
    try {
      const open = idb.open(DB, 1);
      open.onupgradeneeded = () => {
        if (!open.result.objectStoreNames.contains(STORE)) open.result.createObjectStore(STORE);
      };
      return await request(open);
    } catch {
      return null;
    }
  })();
  const name = (key: string): string => `${build}|${key}`;
  return {
    async get(key) {
      try {
        const d = await db;
        return d ? ((await request(d.transaction(STORE, 'readonly').objectStore(STORE).get(name(key)))) ?? null) : null;
      } catch {
        return null;
      }
    },
    put(key, made) {
      let copy: unknown;
      try {
        // Copied now: the world it was made into is played on (and changed) from the next moment.
        copy = structuredClone(made);
      } catch {
        return;
      }
      void (async () => {
        try {
          const d = await db;
          if (!d) return;
          const tx = d.transaction(STORE, 'readwrite');
          const store = tx.objectStore(STORE);
          // (All but the other kind's, of this very build.)
          for (const k of await request(store.getAllKeys())) if (!String(k).startsWith(`${build}|`) || isLand(String(k).slice(build.length + 1)) === isLand(key)) store.delete(k);
          store.put(copy, name(key));
          await new Promise<void>((resolve, reject) => {
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
        } catch {
          // Not kept: made again next time.
        }
      })();
    },
  };
}
