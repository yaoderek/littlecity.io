// Where things of the page lie, asked for less often (Platform 33). Owner: Platform.
//
// `getBoundingClientRect` lays the page out there and then if anything of the interface was written since the last
// time, and something always was: asked by a dozen systems every frame, the page was laid out several times a frame.
//
//   canvasBox   the picture's canvas: it fills the window, so it moves only when the window changes
//   stillBox    a button, a note: asked again every frame while it moves, ten times a second while it lies still
//   standing    the one element of a selector: looked for again when it is gone from the page, ten times a second while there is none
//   under       what of the page lies under a point (the pointer): once for all who ask, and ten times a second while it lies still
//   holds       a media query (a finger's screen): its list, made once, keeps itself right

interface Kept {
  box: DOMRect;
  until: number;
  turn: number;
}
const canvases = new WeakMap<Element, Kept>(), others = new WeakMap<Element, Kept>();
let watched = false;
/** Counted up when the window changes: what was kept before is asked for again. */
let turn = 0;
const CANVAS_MS = 1000, STILL_MS = 100;

function watch(): void {
  if (watched || typeof window === 'undefined') return;
  watched = true;
  const again = (): void => void turn++;
  for (const on of ['resize', 'orientationchange', 'fullscreenchange', 'scroll']) window.addEventListener(on, again, { capture: true, passive: true });
  window.visualViewport?.addEventListener('resize', again);
  window.visualViewport?.addEventListener('scroll', again);
}

/** The box of an element that fills the window (the canvas, the interface's layer), as `getBoundingClientRect` gives it. */
export function canvasBox(el: Element): DOMRect {
  watch();
  const now = performance.now(), had = canvases.get(el);
  if (had && now < had.until && had.turn === turn) return had.box;
  const box = el.getBoundingClientRect();
  canvases.set(el, { box, until: now + CANVAS_MS, turn });
  return box;
}

/** The box of an element that lies still most of the time. One that starts to move is seen to within a tenth of a second. */
export function stillBox(el: Element): DOMRect {
  watch();
  const now = performance.now(), had = others.get(el);
  if (had && now < had.until && had.turn === turn) return had.box;
  const box = el.getBoundingClientRect(), was = had?.box;
  const still = !!was && was.left === box.left && was.top === box.top && was.width === box.width && was.height === box.height;
  others.set(el, { box, until: still ? now + STILL_MS : now, turn });
  return box;
}

const elements = new Map<string, { el: HTMLElement | null; until: number }>();
/** The page's element of this selector, or null. (One that is put there anew is seen within a tenth of a second.) */
export function standing(selector: string): HTMLElement | null {
  const now = performance.now(), had = elements.get(selector);
  if (had && (had.el ? had.el.isConnected : now < had.until)) return had.el;
  const el = document.querySelector<HTMLElement>(selector);
  elements.set(selector, { el, until: now + STILL_MS });
  return el;
}

let point: { x: number; y: number; el: Element | null; until: number; turn: number } | null = null;
/** The page's uppermost element at a point of the window. */
export function under(x: number, y: number): Element | null {
  watch();
  const now = performance.now();
  if (point && point.x === x && point.y === y && now < point.until && point.turn === turn) return point.el;
  point = { x, y, el: document.elementFromPoint(x, y), until: now + STILL_MS, turn };
  return point.el;
}

const media = new Map<string, MediaQueryList>();
let askedOf: unknown = null;
/** Whether a media query holds now. */
export function holds(query: string): boolean {
  if (typeof matchMedia !== 'function') return false;
  if (askedOf !== matchMedia) {
    media.clear();
    askedOf = matchMedia;
  }
  let list = media.get(query);
  if (!list) media.set(query, (list = matchMedia(query)));
  return list.matches;
}
