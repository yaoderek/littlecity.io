// Where empires are kept (design 11): their own IndexedDB database, `little-city-empire` (version 1,
// one store `empires`, key `id`), never the towns' database. If IndexedDB fails, a record goes to
// localStorage under `lc:empire.<id>`. Owner: Ledger. Modelled on src/app/library.ts.
//
// Never losing an empire:
//  - before each write the record already there is kept as `<id>.prev`;
//  - a record whose `v` is newer than this code is never rewritten (it is opened read-only by the
//    caller: `readOnly(state)`);
//  - nothing here throws: save resolves false when nothing could be written;
//  - a record is read from both places and the newer one wins, so a write that fell back to
//    localStorage is not hidden by an older one in IndexedDB.

import type { EmpireState, EmpireStore } from './api';
import { migrate, STATE_VERSION } from './state';

export const EMPIRE_DB = 'little-city-empire';
export const EMPIRE_DB_STORE = 'empires';
/** The localStorage key of an empire's fallback record. */
export const storageKey = (id: string): string => `lc:empire.${id}`;
const PREV = '.prev';

/** The record was written by newer code: open it, but never write it. */
export function readOnly(state: Pick<EmpireState, 'v'>): boolean {
  return state.v > STATE_VERSION;
}

type Row = EmpireState | (Omit<EmpireState, 'id'> & { id: string; of?: string });

/** One place records can be kept. */
interface Shelf {
  get(id: string): Promise<Row | null>;
  put(row: Row): Promise<void>;
  del(id: string): Promise<void>;
  all(): Promise<Row[]>;
}

function request<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function openDb(idb: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = idb.open(EMPIRE_DB, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(EMPIRE_DB_STORE)) r.result.createObjectStore(EMPIRE_DB_STORE, { keyPath: 'id' });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error('blocked'));
  });
}

function idbShelf(db: IDBDatabase): Shelf {
  const store = (mode: IDBTransactionMode): IDBObjectStore => db.transaction(EMPIRE_DB_STORE, mode).objectStore(EMPIRE_DB_STORE);
  const done = (s: IDBObjectStore): Promise<void> =>
    new Promise((resolve, reject) => {
      s.transaction.oncomplete = () => resolve();
      s.transaction.onerror = () => reject(s.transaction.error);
      s.transaction.onabort = () => reject(s.transaction.error);
    });
  return {
    get: async (id) => ((await request(store('readonly').get(id))) as Row | undefined) ?? null,
    put(row) {
      const s = store('readwrite');
      s.put(row);
      return done(s);
    },
    del(id) {
      const s = store('readwrite');
      s.delete(id);
      return done(s);
    },
    all: () => request(store('readonly').getAll() as IDBRequest<Row[]>),
  };
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

function storageShelf(storage: Storage): Shelf {
  return {
    async get(id) {
      const raw = storage.getItem(storageKey(id));
      return raw ? (JSON.parse(raw) as Row) : null;
    },
    async put(row) {
      storage.setItem(storageKey(row.id), JSON.stringify(row));
    },
    async del(id) {
      storage.removeItem(storageKey(id));
    },
    async all() {
      const out: Row[] = [];
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (!k || !k.startsWith('lc:empire.')) continue;
        try {
          const row = JSON.parse(storage.getItem(k) ?? 'null') as Row | null;
          if (row && typeof row.id === 'string') out.push(row);
        } catch {
          // a broken value is not an empire
        }
      }
      return out;
    },
  };
}

function memoryShelf(): Shelf {
  const rows = new Map<string, Row>();
  return {
    get: async (id) => (rows.has(id) ? structuredClone(rows.get(id)!) : null),
    put: async (row) => void rows.set(row.id, structuredClone(row)),
    del: async (id) => void rows.delete(id),
    all: async () => [...rows.values()].map((r) => structuredClone(r)),
  };
}

async function tryGet(shelf: Shelf | null, id: string): Promise<Row | null> {
  if (!shelf) return null;
  try {
    return await shelf.get(id);
  } catch {
    return null;
  }
}

/** The newer of two records (by `updated`), either may be missing. */
function newer(a: Row | null, b: Row | null): Row | null {
  if (!a) return b;
  if (!b) return a;
  return (b.updated ?? 0) > (a.updated ?? 0) ? b : a;
}

/**
 * The empire store: IndexedDB first, localStorage beside it, memory as the last resort (tests, or a
 * browser that keeps nothing). Never rejects.
 */
export async function openEmpireStore(deps: { indexedDB?: IDBFactory | null; storage?: Storage | null } = {}): Promise<EmpireStore & { lasting: boolean }> {
  // Where storage is blocked, merely reading `window.indexedDB` throws (as `localStorage` does): it must not
  // reject the store (the empire then booted with no store at all, and nothing said it would not be kept).
  let idb: IDBFactory | null;
  try {
    idb = deps.indexedDB !== undefined ? deps.indexedDB : typeof indexedDB !== 'undefined' ? indexedDB : null;
  } catch {
    idb = null;
  }
  let storage: Storage | null;
  try {
    storage = deps.storage !== undefined ? deps.storage : typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    storage = null;
  }
  let main: Shelf | null = null;
  try {
    if (idb) main = idbShelf(await openDb(idb));
  } catch {
    main = null;
  }
  const side: Shelf | null = storage ? storageShelf(storage) : null;
  const lasting = !!main || !!side;
  if (!main && !side) main = memoryShelf();

  const read = async (id: string): Promise<Row | null> => newer(await tryGet(main, id), await tryGet(side, id));
  const write = async (row: Row): Promise<boolean> => {
    if (main) {
      try {
        await main.put(row);
        return true;
      } catch {
        // fall through to localStorage
      }
    }
    if (side) {
      try {
        await side.put(JSON.parse(JSON.stringify(row)) as Row);
        return true;
      } catch {
        // full, or turned off
      }
    }
    return false;
  };

  return {
    lasting,
    async list() {
      const byId = new Map<string, Row>();
      for (const shelf of [main, side]) {
        if (!shelf) continue;
        let rows: Row[];
        try {
          rows = await shelf.all();
        } catch {
          rows = [];
        }
        for (const r of rows) {
          if (r.id.endsWith(PREV)) continue;
          const kept = byId.get(r.id);
          byId.set(r.id, newer(kept ?? null, r)!);
        }
      }
      return [...byId.values()]
        .map((r) => ({ id: r.id, name: r.name, updated: r.updated, rank: r.rank }))
        .sort((a, b) => b.updated - a.updated);
    },
    async load(id) {
      return migrate(await read(id));
    },
    async save(state) {
      try {
        if (readOnly(state)) return false;
        const before = await read(state.id);
        if (before && typeof before.v === 'number' && before.v > STATE_VERSION) return false;
        if (before) await write({ ...before, id: state.id + PREV, of: state.id } as Row);
        return await write(structuredClone(state));
      } catch {
        return false;
      }
    },
    async remove(id) {
      for (const shelf of [main, side]) {
        if (!shelf) continue;
        try {
          await shelf.del(id);
          await shelf.del(id + PREV);
        } catch {
          // already gone
        }
      }
    },
  };
}

/** The record kept before the last save of an empire (recovery): its `id` back as the empire's. */
export async function loadPrevious(store: { load(id: string): Promise<EmpireState | null> }, id: string): Promise<EmpireState | null> {
  const prev = await store.load(id + PREV);
  return prev ? { ...prev, id } : null;
}
