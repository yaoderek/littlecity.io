// The town at work (ready=chains, ./work.ts): chapter 5, about forty people; the bread chain whole by the
// fire (grain → flour → loaves to the stall), carried; crates waiting at the stall with a second Stall held;
// the lane's gaps, which paved turn a link to a handcart.
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { night, readyBoot, Stage } from '../lights-ready';
import { chainsScene, paveGaps } from './work';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

describe('ready=chains', () => {
  const st = new Stage(7);
  const r = chainsScene(st, night);
  const e = st.e;

  test('chapter 5, about forty people, every producer of the bread side staffed', () => {
    expect(e.chapter).toBeGreaterThanOrEqual(5);
    expect(e.people).toBeGreaterThanOrEqual(36);
    expect(e.people).toBeLessThanOrEqual(70);
    expect(r.bread).not.toBeNull();
    for (const kind of ['wheat-field', 'windmill', 'bakery', 'stall'] as const) expect(e.producers().some((p) => p.kind === kind && p.worker !== null)).toBe(true);
  });

  test('the bread chain whole and carried: grain, flour, loaves to a stall', () => {
    const links = e.links();
    for (const good of ['grain', 'flour', 'loaves'] as const) expect(links.some((l) => l.good === good && (l.carried ?? 0) > 0)).toBe(true);
    const stalls = new Set(e.producers().filter((p) => p.kind === 'stall').map((p) => p.key));
    expect(links.some((l) => l.good === 'loaves' && stalls.has(l.to))).toBe(true);
  });

  test('crates waiting at a stall, and a second Stall held to put beside it', () => {
    expect(e.producers().some((p) => p.kind === 'stall' && (p.waiting ?? 0) > 0)).toBe(true);
    expect(e.specials().find((s) => s.piece === 'stall')?.held ?? 0).toBeGreaterThanOrEqual(1);
  });

  test('the lane has gaps to pave, and paved its links go by handcart', () => {
    expect(r.gaps.length).toBeGreaterThanOrEqual(5);
    const carts = e.links().filter((l) => l.cart).length;
    expect(paveGaps(st, r.gaps)).toBeGreaterThanOrEqual(5);
    st.tick(10);
    expect(st.e.links().filter((l) => l.cart).length).toBeGreaterThan(carts);
  });

  test('the scene opens from the address', () => {
    const boot = readyBoot(new URLSearchParams('empire=new&ready=chains'), 1_800_000_000_000, []);
    expect(boot.keeps).toBe(false);
    expect((boot.state.empire as { chapter: number }).chapter).toBeGreaterThanOrEqual(5);
  });
});
