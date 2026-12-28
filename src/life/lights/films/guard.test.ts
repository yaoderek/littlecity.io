// (Slice 06) The hands while a film plays, at a helm whose job hears every key first.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { guardHands } from './guard';

const frame = { escapeFirst: null as (() => boolean) | null, keyFirst: null as ((e: KeyboardEvent) => boolean) | null };
const key = (code: string, more: object = {}): KeyboardEvent => ({ code, key: code, preventDefault() {}, ...more }) as unknown as KeyboardEvent;

afterEach(() => {
  vi.unstubAllGlobals();
  [frame.escapeFirst, frame.keyFirst] = [null, null];
});

describe('(Slice 06) the hands while a film plays', () => {
  it('any key at a helm skips; a sailing key is noted by the helm too; one held from before is no press; after it the keys are the game’s', () => {
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal('__lc', { jobs: { frame } });
    const mortar = (): boolean => false;
    frame.keyFirst = mortar;
    let skips = 0;
    const free = guardHands(() => skips++);
    expect(frame.keyFirst!(key('KeyW', { repeat: true }))).toBe(false);
    expect(skips).toBe(0);
    expect(frame.keyFirst!(key('KeyK'))).toBe(true);
    expect(frame.keyFirst!(key('KeyW'))).toBe(false);
    expect(skips).toBe(2);
    free();
    expect(frame.keyFirst).toBe(mortar);
  });
  it('(Fighting 51) a firm film is skipped by E, never by a shot or a key she steers by', () => {
    const on = new Map<string, (e: Event) => void>();
    vi.stubGlobal('window', { addEventListener: (k: string, f: (e: Event) => void) => on.set(k, f), removeEventListener() {} });
    vi.stubGlobal('__lc', { jobs: { frame } });
    let skips = 0;
    guardHands(() => skips++, true);
    on.get('pointerdown')!({ type: 'pointerdown', pointerType: 'mouse', stopImmediatePropagation() {} } as unknown as Event);
    expect(frame.keyFirst!(key('KeyW'))).toBe(false);
    frame.keyFirst!(key('KeyK'));
    expect(skips).toBe(0);
    frame.keyFirst!(key('KeyE'));
    expect(skips).toBe(1);
  });
});
