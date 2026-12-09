// Saving empires (design 11) never loses one: its own database, the record before each write kept as
// `<id>.prev`, a newer record never rewritten, localStorage when IndexedDB fails, and a world saved as
// plain data that comes back exactly.

import { describe, expect, test } from 'vitest';
import { edgeKey, key } from '@/core/grid';
import type { World } from '@/core/world';
import { packRuin } from '@/world/damage';
import { emptyWorld } from '@/world/world';
import { loadWorld, saveWorld } from './codec';
import { migrate, newEmpireState, STATE_VERSION } from './state';
import { EMPIRE_DB, EMPIRE_DB_STORE, loadPrevious, openEmpireStore, readOnly, storageKey } from './store';

// ── a small IndexedDB: one database, object stores keyed by a keyPath, requests that answer on a microtask ──

class FakeRequest<T> {
  result!: T;
  error: unknown = null;
  onsuccess: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onupgradeneeded: (() => void) | null = null;
  onblocked: (() => void) | null = null;
}

function fakeIndexedDB(opts: { failWrites?: boolean } = {}) {
  const dbs = new Map<string, { version: number; stores: Map<string, Map<string, unknown>> }>();
  const opened: string[] = [];
  const factory = {
    open(name: string, version: number) {
      opened.push(name);
      const r = new FakeRequest<unknown>();
      queueMicrotask(() => {
        let db = dbs.get(name);
        const upgrade = !db || db.version < version;
        if (!db) dbs.set(name, (db = { version, stores: new Map() }));
        const handle = {
          objectStoreNames: { contains: (s: string) => db!.stores.has(s) },
          createObjectStore: (s: string) => void db!.stores.set(s, new Map()),
          transaction(storeName: string) {
            const rows = db!.stores.get(storeName)!;
            const tx: { oncomplete: (() => void) | null; onerror: (() => void) | null; onabort: (() => void) | null; error: unknown } = { oncomplete: null, onerror: null, onabort: null, error: null };
            const finish = (fail: boolean) =>
              queueMicrotask(() => {
                if (fail) {
                  tx.error = new Error('quota');
                  tx.onabort?.();
                } else tx.oncomplete?.();
              });
            const answer = <T>(v: T) => {
              const q = new FakeRequest<T>();
              queueMicrotask(() => {
                q.result = v;
                q.onsuccess?.();
              });
              return q;
            };
            return {
              objectStore: () => ({
                transaction: tx,
                get: (id: string) => answer(rows.has(id) ? structuredClone(rows.get(id)) : undefined),
                getAll: () => answer([...rows.values()].map((v) => structuredClone(v))),
                put(v: { id: string }) {
                  if (!opts.failWrites) rows.set(v.id, structuredClone(v));
                  finish(!!opts.failWrites);
                },
                delete(id: string) {
                  rows.delete(id);
                  finish(false);
                },
              }),
            };
          },
        };
        r.result = handle;
        if (upgrade) {
          db.version = version;
          r.onupgradeneeded?.();
        }
        r.onsuccess?.();
      });
      return r;
    },
  };
  return { factory: factory as unknown as IDBFactory, dbs, opened };
}

