// A job's hands: keys pressed and let go between two frames are not lost.

import { describe, expect, test } from 'vitest';
import { AWAY_MS, createInputGather, lockLoss, SETTLE_MS } from './input';

describe('job input', () => {
  test('a key tapped and let go between two frames counts in the next frame, once', () => {
    const g = createInputGather();
    g.key('KeyW', true);
    g.key('KeyW', false);
    expect(g.take().moveY).toBe(1);
    expect(g.take().moveY).toBe(0);
  });

  test('a key held stays held; let go, it is gone the frame after', () => {
    const g = createInputGather();
    g.key('KeyD', true);
    expect(g.take().moveX).toBe(1);
    expect(g.take().moveX).toBe(1);
    g.key('KeyD', false);
    expect(g.take().moveX).toBe(0);
  });

  test('(Sea 31) S is back, as the down arrow: never a leave', () => {
    const g = createInputGather();
    g.key('KeyS', true);
    const a = g.take();
    expect(a.moveY).toBe(-1);
    expect('leave' in a).toBe(false);
    g.key('KeyS', false);
    g.key('ArrowDown', true);
    expect(g.take().moveY).toBe(-1);
  });
});

describe('(Sea 31) a held cursor let go at the helm', () => {
  const at = { now: 1000, lostAt: 1000, awayAt: -1e9, hidden: false, focused: true };
  test('with the page keeping the keys, it was Escape (the browser took the key): told a moment on', () => {
    expect(lockLoss(at)).toBe('wait');
    expect(lockLoss({ ...at, now: 1000 + SETTLE_MS })).toBe('escape');
  });
  test('switching away (the window lost the keys just before or just after, or the tab hid): only freed', () => {
    expect(lockLoss({ ...at, now: 1050, awayAt: 990 })).toBe('away');
    expect(lockLoss({ ...at, now: 1050, awayAt: 1040 })).toBe('away');
    expect(lockLoss({ ...at, now: 1050, focused: false })).toBe('away');
    expect(lockLoss({ ...at, now: 9000, hidden: true })).toBe('away');
  });
  test('a blur long before is not this one', () => {
    expect(lockLoss({ ...at, now: 1050, awayAt: 1000 - AWAY_MS - 1 })).toBe('escape');
  });
});
