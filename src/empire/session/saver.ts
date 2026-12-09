// Saving the empire being played (design 11). Owner: Session.
//
// Written 500 ms after any change (an edit, coins, stock, a request, a rank, a keel, the focus), and
// at once when the page is hidden or closed, through the ledger's store (its own database, never the
// towns'). A record opened read-only (written by a newer Little City) is never written. Nothing here
// touches the towns' database.
//
// One tab writes an empire at a time. A tab that opens an empire says so to the others (a BroadcastChannel,
// or where there is none a localStorage key's storage event); a tab already playing that empire stops
// writing it at once and is told (`onTakenOver`), so the two never overwrite each other's work in turn
// (the tab closed last used to win, silently). The newest tab is the one the player is looking at.

import type { EmpireState, EmpireStore } from '../api';

export const SAVE_DELAY_MS = 500;

export interface Saver {
  /** Something changed: save soon. */
  changed(): void;
  /** Save now if anything changed since the last save (the page is being hidden or closed, Empire is left). */
  flush(): void;
  /** No more saves (Empire left); a save waiting is written first. */
  dispose(): void;
  /** Resolves once every write begun so far has finished. */
  settled(): Promise<void>;
  /** Writes started and finished, for tests and the console. */
  readonly writes: number;
  /** True once the store has refused a write. */
  readonly failed: boolean;
  /** True once another tab opened this empire: nothing more is written from here. */
  readonly takenOver: boolean;
}

/** Tabs telling each other which empire they have opened. */
export interface TabLine {
  post(msg: TabNews): void;
  /** Returns the unsubscribe. */
  listen(fn: (msg: TabNews) => void): () => void;
}
export interface TabNews {
  /** The empire opened. */
  id: string;
  /** The tab that opened it. */
  tab: string;
}

const TAB_CHANNEL = 'little-city-empire-tabs';
const TAB_KEY = 'lc:empire.tab';

/** The page's line to its other tabs: a BroadcastChannel, else a storage event; null where neither is. */
export function pageTabLine(): TabLine | null {
  if (typeof BroadcastChannel === 'function') {
    const ch = new BroadcastChannel(TAB_CHANNEL);
    return {
      post: (m) => ch.postMessage(m),
      listen(fn) {
        const on = (e: MessageEvent): void => {
          const m = e.data as Partial<TabNews> | null;
          if (m && typeof m.id === 'string' && typeof m.tab === 'string') fn(m as TabNews);
        };
        ch.addEventListener('message', on);
        return () => {
          ch.removeEventListener('message', on);
          ch.close();
        };
      },
    };
  }
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return null;
  return {
    post(m) {
      try {
        localStorage.setItem(TAB_KEY, JSON.stringify({ ...m, at: performance.now() + Math.floor(performance.timeOrigin) }));
      } catch {
        // No storage: the tabs cannot tell each other.
      }
    },
    listen(fn) {
      const on = (e: StorageEvent): void => {
        if (e.key !== TAB_KEY || !e.newValue) return;
        try {
          const m = JSON.parse(e.newValue) as Partial<TabNews>;
          if (typeof m.id === 'string' && typeof m.tab === 'string') fn(m as TabNews);
        } catch {
          // Not ours.
        }
      };
      window.addEventListener('storage', on);
      return () => window.removeEventListener('storage', on);
    },
  };
}

export interface SaverOptions {
  /** Null: kept in memory only (`?empire=new`), or read-only. */
  store: EmpireStore | Promise<EmpireStore> | null;
  /** The record to write now (banked; the calendar as it is). */
  record(): EmpireState;
  /** Called the first time the store cannot write. */
  onFail?(): void;
  /** The empire's id, for telling the other tabs (with `tabs`). */
  id?: string;
  /** The line to the page's other tabs (pageTabLine()); none: this tab never yields. */
  tabs?: TabLine | null;
  /** This tab's own name on the line (tests); a random one by default. */
  tab?: string;
  /** Another tab opened this empire: this one has stopped writing it. */
  onTakenOver?(): void;
  delay?: number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export function createSaver(opts: SaverOptions): Saver {
  const setTimer = opts.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = opts.clearTimer ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>));
  let timer: unknown = null;
  let dirty = false;
  let failed = false;
  let writes = 0;
  let done = false;
  let takenOver = false;
  /** Writes go one after another, in order: a slow one is never overtaken by an older record. */
  let chain: Promise<unknown> = Promise.resolve();

  const write = (): void => {
    if (timer !== null) clearTimer(timer);
    timer = null;
    if (!dirty || !opts.store) return;
    dirty = false;
    let record: EmpireState;
    try {
      record = opts.record();
    } catch (e) {
      console.error('empire: the record could not be made', e);
      return;
    }
    writes++;
    const store = opts.store;
    chain = chain
      .then(() => store)
      // A store that keeps nothing past the page (storage blocked: only memory was left) is a failed write too:
      // the player is told once, as when a write is refused (it used to play on in silence and lose it all).
      .then((s) => s.save(record).then((ok) => ok && (s as EmpireStore & { lasting?: boolean }).lasting !== false))
      .then((ok) => {
        if (ok || failed) return;
        failed = true;
        opts.onFail?.();
      })
      .catch(() => {
        if (failed) return;
        failed = true;
        opts.onFail?.();
      });
  };

  // This tab has the empire now; any other that has it open stops writing it.
  let unlisten: (() => void) | null = null;
  if (opts.store && opts.id && opts.tabs) {
    const id = opts.id;
    const tab = opts.tab ?? globalThis.crypto?.randomUUID?.() ?? `t${performance.now()}`;
    unlisten = opts.tabs.listen((m) => {
      if (m.id !== id || m.tab === tab || takenOver || done) return;
      takenOver = true;
      done = true;
      if (timer !== null) clearTimer(timer);
      timer = null;
      dirty = false;
      opts.onTakenOver?.();
    });
    opts.tabs.post({ id, tab });
  }

  return {
    changed() {
      if (done || !opts.store) return;
      dirty = true;
      if (timer !== null) clearTimer(timer);
      timer = setTimer(write, opts.delay ?? SAVE_DELAY_MS);
    },
    flush() {
      // Play time and the calendar move on without a change: a hidden page always writes them.
      if (done || !opts.store) return;
      dirty = true;
      write();
    },
    dispose() {
      unlisten?.();
      unlisten = null;
      if (done) return;
      this.flush();
      done = true;
    },
    settled: () => chain.then(() => undefined),
    get writes() {
      return writes;
    },
    get failed() {
      return failed;
    },
    get takenOver() {
      return takenOver;
    },
  };
}

/** A store in memory, for `?empire=new` while the ledger's store is not here yet, and for tests. */
export function memoryStore(): EmpireStore & { readonly records: Map<string, EmpireState> } {
  const records = new Map<string, EmpireState>();
  return {
    records,
    async list() {
      return [...records.values()].filter((r) => !r.id.endsWith('.prev')).map((r) => ({ id: r.id, name: r.name, updated: r.updated, rank: r.rank })).sort((a, b) => b.updated - a.updated);
    },
    async load(id) {
      const r = records.get(id);
      return r ? structuredClone(r) : null;
    },
    async save(state) {
      const before = records.get(state.id);
      if (before) records.set(`${state.id}.prev`, before);
      records.set(state.id, structuredClone(state));
      return true;
    },
    async remove(id) {
      records.delete(id);
    },
  };
}
