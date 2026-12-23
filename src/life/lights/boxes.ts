// Where things of the page lie, asked for less often (Platform 33). Owner: Platform.
//
// `getBoundingClientRect` lays the page out there and then if anything of the interface was written since the last
// time, and something always was: asked by a dozen systems every frame, the page was laid out several times a frame.
//
//   canvasBox   the picture's canvas: it fills the window, so it moves only when the window changes
//   stillBox    a button, a note: asked again every frame while it moves, ten times a second while it lies still
//   standing    the one element of a selector: looked for again when it is gone from the page, ten times a second while there is none
//   under       what of the page lies under a point (the pointer): once for all who ask, and ten times a second while it lies still
//   sizeOf      how wide and tall an element is: told by the browser when it changes, never asked for in a frame
//   shows       whether an element is to be seen: asked every frame for half a second after it changes, then ten times a second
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
/** The next tenth of a second, the same for all who ask: they ask in one frame then, and the page is laid out once for all of them. */
const nextLook = (now: number): number => (Math.floor(now / STILL_MS) + 1) * STILL_MS;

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
  others.set(el, { box, until: still ? nextLook(now) : now, turn });
  return box;
}

interface Size {
  readonly w: number;
  readonly h: number;
}
const sizes = new WeakMap<Element, { w: number; h: number; told: (() => void) | null }>();
let sizer: ResizeObserver | null | undefined;
/**
 * How wide and tall an element is (`offsetWidth`, `offsetHeight`; 0 while it is hidden). It is asked for once, and from
 * then on the browser tells of every change, when it has laid the page out for the picture itself: the frame that
 * writes new words into it still has the old size. `told` is called on such a change, in time for the same picture:
 * what places the element by its size gives itself.
 */
export function sizeOf(el: HTMLElement, told: (() => void) | null = null): Size {
  const had = sizes.get(el);
  if (had && had.w > 0) return had;
  const now = { w: el.offsetWidth, h: el.offsetHeight, told };
  if (sizer === undefined) sizer = typeof ResizeObserver === 'function' ? new ResizeObserver(resized) : null;
  if (!sizer) return now;
  if (!had) sizer.observe(el, { box: 'border-box' });
  sizes.set(el, now);
  return now;
}
function resized(list: readonly ResizeObserverEntry[]): void {
  const tell: (() => void)[] = [];
  for (const { target } of list) {
    const el = target as HTMLElement, had = sizes.get(el);
    if (!had) continue;
    if (!el.isConnected) {
      sizer!.unobserve(el);
      sizes.delete(el);
      continue;
    }
    // (The page has just been laid out: nothing is by being asked now.)
    const w = el.offsetWidth, h = el.offsetHeight;
    if (w === had.w && h === had.h) continue;
    had.w = w;
    had.h = h;
    if (had.told && w > 0) tell.push(had.told);
  }
  for (const fn of tell) fn();
}

const seen = new WeakMap<Element, { on: boolean; cls: string; since: number; until: number; turn: number }>();
const FADING_MS = 500;
/** Whether an element is to be seen: not hidden, laid out, and faded in more than a twentieth. */
export function shows(el: HTMLElement): boolean {
  if (el.closest('[hidden]')) {
    seen.delete(el);
    return false;
  }
  watch();
  const now = performance.now(), had = seen.get(el), cls = el.className;
  const same = had?.cls === cls && had.turn === turn;
  if (same && now < had.until) return had.on;
  const since = same ? had.since : now;
  const on = el.getClientRects().length > 0 && Number(getComputedStyle(el).opacity) > 0.05;
  seen.set(el, { on, cls, since, until: now - since < FADING_MS ? now : nextLook(now), turn });
  return on;
}

const elements = new Map<string, { el: HTMLElement | null; until: number }>();
/** The page's element of this selector, or null. (One that is put there anew is seen within a tenth of a second.) */
export function standing(selector: string): HTMLElement | null {
  const now = performance.now(), had = elements.get(selector);
  if (had && (had.el ? had.el.isConnected : now < had.until)) return had.el;
  const el = document.querySelector<HTMLElement>(selector);
  elements.set(selector, { el, until: nextLook(now) });
  return el;
}

/** What the mouse was last moved over, as its own event says: the browser had looked already. */
let over: { x: number; y: number; el: Element; until: number } | null = null;
let following = false;
function follow(): void {
  if (following || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  following = true;
  // (With a button down the canvas may hold the pointer: the event is the canvas's wherever it is.)
  window.addEventListener('pointermove', (e) => (over = e.buttons === 0 && e.target instanceof Element ? { x: e.clientX, y: e.clientY, el: e.target, until: performance.now() + STILL_MS } : null), { capture: true, passive: true });
}

let point: { x: number; y: number; el: Element | null; until: number; turn: number } | null = null;
/** The page's uppermost element at a point of the window. */
export function under(x: number, y: number): Element | null {
  watch();
  follow();
  const now = performance.now();
  if (over && over.x === x && over.y === y && now < over.until) return over.el;
  if (point && point.x === x && point.y === y && now < point.until && point.turn === turn) return point.el;
  point = { x, y, el: document.elementFromPoint(x, y), until: nextLook(now), turn };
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
