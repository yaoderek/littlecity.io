// The playtest mode's switch, save key, clock and scene links (Platform 10, src/app/debug.ts).
import { describe, expect, it } from 'vitest';
import { createDebugClock, DEBUG_SAVE, debugAsked, MAIN_SAVE, saveKeyOf, sceneLink } from './debug';

const ask = (q: string): boolean => debugAsked(new URLSearchParams(q));

describe('the switch (debug=1 on an Empire address, nothing else)', () => {
  it('is on for any Empire address with debug=1', () => {
    expect(ask('?empire=1&debug=1')).toBe(true);
    expect(ask('?debug=1&empire=1')).toBe(true);
    expect(ask('?empire=new&seed=5&debug=1')).toBe(true);
    expect(ask('?empire=new&ready=harbour&debug=1')).toBe(true);
    expect(ask('?empire&debug=1')).toBe(true);
  });
  it('is off without an Empire address (Free build), without debug=1, or with another value', () => {
    expect(ask('?debug=1')).toBe(false);
    expect(ask('')).toBe(false);
    expect(ask('?scenario=demo&debug=1')).toBe(false);
    expect(ask('?empire=1')).toBe(false);
    expect(ask('?empire=1&debug=0')).toBe(false);
    expect(ask('?empire=1&debug=true')).toBe(false);
    expect(ask('?empire=1&debug')).toBe(false);
  });
  it('keeps a debug session under its own key, never the player’s', () => {
    expect(saveKeyOf(false)).toBe(MAIN_SAVE);
    expect(saveKeyOf(true)).toBe(DEBUG_SAVE);
    expect(DEBUG_SAVE).not.toBe(MAIN_SAVE);
    expect(MAIN_SAVE).toBe('main');
  });
});

describe('the debug clock', () => {
  it('runs with real time at 1x and speed times as fast after the speed is set, never going back', () => {
    let r = 1_000_000;
    const c = createDebugClock(() => r);
    expect(c.now()).toBe(1_000_000);
    r += 1000;
    expect(c.now()).toBe(1_001_000);
    c.speed = 10;
    r += 1000;
    expect(c.now()).toBe(1_011_000);
    c.speed = 1;
    r += 500;
    expect(c.now()).toBe(1_011_500);
    r -= 5000; // the real clock stepping back never takes it back
    expect(c.now()).toBe(1_011_500);
    c.speed = 0;
    expect(c.speed).toBe(1);
  });
});

describe('scene links keep the debug mode', () => {
  it('opens the prepared scene with debug=1 and the language and seed kept', () => {
    const p = new URLSearchParams(sceneLink('harbour', '?empire=1&debug=1&lang=de&seed=7&x=2'));
    expect(p.get('empire')).toBe('new');
    expect(p.get('ready')).toBe('harbour');
    expect(p.get('debug')).toBe('1');
    expect(p.get('lang')).toBe('de');
    expect(p.get('seed')).toBe('7');
    expect(p.has('x')).toBe(false);
    expect(debugAsked(p)).toBe(true);
  });
});
