// A bought load carried aboard (CONTRACTS Stage 3): each stop told to the rules once and in order; the last
// brings the gold; with nobody to carry the crates go along at a walk's pace; nothing is ever lost.
import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { Gathering } from '@/empire/lights-api';
import { LOAD_LIMIT, LOAD_PACE, LOAD_READY, LoadPlay } from './loading';

const g: Gathering = { id: 7, key: 'pier@1', kind: 'pier', gold: 60, stops: [key(10, 1, 10), key(20, 1, 10)] };

describe('a load carried aboard', () => {
  test('the stops are told in order, once each, the last at the shore', () => {
    const told: [number, number][] = [];
    const l = new LoadPlay(g, { x: 10, z: 10 }, { x: 20, z: 10 }, (id, s) => told.push([id, s]));
    expect(l.reached(0)).toBe(false);
    expect(l.reached(0)).toBe(false);
    expect(told).toEqual([[7, 0]]);
    expect(l.reached(1)).toBe(true);
    expect(told).toEqual([[7, 0], [7, 1]]);
    expect(l.done).toBe(true);
    l.finish();
    expect(told.length).toBe(2);
  });

  test('reaching the shore first tells the producer too', () => {
    const told: number[] = [];
    const l = new LoadPlay(g, { x: 10, z: 10 }, { x: 20, z: 10 }, (_id, s) => told.push(s));
    l.reached(1);
    expect(told).toEqual([0, 1]);
  });

  test('with nobody to carry, the crates go along at a walk’s pace', () => {
    const told: [number, number][] = [];
    const l = new LoadPlay(g, { x: 10, z: 10 }, { x: 20, z: 10 }, (id, s) => told.push([id, s]));
    const at: number[] = [];
    for (let t = 0; t < 60 && !l.done; t += 0.1) {
      const n = told.length;
      l.step(0.1, true);
      if (told.length > n) at.push(l.age);
    }
    expect(told).toEqual([[7, 0], [7, 1]]);
    expect(at[0]).toBeCloseTo(LOAD_READY, 0);
    expect(at[1]).toBeGreaterThan(LOAD_READY + 10 / LOAD_PACE);
    expect(at[1]).toBeLessThan(LOAD_READY + 10 / LOAD_PACE + 1.5);
    expect(l.aboard).toBe(1);
  });

  test('called away: everything is told at once; too long: told in full', () => {
    const told: number[] = [];
    const l = new LoadPlay(g, { x: 0, z: 0 }, { x: 1, z: 0 }, (_id, s) => told.push(s));
    l.finish();
    expect(told).toEqual([0, 1]);
    const slow: number[] = [];
    const s = new LoadPlay(g, { x: 0, z: 0 }, { x: 1, z: 0 }, (_id, k) => slow.push(k));
    for (let t = 0; t <= LOAD_LIMIT + 1; t += 1) s.step(1, false);
    expect(slow).toEqual([0, 1]);
  });
});
