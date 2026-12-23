// The opening's film without a browser (Home 04b): it plays through once, a tap or a key after the first second
// goes straight to the hand-over, `opening=0` and `ready=landfall` never play it, and it leaves nothing behind.
// (Once per Empire is the boot's `fresh`, which only a new Empire has: ./before.test.ts.)
import { afterEach, describe, expect, test, vi } from 'vitest';
import { atHelm } from '../at-helm/at-helm';
import { ASHORE, OPENING } from './beats';
import { HURRY, hurried, playOpening, type OpeningHandle } from './film';

const h = vi.hoisted(() => {
  const calls: string[] = [];
  const said = (name: string) => (): void => void calls.push(name);
  return {
    calls,
    film: { beach: {}, hold: said('hold'), ashore: said('ashore'), done: said('done'), sky: () => {}, wreck: () => {} },
    storm: { begin: said('begin'), at: () => {}, end: said('end'), afloat: true, boat: null },
  };
});
vi.mock('../landfall.system', () => ({ landfallFilm: () => h.film, landfallOn: () => null }));
vi.mock('./storm.system', () => ({ stormFilm: () => h.storm }));

type Fn = (e: unknown) => void;

function page(search: string) {
  let now = 0;
  let frames: (() => void)[] = [];
  const listeners = new Map<string, Set<Fn>>();
  const classes = new Set<string>();
  const el = (): Record<string, unknown> => {
    const e: Record<string, unknown> = { dataset: {}, style: {}, className: '', isConnected: false, textContent: '', setAttribute: () => {}, remove: () => (e.isConnected = false) };
    return e;
  };
  const win: Record<string, unknown> = {
    location: { search },
    addEventListener: (k: string, f: Fn) => void (listeners.get(k) ?? listeners.set(k, new Set()).get(k)!).add(f),
    removeEventListener: (k: string, f: Fn) => void listeners.get(k)?.delete(f),
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', { createElement: el, body: { append: (...els: { isConnected: boolean }[]) => els.forEach((e) => (e.isConnected = true)) }, documentElement: { classList: { contains: () => false, toggle: () => {} } } });
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
  vi.stubGlobal('getComputedStyle', () => ({ fontFamily: 'serif' }));
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const parent = { style: {} as Record<string, string>, classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) }, animate: () => {} };
  const view = { stage: {}, getCamera: () => ({ yaw: 45, pitch: 35, zoom: 2.7, target: [70, 1, 94] }), setCamera: vi.fn() };
  h.calls.length = 0;
  playOpening({ view, parent, hud: { hide: () => {}, hidden: false } } as never);
  return {
    handle: win.__lcOpening as OpeningHandle,
    classes,
    parent,
    view,
    /** Frames at sixty a second until `seconds` of the film. */
    run(seconds: number) {
      while (now < seconds * 1000) {
        now += 1000 / 60;
        const due = frames;
        frames = [];
        for (const f of due) f();
      }
    },
    /** One event at the window; true if the game under the film would have had it. */
    send(kind: string): boolean {
      let through = true;
      for (const f of [...(listeners.get(kind) ?? [])]) f({ type: kind, stopImmediatePropagation: () => (through = false), preventDefault: () => {} });
      return through;
    },
    waiting: () => frames.length,
    listening: () => [...listeners.values()].reduce((n, s) => n + s.size, 0),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the opening plays once and gets out of the way (Home 04b)', () => {
  test('it plays through: the interface and the guide wait, they come ashore once she is aground and the wash has drained, and at the end nothing of it is left', () => {
    const p = page('?empire=new&seed=7');
    p.run(0.5);
    expect(h.calls).toEqual(['hold', 'begin']);
    expect(atHelm()).toBe(true);
    expect(p.classes.has('lc-hud-hidden')).toBe(true);
    expect(p.handle.left()).toBe(2); // the veil and the words (Home 13: no flash laid over the page; the lightning is in the world)
    expect(p.handle.over).toBe(false);
    // (Home 14) The two step out onto the sand once the first wash has drained from under her.
    p.run(OPENING.strike + ASHORE - 0.1);
    expect(h.calls).not.toContain('ashore');
    // (Home 16: the film's clock starts after the eye's first six even frames under the veil, a tenth of a second late.)
    p.run(OPENING.strike + ASHORE + 0.25);
    expect(h.calls).toContain('ashore');
    p.run(OPENING.length - 0.1);
    expect(p.handle.over).toBe(false);
    p.run(OPENING.length + 0.25);
    expect(p.handle.over).toBe(true);
    expect(h.calls).toEqual(['hold', 'begin', 'ashore', 'end', 'done']);
    expect(p.view.setCamera).toHaveBeenLastCalledWith({ yaw: 45, pitch: 35, zoom: 2.7, target: [70, 1, 94] });
    // Nothing left: no layer, no listener, no frame asked for, the interface and the guide back.
    expect(p.handle.left()).toBe(0);
    expect(p.listening()).toBe(0);
    expect(p.waiting()).toBe(0);
    expect(atHelm()).toBe(false);
    expect(p.classes.has('lc-hud-hidden')).toBe(false);
    expect(p.parent.style.visibility).toBe('');
    // And it does not play again in this sitting.
    p.run(OPENING.length + 3);
    expect(h.calls.filter((c) => c === 'begin')).toHaveLength(1);
    expect(h.calls.filter((c) => c === 'done')).toHaveLength(1);
  });

  test.each(['pointerdown', 'keydown'] as const)('a %s in the first second is not a skip; after it, the rest eased through to the same hand-over (Slice 04b)', (kind) => {
    const p = page('?empire=new&seed=7');
    p.run(OPENING.noSkip - 0.2);
    // (Nothing done in the storm reaches the game under it: no block is set down by a tap.)
    for (const k of [kind, 'pointerup', 'click', 'pointermove', 'wheel', 'keyup']) expect(p.send(k), k).toBe(false);
    expect(p.handle.over).toBe(false);
    p.run(OPENING.noSkip + 0.3);
    expect(p.send(kind)).toBe(false);
    // (Slice 04b) No cut: the same film, faster, for HURRY seconds; the clock never jumps a frame.
    expect(p.handle.over).toBe(false);
    let was = p.handle.t;
    for (let s = 0.1; s < HURRY - 0.05; s += 0.1) {
      p.run(OPENING.noSkip + 0.3 + s);
      expect(p.handle.t).toBeGreaterThanOrEqual(was);
      expect(p.handle.t - was).toBeLessThan(1.6);
      was = p.handle.t;
      expect(p.handle.over).toBe(false);
    }
    p.run(OPENING.noSkip + 0.3 + HURRY + 0.05);
    expect(p.handle.over).toBe(true);
    // The tap that skipped is not a tap on the town: its release and click are kept too; the next tap is hers.
    if (kind === 'pointerdown') {
      expect(p.send('pointerup')).toBe(false);
      expect(p.send('click')).toBe(false);
    }
    expect(p.send('pointerdown')).toBe(true);
    expect(p.send('click')).toBe(true);
    expect(p.send('keydown')).toBe(true);
    expect(p.handle.t).toBe(OPENING.length);
    expect(h.calls).toEqual(['hold', 'begin', 'ashore', 'end', 'done']);
    expect(p.view.setCamera).toHaveBeenLastCalledWith({ yaw: 45, pitch: 35, zoom: 2.7, target: [70, 1, 94] });
    expect(p.handle.left()).toBe(0);
    expect(p.listening()).toBe(0);
    expect(atHelm()).toBe(false);
    expect(p.classes.has('lc-hud-hidden')).toBe(false);
    p.run(OPENING.length + 1);
    expect(p.waiting()).toBe(0);
    expect(h.calls.filter((c) => c === 'done')).toHaveLength(1);
  });

  test('the hurried clock starts at the film\'s own speed and comes to rest at its end', () => {
    const from = 2;
    expect(hurried(from, 0)).toBe(from);
    expect((hurried(from, 0.001) - from) / 0.001).toBeCloseTo(1, 1);
    expect(hurried(from, HURRY)).toBe(OPENING.length);
    expect(OPENING.length - hurried(from, HURRY - 0.01)).toBeLessThan(0.01);
    for (let s = 0; s < HURRY; s += 0.05) expect(hurried(from, s + 0.05)).toBeGreaterThanOrEqual(hurried(from, s));
  });

  test.each(['?empire=new&seed=7&opening=0', '?empire=new&seed=7&ready=landfall'])('%s: no film, the hand-over at once', (search) => {
    const p = page(search);
    p.run(0.1);
    expect(p.handle.over).toBe(true);
    expect(h.calls).toEqual(['end', 'done']);
    expect(p.handle.left()).toBe(0);
    expect(p.listening()).toBe(0);
    expect(atHelm()).toBe(false);
    expect(p.classes.has('lc-hud-hidden')).toBe(false);
  });

  test('held at a moment for a picture (`openingAt`): the clock stands, and a tap does not end it', () => {
    const p = page('?empire=new&seed=7&openingAt=2');
    p.run(3);
    expect(p.handle.t).toBe(2);
    expect(p.send('pointerdown')).toBe(false);
    expect(p.handle.over).toBe(false);
  });
});
