// Saving the empire being played (design 11). Owner: Session.
//
// Written 500 ms after any change (an edit, coins, stock, a request, a rank, a keel, the focus), and
// at once when the page is hidden or closed, through the ledger's store (its own database, never the
// towns'). A record opened read-only (written by a newer Little City) is never written. Nothing here
// touches localStorage or the towns' database itself.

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
}

export interface SaverOptions {
  /** Null: kept in memory only (`?empire=new`), or read-only. */
  store: EmpireStore | Promise<EmpireStore> | null;
  /** The record to write now (banked; the calendar as it is). */
  record(): EmpireState;
  /** Called the first time the store cannot write. */
  onFail?(): void;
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
      .then((s) => s.save(record))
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
