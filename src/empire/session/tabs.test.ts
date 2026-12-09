// Two tabs on one empire (design 11, never lose what was built): the tab opened last writes it; the one
// already playing stops writing at once and is told, so neither overwrites the other's work.

import { describe, expect, test } from 'vitest';
import type { EmpireState } from '../api';
import { createSaver, memoryStore, type TabLine, type TabNews } from './saver';

/** Every tab's line to the same place, delivered at once (as a BroadcastChannel to the others). */
function lines() {
  const all = new Set<{ tab: number; fn: (m: TabNews) => void }>();
  let n = 0;
  return (): TabLine => {
    const me = n++;
    return {
      post: (m) => all.forEach((l) => l.tab !== me && l.fn(m)),
      listen(fn) {
        const l = { tab: me, fn };
        all.add(l);
        return () => void all.delete(l);
      },
    };
  };
}

const rec = (id: string, houses: number): EmpireState => ({ id, v: 1, updated: houses, houses } as unknown as EmpireState);

describe('two tabs on one empire', () => {
  test('the tab opened later writes; the earlier one stops at once, is told, and never writes over it', async () => {
    const store = memoryStore();
    const line = lines();
    let aHouses = 1;
    const bHouses = 5;
    let told = 0;
    const timers: (() => void)[] = [];
    const later = { setTimer: (fn: () => void) => timers.push(fn), clearTimer: () => {} };
    const a = createSaver({ store, record: () => rec('e1', aHouses), id: 'e1', tabs: line(), tab: 'a', onTakenOver: () => told++, ...later });
    a.changed();
    const b = createSaver({ store, record: () => rec('e1', bHouses), id: 'e1', tabs: line(), tab: 'b', ...later });
    expect(a.takenOver).toBe(true);
    expect(told).toBe(1);
    expect(b.takenOver).toBe(false);
    b.changed();
    for (const fn of timers) fn();
    // The first tab goes on (and is closed last): none of it is written.
    aHouses = 2;
    a.changed();
    a.flush();
    a.dispose();
    await a.settled();
    await b.settled();
    expect((store.records.get('e1') as unknown as { houses: number }).houses).toBe(5);
  });

  test('another empire opened in another tab is no business of this one', () => {
    const line = lines();
    const a = createSaver({ store: memoryStore(), record: () => rec('e1', 1), id: 'e1', tabs: line(), tab: 'a' });
    createSaver({ store: memoryStore(), record: () => rec('e2', 1), id: 'e2', tabs: line(), tab: 'b' });
    expect(a.takenOver).toBe(false);
  });
});
