// The hands while a film plays (Slice 06): nothing pressed or clicked reaches the game under it, and any key or click
// skips. A key let go is passed on (the helm must know W is up), a key held down before it began is no press. Owner: Slice.

const SWALLOWED = ['pointerdown', 'pointermove', 'mousedown', 'mousemove', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart', 'touchmove', 'keydown'] as const;
/** Keys that are no press by themselves. */
const QUIET: ReadonlySet<string> = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab']);
/** How long after a film an Escape that let the cursor go still belongs to the film (ms): the browser tells of it late. */
const LATE = 700;

interface FrameLike {
  escapeFirst: (() => boolean) | null;
}
const frameOf = (): FrameLike | null => (globalThis as { __lc?: { jobs?: { frame?: FrameLike } } }).__lc?.jobs?.frame ?? null;

/** Takes the hands: `skip` at each fresh key or click. Returned: gives them back. */
export function guardHands(skip: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  /** The film was skipped by a tap, whose click is still to come. */
  let tapped = false, freed = false;
  const on = (e: Event): void => {
    e.stopImmediatePropagation();
    if (e.type === 'keydown') {
      const k = e as KeyboardEvent;
      if (!k.metaKey && !k.ctrlKey) k.preventDefault();
      if (k.repeat || QUIET.has(k.key) || k.metaKey || k.ctrlKey) return;
      skip();
    } else if (e.type === 'pointerdown') {
      tapped = true;
      skip();
    } else if (e.type === 'click' && freed) window.removeEventListener('click', on, true);
    else if (e.type === 'wheel' && e.cancelable) e.preventDefault();
  };
  for (const k of SWALLOWED) window.addEventListener(k, on, { capture: true, passive: false });
  // Escape at a held cursor lets the cursor go before the page hears of it, and the helm would be left: it skips instead.
  const frame = frameOf(), before = frame?.escapeFirst ?? null;
  let over = Infinity;
  const first = (): boolean => {
    if (performance.now() < over) {
      skip();
      return true;
    }
    return before?.() ?? false;
  };
  if (frame) frame.escapeFirst = first;
  return () => {
    // (The click a tap ends in is the skip's too.)
    over = performance.now() + LATE;
    for (const k of SWALLOWED) if (k !== 'click' || !tapped) window.removeEventListener(k, on, true);
    freed = true;
    setTimeout(() => {
      window.removeEventListener('click', on, true);
      if (frame && frame.escapeFirst === first) frame.escapeFirst = before;
    }, LATE);
  };
}
