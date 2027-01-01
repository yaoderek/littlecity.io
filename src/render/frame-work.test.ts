import { afterEach, expect, test, vi } from 'vitest';
import { capSpare, FRAME_WORK_MS, FrameShare, forgetFrames, frameBegins, frameEnds, frameLeft, frameStage, inSpare, WAIT_MAX, workTill } from './frame-work';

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
  const look = new FrameShare(5, 5);
  frameBegins(5000);
  expect(look.budget(5000 + FRAME_WORK_MS - 4)).toBe(0);
  expect(look.budget(5000 + 1)).toBe(5);
});

test('(Platform 23) a share may be let wait longer', () => {
  const share = new FrameShare(5, 5, 5);
  const got: number[] = [];
  for (let f = 0; f < 7; f++) {
    frameBegins(f * 17);
    got.push(share.budget(f * 17 + FRAME_WORK_MS));
  }
  expect(got).toEqual([0, 0, 0, 0, 0, 5, 0]);
});

test('(Platform 33) once the frames are known, what may wait has what their ordinary work leaves of a refresh, from any stage of the frame', () => {
  /** Frames whose work before life takes `a` ms, life `b`, the rest `c`. */
  const play = (a: number, b: number, c: number, n = 60): void => {
    for (let f = 0; f < n; f++) {
      const t = 100_000 + f * 17;
      frameBegins(t);
      frameStage(1, t + a);
      frameStage(2, t + a + b);
      frameStage(3, t + a + b + 1);
      // (One in three with something extra in it: not what a frame ordinarily takes.)
      frameEnds(t + a + b + c + (f % 3 === 0 ? 20 : 0));
    }
  };
  forgetFrames();
  play(1, 2, 3);
  frameBegins(0);
  const free = 1000 / 60 - 2.4;
  expect(frameLeft(0)).toBeCloseTo(free - 6);
  // Before life with 3 ms of extra work done by then; before the drawing with none.
  frameStage(1, 4);
  expect(frameLeft(4)).toBeCloseTo(free - 6 - 3);
  frameStage(3, 4);
  expect(frameLeft(4)).toBeCloseTo(free - 6);
  // A slow machine keeps more back; one that shows a frame at every second refresh has up to that one.
  play(3, 5, 5);
  frameBegins(0);
  expect(frameLeft(0)).toBeCloseTo(free - 13);
  play(4, 8, 8);
  frameBegins(0);
  expect(frameLeft(0)).toBeCloseTo(free + 1000 / 60 - 20);
  // (And a share still never waits for ever.)
  const share = new FrameShare(5);
  expect([0, 1, 2].map(() => share.budget(30))).toEqual([0, 0, 5]);
  forgetFrames();
  expect(frameLeft(0)).toBe(Infinity);
});

test('(Platform 38) with nothing left of the frame one worker goes on in each, and all of them get their turn', () => {
  forgetFrames();
  const got: string[] = [];
  for (let f = 1; f <= 8; f++) {
    frameBegins(f * 17);
    const now = f * 17 + FRAME_WORK_MS + 3;
    got.push(['fall', 'soon', 'ahead', 'sky'].filter((who) => workTill(who, 4, 3, now) > now).join('+'));
  }
  expect(got.slice(0, 4).sort()).toEqual(['ahead', 'fall', 'sky', 'soon']);
  expect(got.slice(4).sort()).toEqual(['ahead', 'fall', 'sky', 'soon']);
  // With room they all go on, each no longer than its own.
  frameBegins(1000);
  expect(['fall', 'soon'].map((who) => workTill(who, 4, 3, 1000) - 1000)).toEqual([4, 4]);
});

test('(Fighting 58) capped, what may wait has so long a frame between all who ask, and the one who found it spent still gets its turn', () => {
  forgetFrames();
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  capSpare(4);
  const late = new FrameShare(5);
  let first = 0, last = 0;
  for (let f = 0; f < 60; f++) {
    frameBegins((now = f * 60));
    now += 30;
    const till = workTill('ahead', 20, 3);
    inSpare(() => (now = till));
    first += till - (f * 60 + 30);
    last += late.budget(now);
  }
  expect(first).toBe(60 * 4);
  expect(last).toBeGreaterThan(20);
  capSpare(Infinity);
  forgetFrames();
});
