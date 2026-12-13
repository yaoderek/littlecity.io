// The promise of the first night is kept with the save (Home 05d, ./promised.rules.ts): through the night, at
// anchor in the morning, as she comes in and once her people are ashore; and a save from before it, or a
// broken bag, loads and means what it meant.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { Stage } from '@/app/lights-ready';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { FIRST_DARK, FIRST_DAWN } from '@/empire/lights/sky';
import type { Empire } from '@/empire/lights-api';
import { setBuildGate } from '@/world/world';
import { firstRoof, setHouse } from '../home/scenes/second-block.scene';
import rules, { MORNING, PROMISED_AFTER } from './promised.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const phase = (e: Empire) => contentOf(e, rules)!.phase();
const copy = (e: Empire) => JSON.parse(JSON.stringify(e.snapshot())) as Record<string, unknown> & { content: Record<string, unknown> };
/** One roof at the landing and the first night fallen, `spars` of them burnt. */
function night(spars: number): { st: Stage; roof: [number, number] } {
  const st = new Stage(7);
  const roof = firstRoof(st);
  st.tickTo(FIRST_DARK + 4);
  for (let i = 0; i < spars; i++) {
    expect(st.e.feedSpar()).not.toBeNull();
    st.tick(1);
  }
  return { st, roof };
}

describe('the promise is kept through a reload', () => {
  test('three spars promise her; fewer promise nothing, that night or in the morning', () => {
    expect(PROMISED_AFTER).toBe(3);
    const two = night(2).st;
    expect(phase(two.e)).toBeNull();
    two.tickTo(FIRST_DAWN + 5);
    expect(two.e.chapter).toBe(2);
    expect(phase(two.e)).toBeNull();
    expect(phase(night(3).st.e)).toBe('coming');
  }, 120_000);

  test('reopened in the night she is still coming; reopened on the morning she waits at anchor; a roof, and she lands and is kept', () => {
    const { st, roof } = night(3);
    // The night, saved and opened again.
    st.e = st.fresh(copy(st.e));
    st.look();
    expect(phase(st.e)).toBe('coming');
    st.tickTo(FIRST_DAWN + 5);
    expect(st.e.chapter).toBe(2);
    expect(phase(st.e)).toBe('waits');
    // No roof for them: she waits, however long, and through a reload.
    st.tick(40);
    expect(phase(st.e)).toBe('waits');
    const morning = copy(st.e);
    expect(morning.content.promised).toEqual({ promised: true, sent: false, landed: false, dawnAt: expect.any(Number) });
    st.e = st.fresh(morning);
    st.look();
    st.tick(1);
    expect(phase(st.e)).toBe('waits');
    // A second House Block beside the first: a home stands empty, the rules send a boat, and she is that boat.
    const people = st.e.people;
    setHouse(st, 'more', roof[0] + 3, roof[1] + 2);
    st.look();
    const seen: string[] = [];
    st.tick(60, () => {
      const p = phase(st.e) ?? 'none';
      if (seen[seen.length - 1] !== p) seen.push(p);
    });
    // (The survivor the fire was owed a bed for is counted in at once: the promised boat brings her.)
    expect(seen).toEqual(['landing', 'kept']);
    expect(st.e.people).toBeGreaterThan(people);
    // Kept for that morning, through a reload; over by the next dusk.
    st.e = st.fresh(copy(st.e));
    st.look();
    expect(phase(st.e)).toBe('kept');
    st.tickTo(FIRST_DAWN + MORNING + 2);
    expect(phase(st.e)).toBeNull();
  }, 120_000);

  test('two roofs before the night: she still waits in the morning, and a third brings her in', () => {
    const st = new Stage(7);
    const roof = firstRoof(st);
    setHouse(st, 'more', roof[0] + 3, roof[1] + 2);
    st.look();
    st.tickTo(FIRST_DARK + 4);
    for (let i = 0; i < 3; i++) {
      st.e.feedSpar();
      st.tick(1);
    }
    st.tickTo(FIRST_DAWN + 5);
    expect(st.e.people).toBe(st.e.homes);
    expect(phase(st.e)).toBe('waits');
    const people = st.e.people;
    setHouse(st, 'third', roof[0] + 3, roof[1] - 2);
    st.look();
    const seen: string[] = [];
    st.tick(60, () => {
      const p = phase(st.e) ?? 'none';
      if (seen[seen.length - 1] !== p) seen.push(p);
    });
    expect(seen.slice(-2)).toEqual(['landing', 'kept']);
    expect(st.e.people).toBeGreaterThan(people);
  }, 120_000);

  test('a save from before the promise was kept, and a broken bag, load and mean the same', () => {
    const { st } = night(3);
    st.tickTo(FIRST_DAWN + 5);
    const old = copy(st.e);
    // The morning as an older build saved it: no bag. Nothing was promised: no boat at anchor, the guide as it was.
    delete old.content.promised;
    const people = st.e.people;
    st.e = st.fresh(old);
    st.look();
    const e = st.e;
    expect(contentOf(e, rules)!.phase()).toBeNull();
    expect((e.snapshot() as { content: Record<string, unknown> }).content.promised).toEqual({ promised: false, sent: false, landed: false, dawnAt: null });
    expect(e.chapter).toBe(2);
    expect(e.people).toBe(people);
    st.tick(5);
    expect(contentOf(e, rules)!.phase()).toBeNull();
    // The night as an older build saved it: three spars burnt and no bag. The first tick promises her, as the lantern showed.
    const n = night(3).st;
    const oldNight = copy(n.e);
    delete oldNight.content.promised;
    n.e = n.fresh(oldNight);
    n.look();
    n.tick(0.5);
    expect(phase(n.e)).toBe('coming');
    // Broken bags: read as no promise, never a throw.
    for (const broken of [null, 7, 'x', [], { promised: 'yes' }, { promised: true, sent: 1, landed: true, dawnAt: 'soon' }, { sent: true, landed: true, dawnAt: 3 }]) {
      const snap = copy(st.e);
      snap.content.promised = broken;
      let opened: Empire | null = null;
      expect(() => (opened = st.fresh(snap))).not.toThrow();
      const bag = (opened!.snapshot() as { content: { promised: { promised: boolean; sent: boolean; landed: boolean } } }).content.promised;
      expect(bag.sent && !bag.promised).toBe(false);
      expect(bag.landed && !bag.sent).toBe(false);
    }
  }, 120_000);
});