function fakeStorage() {
  const m = new Map<string, string>();
  return {
    map: m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

const T0 = 1_800_000_000_000;

describe('the codec', () => {
  test('a world round-trips every field: kinds by name, colour, turn, style, damage, floors, edges, land edits, generator', () => {
    const blocks = new Map<number, World['blocks'] extends ReadonlyMap<number, infer B> ? B : never>([
      [key(10, 1, 10), { kind: 'house', color: 3, rot: 0, seq: 1, style: 4 }],
      [key(11, 1, 10), { kind: 'auto', color: 5, rot: 0, seq: 2, ruin: packRuin({ stage: 2, cause: 'blast' }) }],
      [key(12, 1, 10), { kind: 'stairs', color: 1, rot: 3, seq: 3 }],
      [key(13, 0, 10), { kind: 'dock', color: 2, rot: 0, seq: 7 }],
    ]);
    const w: World = {
      ...emptyWorld(42, 2),
      nextSeq: 9,
      blocks,
      floors: new Map([
        [key(10, 1, 12), 'path'],
        [key(11, 1, 12), 'field'],
      ]),
      edges: new Map([[edgeKey(14, 1, 14, 'S'), 'wall']]),
      terrainEdits: new Map([
        [100, 3],
        [101, 0],
      ]),
    };
    const saved = saveWorld(w);
    // Plain data: survives JSON.
    const back = loadWorld(JSON.parse(JSON.stringify(saved)));
    expect(back).toEqual(w);
    expect(saved.blocks[0]![1]).toBe('house');
  });

  test('a world as generated has no land edits after the round trip either', () => {
    const w = emptyWorld(3);
    expect(loadWorld(saveWorld(w))).toEqual(w);
  });

  test("Empire's own kinds (Flag, Cannon) come back as themselves, not as Auto blocks", () => {
    const w: World = {
      ...emptyWorld(5, 2),
      nextSeq: 3,
      blocks: new Map([
        [key(10, 1, 10), { kind: 'flag' as never, color: 4, rot: 0, seq: 1 }],
        [key(12, 1, 10), { kind: 'cannon' as never, color: 0, rot: 0, seq: 2 }],
      ]),
    };
    expect(loadWorld(JSON.parse(JSON.stringify(saveWorld(w))))).toEqual(w);
  });

  test('a kind this code does not know opens as an Auto block, never dropped', () => {
    const saved = saveWorld(emptyWorld(1));
    saved.blocks.push([key(5, 1, 5), 'windpump', 0, 0, 4, 0, 0]);
    const w = loadWorld(saved);
    expect(w.blocks.get(key(5, 1, 5))?.kind).toBe('auto');
    expect(w.nextSeq).toBeGreaterThan(4);
  });
});

describe('the store', () => {
  test('its own database: never the towns’ one', async () => {
    const idb = fakeIndexedDB();
    const store = await openEmpireStore({ indexedDB: idb.factory, storage: null });
    await store.save(newEmpireState(1, T0, 'a'));
    expect(idb.opened).toEqual([EMPIRE_DB]);
    expect([...idb.dbs.keys()]).toEqual([EMPIRE_DB]);
    expect([...idb.dbs.get(EMPIRE_DB)!.stores.keys()]).toEqual([EMPIRE_DB_STORE]);
  });

  test('saves, lists, loads; the record before each write is kept as <id>.prev', async () => {
    const store = await openEmpireStore({ indexedDB: fakeIndexedDB().factory, storage: null });
    const s = newEmpireState(1, T0, 'a');
    expect(await store.save(s)).toBe(true);
    const second = { ...s, coins: 50, updated: T0 + 1000 };
    expect(await store.save(second)).toBe(true);
    expect(await store.list()).toEqual([{ id: 'a', name: s.name, updated: T0 + 1000, rank: 0 }]);
    const loaded = await store.load('a');
    expect(loaded?.coins).toBe(50);
    // Infinity survives (structured clone in IndexedDB).
    expect(loaded?.raids.nextAt).toBe(Infinity);
    const prev = await loadPrevious(store, 'a');
    expect(prev?.coins).toBe(0);
    expect(prev?.id).toBe('a');
    await store.remove('a');
    expect(await store.list()).toEqual([]);
    expect(await store.load('a')).toBe(null);
  });

  test('a record from newer code is never rewritten', async () => {
    const store = await openEmpireStore({ indexedDB: fakeIndexedDB().factory, storage: null });
    const s = newEmpireState(1, T0, 'a');
    await store.save(s);
    // Newer code wrote it (simulated by saving through the shelf the way it would be): load it, it is read-only.
    const future = { ...s, v: (STATE_VERSION + 1) as 1, coins: 777 };
    // The store refuses to write a newer record itself…
    expect(await store.save(future)).toBe(false);
    expect(readOnly(future)).toBe(true);
    expect((await store.load('a'))?.coins).toBe(0);
  });

  test('a newer record already kept is opened read-only and never overwritten by this code', async () => {
    const storage = fakeStorage();
    const s = newEmpireState(1, T0, 'n');
    storage.setItem(storageKey('n'), JSON.stringify({ ...s, v: STATE_VERSION + 1, coins: 999, extra: 'from the future' }));
    const store = await openEmpireStore({ indexedDB: null, storage });
    const loaded = await store.load('n');
    expect(loaded && readOnly(loaded)).toBe(true);
    expect(await store.save({ ...s, updated: T0 + 1 })).toBe(false);
    expect(JSON.parse(storage.getItem(storageKey('n'))!).coins).toBe(999);
  });

  test('when IndexedDB cannot be written, the record goes to localStorage under lc:empire.<id>, and loads back', async () => {
    const storage = fakeStorage();
    const store = await openEmpireStore({ indexedDB: fakeIndexedDB({ failWrites: true }).factory, storage });
    const s = { ...newEmpireState(1, T0, 'b'), coins: 12 };
    expect(await store.save(s)).toBe(true);
    expect(storage.map.has(storageKey('b'))).toBe(true);
    const loaded = await store.load('b');
    expect(loaded?.coins).toBe(12);
    // JSON has no Infinity: the schedule comes back as "not yet".
    expect(loaded?.raids.nextAt).toBe(Infinity);
    expect(loaded?.lightning.nextAt).toBe(Infinity);
  });

  test('with no IndexedDB at all it lives in localStorage; with nothing, in memory', async () => {
    const storage = fakeStorage();
    const a = await openEmpireStore({ indexedDB: null, storage });
    expect(a.lasting).toBe(true);
    await a.save(newEmpireState(2, T0, 'c'));
    expect((await a.list()).map((x) => x.id)).toEqual(['c']);
    const b = await openEmpireStore({ indexedDB: null, storage: null });
    expect(b.lasting).toBe(false);
    expect(await b.save(newEmpireState(2, T0, 'd'))).toBe(true);
    expect((await b.load('d'))?.id).toBe('d');
  });

  test('where merely reading indexedDB throws (storage blocked), the store still opens, in memory', async () => {
    Object.defineProperty(globalThis, 'indexedDB', { configurable: true, get: () => { throw new Error('SecurityError'); } });
    try {
      const s = await openEmpireStore({ storage: null });
      expect(s.lasting).toBe(false);
      expect(await s.save(newEmpireState(2, T0, 'e'))).toBe(true);
    } finally {
      delete (globalThis as { indexedDB?: unknown }).indexedDB;
    }
  });

  test('a hand-edited record opens with its impossible values put right', () => {
    const good = newEmpireState(3, T0, 'f');
    const bad = { ...JSON.parse(JSON.stringify(good)), coins: 'lots', at: 99999, ships: null, rank: 42, owned: { ...good.owned, blocks: -5, flag: 'x' }, regions: { ...good.regions, '-4': {}, nope: {} } };
    const m = migrate(bad)!;
    expect(m.coins).toBe(good.coins);
    expect(m.at).toBe(good.at);
    expect(m.ships).toEqual([]);
    expect(m.rank).toBe(0);
    expect(m.owned.blocks).toBe(0);
    expect(m.owned.flag).toBe(0);
    expect(Object.keys(m.regions).every((k) => Number(k) >= 0)).toBe(true);
    // A good record is untouched.
    expect(migrate(JSON.parse(JSON.stringify(good)))).toEqual({ ...good, raids: { ...good.raids }, lightning: { ...good.lightning } });
  });

  test('never writes a Free build key', async () => {
    const storage = fakeStorage();
    storage.setItem('little-city.town.v1', 'TOWN');
    storage.setItem('little-city.towns.v1', '[]');
    storage.setItem('lc:almanac.built', '{"v":1,"built":[]}');
    const before = new Map(storage.map);
    const store = await openEmpireStore({ indexedDB: null, storage });
    await store.save(newEmpireState(2, T0, 'e'));
    await store.save(newEmpireState(2, T0 + 5, 'e'));
    for (const [k, v] of before) expect(storage.getItem(k)).toBe(v);
    expect([...storage.map.keys()].filter((k) => !before.has(k)).every((k) => k.startsWith('lc:empire.'))).toBe(true);
  });
});
