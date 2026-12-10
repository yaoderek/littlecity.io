// A small fake of the empire for the town's tests (until and beside the Rules owner's createEmpire):
// plain fields a test sets, events it fires with `emit`, and every call the town makes recorded.

import type { CellKey } from '@/core/grid';
import type { Gathering, Producer, Ripe, TownEmpire, TownEvents } from '../empire';

export interface FakeEmpire extends TownEmpire {
  night: number;
  gold: number;
  rate: number;
  blocks: number;
  people: number;
  homes: number;
  happiness: number;
  chapter: number;
  list: { producers: Producer[]; ripe: Ripe[] };
  /** Every call the town made: [name, ...args]. */
  calls: unknown[][];
  emit<E extends keyof TownEvents>(e: E, p: TownEvents[E]): void;
}

export function fakeEmpire(init: Partial<Pick<FakeEmpire, 'night' | 'gold' | 'rate' | 'blocks' | 'people' | 'homes' | 'happiness' | 'chapter'>> & { producers?: Producer[]; ripe?: Ripe[]; stops?: (key: string) => CellKey[] } = {}): FakeEmpire {
  const listeners = new Map<string, Set<(p: never) => void>>();
  let ids = 0;
  const e: FakeEmpire = {
    gold: init.gold ?? 0,
    rate: init.rate ?? 0,
    blocks: init.blocks ?? 8,
    people: init.people ?? 4,
    homes: init.homes ?? 0,
    happiness: init.happiness ?? 50,
    chapter: init.chapter ?? 1,
    night: init.night ?? 0,
    list: { producers: init.producers ?? [], ripe: init.ripe ?? [] },
    calls: [],
    producers: () => e.list.producers,
    ripe: () => e.list.ripe,
    on(ev, fn) {
      let set = listeners.get(ev);
      if (!set) listeners.set(ev, (set = new Set()));
      set.add(fn as (p: never) => void);
      return () => set!.delete(fn as (p: never) => void);
    },
    emit(ev, p) {
      for (const fn of listeners.get(ev) ?? []) (fn as (p: unknown) => void)(p);
    },
    gather(key, by) {
      e.calls.push(['gather', key, by]);
      const r = e.list.ripe.find((q) => q.key === key);
      if (!r) return null;
      e.list.ripe = e.list.ripe.filter((q) => q.key !== key);
      const g: Gathering = { id: ++ids, key, kind: r.kind, gold: r.golden ? 60 : 20, stops: init.stops?.(key) ?? [] };
      return g;
    },
    carried(id, stop) {
      e.calls.push(['carried', id, stop]);
    },
  };
  return e;
}
