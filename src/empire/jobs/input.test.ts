// A job's hands: keys pressed and let go between two frames are not lost.

import { describe, expect, test } from 'vitest';
import { createInputGather } from './input';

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

  test('(Sea 26) S tapped is the helm\'s leave, once; it still counts as back for a job that walks', () => {
    const g = createInputGather();
    g.key('KeyS', true);
    const a = g.take();
    expect(a.leave).toBe(true);
    expect(a.moveY).toBe(-1);
    expect(g.take().leave).toBe(false);
    g.key('ArrowDown', true);
    expect(g.take().leave).toBe(false);
  });
});
