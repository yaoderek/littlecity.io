import { describe, expect, it } from 'vitest';
import { createMower, squarePay, standingEdge, stepMower, SWING, type MowerEvent } from './mower';

const DT = 1 / 60;
function run(m: ReturnType<typeof createMower>, seconds: number, at: number[] = []): MowerEvent[] {
  const out: MowerEvent[] = [];
  const presses = at.map((s) => Math.round(s / DT));
  for (let i = 0; i < Math.round(seconds / DT); i++) out.push(...stepMower(m, DT, presses.includes(i), 0, false));
  return out;
}

describe('the scythe', () => {
  it('a press swings; the blade passes the wheat partway through and comes back', () => {
    const m = createMower();
    const ev = run(m, 1, [0]);
    expect(ev.map((e) => e.type)).toEqual(['swing', 'cut', 'back']);
    expect(ev[1]).toEqual({ type: 'cut', rows: 1, clean: false });
  });
  it('a swing begun as the last ends is clean and takes two rows', () => {
    const m = createMower();
    const ev = run(m, 2, [0, SWING.time + 0.1]);
    const cuts = ev.filter((e) => e.type === 'cut');
    expect(cuts).toEqual([{ type: 'cut', rows: 1, clean: false }, { type: 'cut', rows: 2, clean: true }]);
  });
  it('a press just before the end waits for it and is clean; one too early is lost; one too late is not clean', () => {
    const early = createMower();
    expect(run(early, 2, [0, SWING.time - 0.08]).filter((e) => e.type === 'cut').map((e) => e.type === 'cut' && e.clean)).toEqual([false, true]);
    const lost = createMower();
    expect(run(lost, 2, [0, 0.1]).filter((e) => e.type === 'swing')).toHaveLength(1);
    const late = createMower();
    expect(run(late, 3, [0, SWING.time + SWING.late + 0.2]).filter((e) => e.type === 'cut').map((e) => e.type === 'cut' && e.clean)).toEqual([false, false]);
  });
  it('a finger sweeping sideways swings', () => {
    const m = createMower();
    const ev = stepMower(m, DT, false, SWING.sweep + 1, true);
    expect(ev[0]).toEqual({ type: 'swing', clean: false });
  });
});

describe('the pay', () => {
  it('2 a square, 3 if every stroke was clean, once a year a square', () => {
    expect(squarePay(false, 0, 6)).toBe(2);
    expect(squarePay(true, 5, 6)).toBe(3);
    expect(squarePay(true, 6, 6)).toBe(0);
  });
  it('the standing edge retreats from the side it is cut from', () => {
    expect(standingEdge(10, 0, 0)).toBe(10);
    expect(standingEdge(10, 5, 0)).toBe(10.5);
    expect(standingEdge(10, 5, 2)).toBe(10.5);
    expect(standingEdge(10, 2, 2)).toBe(10.8);
  });
});
