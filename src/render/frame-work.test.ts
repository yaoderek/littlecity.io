import { afterEach, expect, test, vi } from 'vitest';
import { FRAME_WORK_MS, FrameShare, frameBegins, WAIT_MAX } from './frame-work';

afterEach(() => vi.restoreAllMocks());

test('(Platform 23) before any frame has begun a share is its whole budget', () => {
  expect(new FrameShare(5).budget(1e9)).toBe(5);
});

test('(Platform 23) a share takes what is left of the frame, waits when nothing is, and never waits more than WAIT_MAX frames in a row', () => {
  const share = new FrameShare(5);
  frameBegins(1000);
  expect(share.budget(1001)).toBe(5);
  expect(share.budget(1000 + FRAME_WORK_MS - 2)).toBe(2);
  const waits: number[] = [];
  for (let f = 0; f < 2 * (WAIT_MAX + 1); f++) {
    frameBegins(2000 + f * 17);
    waits.push(share.budget(2000 + f * 17 + FRAME_WORK_MS + 3));
  }
  expect(waits).toEqual([...Array(WAIT_MAX).fill(0), 5, ...Array(WAIT_MAX).fill(0), 5]);
  // A piece that cannot stop part way starts only with room for it.
  const look = new FrameShare(10, 10);
  frameBegins(5000);
  expect(look.budget(5000 + FRAME_WORK_MS - 9)).toBe(0);
  expect(look.budget(5000 + 1)).toBe(10);
});

test('(Platform 23) a share may be let wait longer', () => {
  const share = new FrameShare(10, 10, 5);
  const got: number[] = [];
  for (let f = 0; f < 7; f++) {
    frameBegins(f * 17);
    got.push(share.budget(f * 17 + FRAME_WORK_MS));
  }
  expect(got).toEqual([0, 0, 0, 0, 0, 10, 0]);
});
