// The hands while a film plays (Slice 06): nothing pressed or clicked reaches the game under it, and any key or click
// skips. A key let go is passed on (the helm must know W is up), a key held down before it began is no press; one pressed to
// skip and held still counts as she has her hands back. Owner: Slice.

const SWALLOWED = ['pointerdown', 'pointermove', 'mousedown', 'mousemove', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart', 'touchmove', 'keydown'] as const;
/** Keys that are no press by themselves. */
const QUIET: ReadonlySet<string> = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab']);
/** What skips a `firm` film: its own key, and those that mean "on with it" anywhere. */
const SKIPS: ReadonlySet<string> = new Set(['KeyE', 'Enter', 'Escape', 'Space']);
const SAILS: ReadonlySet<string> = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
/** How long after a film an Escape that let the cursor go still belongs to the film (ms): the browser tells of it late. */
const LATE = 700;

interface FrameLike {
  escapeFirst: (() => boolean) | null;
  keyFirst: ((e: KeyboardEvent) => boolean) | null;
}
const frameOf = (): FrameLike | null => (globalThis as { __lc?: { jobs?: { frame?: FrameLike } } }).__lc?.jobs?.frame ?? null;

/**
 * Takes the hands: `skip` at each fresh key or click. Returned: gives them back. `firm` (Fighting 51): it comes while she sails and
 * fires, so only SKIPS and a finger's tap skip it, never the mouse she shoots with nor a key she steers by.
 */
export function guardHands(skip: () => void, firm = false): () => void {
  if (typeof window === 'undefined') return () => {};
  /** The film was skipped by a tap, whose click is still to come. */
  let tapped = false, freed = false;
  const key = (k: KeyboardEvent): void => {
    if (!k.metaKey && !k.ctrlKey) k.preventDefault();
    if (k.repeat || QUIET.has(k.key) || k.metaKey || k.ctrlKey || (firm && !SKIPS.has(k.code))) return;
    skip();
  };
  const on = (e: Event): void => {
    e.stopImmediatePropagation();
    if (e.type === 'keydown') key(e as KeyboardEvent);
    else if (e.type === 'pointerdown' && !(firm && (e as PointerEvent).pointerType === 'mouse')) {
      tapped = true;
      skip();
    } else if (e.type === 'click' && freed) window.removeEventListener('click', on, true);
    else if (e.type === 'wheel' && e.cancelable) e.preventDefault();
  };
  for (const k of SWALLOWED) window.addEventListener(k, on, { capture: true, passive: false });
  // Escape at a held cursor lets the cursor go before the page hears of it, and the helm would be left: it skips instead.
  // At a helm the job hears every key before this does: it asks here first.
  const frame = frameOf(), before = frame?.escapeFirst ?? null, keyBefore = frame?.keyFirst ?? null;
  let over = Infinity;
  const first = (): boolean => {
    if (performance.now() < over) {
      skip();
      return true;
    }
    return before?.() ?? false;
  };
  const keyed = (e: KeyboardEvent): boolean => {
    key(e);
    // (A sailing key skips and is noted by the helm all the same: held still as the view lands, she sails.)
    return !SAILS.has(e.code);
  };
  if (frame) [frame.escapeFirst, frame.keyFirst] = [first, keyed];
  return () => {
    // (The click a tap ends in is the skip's too.)
    over = performance.now() + LATE;
    for (const k of SWALLOWED) if (k !== 'click' || !tapped) window.removeEventListener(k, on, true);
    freed = true;
    if (frame && frame.keyFirst === keyed) frame.keyFirst = keyBefore;
    setTimeout(() => {
      window.removeEventListener('click', on, true);
      if (frame && frame.escapeFirst === first) frame.escapeFirst = before;
    }, LATE);
  };
}
