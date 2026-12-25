// The opening's film without a browser (Home 04b): it plays through once, a tap or a key after the first second
// goes straight to the hand-over, `opening=0` and `ready=landfall` never play it, and it leaves nothing behind.
// (Once per Empire is the boot's `fresh`, which only a new Empire has: ./before.test.ts.)
import { afterEach, describe, expect, test, vi } from 'vitest';
import { isCovered } from '@/render/sea-storm';
import { atHelm } from '../at-helm/at-helm';
import { OPENING } from './beats';
import { playOpening, type OpeningHandle } from './film';
import { calmly, CALM, FILM, LEAVE, shore, SKIP, skipped } from './trailer/beats';
import { AT } from './trailer/way';

const h = vi.hoisted(() => {
  const calls: string[] = [];
  const said = (name: string) => (): void => void calls.push(name);
  return {
    calls,
    drawn: [] as [number, number][],
    papers: [] as number[],
    noCard: false,
    /** When its lighthouse is built (ms); its card lost; its drawing broken. */
    tower: 0,
    /** When its first shot can be drawn (ms). */
    first: 0,
    lost: false,
    broken: false,
    layer: () => {
      const el = { isConnected: false, remove: () => void (el.isConnected = false) };
      return el;
    },
    film: { beach: {}, hold: said('hold'), ashore: said('ashore'), done: said('done'), sky: () => {}, wreck: () => {} },
    storm: { begin: said('begin'), at: () => {}, end: said('end'), leave: () => {}, stand: [], afloat: true, boat: null },
  };
});
vi.mock('../landfall.system', () => ({ landfallFilm: () => h.film, landfallOn: () => null }));
vi.mock('./storm.system', () => ({ stormFilm: () => h.storm }));
// (The drawing itself needs a card: ./trailer/trailer.test.ts draws nothing either; here only what the film asks of it.)
vi.mock('./trailer/trailer', () => ({
  Trailer: class {
    ink = { canvas: Object.assign(h.layer(), { style: {} }), scale: 1.25 };
    constructor() {
      if (h.noCard) throw new Error('no webgl2');
      this.ink.canvas.isConnected = true;
    }
    world = { rock: 0, outline: null };
    shore = {};
    flip = false;
    land = (): void => {};
    first = (): boolean => performance.now() >= h.first;
    behind = (): void => {};
    whole = (): boolean => performance.now() >= h.tower;
    lost = (): boolean => h.lost;
    draw = (t: number, white = 0): void => {
      if (h.broken) throw new Error('broken');
      h.drawn.push([t, white]);
    };
    wash = (t: number): void => void h.papers.push(t);
    pace = (): void => {};
    release = (): void => void (this.ink.canvas.isConnected = false);
  },
}));
vi.mock('../films/sound', () => ({ FilmSound: class { at = (): void => {}; still = (): void => {}; release = (): void => {}; } }));
vi.mock('../sound/sound.show', () => ({ soundRoom: () => {} }));
vi.mock('./trailer/words', () => ({
  Words: class {
    canvas = h.layer();
    constructor() {
      this.canvas.isConnected = true;
    }
    draw = (): void => {};
    release = (): void => void (this.canvas.isConnected = false);
  },
}));
vi.mock('./trailer/morning', () => ({
  Morning: class {
    canvas = h.layer();
    constructor() {
      this.canvas.isConnected = true;
    }
    draw = (): void => {};
    stand = (): void => {};
    release = (): void => void (this.canvas.isConnected = false);
  },
}));

type Fn = (e: unknown) => void;

