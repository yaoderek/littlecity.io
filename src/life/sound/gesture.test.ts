import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { hearGesturesEarly, onGesture } from './gesture';

/** The helm and the opening film: on the window, before everything, and nothing gets past them. */
const swallow = (page: EventTarget): void => {
  for (const k of ['pointerdown', 'pointerup', 'mousedown', 'click', 'keydown']) page.addEventListener(k, (e) => e.stopImmediatePropagation(), true);
};

describe('the player\'s gestures, for whoever sounds', () => {
  let page: EventTarget;
  let off: (() => void) | null = null;
  beforeEach(() => {
    page = new EventTarget();
    vi.stubGlobal('window', page);
  });
  afterEach(() => {
    off?.();
    off = null;
    vi.unstubAllGlobals();
  });

  test('Free build: a press or a key, as it always was', () => {
    let n = 0;
    off = onGesture(() => n++);
    page.dispatchEvent(new Event('pointerdown'));
    page.dispatchEvent(new Event('keydown'));
    page.dispatchEvent(new Event('click'));
    page.dispatchEvent(new Event('pointerup'));
    expect(n).toBe(2);
    off();
    page.dispatchEvent(new Event('keydown'));
    expect(n).toBe(2);
  });

  test('Empire: heard though the helm swallows every key and the film every tap', () => {
    const close = hearGesturesEarly();
    swallow(page);
    let n = 0;
    off = onGesture(() => n++);
    page.dispatchEvent(new Event('keydown'));
    expect(n).toBe(1);
    page.dispatchEvent(new Event('pointerdown'));
    expect(n).toBe(2);
    // A finger's press is no leave to sound in a browser; its lifting is (and in Safari only a click or a key).
    page.dispatchEvent(new Event('pointerup'));
    page.dispatchEvent(new Event('click'));
    expect(n).toBe(4);
    close();
  });

  test('Empire: a gesture made while the page was still loading is not lost', async () => {
    const close = hearGesturesEarly();
    page.dispatchEvent(new Event('click'));
    let n = 0;
    off = onGesture(() => n++);
    await Promise.resolve();
    expect(n).toBe(1);
    close();
  });
});
