import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeInTurns, Turn } from './turns';

afterEach(() => {
  makeInTurns(false);
  vi.restoreAllMocks();
});

/** Pieces of `ms` each made in a frame, of `n` wanted. */
function frame(turn: Turn, clock: { now: number }, n: number, ms: number): number {
  turn.begin();
  let made = 0;
  while (made < n && turn.room()) {
    clock.now += ms;
    made++;
  }
  return made;
}

describe('a maker that takes its turn in each frame (Platform 33)', () => {
  const clock = { now: 0 };
  const paced = (): Turn => {
    vi.spyOn(performance, 'now').mockImplementation(() => clock.now);
    return new Turn(3);
  };

  it('makes everything at once until the page is played', () => {
    expect(frame(paced(), clock, 40, 1)).toBe(40);
  });

  it('then only what fits in its time, and one piece whatever it costs', () => {
    const turn = paced();
    makeInTurns(true);
    expect(frame(turn, clock, 40, 1)).toBe(3);
    expect(frame(turn, clock, 40, 1)).toBe(3);
    expect(frame(turn, clock, 40, 50)).toBe(1);
    expect(frame(turn, clock, 2, 1)).toBe(2);
  });
});