function page(search: string, calm = false) {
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
    matchMedia: () => ({ matches: calm }),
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
  h.calls.length = h.drawn.length = h.papers.length = 0;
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
    send(kind: string, repeat = false): boolean {
      let through = true;
      for (const f of [...(listeners.get(kind) ?? [])]) f({ type: kind, repeat, stopImmediatePropagation: () => (through = false), preventDefault: () => {} });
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
  test('it plays through: the interface and the guide wait, the two go up to the fire once their line has gone, and at the end nothing of it is left', () => {
    const p = page('?empire=new&seed=7');
    p.run(0.5);
    expect(h.calls).toEqual(['hold', 'begin']);
    expect(atHelm()).toBe(true);
    expect(p.classes.has('lc-hud-hidden')).toBe(true);
    expect(p.handle.left()).toBe(4); // the veil, the film, what is painted over the morning, and the words
    expect(p.handle.over).toBe(false);
    // The two step ashore under the foam, never under the storm.
    p.run(FILM.white - 0.1);
    expect(h.calls).not.toContain('ashore');
    expect(isCovered()).toBe(true);
    p.run(FILM.wash[0]);
    // The game draws again before the foam draws back, and the film is let go once it has.
    expect(isCovered()).toBe(false);
    p.run(FILM.wash[1] + 0.25);
    expect(p.handle.left()).toBe(3);
    // They stay beside her until their line has gone; then up to the fire.
    p.run(LEAVE - 0.1);
    expect(h.calls).not.toContain('ashore');
    p.run(LEAVE + 0.1);
    expect(h.calls).toContain('ashore');
    p.run(FILM.length - 0.1);
    expect(p.handle.over).toBe(false);
    p.run(FILM.length + 0.25);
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
    p.run(FILM.length + 3);
    expect(h.calls.filter((c) => c === 'begin')).toHaveLength(1);
    expect(h.calls.filter((c) => c === 'done')).toHaveLength(1);
  });

  test.each(['pointerdown', 'keydown'] as const)('a %s in the first second is not a skip; after it, the foam comes and goes and the game is there within three and a half seconds', (kind) => {
    const p = page('?empire=new&seed=7');
    p.run(FILM.noSkip - 0.2);
    // (Nothing done in the storm reaches the game under it: no block is set down by a tap.)
    for (const k of [kind, 'pointerup', 'click', 'pointermove', 'wheel', 'keyup']) expect(p.send(k), k).toBe(false);
    p.run(FILM.noSkip + 0.5);
    expect(p.handle.t).toBeLessThan(2);
    expect(p.send(kind)).toBe(false);
    const tapped = FILM.noSkip + 0.5;
    p.run(tapped + SKIP.close - 0.03);
    // No cut: the foam closes over the same picture, evenly.
    const whites = h.drawn.filter(([, w]) => w > 0).map(([, w]) => w);
    expect(whites.length).toBeGreaterThan(15);
    whites.forEach((w, i) => expect(w - (whites[i - 1] ?? 0)).toBeLessThan(0.06));
    p.run(tapped + SKIP.off + 0.05);
    expect(p.handle.t).toBeGreaterThanOrEqual(FILM.wash[1]);
    expect(p.handle.over).toBe(false);
    p.run(tapped + 3.5);
    expect(p.handle.over).toBe(true);
    // The tap that skipped is not a tap on the town: its release and click are kept too; the next tap is hers.
    if (kind === 'pointerdown') {
      expect(p.send('pointerup')).toBe(false);
      expect(p.send('click')).toBe(false);
    }
    expect(p.send('pointerdown')).toBe(true);
    expect(p.send('keydown')).toBe(true);
    expect(h.calls).toEqual(['hold', 'begin', 'ashore', 'end', 'done']);
    expect(p.view.setCamera).toHaveBeenLastCalledWith({ yaw: 45, pitch: 35, zoom: 2.7, target: [70, 1, 94] });
    expect(p.handle.left()).toBe(0);
    expect(p.listening()).toBe(0);
    expect(isCovered()).toBe(false);
    expect(atHelm()).toBe(false);
  });

  test('reduced motion: the still night and the morning, no storm at all', () => {
    const p = page('?empire=new&seed=7', true);
    const long = CALM.out + CALM.paper + FILM.length - CALM.on;
    p.run(long + 0.4);
    expect(p.handle.over).toBe(true);
    expect(h.drawn.length).toBeGreaterThan(100);
    expect(h.drawn.every(([t]) => t < FILM.night)).toBe(true);
    expect(h.papers).toEqual([]); // and no foam
    expect(calmly(CALM.out).t).toBe(CALM.hold);
  });

  test('it never hangs: no lighthouse, a card lost in the storm, a frame that fails; each comes to the morning and the game', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const ends = (p: ReturnType<typeof page>): void => {
      expect(p.handle.over).toBe(true);
      expect(p.handle.left()).toBe(0);
      expect(p.listening()).toBe(0);
      expect(isCovered()).toBe(false);
    };
    // A lighthouse that is late: the clock waits in the dark for it, and then all of the film is played.
    h.tower = 5000;
    const late = page('?empire=new&seed=7');
    late.run(4.8);
    expect(late.handle.t).toBeLessThan(AT.lit[0]);
    late.run(FILM.length + 2);
    expect(late.handle.over).toBe(false);
    late.run(FILM.length + 3.2);
    ends(late);
    // Its first picture never can be drawn: the loading page waits so long, and no longer.
    h.tower = 0;
    h.first = Infinity;
    const none = page('?empire=new&seed=7');
    none.run(8 + FILM.length - FILM.white + 1);
    ends(none);
    h.first = 0;
    // One that never comes, with the film and with less motion.
    h.tower = Infinity;
    for (const calm of [false, true]) {
      const p = page('?empire=new&seed=7', calm);
      p.run(calm ? 32 : 26);
      ends(p);
    }
    h.tower = 0;
    for (const what of ['lost', 'broken'] as const) {
      const p = page('?empire=new&seed=7');
      p.run(20);
      h[what] = true;
      p.run(20 + FILM.length - FILM.white + 0.5);
      h[what] = false;
      ends(p);
    }
  });

  test('a device that cannot draw it opens on the morning', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    h.noCard = true;
    const p = page('?empire=new&seed=7');
    h.noCard = false;
    p.run(1);
    expect(p.handle.t).toBeGreaterThanOrEqual(FILM.white);
    p.run(FILM.length - FILM.white + 0.4);
    expect(p.handle.over).toBe(true);
    expect(h.calls).toEqual(['hold', 'begin', 'ashore', 'end', 'done']);
  });

  test("the beach's own clock waits under the film, never goes back, and ends as Home's hand-over does", () => {
    expect(shore(0)).toBe(shore(FILM.white));
    expect(shore(FILM.length)).toBeCloseTo(OPENING.length, 6);
    for (let t = 0; t < FILM.length; t += 0.02) expect(shore(t + 0.02)).toBeGreaterThanOrEqual(shore(t));
  });

  test('a second tap hands the game over at once, at any time; a key held down is one press', () => {
    for (const from of [5, 25, 39, 43, 46]) {
      const p = page('?empire=new&seed=7');
      p.run(from);
      p.send('keydown');
      p.run(from + 0.1);
      p.send('keydown', true);
      p.run(from + 0.2);
      expect(p.handle.over).toBe(false);
      p.send('keydown');
      p.run(from + 0.3);
      expect(p.handle.over).toBe(true);
      expect(p.handle.left()).toBe(0);
      expect(p.listening()).toBe(0);
      expect(isCovered()).toBe(false);
    }
  });

  test('from wherever it is skipped its clock never goes back, and it is soon over', () => {
    for (const less of [false, true]) for (let from = 1; from < FILM.length; from += 1.3) {
      expect(skipped(from, 0, less).t).toBeCloseTo(from, 6);
      for (let k = 0; k < 3.4; k += 0.05) expect(skipped(from, k + 0.05, less).t).toBeGreaterThanOrEqual(skipped(from, k, less).t);
      expect(skipped(from, SKIP.off + SKIP.town + 0.001, less).t).toBe(FILM.length);
    }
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
